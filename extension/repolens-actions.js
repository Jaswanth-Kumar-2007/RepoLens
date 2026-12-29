(function () {
  'use strict';
  if (globalThis.__repoLensActionsLoaded || !/^https?:$/.test(location.protocol)) return;
  globalThis.__repoLensActionsLoaded = true;
  const parts = location.pathname.split('/').filter(Boolean), owner = parts[0], repo = parts[1];
  const page = parts[2] === 'issues' && /^\d+$/.test(parts[3] || '') ? 'issue' : parts[2] === 'pull' && /^\d+$/.test(parts[3] || '') ? 'pr' : null;
  if (!owner || !repo || !page) return;
  const id = `github:${page}:${owner}/${repo}#${parts[3]}`;
  const bar = document.createElement('div'); bar.id = 'repolens-actions';
  const style = document.createElement('style'); style.textContent = '#repolens-actions{position:fixed;right:20px;bottom:20px;z-index:2147483646;display:flex;gap:7px;font:600 11px system-ui,sans-serif}#repolens-actions button{border:1px solid #9deed0;background:#102b31;color:#d9fff1;border-radius:7px;padding:9px 12px;cursor:pointer;box-shadow:0 7px 20px #06111d66}#repolens-actions button:first-child{background:#73e0b4;color:#0a222a;border-color:#73e0b4}'; document.documentElement.appendChild(style);
  const button = document.createElement('button'); button.textContent = page === 'issue' ? 'Track issue' : 'Track PR'; const save = document.createElement('button'); save.textContent = 'Save page'; bar.append(button, save); document.body.appendChild(bar);
  function send(message) { return new Promise((resolve) => chrome.runtime.sendMessage(message, resolve)) }
  async function track() { button.disabled = true; button.textContent = 'Saving…'; const result = await send({ type: 'workspace:track', item: { id, kind: page, url: location.href, title: document.title.replace(/\s+·\s+GitHub$/, ''), repo: `${owner}/${repo}`, stage: 'Saved', githubState: 'Open', notes: '', tags: [], updatedAt: new Date().toISOString() } }); button.textContent = result?.error ? 'Try again' : 'Tracked ✓'; button.disabled = false }
  async function bookmark() { save.disabled = true; save.textContent = 'Saving…'; const result = await send({ type: 'workspace:bookmark', item: { id: `bookmark:${location.href}`, url: location.href, title: document.title.replace(/\s+·\s+GitHub$/, ''), description: '', tags: [], program: null, savedAt: new Date().toISOString() } }); save.textContent = result?.error ? 'Try again' : 'Saved ✓'; save.disabled = false }
  button.onclick = track; save.onclick = bookmark;
})();
