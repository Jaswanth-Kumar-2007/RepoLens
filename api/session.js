import crypto from 'node:crypto'

const DEV_SECRET = 'repolens-local-development-secret'
const b64 = (value) => Buffer.from(value).toString('base64url')

// Production must never fall back to the public development secret: anyone
// could then forge a session cookie for any user.
export function resolveSecret(env = process.env) {
  if (env.SESSION_SECRET && env.SESSION_SECRET.length >= 32) return env.SESSION_SECRET
  const production = env.NODE_ENV === 'production' || (env.WEB_ORIGIN || '').startsWith('https://')
  if (production) throw new Error('SESSION_SECRET must be set to a random value of at least 32 characters in production')
  return env.SESSION_SECRET || DEV_SECRET
}

const secret = () => resolveSecret()
const sign = (body) => b64(crypto.createHmac('sha256', secret()).update(body).digest())
const crossSite = () => (process.env.WEB_ORIGIN || '').startsWith('https://')

export function signSession(payload) {
  const body = b64(JSON.stringify(payload))
  return `${body}.${sign(body)}`
}

function readCookie(request, name) {
  for (const part of (request.headers.cookie || '').split(';')) {
    const index = part.indexOf('=')
    if (index > 0 && part.slice(0, index).trim() === name) return part.slice(index + 1).trim()
  }
  return null
}

function readSigned(request, name) {
  return verifyToken(readCookie(request, name))
}

function verifyToken(token) {
  if (!token) return null
  const [body, signature, extra] = token.split('.')
  if (!body || !signature || extra !== undefined) return null
  const expected = Buffer.from(sign(body))
  const actual = Buffer.from(signature)
  if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) return null
  try {
    const value = JSON.parse(Buffer.from(body, 'base64url').toString())
    return value && value.exp > Date.now() ? value : null
  } catch {
    return null
  }
}

// Browsers that block third-party cookies (the website and API are different
// sites) cannot keep the cookie, so the website may send the same signed session
// as `Authorization: Bearer <token>`. The extension keeps using the cookie.
function bearerToken(request) {
  const header = request.headers.authorization || ''
  return header.startsWith('Bearer ') ? header.slice(7).trim() : null
}
// A valid signature is not enough: the OAuth-state token is signed too, so only a
// payload that names a user counts as a session.
const asSession = (value) => (value && typeof value.userId === 'string' ? value : null)
export const readSession = (request) => asSession(readSigned(request, 'repolens_session')) || asSession(verifyToken(bearerToken(request)))
export const readOAuthState = (request) => readSigned(request, 'repolens_oauth_state')

// The website (Vercel) and API (Render) are different sites in production, so
// the session cookie must be SameSite=None; Secure there.
const sessionAttributes = () => `HttpOnly; SameSite=${crossSite() ? 'None' : 'Lax'};${crossSite() ? ' Secure;' : ''} Path=/`

export const sessionCookie = (payload) => `repolens_session=${signSession(payload)}; ${sessionAttributes()}; Max-Age=604800`
export const clearSessionCookie = () => `repolens_session=; ${sessionAttributes()}; Max-Age=0`
export const oauthStateCookie = (state) =>
  `repolens_oauth_state=${signSession({ state, exp: Date.now() + 10 * 60 * 1000 })}; HttpOnly; SameSite=Lax;${crossSite() ? ' Secure;' : ''} Path=/api/auth; Max-Age=600`
export const clearOAuthStateCookie = () => `repolens_oauth_state=; HttpOnly; SameSite=Lax;${crossSite() ? ' Secure;' : ''} Path=/api/auth; Max-Age=0`
