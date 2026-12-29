import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import './repolens.css'
import './landing-foundation.css'
import './landing-3d.css'
import './programs.css'
import './app.css'
import './theme.css'
import LensScene from './components/LensScene'
import { useTilt } from './lib/useTilt'
import Icon from './components/Icon'
import Landing from './components/Landing'
import { AddDialog, ProgramDialog } from './components/Dialogs'
import type { AddKind } from './components/Dialogs'
import { BookmarksView, Overview, ProgramsView, WorkView } from './components/Views'
import type { View } from './components/Views'
import { PROGRAMS, clearLocalWorkspaceData, loadChecklists, loadCustomPrograms, saveChecklists, saveCustomPrograms } from './data/programs'
import type { Program } from './data/programs'
import { ApiUnavailable, captureSessionFromUrl, loadSession, normalizePageUrl, parseGithubWork, signInUrl, signOut, writeWorkspace } from './lib/workspace'
import type { Stage, Workspace } from './lib/workspace'

captureSessionFromUrl() // store the session handed back by GitHub sign-in before anything reads it

type Status = 'loading' | 'unavailable' | 'signed-out' | 'synced'
const EMPTY: Workspace = { tracked: [], bookmarks: [], programs: [] }
const NAV = [['overview', 'grid', 'Overview'], ['work', 'briefcase', 'Tracked work'], ['bookmarks', 'bookmark', 'Bookmarks'], ['programs', 'layers', 'Programs']] as const
const TITLES: Record<View, string> = { overview: 'Overview', work: 'Tracked work', bookmarks: 'Bookmarks', programs: 'Programs' }
const AUTH_ERRORS: Record<string, string> = {
  expired: 'Your sign-in link expired. Please sign in with GitHub again.',
  github: 'GitHub sign-in failed. Please try again in a moment.',
}

// ?auth_error=… comes back from the API after a failed OAuth round trip.
function consumeAuthError(): string {
  const params = new URLSearchParams(window.location.search)
  const code = params.get('auth_error')
  if (code) {
    params.delete('auth_error')
    const query = params.toString()
    window.history.replaceState(null, '', `${window.location.pathname}${query ? `?${query}` : ''}`)
  }
  return code ? AUTH_ERRORS[code] || 'Sign-in failed. Please try again.' : ''
}

export default function RepoLensApp() {
  const [authNotice] = useState(consumeAuthError)
  const [landing, setLanding] = useState(() => new URLSearchParams(window.location.search).get('view') !== 'dashboard' && !authNotice)
  const [status, setStatus] = useState<Status>('loading')
  const [rateLimited, setRateLimited] = useState(false)
  const [user, setUser] = useState('')
  const [workspace, setWorkspace] = useState<Workspace>(EMPTY)
  const [view, setView] = useState<View>(() => (['overview', 'work', 'bookmarks', 'programs'] as const).find((name) => name === window.location.hash.slice(1)) || 'overview')
  const [dialog, setDialog] = useState<AddKind | 'program' | null>(null)
  const [notice, setNotice] = useState('')
  const [mobileNav, setMobileNav] = useState(false)
  const [customPrograms, setCustomPrograms] = useState<Program[]>(loadCustomPrograms)
  const [checklists, setChecklists] = useState(loadChecklists)
  useTilt()
  const noticeTimer = useRef<number | undefined>(undefined)

  const flash = useCallback((message: string) => {
    setNotice(message)
    window.clearTimeout(noticeTimer.current)
    noticeTimer.current = window.setTimeout(() => setNotice(''), 3200)
  }, [])

  const refresh = useCallback(async () => {
    try {
      const session = await loadSession()
      setRateLimited(false)
      if (session.mode === 'synced') { setUser(session.user); setWorkspace(session.workspace); setStatus('synced') } else setStatus('signed-out')
    } catch (error) {
      setRateLimited(error instanceof ApiUnavailable && error.status === 429)
      // Keep showing what we have when only a background refresh fails.
      setStatus((current) => (current === 'synced' && error instanceof ApiUnavailable ? current : 'unavailable'))
    }
  }, [])

  // Check the session as soon as the site opens (so the home page knows you are
  // signed in) and again when the tab regains focus, so items saved from the
  // extension appear without a manual reload.
  useEffect(() => {
    void refresh()
    const onVisible = () => { if (document.visibilityState === 'visible') void refresh() }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [refresh])

  const programs = useMemo(() => [...PROGRAMS, ...customPrograms], [customPrograms])
  const selectedName = workspace.programs[0] || PROGRAMS[0].name
  const program = programs.find((item) => item.name === selectedName) || PROGRAMS[0]

  // Optimistic write: show the change now, take the server's answer when it
  // arrives, and re-sync from the server if the write fails.
  async function commit(optimistic: (current: Workspace) => Workspace, update: Record<string, unknown>, success?: string) {
    setWorkspace(optimistic)
    try {
      setWorkspace(await writeWorkspace(update))
      if (success) flash(success)
    } catch (error) {
      flash(error instanceof Error ? error.message : 'Could not save your change')
      void refresh()
    }
  }

  const stamp = () => new Date().toISOString()
  const setStage = (id: string, stage: Stage) => {
    const item = workspace.tracked.find((entry) => entry.id === id)
    if (!item) return
    const next = { ...item, stage, updatedAt: stamp() }
    void commit((current) => ({ ...current, tracked: current.tracked.map((entry) => (entry.id === id ? next : entry)) }), { action: 'upsert', item: next }, `Moved to “${stage}”`)
  }
  const removeWork = (id: string) => void commit((current) => ({ ...current, tracked: current.tracked.filter((entry) => entry.id !== id) }), { action: 'delete', id }, 'Removed from tracked work')
  const removeBookmark = (id: string) => void commit((current) => ({ ...current, bookmarks: current.bookmarks.filter((entry) => entry.id !== id) }), { action: 'delete-bookmark', id }, 'Bookmark removed')

  function submitAdd(kind: AddKind, values: Record<string, string>): string | null {
    const tags = values.tags.split(',').map((tag) => tag.trim()).filter(Boolean)
    if (kind === 'work') {
      const parsed = parseGithubWork(values.url)
      if (!parsed) return 'Enter a GitHub issue or pull request URL, like https://github.com/org/repo/issues/123.'
      const existing = workspace.tracked.find((entry) => entry.id === parsed.id)
      const item = { id: parsed.id, kind: parsed.kind, title: values.title || existing?.title || `${parsed.repo}#${parsed.number}`, repo: parsed.repo, url: parsed.url, stage: existing?.stage || 'Saved', githubState: existing?.githubState || 'Open', notes: values.notes || existing?.notes || '', tags: tags.length ? tags : existing?.tags || [], updatedAt: stamp() } as const
      void commit((current) => ({ ...current, tracked: [item, ...current.tracked.filter((entry) => entry.id !== item.id)] }), { action: 'upsert', item }, existing ? 'Already tracked — details updated' : 'Added to your workspace')
    } else {
      const url = normalizePageUrl(values.url)
      if (!url) return 'Enter a valid web address (http or https).'
      const id = `bookmark:${url}`
      const existing = workspace.bookmarks.find((entry) => entry.id === id)
      const item = { id, url, title: values.title || existing?.title || url, description: values.description || existing?.description || '', tags: tags.length ? tags : existing?.tags || [], program: existing?.program || program.name, savedAt: stamp() }
      void commit((current) => ({ ...current, bookmarks: [item, ...current.bookmarks.filter((entry) => entry.id !== id)] }), { bookmark: item }, existing ? 'Bookmark updated' : 'Bookmark saved')
    }
    setDialog(null)
    return null
  }

  function selectProgram(name: string) {
    void commit((current) => ({ ...current, programs: [name] }), { programs: [name] }, `${name} guidance selected`)
  }
  function createProgram(values: { name: string; source: string; tasks: string[] }) {
    const created: Program = { name: values.name, short: values.name.slice(0, 2).toUpperCase(), color: 'blue', source: values.source || null, description: 'A user-defined contribution path.', tasks: values.tasks.length ? values.tasks : ['Add a first checklist item', 'Save a relevant project', 'Keep progress notes'], custom: true }
    const next = [...customPrograms, created]
    setCustomPrograms(next)
    saveCustomPrograms(next)
    setDialog(null)
    selectProgram(created.name)
  }
  function toggleTask(index: number) {
    const done = new Set(checklists[program.name] || [])
    if (done.has(index)) done.delete(index); else done.add(index)
    const next = { ...checklists, [program.name]: [...done].sort() }
    setChecklists(next)
    saveChecklists(next)
  }

  async function logout() {
    await signOut()
    clearLocalWorkspaceData()
    setCustomPrograms([])
    setChecklists({})
    setWorkspace(EMPTY)
    setUser('')
    setStatus('signed-out')
    setLanding(true)
    window.history.replaceState(null, '', window.location.pathname)
  }
  const login = () => window.location.assign(signInUrl())
  const enter = () => { window.history.replaceState(null, '', '?view=dashboard'); setLanding(false) }

  if (landing) return <Landing onEnter={enter} onLogin={login} notice={authNotice} signedInAs={status === 'synced' ? user : ''} />
  if (status === 'loading') return <div className="auth-loading" role="status">Loading your workspace…</div>
  if (status === 'unavailable') return <ApiDown rateLimited={rateLimited} onRetry={() => { setStatus('loading'); void refresh() }} onBack={() => setLanding(true)} />
  if (status === 'signed-out') return <LoginRequired onLogin={login} onBack={() => setLanding(true)} notice={authNotice} />

  const initials = user.slice(0, 2).toUpperCase() || 'GH'
  return (
    <div className="app-shell">
      <aside className={mobileNav ? 'sidebar open' : 'sidebar'}>
        <div className="brand"><span className="brand-mark"><span /></span><span>repo<span>lens</span></span></div>
        <div className="workspace-label">YOUR WORKSPACE</div>
        <nav aria-label="Workspace">
          {NAV.map(([key, icon, label]) => (
            <button className={`nav-item ${view === key ? 'active' : ''}`} aria-current={view === key ? 'page' : undefined} onClick={() => { setView(key); setMobileNav(false); window.history.replaceState(null, '', `#${key}`) }} key={key}>
              <Icon name={icon} />{label}{key === 'work' && <b>{workspace.tracked.length}</b>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sync-card"><span className="status-dot" /> Synced as {user}</div>
          <div className="profile">
            <span className="avatar">{initials}</span>
            <span><strong>{user}</strong><small>Private synced workspace</small></span>
            <button className="session-action" onClick={() => void logout()}>Sign out</button>
          </div>
        </div>
      </aside>
      {mobileNav && <button className="sidebar-scrim" aria-label="Close navigation" onClick={() => setMobileNav(false)} />}
      <main className="main">
        <header className="topbar">
          <button className="mobile-menu" aria-label="Toggle workspace navigation" aria-expanded={mobileNav} onClick={() => setMobileNav((open) => !open)}><Icon name="menu" /></button>
          <div className="breadcrumbs">Workspace <span>/</span> {TITLES[view]}</div>
          <div className="top-actions">
            <button className="session-action" onClick={() => setLanding(true)}>Home</button>
            <span className="avatar small" title={user}>{initials}</span>
          </div>
        </header>
        <div className="content">
          {view === 'overview' && <Overview user={user} work={workspace.tracked} bookmarks={workspace.bookmarks} program={program} checked={checklists[program.name] || []} onToggleTask={toggleTask} onNavigate={setView} onStage={setStage} />}
          {view === 'work' && <WorkView work={workspace.tracked} onStage={setStage} onDelete={removeWork} onAdd={() => setDialog('work')} />}
          {view === 'bookmarks' && <BookmarksView bookmarks={workspace.bookmarks} onDelete={removeBookmark} onAdd={() => setDialog('bookmark')} />}
          {view === 'programs' && <ProgramsView items={programs} selected={program.name} onSelect={selectProgram} onCreate={() => setDialog('program')} />}
        </div>
      </main>
      {(dialog === 'work' || dialog === 'bookmark') && <AddDialog kind={dialog} onClose={() => setDialog(null)} onSubmit={(values) => submitAdd(dialog, values)} />}
      {dialog === 'program' && <ProgramDialog existing={programs.map((item) => item.name)} onClose={() => setDialog(null)} onSubmit={createProgram} />}
      {notice && <div className="toast" role="status"><span className="toast-check"><Icon name="check" /></span>{notice}</div>}
    </div>
  )
}

function LoginRequired({ onLogin, onBack, notice }: { onLogin: () => void; onBack: () => void; notice?: string }) {
  return (
    <div className="auth-gate">
      <LensScene />
      <div className="auth-gate-card">
        <span className="brand-mark"><span /></span>
        <span className="eyebrow">PRIVATE WORKSPACE</span>
        <h1>Sign in to continue.</h1>
        <p>Your tracked work, bookmarks, notes, and program progress belong to your GitHub account. Public repository insights remain available without signing in.</p>
        {notice && <p className="form-error" role="alert">{notice}</p>}
        <button className="primary" onClick={onLogin}><Icon name="github" /> Sign in with GitHub</button>
        <button className="text-button center" onClick={onBack}>Back to home</button>
        <small>Repo Lens never changes GitHub content.</small>
      </div>
    </div>
  )
}

function ApiDown({ onRetry, onBack, rateLimited }: { onRetry: () => void; onBack: () => void; rateLimited: boolean }) {
  return (
    <div className="auth-gate">
      <LensScene />
      <div className="auth-gate-card">
        <span className="brand-mark"><span /></span>
        <span className="eyebrow">{rateLimited ? 'SLOW DOWN' : 'CONNECTION PROBLEM'}</span>
        <h1>{rateLimited ? 'Too many requests.' : "We can't reach Repo Lens."}</h1>
        <p>{rateLimited ? 'The workspace service is asking for a short pause. Wait about a minute, then try again. Your saved data is safe.' : "The workspace service didn't respond. It may be waking up (free hosting sleeps when idle) or you may be offline. Your saved data is safe."}</p>
        <button className="primary" onClick={onRetry}>Try again</button>
        <button className="text-button center" onClick={onBack}>Back to home</button>
      </div>
    </div>
  )
}
