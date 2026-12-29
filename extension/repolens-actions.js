// "Track issue / Track PR" and "Save page" buttons on GitHub issue and PR pages.
// GitHub navigates without reloading, so the page is re-read on every check:
// the buttons always describe the page that is on screen right now.
(function () {
  'use strict';
  if (globalThis.__repoLensActionsLoaded || location.hostname !== 'github.com') return;
  globalThis.__repoLensActionsLoaded = true;

  const BAR_ID = 'repolens-actions';
  let scanEnabled = true;
  chrome.storage.local.get({ githubScanEnabled: true }).then(({ githubScanEnabled }) => { scanEnabled = githubScanEnabled !== false; sync(); });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.githubScanEnabled) { scanEnabled = changes.githubScanEnabled.newValue !== false; sync(); }
  });

  function currentPage() {
    const [owner, repo, section, number, ...rest] = location.pathname.split('/').filter(Boolean);
    if (!owner || !repo || !/^\d+$/.test(number || '')) return null;
    const isIssue = section === 'issues' && rest.length === 0;
    const isPull = section === 'pull';
    if (!isIssue && !isPull) return null;
    const kind = isIssue ? 'issue' : 'pr';
    return { kind, owner, repo, number, id: `github:${kind}:${owner}/${repo}#${number}`, url: `https://github.com/${owner}/${repo}/${section}/${number}` };
  }

  // The page's own title element when present; otherwise the tab title up to its first " · ".
  function pageTitle() {
    const heading = document.querySelector('bdi.js-issue-title, [data-testid="issue-title"], h1 bdi');
    const text = ((heading && heading.textContent) || document.title.split(' · ')[0] || '').trim();
    return text.slice(0, 300) || 'GitHub page';
  }

  // Best effort: GitHub's own state badge. The API-backed truth is not needed to track.
  function githubState() {
    const label = (document.querySelector('[data-testid="header-state"], .gh-header-meta .State, .State') || {}).textContent || '';
    const state = label.trim().toLowerCase();
    return state.includes('merged') ? 'Merged' : state.includes('closed') ? 'Closed' : state.includes('draft') ? 'Draft' : 'Open';
  }

  function send(message) {
    return new Promise((resolve) => {
      try {
        chrome.runtime.sendMessage(message, (reply) => resolve(chrome.runtime.lastError ? undefined : reply));
      } catch {
        resolve(undefined); // extension was reloaded; this old script can no longer reach it
      }
    });
  }

  function addStyle() {
    if (document.getElementById(`${BAR_ID}-style`)) return;
    const style = document.createElement('style');
    style.id = `${BAR_ID}-style`;
    style.textContent = `#${BAR_ID}{position:fixed;right:18px;bottom:66px;z-index:2147483646;display:flex;gap:7px;font:600 11px system-ui,sans-serif}#${BAR_ID} button{border:1px solid #9deed0;background:#102b31;color:#d9fff1;border-radius:7px;padding:9px 12px;cursor:pointer;box-shadow:0 7px 20px #06111d66}#${BAR_ID} button:first-child{background:#73e0b4;color:#0a222a;border-color:#73e0b4}#${BAR_ID} button:disabled{opacity:.7;cursor:default}`;
    document.documentElement.appendChild(style);
  }

  async function run(button, idle, message, okLabel) {
    button.disabled = true;
    button.textContent = 'Saving…';
    const result = await send(message);
    button.textContent = result && !result.error ? okLabel : 'Try again';
    button.disabled = false;
    // Go back to the normal label after a moment so it can be used again.
    setTimeout(() => { button.textContent = idle; }, 2500);
  }

  function mount(page) {
    const bar = document.createElement('div');
    bar.id = BAR_ID;
    bar.dataset.page = page.id;
    const track = document.createElement('button');
    track.type = 'button';
    const idleTrack = page.kind === 'issue' ? 'Track issue' : 'Track PR';
    track.textContent = idleTrack;
    // Everything is read at click time from the live page, never captured at load.
    track.addEventListener('click', () => {
      const live = currentPage();
      if (!live) return;
      run(track, idleTrack, { type: 'workspace:track', item: { id: live.id, kind: live.kind, url: live.url, title: pageTitle(), repo: `${live.owner}/${live.repo}`, stage: 'Saved', githubState: githubState(), notes: '', tags: [], updatedAt: new Date().toISOString() } }, 'Tracked ✓');
    });
    const save = document.createElement('button');
    save.type = 'button';
    save.textContent = 'Save page';
    save.addEventListener('click', () => {
      const url = location.href.split('#')[0];
      run(save, 'Save page', { type: 'workspace:bookmark', item: { id: `bookmark:${url}`, url, title: pageTitle(), description: '', tags: [], program: null, savedAt: new Date().toISOString() } }, 'Saved ✓');
    });
    bar.append(track, save);
    document.body.appendChild(bar);
  }

  function sync() {
    const page = scanEnabled ? currentPage() : null;
    const bar = document.getElementById(BAR_ID);
    if (!page) { if (bar) bar.remove(); return; }
    if (bar && bar.dataset.page === page.id) return;
    if (bar) bar.remove();
    addStyle();
    mount(page);
  }

  document.addEventListener('turbo:load', sync);
  window.addEventListener('popstate', sync);
  setInterval(() => { if (!document.hidden) sync(); }, 800);
  sync();
})();
