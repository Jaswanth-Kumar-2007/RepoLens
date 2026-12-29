// Repo Lens API: GitHub OAuth sessions + a per-user workspace store.
// Run with `npm start`. No dependencies beyond Node itself.
import http from 'node:http'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'
import {
  clearOAuthStateCookie, clearSessionCookie, oauthStateCookie, readOAuthState, readSession, resolveSecret, sessionCookie, signSession,
} from './session.js'
import { createStore } from './store.js'
import { applyUpdate, ValidationError } from './validate.js'

const MAX_BODY_BYTES = 1024 * 1024
const RATE_WINDOW_MS = 60 * 1000
const RATE_READ_MAX = 600 // per minute per client, reads
const RATE_WRITE_MAX = 120 // per minute per client, writes and sign-in attempts

class HttpError extends Error {
  constructor(status, message, extra = {}) {
    super(message)
    this.status = status
    Object.assign(this, extra)
  }
}

async function githubToken(code, env) {
  const response = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET, code }),
    signal: AbortSignal.timeout(10000),
  })
  const value = await response.json().catch(() => ({}))
  if (!response.ok || !value.access_token) throw new Error(value.error_description || value.error || 'GitHub OAuth token exchange failed')
  return value.access_token
}

async function githubUser(token) {
  const response = await fetch('https://api.github.com/user', {
    headers: { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'Repo-Lens', Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(10000),
  })
  const value = await response.json().catch(() => ({}))
  if (!response.ok || !value.id) throw new Error(value.message || `GitHub identity lookup failed (${response.status})`)
  return value
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    request.on('data', (chunk) => {
      size += chunk.length
      if (size > MAX_BODY_BYTES) {
        reject(new HttpError(413, 'Request body is too large'))
        request.destroy()
        return
      }
      chunks.push(chunk)
    })
    request.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8')
        resolve(raw ? JSON.parse(raw) : {})
      } catch {
        reject(new HttpError(400, 'Invalid JSON'))
      }
    })
    request.on('error', reject)
  })
}

export function createApp(options = {}) {
  const env = options.env || process.env
  const port = Number(env.PORT || 8787)
  const root = path.dirname(fileURLToPath(import.meta.url))
  const store = options.store || createStore(env.DATABASE_PATH || path.join(root, 'data', 'workspaces.json'))
  const webOrigin = (env.WEB_ORIGIN || 'http://localhost:5173').replace(/\/$/, '')
  const authConfigured = Boolean(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET && env.GITHUB_REDIRECT_URI && env.SESSION_SECRET)
  const hits = new Map()
  resolveSecret(env) // fail fast on a missing production secret

  // Behind Render's (or any) load balancer every request arrives from the
  // proxy's address, so limiting by socket IP would throttle ALL users together
  // (that is what made sign-in "rate limited"). In production the client address
  // is the last X-Forwarded-For entry, which the closest proxy appends.
  const production = env.NODE_ENV === 'production' || (env.WEB_ORIGIN || '').startsWith('https://')
  const trustProxy = env.TRUST_PROXY ? env.TRUST_PROXY === 'true' : production

  // A small in-memory limiter, separate budgets for reads and writes, so ordinary
  // browsing can never lock someone out of signing in. Health checks are exempt.
  function limited(request, pathname) {
    if (pathname === '/api/health') return false
    const forwarded = trustProxy ? String(request.headers['x-forwarded-for'] || '').split(',').pop().trim() : ''
    const ip = forwarded || request.socket.remoteAddress || 'unknown'
    const write = request.method !== 'GET' || pathname === '/api/auth/github/start'
    const key = `${write ? 'w' : 'r'}:${ip}`
    const now = Date.now()
    const entry = hits.get(key)
    if (!entry || entry.reset < now) {
      hits.set(key, { count: 1, reset: now + RATE_WINDOW_MS })
      if (hits.size > 10000) for (const [k, value] of hits) if (value.reset < now) hits.delete(k)
      return false
    }
    entry.count += 1
    return entry.count > (write ? RATE_WRITE_MAX : RATE_READ_MAX)
  }

  const allowedOrigin = (origin) => origin === webOrigin || /^(chrome|moz)-extension:\/\//.test(origin || '')

  function send(request, response, status, value, headers = {}) {
    const origin = request.headers.origin
    response.writeHead(status, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      Vary: 'Origin',
      'Access-Control-Allow-Origin': allowedOrigin(origin) ? origin : webOrigin,
      'Access-Control-Allow-Credentials': 'true',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
      ...headers,
    })
    response.end(status === 204 ? undefined : JSON.stringify(value))
  }

  const redirect = (response, location, cookies = []) => {
    response.writeHead(302, { Location: location, 'Set-Cookie': cookies, 'Cache-Control': 'no-store' })
    response.end()
  }
  const webUrl = (params) => {
    const target = new URL(webOrigin)
    for (const [key, value] of Object.entries(params)) target.searchParams.set(key, value)
    return target.toString()
  }

  async function route(request, response, url) {
    const { pathname } = url
    const method = request.method

    if (pathname === '/api/health') return send(request, response, 200, { ok: true, service: 'Repo Lens API', authConfigured })

    if (pathname === '/api/auth/me') {
      const session = readSession(request)
      return send(request, response, 200, session ? { authenticated: true, user: { login: session.login, id: session.userId } } : { authenticated: false })
    }

    if (pathname === '/api/auth/logout') {
      if (method !== 'POST') throw new HttpError(405, 'Use POST to sign out')
      return send(request, response, 200, { authenticated: false }, { 'Set-Cookie': clearSessionCookie() })
    }

    if (pathname === '/api/auth/github/start') {
      if (!authConfigured) throw new HttpError(503, 'GitHub OAuth is not configured on the API')
      const state = crypto.randomBytes(24).toString('hex')
      const callback = env.GITHUB_REDIRECT_URI || `http://localhost:${port}/api/auth/github/callback`
      const target = new URL('https://github.com/login/oauth/authorize')
      target.searchParams.set('client_id', env.GITHUB_CLIENT_ID)
      target.searchParams.set('redirect_uri', callback)
      target.searchParams.set('scope', 'read:user')
      target.searchParams.set('state', state)
      return redirect(response, target.toString(), [oauthStateCookie(state)])
    }

    if (pathname === '/api/auth/github/callback') {
      const state = url.searchParams.get('state')
      const code = url.searchParams.get('code')
      const saved = readOAuthState(request)
      // The signed, short-lived cookie proves this browser started the flow.
      if (!state || !code || !saved || saved.state !== state) {
        return redirect(response, webUrl({ view: 'dashboard', auth_error: 'expired' }), [clearOAuthStateCookie()])
      }
      try {
        const user = await githubUser(await githubToken(code, env))
        const payload = { userId: `github:${user.id}`, login: user.login, exp: Date.now() + 7 * 24 * 60 * 60 * 1000 }
        // The signed session also travels in the URL fragment (never sent to any server)
        // so the website works even where third-party cookies are blocked.
        return redirect(response, `${webUrl({ view: 'dashboard' })}#session=${signSession(payload)}`, [sessionCookie(payload), clearOAuthStateCookie()])
      } catch (error) {
        console.error('OAuth callback failed:', error.message)
        return redirect(response, webUrl({ view: 'dashboard', auth_error: 'github' }), [clearOAuthStateCookie()])
      }
    }

    if (pathname !== '/api/workspace') throw new HttpError(404, 'Not found')

    const session = readSession(request)
    const user = session?.userId || (env.ALLOW_DEV_IDENTITY === 'true' ? request.headers['x-user-id'] : null)
    if (!user) {
      if (method === 'GET') return send(request, response, 200, { mode: 'local', workspace: { tracked: [], bookmarks: [], programs: ['GSoC 2026'] }, syncedAt: null })
      throw new HttpError(401, 'Sign in to sync a workspace; signed-out clients should use local storage')
    }
    const label = session?.login || user
    const reply = (workspace) => send(request, response, 200, { mode: 'synced', user: label, workspace, syncedAt: new Date().toISOString() })

    if (method === 'GET') return reply(await store.get(user))
    if (method === 'PUT') {
      // Browsers always send Origin on cross-site writes: refuse anything but our site or the extension.
      const origin = request.headers.origin
      if (origin && !allowedOrigin(origin)) throw new HttpError(403, 'Origin not allowed')
      const update = await readBody(request)
      try {
        return reply(await store.update(user, (workspace) => applyUpdate(workspace, update)))
      } catch (error) {
        // Validation errors are the caller's fault; anything else (disk) is ours.
        throw error instanceof ValidationError ? new HttpError(400, error.message) : error
      }
    }
    throw new HttpError(405, 'Method not allowed')
  }

  const server = http.createServer(async (request, response) => {
    try {
      if (request.method === 'OPTIONS') return send(request, response, 204)
      const pathname = new URL(request.url, 'http://x').pathname
      if (limited(request, pathname)) throw new HttpError(429, 'Too many requests. Wait a minute and try again.', { retryAfter: 60 })
      await route(request, response, new URL(request.url, `http://${request.headers.host || 'localhost'}`))
    } catch (error) {
      const status = error instanceof HttpError ? error.status : 500
      if (status >= 500) console.error('Request failed:', error)
      if (response.headersSent) return response.end()
      send(request, response, status, { error: status >= 500 ? 'Internal server error' : error.message }, error.retryAfter ? { 'Retry-After': String(error.retryAfter) } : {})
    }
  })
  server.requestTimeout = 30000
  server.headersTimeout = 15000
  return { server, port }
}

// Only start listening when run directly (`npm start`), not when imported by tests.
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { server, port } = createApp()
  server.listen(port, () => console.log(`Repo Lens API listening on http://localhost:${port}`))
  const stop = () => server.close(() => process.exit(0))
  process.on('SIGTERM', stop)
  process.on('SIGINT', stop)
}
