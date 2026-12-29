// Small GitHub quality-of-life tools: copy buttons on code, highlighted @mentions
// of you, and a Copy-URL / Focus-search rail. Read-only with respect to GitHub.
(function () {
  'use strict';
  if (globalThis.__repoLensCommunityToolsLoaded || location.hostname !== 'github.com') return;
  globalThis.__repoLensCommunityToolsLoaded = true;
  let scanEnabled = true;
  chrome.storage.local.get({ githubScanEnabled: true }).then(({ githubScanEnabled }) => { scanEnabled = githubScanEnabled !== false; schedule(); });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.githubScanEnabled) { scanEnabled = changes.githubScanEnabled.newValue !== false; schedule(); }
  });

  const flash = (button, text, ms = 1400) => {
    const original = button.dataset.label || button.textContent;
    button.dataset.label = original;
    button.textContent = text;
    clearTimeout(button._reset);
    button._reset = setTimeout(() => { button.textContent = original; button.classList.remove('repolens-copied'); }, ms);
  };
  async function copy(text, button) {
    try {
      await navigator.clipboard.writeText(text);
      button.classList.add('repolens-copied');
      flash(button, 'Copied ✓');
    } catch {
      flash(button, 'Copy failed');
    }
  }

  // Source lines of a code block, without our own button's text and without
  // counting a line twice when GitHub nests .blob-code-inner inside .blob-code.
  function codeText(block) {
    const inner = block.querySelectorAll('.blob-code-inner');
    const lines = inner.length ? inner : block.querySelectorAll('.blob-code');
    if (lines.length) return [...lines].map((line) => line.textContent).join('\n');
    const clone = block.cloneNode(true);
    clone.querySelectorAll('.repolens-copy-code').forEach((node) => node.remove());
    return clone.textContent;
  }

  function addCopyButtons() {
    document.querySelectorAll('pre, .blob-wrapper').forEach((block) => {
      if (block.querySelector('.repolens-copy-code')) return;
      if (block.tagName === 'PRE' && block.closest('.blob-wrapper')) return; // the wrapper owns the button
      const button = document.createElement('button');
      button.className = 'repolens-copy-code';
      button.type = 'button';
      button.textContent = 'Copy';
      button.title = 'Copy this code block';
      button.addEventListener('click', () => copy(codeText(block), button));
      block.append(button);
    });
  }

  const me = (document.querySelector('meta[name="user-login"]')?.content || '').toLowerCase();
  function highlightMentions() {
    if (!me) return;
    document.querySelectorAll('.markdown-body a[href^="/"]').forEach((link) => {
      if ((link.getAttribute('href') || '').split('/').filter(Boolean)[0]?.toLowerCase() === me) link.classList.add('repolens-mention');
    });
  }

  function mountRail() {
    if (document.querySelector('.repolens-community-rail')) return;
    const rail = document.createElement('div');
    rail.className = 'repolens-community-rail';
    const label = document.createElement('span');
    label.textContent = 'Repo Lens';
    const copyUrl = document.createElement('button');
    copyUrl.type = 'button';
    copyUrl.textContent = 'Copy page URL';
    copyUrl.addEventListener('click', () => copy(location.href, copyUrl));
    const focusSearch = document.createElement('button');
    focusSearch.type = 'button';
    focusSearch.textContent = 'Focus search';
    focusSearch.addEventListener('click', () => {
      const input = document.querySelector('input[placeholder*="Search"], input[name="query-builder-query"], #your-repositories-filter');
      if (input) { input.focus(); input.scrollIntoView({ behavior: 'smooth', block: 'center' }); } else flash(focusSearch, 'No search here');
    });
    rail.append(label, copyUrl, focusSearch);
    document.body.append(rail);
  }

  // GitHub mutates the page constantly; do the work at most once per frame.
  let queued = false;
  function run() {
    queued = false;
    if (!scanEnabled) {
      document.querySelector('.repolens-community-rail')?.remove();
      document.querySelectorAll('.repolens-copy-code').forEach((button) => button.remove());
      document.querySelectorAll('.repolens-mention').forEach((link) => link.classList.remove('repolens-mention'));
      return;
    }
    addCopyButtons();
    highlightMentions();
    mountRail();
  }
  const schedule = () => { if (!queued) { queued = true; requestAnimationFrame(run); } };
  new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
  document.addEventListener('turbo:load', schedule);
  run();
})();
