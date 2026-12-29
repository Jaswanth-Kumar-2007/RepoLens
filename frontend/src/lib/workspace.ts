// Workspace model shared by the dashboard. The record shape follows
// shared/workspace-contract.md, which the extension and API also use.
export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8787/api').replace(/\/$/, '')

export const STAGES = ['Saved', 'Working on it', 'PR submitted', 'Done'] as const
export type Stage = (typeof STAGES)[number]
export type GithubState = 'Open' | 'Merged' | 'Closed' | 'Draft'

export type TrackedItem = {
  id: string
  kind: 'issue' | 'pr'
  title: string
  repo: string
  url: string
  stage: Stage
  githubState: GithubState
  notes: string
  tags: string[]
  updatedAt: string
}

export type Bookmark = {
  id: string
  title: string
  description: string
  url: string
  tags: string[]
  program: string | null
  savedAt: string
}

export type Workspace = { tracked: TrackedItem[]; bookmarks: Bookmark[]; programs: string[] }

const str = (value: unknown) => (typeof value === 'string' ? value : '')
const list = (value: unknown): string[] => (Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === 'string') : [])

// Only http(s) links are ever rendered as hrefs.
export function safeHref(value: string): string | null {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : null
  } catch {
    return null
  }
}

/** A GitHub issue or pull-request URL -> the contract's stable id and parts, or null. */
export function parseGithubWork(input: string): { id: string; kind: 'issue' | 'pr'; repo: string; number: number; url: string } | null {
  let url: URL
  try {
    url = new URL(input.trim())
  } catch {
    return null
  }
  if (url.protocol !== 'https:' || url.hostname !== 'github.com') return null
  const [owner, repo, section, number] = url.pathname.split('/').filter(Boolean)
  const kind = section === 'issues' ? 'issue' : section === 'pull' ? 'pr' : null
  if (!owner || !repo || !kind || !/^\d+$/.test(number || '')) return null
  return { id: `github:${kind}:${owner}/${repo}#${number}`, kind, repo: `${owner}/${repo}`, number: Number(number), url: `https://github.com/${owner}/${repo}/${section}/${number}` }
}

/** Bookmarks are idempotent by normalized URL (no fragment, no trailing slash noise). */
export function normalizePageUrl(input: string): string | null {
  const href = safeHref(/^[a-z][a-z0-9+.-]*:/i.test(input.trim()) ? input.trim() : `https://${input.trim()}`)
  if (!href) return null
  const url = new URL(href)
  url.hash = ''
  return url.toString()
}

const asStage = (value: unknown): Stage => (STAGES as readonly string[]).includes(value as string) ? (value as Stage) : 'Saved'
const asState = (value: unknown): GithubState => (['Open', 'Merged', 'Closed', 'Draft'].includes(value as string) ? (value as GithubState) : 'Open')

/** Accepts both the contract shape and the older dashboard shape. */
export function normalizeTracked(raw: Record<string, unknown>): TrackedItem {
  const id = String(raw.id ?? '')
  const parsed = parseGithubWork(str(raw.url))
  const kind = raw.kind === 'pr' || raw.type === 'Pull request' ? 'pr' : raw.kind === 'issue' || raw.type === 'Issue' ? 'issue' : parsed?.kind || 'issue'
  const repo = str(raw.repo) || parsed?.repo || ''
  return {
    id,
    kind,
    title: str(raw.title) || repo || id,
    repo,
    url: str(raw.url),
    stage: asStage(raw.stage),
    githubState: asState(raw.githubState ?? raw.github),
    notes: str(raw.notes),
    tags: list(raw.tags ?? raw.labels),
    updatedAt: str(raw.updatedAt) || str(raw.updated),
  }
}

export function normalizeBookmark(raw: Record<string, unknown>): Bookmark {
  const url = str(raw.url)
  return {
    id: String(raw.id ?? `bookmark:${url}`),
    title: str(raw.title) || url,
    description: str(raw.description),
    url,
    tags: list(raw.tags),
    program: str(raw.program) || null,
    savedAt: str(raw.savedAt) || str(raw.date),
  }
}

export function normalizeWorkspace(raw: unknown): Workspace {
  const value = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const records = (field: unknown) => (Array.isArray(field) ? field.filter((entry): entry is Record<string, unknown> => !!entry && typeof entry === 'object') : [])
  return {
    tracked: records(value.tracked).map(normalizeTracked).filter((item) => item.id),
    bookmarks: records(value.bookmarks).map(normalizeBookmark).filter((item) => item.id),
    programs: list(value.programs),
  }
}

export class ApiUnavailable extends Error {
  status: number
  constructor(message: string, status = 0) { super(message); this.status = status }
}

// The API puts the signed session in the URL fragment after GitHub sign-in. It is
// kept here and sent as a Bearer token, because browsers that block third-party
// cookies (the site and API are on different domains) drop the session cookie.
const TOKEN_KEY = 'repolens-session'
export function captureSessionFromUrl() {
  const match = /[#&]session=([^&]+)/.exec(window.location.hash)
  if (!match) return
  try { localStorage.setItem(TOKEN_KEY, decodeURIComponent(match[1])) } catch { /* storage blocked: the cookie may still work */ }
  window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`)
}
const token = () => { try { return localStorage.getItem(TOKEN_KEY) } catch { return null } }
const clearToken = () => { try { localStorage.removeItem(TOKEN_KEY) } catch { /* nothing to clear */ } }
const authHeaders = (): Record<string, string> => { const value = token(); return value ? { Authorization: `Bearer ${value}` } : {} }

export type Session = { mode: 'synced'; user: string; workspace: Workspace } | { mode: 'local' }

/** Loads the signed-in workspace. Throws ApiUnavailable when the API cannot be reached. */
export async function loadSession(): Promise<Session> {
  let response: Response
  try {
    response = await fetch(`${API_URL}/workspace`, { credentials: 'include', headers: authHeaders() })
  } catch {
    throw new ApiUnavailable('Network error')
  }
  if (!response.ok) throw new ApiUnavailable(`API responded ${response.status}`, response.status)
  const value = await response.json().catch(() => null)
  if (value?.mode === 'synced') return { mode: 'synced', user: String(value.user || 'GitHub user'), workspace: normalizeWorkspace(value.workspace) }
  if (token()) clearToken() // expired or invalid: stop sending it
  return { mode: 'local' }
}

/** Sends one record-level change; resolves with the server's authoritative workspace. */
export async function writeWorkspace(update: Record<string, unknown>): Promise<Workspace> {
  const response = await fetch(`${API_URL}/workspace`, { method: 'PUT', credentials: 'include', headers: { 'Content-Type': 'application/json', ...authHeaders() }, body: JSON.stringify(update) })
  if (response.status === 401) { clearToken(); throw new Error('Your session expired. Sign in again.') }
  if (!response.ok) throw new Error((await response.json().catch(() => null))?.error || `Save failed (${response.status})`)
  return normalizeWorkspace((await response.json()).workspace)
}

export async function signOut(): Promise<void> {
  await fetch(`${API_URL}/auth/logout`, { method: 'POST', credentials: 'include', headers: authHeaders() }).catch(() => undefined)
  clearToken()
}

export const signInUrl = () => `${API_URL}/auth/github/start`
