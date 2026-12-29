// Integration test: the extension's workspace bridge (background.js) against the real API.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import fsp from 'node:fs/promises'
import vm from 'node:vm'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createApp } from '../server-auth.js'
import { signSession } from '../session.js'

const background = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '../../extension/background.js'), 'utf8')
const bridgeSource = background.slice(background.indexOf('// Repo Lens workspace bridge')).replace('const { apiBase: API_BASE } = RepoLensConfig;', 'const API_BASE = RepoLensConfig.apiBase;')

test('extension bridge: offline queue, upload on sign-in, and non-destructive re-track', async (t) => {
  const dir = await fsp.mkdtemp(path.join(os.tmpdir(), 'repolens-bridge-'))
  process.env.SESSION_SECRET = 'x'.repeat(40)
  process.env.WEB_ORIGIN = 'http://localhost:5173'
  const { server } = createApp({ env: { ...process.env, DATABASE_PATH: path.join(dir, 'db.json') } })
  await new Promise((resolve) => server.listen(0, resolve))
  t.after(async () => { server.close(); await fsp.rm(dir, { recursive: true, force: true }) })
  const base = `http://localhost:${server.address().port}/api`
  const cookie = `repolens_session=${signSession({ userId: 'github:9', login: 'grace', exp: Date.now() + 1e5 })}`

  let signedIn = false
  let listener
  const store = {}
  const sandbox = {
    RepoLensConfig: { apiBase: base }, AbortController, setTimeout, clearTimeout, console,
    fetch: (url, init = {}) => fetch(url, { ...init, headers: { ...(init.headers || {}), ...(signedIn ? { cookie } : {}) } }),
    chrome: {
      runtime: { id: 'ext', onMessage: { addListener: (fn) => { listener = fn } } },
      tabs: { create() {} },
      storage: { local: { get: async (key) => ({ [key]: store[key] }), set: async (values) => Object.assign(store, values), remove: async (key) => { delete store[key] } } },
    },
  }
  vm.runInContext(bridgeSource, vm.createContext(sandbox))
  const call = (msg) => new Promise((resolve) => { listener(msg, { id: 'ext' }, resolve) })
  const item = { id: 'github:issue:a/b#1', kind: 'issue', url: 'https://github.com/a/b/issues/1', title: 'T', repo: 'a/b', stage: 'Saved' }

  let result = await call({ type: 'workspace:track', item })
  assert.equal(result.mode, 'local')
  result = await call({ type: 'workspace:track', item: { ...item, title: 'Again' } })
  assert.equal(result.tracked.length, 1)
  await call({ type: 'workspace:bookmark', item: { id: 'bookmark:https://x.dev/', url: 'https://x.dev/', title: 'X' } })

  signedIn = true
  result = await call({ type: 'workspace:get' })
  assert.equal(result.mode, 'synced')
  assert.equal(result.tracked.length, 1)
  assert.equal(result.bookmarks.length, 1)
  assert.equal(store.repolensLocalWorkspace, undefined, 'local copy is cleared after upload')

  await fetch(`${base}/workspace`, { method: 'PUT', headers: { cookie, 'content-type': 'application/json' }, body: JSON.stringify({ action: 'upsert', item: { ...item, stage: 'Done' } }) })
  result = await call({ type: 'workspace:track', item })
  assert.equal(result.tracked[0].stage, 'Done', 're-tracking keeps the user\'s progress')

  assert.equal((await call({ type: 'workspace:delete-bookmark', id: 'bookmark:https://x.dev/' })).bookmarks.length, 0)
  assert.equal((await call({ type: 'workspace:delete', id: item.id })).tracked.length, 0)
  assert.ok((await call({ type: 'workspace:track', item: { title: 'no id' } })).error)
  assert.equal(listener({ type: 42 }, { id: 'ext' }, () => {}), false, 'non-string message types are ignored')
})
