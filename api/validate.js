// Input validation for workspace writes. Everything a client sends is
// whitelisted and length-limited before it is stored, because the website and
// extension later render these values (titles, URLs) back to the user.

export class ValidationError extends Error {}
const fail = (message) => { throw new ValidationError(message) }

export const STAGES = ['Saved', 'Working on it', 'PR submitted', 'Done']
export const LIMITS = { items: 2000, programs: 50, tags: 30 }

const text = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '')
const tagList = (value) =>
  Array.isArray(value) ? [...new Set(value.filter((tag) => typeof tag === 'string').map((tag) => tag.trim().slice(0, 40)).filter(Boolean))].slice(0, LIMITS.tags) : []

// Only http(s) URLs are kept, so a stored "javascript:" link can never be rendered.
export function safeUrl(value) {
  if (typeof value !== 'string') return ''
  try {
    const url = new URL(value.trim())
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString().slice(0, 2000) : ''
  } catch {
    return ''
  }
}

function recordId(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  return text(value, 500)
}

// Tracked work. Accepts the shared contract fields and the older dashboard
// fields (type/labels/github/updated/pr) so existing stored data still loads.
export function sanitizeTracked(raw) {
  if (!raw || typeof raw !== 'object') return null
  const id = recordId(raw.id)
  if (!id) return null
  const item = { id, title: text(raw.title, 300), repo: text(raw.repo, 200), url: safeUrl(raw.url) }
  if (['issue', 'pr'].includes(raw.kind)) item.kind = raw.kind
  if (['Issue', 'Pull request'].includes(raw.type)) item.type = raw.type
  item.stage = STAGES.includes(raw.stage) ? raw.stage : 'Saved'
  const state = text(raw.githubState || raw.github, 20)
  if (state) item.githubState = state
  for (const key of ['githubRefreshedAt', 'githubError', 'updatedAt', 'updated', 'linkedPr', 'pr']) {
    const value = text(raw[key], 300)
    if (value) item[key] = value
  }
  item.notes = text(raw.notes, 5000)
  item.tags = tagList(raw.tags ?? raw.labels)
  item.programIds = tagList(raw.programIds)
  return item
}

export function sanitizeBookmark(raw) {
  if (!raw || typeof raw !== 'object') return null
  const id = recordId(raw.id)
  if (!id) return null
  const item = { id, title: text(raw.title, 300), description: text(raw.description, 2000), url: safeUrl(raw.url), tags: tagList(raw.tags) }
  const program = text(raw.program, 100)
  item.program = program || null
  for (const key of ['savedAt', 'date']) {
    const value = text(raw[key], 100)
    if (value) item[key] = value
  }
  return item
}

function sanitizeList(list, clean) {
  if (!Array.isArray(list)) fail('Expected a list')
  if (list.length > LIMITS.items) fail('Too many records')
  const byId = new Map()
  for (const raw of list) {
    const item = clean(raw)
    if (item) byId.set(item.id, item)
  }
  return [...byId.values()]
}

const upsert = (list, item) => {
  const index = list.findIndex((existing) => existing.id === item.id)
  if (index === -1) list.push(item)
  else list[index] = { ...list[index], ...item }
  if (list.length > LIMITS.items) fail('Too many records')
}

// Applies one PUT body to a workspace. Throws on invalid input (-> HTTP 400).
export function applyUpdate(workspace, update) {
  if (!update || typeof update !== 'object' || Array.isArray(update)) fail('Expected a JSON object')
  // Older records were stored with numeric ids; compare everything as strings.
  for (const list of [workspace.tracked, workspace.bookmarks]) for (const entry of list) entry.id = String(entry.id)
  if (update.items !== undefined) workspace.tracked = sanitizeList(update.items, sanitizeTracked)
  if (update.bookmarks !== undefined) workspace.bookmarks = sanitizeList(update.bookmarks, sanitizeBookmark)
  if (update.programs !== undefined) {
    if (!Array.isArray(update.programs)) fail('programs must be a list')
    workspace.programs = update.programs.map((name) => text(name, 100)).filter(Boolean).slice(0, LIMITS.programs)
  }
  if (update.action === 'upsert') {
    const item = sanitizeTracked(update.item)
    if (!item) fail('A tracked item needs an id')
    upsert(workspace.tracked, item)
  }
  // "track": what the extension sends. It must never reset the user's own
  // progress, so an existing record only has its GitHub facts refreshed.
  if (update.action === 'track') {
    const item = sanitizeTracked(update.item)
    if (!item) fail('A tracked item needs an id')
    const existing = workspace.tracked.find((entry) => entry.id === item.id)
    if (!existing) upsert(workspace.tracked, item)
    else for (const key of ['title', 'repo', 'url', 'kind', 'githubState', 'githubRefreshedAt', 'githubError']) if (item[key]) existing[key] = item[key]
  }
  // "save-bookmark": idempotent by id; a repeat save keeps the user's edits.
  if (update.action === 'save-bookmark') {
    const item = sanitizeBookmark(update.bookmark)
    if (!item) fail('A bookmark needs an id')
    if (!workspace.bookmarks.some((entry) => entry.id === item.id)) upsert(workspace.bookmarks, item)
  }
  if (update.bookmark !== undefined && update.action !== 'save-bookmark') {
    const item = sanitizeBookmark(update.bookmark)
    if (!item) fail('A bookmark needs an id')
    upsert(workspace.bookmarks, item)
  }
  if (update.action === 'delete') workspace.tracked = workspace.tracked.filter((item) => item.id !== recordId(update.id))
  if (update.action === 'delete-bookmark') workspace.bookmarks = workspace.bookmarks.filter((item) => item.id !== recordId(update.id))
}
