import { useState } from 'react'
import Icon from './Icon'
import LensScene from './LensScene'

const DEMOS = {
  'Repository insights': { glyph: '◎', title: 'Know what you are walking into.', body: 'See outside-contributor PR activity, merge patterns, beginner issues, and the methodology behind the signal.' },
  'Issue tracking': { glyph: '✓', title: 'Keep GitHub facts and your progress separate.', body: 'Track an issue or PR, add notes, link work, and move through personal stages without changing GitHub state.' },
  'Program guidance': { glyph: '✦', title: 'A clearer path from interest to application.', body: 'Switch between GSoC, LFX Mentorship, Outreachy, or a custom program and get the right checklist.' },
} as const
type Demo = keyof typeof DEMOS

type Feature = { icon: string; title: string; lead: string; points: string[]; tag: string }
const FEATURES: Feature[] = [
  { icon: '◎', tag: 'Extension', title: 'Repository verdict', lead: 'A one-line answer on every repo page: is it worth your time?', points: ['Merged, closed and still-waiting counts for outside-contributor PRs', 'Typical time to merge and how long open PRs have waited', 'Flags repos that stopped accepting outside PRs, even if their history looks open', 'Always shows the sample size, never a bare percentage'] },
  { icon: '✓', tag: 'Extension', title: 'Issue availability', lead: 'Know if an issue is really free before you comment.', points: ['Closed, assigned, or already has a linked PR', 'Recent and stale "can I work on this?" claims detected from comments', 'One click to list issues nobody has taken'] },
  { icon: '↗', tag: 'Extension', title: 'Your PR tracker', lead: 'Plain-language guidance on your own pull requests.', points: ['Draft, changes requested, approved, failing checks, waiting on review', 'How long a wait is normal for this repo, and when it is fair to ask', 'Context about an author for maintainers, only when the evidence supports it'] },
  { icon: '▤', tag: 'Workspace', title: 'Tracked work', lead: 'A clear line from the first issue you save to the PR you ship.', points: ['Track from GitHub in one click, or paste a URL', 'GitHub state stays separate from your own progress: Saved, Working on it, PR submitted, Done', 'Notes, tags, search, stage filter and safe re-tracking that never resets your progress'] },
  { icon: '☆', tag: 'Workspace', title: 'Bookmarks', lead: 'Keep the pages worth coming back to, with context.', points: ['Save any web page from the dashboard or the extension popup', 'Title, description, tags and program on every save', 'Saving the same page twice never overwrites your edits'] },
  { icon: '✦', tag: 'Programs', title: 'Program guidance', lead: 'Checklists for the programs you are preparing for.', points: ['GSoC, LFX Mentorship, Outreachy, Season of Docs, MLH Fellowship, Hacktoberfest, Rails Girls Summer of Code', 'Official links and a tickable checklist with real progress', 'Create custom paths with your own link and steps'] },
  { icon: '⌘', tag: 'Extension', title: 'Review tools', lead: 'Faster pull-request reviews on GitHub.', points: ['Collapse or expand diff files, collapse by regex, fold added or removed lines', 'Changed-file tree, whitespace toggle and remembered collapse state', 'One-click code copy and highlighted @mentions of you'] },
  { icon: '⟳', tag: 'Sync', title: 'Private, synced workspace', lead: 'One workspace across the website and the extension.', points: ['Sign in with GitHub (read-only profile access)', 'Saves made while signed out are uploaded the next time you sign in', 'Your data is only sent to Repo Lens when you are signed in'] },
  { icon: '🛡', tag: 'Privacy', title: 'Read-only and careful', lead: 'Repo Lens never changes anything on GitHub.', points: ['Public GitHub data only, no identity sent to the GitHub API', 'Caching and rate-limit awareness, with the last known result as fallback', 'No account needed for repository insights'] },
]

export default function Landing({ onEnter, onLogin, notice, signedInAs }: { onEnter: () => void; onLogin: () => void; notice?: string; signedInAs?: string }) {
  const [demo, setDemo] = useState<Demo>('Repository insights')
  const current = DEMOS[demo]
  return (
    <div className="landing">
      <LensScene className="lens-scene-landing" />
      <header className="landing-nav">
        <div className="landing-brand"><span className="brand-mark"><span /></span>repo<span>lens</span></div>
        <nav aria-label="Sections">
          <a href="#features">Features</a>
          <a href="#how">How it works</a>
          <a href="#install">Install</a>
        </nav>
        {signedInAs
          ? <button className="landing-login" onClick={onEnter}>Open workspace · {signedInAs} <Icon name="arrow" /></button>
          : <button className="landing-login" onClick={onLogin}>Sign in with GitHub <Icon name="arrow" /></button>}
      </header>
      {notice && <p className="app-banner" role="alert">{notice}</p>}
      <section className="hero">
        <div className="hero-copy">
          <span className="hero-kicker"><i /> OPEN-SOURCE CONTRIBUTION COMPASS</span>
          <h1>Find the work<br /><em>worth doing.</em></h1>
          <p>Repo Lens helps you choose promising issues, understand a repository's contribution path, and keep your progress moving from first contribution to shipped PR.</p>
          <div className="hero-actions">
            <button className="landing-primary" onClick={onEnter}>Open your workspace <Icon name="arrow" /></button>
            <button className="landing-secondary" onClick={() => document.querySelector('#install')?.scrollIntoView({ behavior: 'smooth' })}>Install extension</button>
          </div>
          <small className="hero-note"><span>✓</span> Public GitHub insights work without an account</small>
        </div>
        <div className="hero-demo" aria-label="Illustration of the Repo Lens panel on GitHub (sample data)">
          <div className="demo-window">
            <div className="demo-bar"><span /><span /><span /><b>github.com/kde/community</b></div>
            <div className="demo-page">
              <div className="fake-tabs">Code &nbsp; Issues &nbsp; Pull requests &nbsp; Discussions</div>
              <div className="fake-repo"><div className="fake-avatar">K</div><div><strong>kde/community</strong><small>Community resources for KDE contributors</small></div></div>
              <div className="lens-panel">
                <div className="lens-head"><span className="mini-mark">◈</span><strong>repo lens</strong><span className="data-pill">Sample data</span></div>
                <div className="lens-title">A welcoming place to start</div>
                <p>12 of 18 recent outside PRs were merged. This is a directional signal, not a promise about your PR.</p>
                <div className="lens-stats"><b>12 <small>merged</small></b><b>4 <small>closed</small></b><b>2 <small>waiting</small></b></div>
                <div className="lens-link">→ Read the contribution guide</div>
              </div>
            </div>
          </div>
          <div className="floating-note"><span>✦</span><div><b>Clear context, better choices.</b><small>Make your next contribution count.</small></div></div>
        </div>
      </section>
      <section className="features-section" id="features">
        <div className="section-intro">
          <span className="hero-kicker">WHAT YOU GET</span>
          <h2>Everything for your next contribution.</h2>
          <p>A browser extension that reads GitHub for you, and a private workspace that keeps your progress. Here is exactly what each part does.</p>
        </div>
        <div className="feature-grid">
          {FEATURES.map((feature) => (
            <article className="feature-card" key={feature.title}>
              <div className="feature-head"><span className="feature-icon" aria-hidden="true">{feature.icon}</span><span className="feature-tag">{feature.tag}</span></div>
              <h3>{feature.title}</h3>
              <p className="feature-lead">{feature.lead}</p>
              <ul>{feature.points.map((point) => <li key={point}>{point}</li>)}</ul>
            </article>
          ))}
        </div>
      </section>
      <section className="demo-section" id="how">
        <div className="section-intro">
          <span className="hero-kicker">SEE IT IN ACTION</span>
          <h2>One workspace for the whole journey.</h2>
          <p>From the first “is this issue available?” to the moment your PR is merged, Repo Lens keeps the useful context close.</p>
        </div>
        <div className="demo-tabs" role="tablist">
          {(Object.keys(DEMOS) as Demo[]).map((item) => (
            <button role="tab" aria-selected={demo === item} className={demo === item ? 'active' : ''} onClick={() => setDemo(item)} key={item}>{item}</button>
          ))}
        </div>
        <div className="demo-callout">
          <span className="callout-icon" aria-hidden="true">{current.glyph}</span>
          <div><span className="hero-kicker">{demo.toUpperCase()}</span><h3>{current.title}</h3><p>{current.body}</p></div>
          <button onClick={onEnter}>Try the dashboard <Icon name="arrow" /></button>
        </div>
      </section>
      <section className="install-section" id="install">
        <div>
          <span className="hero-kicker">READY WHEN YOU ARE</span>
          <h2>Bring Repo Lens to GitHub.</h2>
          <p>Load the extension in Chrome or Edge while store listings are being prepared. No account is needed to explore public repository insights.</p>
        </div>
        <div className="install-steps">
          <div><b>01</b><strong>Download the folder</strong><span>Clone Repo Lens and open the extension directory.</span></div>
          <div><b>02</b><strong>Load unpacked</strong><span>Open your browser's extensions page and enable Developer mode.</span></div>
          <div><b>03</b><strong>Start exploring</strong><span>Visit a public GitHub repository, issue, or pull request.</span></div>
        </div>
      </section>
      <footer>Repo Lens <span>|</span> Open-source contribution workspace <span>|</span> <button onClick={onEnter}>Open dashboard</button></footer>
    </div>
  )
}
