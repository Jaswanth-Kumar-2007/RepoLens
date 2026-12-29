import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { createApp } from '../server-auth.js'
import { signSession } from '../session.js'

const env = (dir) => ({ PORT: '0', SESSION_SECRET: 'x'.repeat(40), WEB_ORIGIN: 'http://localhost:5173', DATABASE_PATH: path.join(dir, 'db.json') })

async function start(t, overrides = {}) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'repolens-api-'))
  const vars = { ...env(dir), ...overrides }
  process.env.SESSION_SECRET = vars.SESSION_SECRET
  process.env.WEB_ORIGIN = vars.WEB_ORIGIN
  const { server } = createApp({ env: vars })
  await new Promise((resolve) => server.listen(0, resolve))
  t.after(async () => { server.close(); await fs.rm(dir, { recursive: true, force: true }) })
  const base = `http://localhost:${server.address().port}`
  const cookie = `repolens_session=${signSession({ userId: 'github:1', login: 'ada', exp: Date.now() + 60000 })}`
  return { base, cookie, dir, file: vars.DATABASE_PATH }
}
const put = (ctx, body, headers = {}) => fetch(`${ctx.base}/api/workspace`, { method: 'PUT', headers: { 'Content-Type': 'application/json', cookie: ctx.cookie, ...headers }, body: JSON.stringify(body) })

test('signed-out GET is local, signed-out PUT is rejected', async (t) => {
  const ctx = await start(t)
  const get = await (await fetch(`${ctx.base}/api/workspace`)).json()
  assert.equal(get.mode, 'local')
  assert.equal((await fetch(`${ctx.base}/api/workspace`, { method: 'PUT', body: '{}' })).status, 401)
})

test('x-user-id is ignored unless dev identity is enabled', async (t) => {
  const ctx = await start(t)
  const res = await fetch(`${ctx.base}/api/workspace`, { method: 'PUT', headers: { 'x-user-id': 'mallory' }, body: '{}' })
  assert.equal(res.status, 401)
})

test('forged or tampered session cookies are rejected', async (t) => {
  const ctx = await start(t)
  const me = await (await fetch(`${ctx.base}/api/auth/me`, { headers: { cookie: `${ctx.cookie}x` } })).json()
  assert.equal(me.authenticated, false)
})

test('upsert, bookmark, delete and sanitising', async (t) => {
  const ctx = await start(t)
  let res = await put(ctx, { action: 'upsert', item: { id: 'github:issue:a/b#1', title: 'T', url: 'javascript:alert(1)', stage: 'Bogus', evil: 1 } })
  let body = await res.json()
  assert.equal(res.status, 200)
  assert.equal(body.workspace.tracked[0].url, '')
  assert.equal(body.workspace.tracked[0].stage, 'Saved')
  assert.equal('evil' in body.workspace.tracked[0], false)
  body = await (await put(ctx, { bookmark: { id: 'bookmark:https://x.dev/', url: 'https://x.dev/', title: 'X' } })).json()
  assert.equal(body.workspace.bookmarks.length, 1)
  body = await (await put(ctx, { action: 'delete-bookmark', id: 'bookmark:https://x.dev/' })).json()
  assert.equal(body.workspace.bookmarks.length, 0)
  body = await (await put(ctx, { action: 'delete', id: 'github:issue:a/b#1' })).json()
  assert.equal(body.workspace.tracked.length, 0)
})

test('track and save-bookmark never overwrite the user\'s own edits', async (t) => {
  const ctx = await start(t)
  await put(ctx, { action: 'upsert', item: { id: 'github:issue:a/b#1', title: 'Old', stage: 'Done', notes: 'mine', tags: ['x'] } })
  let body = await (await put(ctx, { action: 'track', item: { id: 'github:issue:a/b#1', title: 'New title', stage: 'Saved', notes: '', tags: [] } })).json()
  assert.deepEqual([body.workspace.tracked[0].title, body.workspace.tracked[0].stage, body.workspace.tracked[0].notes], ['New title', 'Done', 'mine'])
  await put(ctx, { bookmark: { id: 'bookmark:https://x.dev/', url: 'https://x.dev/', title: 'X', description: 'why', tags: ['t'] } })
  body = await (await put(ctx, { action: 'save-bookmark', bookmark: { id: 'bookmark:https://x.dev/', url: 'https://x.dev/', title: 'X', description: '', tags: [] } })).json()
  assert.equal(body.workspace.bookmarks.length, 1)
  assert.equal(body.workspace.bookmarks[0].description, 'why')
})

test('invalid JSON, bad shapes and oversized bodies are client errors', async (t) => {
  const ctx = await start(t)
  assert.equal((await fetch(`${ctx.base}/api/workspace`, { method: 'PUT', headers: { cookie: ctx.cookie }, body: '{nope' })).status, 400)
  assert.equal((await put(ctx, { items: 'nope' })).status, 400)
  const big = await fetch(`${ctx.base}/api/workspace`, { method: 'PUT', headers: { cookie: ctx.cookie }, body: JSON.stringify({ pad: 'x'.repeat(1100000) }) }).catch(() => ({ status: 413 }))
  assert.equal(big.status, 413)
})

test('cross-site origins cannot write', async (t) => {
  const ctx = await start(t)
  assert.equal((await put(ctx, {}, { origin: 'https://evil.example' })).status, 403)
  assert.equal((await put(ctx, {}, { origin: 'http://localhost:5173' })).status, 200)
})

test('concurrent writes are not lost and the file stays valid JSON', async (t) => {
  const ctx = await start(t)
  await Promise.all(Array.from({ length: 25 }, (_, i) => put(ctx, { action: 'upsert', item: { id: `item-${i}`, title: `Item ${i}` } })))
  const data = JSON.parse(await fs.readFile(ctx.file, 'utf8'))
  assert.equal(data['github:1'].tracked.length, 25)
})

test('a corrupt database is an error, never silently replaced', async (t) => {
  const ctx = await start(t)
  await fs.writeFile(ctx.file, '{corrupt')
  const res = await put(ctx, { action: 'upsert', item: { id: 'a', title: 'a' } })
  assert.equal(res.status, 500)
  assert.equal(await fs.readFile(ctx.file, 'utf8'), '{corrupt')
})

test('logout requires POST; unknown routes 404', async (t) => {
  const ctx = await start(t)
  assert.equal((await fetch(`${ctx.base}/api/auth/logout`)).status, 405)
  assert.equal((await fetch(`${ctx.base}/api/auth/logout`, { method: 'POST' })).status, 200)
  assert.equal((await fetch(`${ctx.base}/api/nope`)).status, 404)
})

test('production refuses to start without a strong session secret', () => {
  assert.throws(() => createApp({ env: { WEB_ORIGIN: 'https://app.example', SESSION_SECRET: 'short' } }), /SESSION_SECRET/)
})

test('a bearer token works like the cookie (for browsers that block third-party cookies)', async (t) => {
  const ctx = await start(t)
  const token = ctx.cookie.split('=')[1]
  const me = await (await fetch(`${ctx.base}/api/auth/me`, { headers: { authorization: `Bearer ${token}` } })).json()
  assert.equal(me.authenticated, true)
  const res = await fetch(`${ctx.base}/api/workspace`, { method: 'PUT', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify({ action: 'upsert', item: { id: 'a', title: 'a' } }) })
  assert.equal(res.status, 200)
  assert.equal((await fetch(`${ctx.base}/api/auth/me`, { headers: { authorization: 'Bearer nonsense' } }).then((r) => r.json())).authenticated, false)
})

test('rate limits are per client behind a proxy, and reads never block sign-in', async (t) => {
  const ctx = await start(t, { NODE_ENV: 'production', WEB_ORIGIN: 'http://localhost:5173' })
  const as = (ip, path = '/api/auth/me') => fetch(`${ctx.base}${path}`, { headers: { 'x-forwarded-for': `10.0.0.1, ${ip}` } })
  for (let i = 0; i < 130; i++) await as('1.1.1.1', '/api/workspace')
  assert.equal((await as('2.2.2.2')).status, 200, 'another client is unaffected')
  const start1 = await fetch(`${ctx.base}/api/auth/github/start`, { redirect: 'manual', headers: { 'x-forwarded-for': '1.1.1.1' } })
  assert.notEqual(start1.status, 429, 'heavy reading does not exhaust the sign-in budget')
  assert.equal((await fetch(`${ctx.base}/api/health`)).status, 200)
})

test('an OAuth-state token cannot be used as a session', async (t) => {
  const ctx = await start(t)
  const state = signSession({ state: 'abc', exp: Date.now() + 60000 })
  const me = await (await fetch(`${ctx.base}/api/auth/me`, { headers: { authorization: `Bearer ${state}` } })).json()
  assert.equal(me.authenticated, false)
})
