import { useState } from 'react'
import Icon from './Icon'
import LensScene from './LensScene'

const DEMOS = {
  'Repository insights': { glyph: '◎', title: 'Know what you are walking into.', body: 'See outside-contributor PR activity, merge patterns, beginner issues, and the methodology behind the signal.' },
  'Issue tracking': { glyph: '✓', title: 'Keep GitHub facts and your progress separate.', body: 'Track an issue or PR, add notes, link work, and move through personal stages without changing GitHub state.' },
  'Program guidance': { glyph: '✦', title: 'A clearer path from interest to application.', body: 'Switch between GSoC, LFX Mentorship, Outreachy, or a custom program and get the right checklist.' },
} as const
type Demo = keyof typeof DEMOS

export default function Landing({ onEnter, onLogin, notice }: { onEnter: () => void; onLogin: () => void; notice?: string }) {
  const [demo, setDemo] = useState<Demo>('Repository insights')
  const current = DEMOS[demo]
  return (
    <div className="landing">
      <LensScene className="lens-scene-landing" />
      <header className="landing-nav">
        <div className="landing-brand"><span className="brand-mark"><span /></span>repo<span>lens</span></div>
        <nav aria-label="Sections">
          <a href="#how">How it works</a>
          <a href="#install">Install</a>
        </nav>
        <button className="landing-login" onClick={onLogin}>Sign in with GitHub <Icon name="arrow" /></button>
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
