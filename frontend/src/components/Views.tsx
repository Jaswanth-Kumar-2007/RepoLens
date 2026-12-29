import { useMemo, useState } from 'react'
import Icon from './Icon'
import type { Program } from '../data/programs'
import { STAGES, safeHref } from '../lib/workspace'
import { relativeTime } from '../lib/time'
import type { Bookmark, Stage, TrackedItem } from '../lib/workspace'

export type View = 'overview' | 'work' | 'bookmarks' | 'programs'

const matches = (query: string, ...fields: string[]) => fields.join(' ').toLowerCase().includes(query.trim().toLowerCase())

export function PageHeading({ eyebrow, title, description, action, onAction }: { eyebrow: string; title: string; description: string; action: string; onAction: () => void }) {
  return (
    <div className="page-heading">
      <div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div>
      <button className="primary" onClick={onAction}><Icon name="plus" /> {action}</button>
    </div>
  )
}

function Toolbar({ query, setQuery, children }: { query: string; setQuery: (value: string) => void; children?: React.ReactNode }) {
  return (
    <div className="toolbar">
      <label className="search"><Icon name="search" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search your workspace…" aria-label="Search your workspace" /></label>
      {children}
    </div>
  )
}

function Empty({ title, hint }: { title: string; hint: string }) {
  return <div className="empty-state"><strong>{title}</strong><span>{hint}</span></div>
}

export function WorkRow({ item, onStage, onDelete }: { item: TrackedItem; onStage: (id: string, stage: Stage) => void; onDelete?: (id: string) => void }) {
  const href = safeHref(item.url)
  return (
    <article className="work-row">
      <div className="repo-icon"><Icon name={item.kind === 'issue' ? 'github' : 'arrow'} /></div>
      <div className="work-main">
        <div className="work-title">
          <h3>{href ? <a href={href} target="_blank" rel="noreferrer">{item.title}</a> : item.title}</h3>
          <span className={`github-state ${item.githubState.toLowerCase()}`}><i /> {item.githubState}</span>
        </div>
        <p className="repo-name">{item.repo || 'Untracked repository'} <span>|</span> {item.kind === 'issue' ? 'Issue' : 'Pull request'}</p>
        {item.tags.length > 0 && <div className="tags">{item.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>}
        {item.notes && <p className="work-notes">{item.notes}</p>}
      </div>
      <div className="work-meta">
        <small>Personal progress</small>
        <select className={`stage stage-${item.stage.replaceAll(' ', '-').toLowerCase()}`} value={item.stage} aria-label={`Progress for ${item.title}`} onChange={(event) => onStage(item.id, event.target.value as Stage)}>
          {STAGES.map((stage) => <option key={stage}>{stage}</option>)}
        </select>
        <small>{relativeTime(item.updatedAt)}</small>
      </div>
      {onDelete && <button className="row-delete" aria-label={`Stop tracking ${item.title}`} title="Stop tracking" onClick={() => onDelete(item.id)}><Icon name="trash" /></button>}
    </article>
  )
}

export function WorkView({ work, onStage, onDelete, onAdd }: { work: TrackedItem[]; onStage: (id: string, stage: Stage) => void; onDelete: (id: string) => void; onAdd: () => void }) {
  const [query, setQuery] = useState('')
  const [stage, setStage] = useState<'All' | Stage>('All')
  const shown = useMemo(() => work.filter((item) => (stage === 'All' || item.stage === stage) && matches(query, item.title, item.repo, item.tags.join(' '), item.notes)), [work, query, stage])
  return (
    <section>
      <PageHeading eyebrow="YOUR WORKSPACE" title="Tracked work" description="Keep a clear line from the first issue you save to the PR you ship." action="Track an issue or PR" onAction={onAdd} />
      <Toolbar query={query} setQuery={setQuery}>
        <select className="filter-select" value={stage} onChange={(event) => setStage(event.target.value as 'All' | Stage)} aria-label="Filter by progress">
          <option value="All">All progress</option>
          {STAGES.map((item) => <option key={item}>{item}</option>)}
        </select>
      </Toolbar>
      <div className="work-list">
        {shown.map((item) => <WorkRow key={item.id} item={item} onStage={onStage} onDelete={onDelete} />)}
        {shown.length === 0 && (work.length === 0
          ? <Empty title="Nothing tracked yet" hint="Paste a GitHub issue or PR URL, or use “Track issue” from the Repo Lens extension on GitHub." />
          : <Empty title="No matches" hint="Try a different search or progress filter." />)}
      </div>
    </section>
  )
}

export function BookmarksView({ bookmarks, onDelete, onAdd }: { bookmarks: Bookmark[]; onDelete: (id: string) => void; onAdd: () => void }) {
  const [query, setQuery] = useState('')
  const shown = useMemo(() => bookmarks.filter((item) => matches(query, item.title, item.description, item.url, item.tags.join(' '))), [bookmarks, query])
  return (
    <section>
      <PageHeading eyebrow="YOUR LIBRARY" title="Bookmarks" description="Save the pages worth coming back to, with enough context to make them useful." action="Save a page" onAction={onAdd} />
      <Toolbar query={query} setQuery={setQuery} />
      <div className="bookmark-grid">
        {shown.map((item) => {
          const href = safeHref(item.url)
          return (
            <article className="bookmark-card" key={item.id}>
              <div className="bookmark-top">
                <span className="site-icon" aria-hidden="true">{(item.title[0] || '•').toUpperCase()}</span>
                <button className="row-delete" aria-label={`Remove bookmark ${item.title}`} title="Remove bookmark" onClick={() => onDelete(item.id)}><Icon name="trash" /></button>
              </div>
              <h3>{item.title}</h3>
              {item.description && <p>{item.description}</p>}
              {href && <a href={href} target="_blank" rel="noreferrer">{href.replace(/^https?:\/\//, '')} <Icon name="external" /></a>}
              <div className="bookmark-foot"><span>{item.program || 'No program'}</span><small>{relativeTime(item.savedAt)}</small></div>
            </article>
          )
        })}
      </div>
      {shown.length === 0 && (bookmarks.length === 0
        ? <Empty title="No saved pages yet" hint="Save program pages, ideas lists, and guides, or use “Save page” from the extension." />
        : <Empty title="No matches" hint="Try a different search." />)}
    </section>
  )
}

export function Overview({ user, work, bookmarks, program, checked, onToggleTask, onNavigate, onStage }: {
  user: string; work: TrackedItem[]; bookmarks: Bookmark[]; program: Program; checked: number[]
  onToggleTask: (index: number) => void; onNavigate: (view: View) => void; onStage: (id: string, stage: Stage) => void
}) {
  const shipped = work.filter((item) => item.stage === 'Done').length
  const active = work.filter((item) => item.stage === 'Working on it' || item.stage === 'PR submitted').length
  const progress = program.tasks.length ? Math.round((checked.length / program.tasks.length) * 100) : 0
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const recent = [...work].sort((a, b) => Date.parse(b.updatedAt || '') - Date.parse(a.updatedAt || '') || 0).slice(0, 3)
  return (
    <>
      <div className="welcome">
        <div>
          <span className="eyebrow">{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).toUpperCase()}</span>
          <h1>{greeting}, {user}<span className="wave" aria-hidden="true">✦</span></h1>
          <p>Here's a focused look at your open-source journey.</p>
        </div>
        <span className="ghost"><span className="status-dot" /> Synced to your GitHub account</span>
      </div>
      <div className="stats">
        <Stat icon="briefcase" cls="violet-bg" value={work.length} label="Tracked items" note={`${active} in progress`} />
        <Stat icon="bookmark" cls="orange-bg" value={bookmarks.length} label="Saved pages" note={bookmarks.length ? 'In your library' : 'None yet'} />
        <Stat icon="check" cls="green-bg" value={shipped} label="Contributions shipped" note={shipped ? 'Nice work' : 'Keep going'} muted={!shipped} />
      </div>
      <div className="overview-grid">
        <section className="panel">
          <div className="panel-heading">
            <div><span className="eyebrow">RECENTLY UPDATED</span><h2>Tracked work</h2></div>
            <button className="text-button" onClick={() => onNavigate('work')}>View all <Icon name="arrow" /></button>
          </div>
          {recent.map((item) => <WorkRow key={item.id} item={item} onStage={onStage} />)}
          {recent.length === 0 && <Empty title="Nothing tracked yet" hint="Track an issue or PR to see it here." />}
        </section>
        <aside className="panel program-panel">
          <span className="eyebrow">YOUR CURRENT PATH</span>
          <div className="program-title">
            <span className={`program-logo ${program.color}`}>{program.short}</span>
            <div><h2>{program.name}</h2><p>Contribution track</p></div>
          </div>
          <p className="program-copy">{program.description}</p>
          <div className="progress-label"><span>Checklist progress</span><b>{progress}%</b></div>
          <div className="progress" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${progress}%` }} /></div>
          <ul>
            {program.tasks.map((task, index) => (
              <li key={task} className={checked.includes(index) ? 'complete' : ''}>
                <button type="button" className="task-toggle" aria-pressed={checked.includes(index)} aria-label={`Mark “${task}” as ${checked.includes(index) ? 'not done' : 'done'}`} onClick={() => onToggleTask(index)}>{checked.includes(index) ? '✓' : index + 1}</button>
                {task}
              </li>
            ))}
          </ul>
          <button className="secondary" onClick={() => onNavigate('programs')}>View program guide <Icon name="arrow" /></button>
        </aside>
      </div>
      <section className="next-step">
        <span className="next-icon" aria-hidden="true">✦</span>
        <div><span className="eyebrow">A GOOD NEXT STEP</span><h2>Make your first contribution count</h2><p>Pick one of your saved issues and leave a small, reviewable improvement. Momentum starts with one.</p></div>
        <button className="text-button" onClick={() => onNavigate('work')}>Open tracked work <Icon name="arrow" /></button>
      </section>
    </>
  )
}

function Stat({ icon, cls, value, label, note, muted }: { icon: string; cls: string; value: string | number; label: string; note: string; muted?: boolean }) {
  return (
    <div>
      <span className={`stat-icon ${cls}`}><Icon name={icon} /></span>
      <div><strong>{value}</strong><small>{label}</small></div>
      <em className={muted ? 'muted' : ''}>{note}</em>
    </div>
  )
}

export function ProgramsView({ items, selected, onSelect, onCreate }: { items: Program[]; selected: string; onSelect: (name: string) => void; onCreate: () => void }) {
  return (
    <section>
      <div className="programs-intro">
        <span className="eyebrow">CONTRIBUTION PATHS</span>
        <h1>Choose a path that fits your goals.</h1>
        <p>Repo Lens adapts your workspace to the program you're preparing for. You can change this anytime.</p>
      </div>
      <div className="program-cards">
        {items.map((item) => (
          <div className={`program-card ${selected === item.name ? 'selected' : ''}`} key={item.name}>
            <button type="button" className="program-card-hit" onClick={() => onSelect(item.name)} aria-pressed={selected === item.name} aria-label={`Select ${item.name}`} />
            <span className={`program-logo ${item.color}`}>{item.short}</span>
            <span className="program-card-content">
              <strong>{item.name}</strong>
              <span>{item.description}</span>
              {item.source && <a href={item.source} target="_blank" rel="noreferrer">Official source ↗</a>}
              <small>{item.tasks.length} recommended steps</small>
            </span>
            {selected === item.name && <span className="selected-check"><Icon name="check" /></span>}
          </div>
        ))}
      </div>
      <div className="custom-program">
        <div><span className="eyebrow">CAN'T FIND YOUR PROGRAM?</span><h2>Create a custom contribution path</h2><p>Add an official link and your own checklist. Custom paths are stored in this browser.</p></div>
        <button className="secondary" onClick={onCreate}>Create custom path <Icon name="plus" /></button>
      </div>
    </section>
  )
}
