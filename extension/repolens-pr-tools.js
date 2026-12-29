// Review tools for GitHub pull-request, commit and compare pages: collapse files,
// fold added/removed lines, whitespace mode, a changed-file tree, tab cycling.
// GitHub navigates without reloading, so this script is loaded on every
// github.com page and shows its toolbar only while a review page is on screen.
(function () {
  'use strict';
  if (globalThis.__repoLensPrToolsLoaded || location.hostname !== 'github.com') return;
  globalThis.__repoLensPrToolsLoaded = true;

  const isReviewPage = () => /\/pull\/\d+\/(?:files|changes)(?:\/|$)|\/(?:commit\/|compare\/)/.test(location.pathname);
  const qs = (selector, root = document) => [...root.querySelectorAll(selector)];
  const storageKey = () => `repolens:collapsed:${location.pathname}`;
  const FILE_SELECTOR = '[id^="diff-"]:has([data-diff-header-wrapper]), .file.js-file, .file-header[data-path]';

  const readSet = () => {
    try { return new Set(JSON.parse(localStorage.getItem(storageKey()) || '[]')); } catch { return new Set(); }
  };
  let collapsed = readSet();
  let scanEnabled = true;
  chrome.storage.local.get({ githubScanEnabled: true }).then(({ githubScanEnabled }) => { scanEnabled = githubScanEnabled !== false; schedule(); });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.githubScanEnabled) { scanEnabled = changes.githubScanEnabled.newValue !== false; schedule(); }
  });
  let loadedFor = location.pathname;
  const hidden = { add: false, del: false };
  const hooked = new WeakSet();

  const filePath = (node) => node.getAttribute('data-tagsearch-path') || node.getAttribute('data-path') || node.querySelector('.file-header[data-path], [data-diff-header-wrapper] [data-path]')?.getAttribute('data-path') || node.querySelector('[data-diff-header-wrapper] h3, [data-diff-header-wrapper] a[href^="#diff-"], .file-info a')?.textContent?.trim();
  function files() {
    const seen = new Set();
    return qs(FILE_SELECTOR).map((node) => {
      const container = node.matches('.file-header') ? node.closest('.file.js-file') || node.closest('[id^="diff-"]') || node.parentElement : node;
      const header = container.querySelector('[data-diff-header-wrapper], .file-header') || node;
      return { container, header, path: filePath(container) || filePath(header) };
    }).filter((item) => item.path && !seen.has(item.path) && seen.add(item.path));
  }
  const bodyFor = (item) => {
    const headerBranch = [...item.container.children].find((child) => child === item.header || child.contains(item.header));
    const siblings = [...item.container.children].filter((child) => child !== headerBranch);
    if (siblings.length) return siblings;
    return item.header.parentElement ? [...item.header.parentElement.children].filter((child) => child !== item.header) : [];
  };

  function setCollapsed(item, collapse) {
    const body = bodyFor(item);
    if (!body.length) return;
    body.forEach((part) => { part.style.display = collapse ? 'none' : ''; });
    item.header.classList.toggle('repolens-file-collapsed', collapse);
    if (collapse) collapsed.add(item.path); else collapsed.delete(item.path);
    try { localStorage.setItem(storageKey(), JSON.stringify([...collapsed])); } catch { /* storage full or blocked */ }
  }
  const setAll = (collapse) => files().forEach((item) => setCollapsed(item, collapse));

  function collapseMatching(pattern) {
    if (!pattern.trim()) return false;
    let regex;
    try { regex = new RegExp(pattern); } catch { return false; }
    files().filter((item) => regex.test(item.path)).forEach((item) => setCollapsed(item, true));
    return true;
  }

  // Added / removed lines toggle: pressing again shows them.
  function toggleLines(kind, button) {
    hidden[kind] = !hidden[kind];
    applyLineVisibility();
    button.setAttribute('aria-pressed', String(hidden[kind]));
    button.classList.toggle('repolens-on', hidden[kind]);
  }
  function applyLineVisibility() {
    const rules = [['add', '.blob-code-addition, .gi, code[data-diff-type="addition"]'], ['del', '.blob-code-deletion, .gd, code[data-diff-type="deletion"]']];
    for (const [kind, selector] of rules) {
      const rows = new Set(qs(selector).map((line) => line.closest('tr, .diff-line-row') || line));
      rows.forEach((row) => { row.style.display = hidden[kind] ? 'none' : ''; });
    }
  }

  function toggleWhitespace() {
    const url = new URL(location.href);
    url.searchParams.set('w', url.searchParams.get('w') === '1' ? '0' : '1');
    location.href = url.toString();
  }

  function cycleTab(direction) {
    const tabs = qs('.tabnav-tabs a, nav a[href*="/pull/"], [role="tab"]').filter((tab) => tab.offsetParent !== null);
    const active = tabs.findIndex((tab) => tab.matches('.selected, [aria-selected="true"]'));
    if (tabs.length && active >= 0) tabs[(active + direction + tabs.length) % tabs.length].click();
  }

  function button(label, action, title = label) {
    const node = document.createElement('button');
    node.type = 'button';
    node.textContent = label;
    node.title = title;
    node.addEventListener('click', action);
    return node;
  }

  function buildTree() {
    const tree = document.createElement('div');
    tree.className = 'repolens-file-tree';
    const title = document.createElement('strong');
    title.textContent = 'Changed files';
    const list = document.createElement('div');
    list.className = 'repolens-tree-list';
    const paths = files().map((item) => item.path);
    const dirs = new Set();
    paths.forEach((path) => path.split('/').slice(0, -1).forEach((_part, index, parts) => dirs.add(parts.slice(0, index + 1).join('/'))));
    const entries = [...dirs].map((path) => ({ path, dir: true })).concat(paths.map((path) => ({ path, dir: false }))).sort((a, b) => a.path.localeCompare(b.path));
    if (!entries.length) list.append(document.createTextNode('No changed files loaded yet. Open Files changed or wait for GitHub to load the diff.'));
    for (const entry of entries) {
      const row = button(`${entry.dir ? '▸' : '·'} ${entry.path}`, () => {
        if (entry.dir) {
          const inside = files().filter((item) => item.path.startsWith(`${entry.path}/`));
          const collapseThem = inside.some((item) => !item.header.classList.contains('repolens-file-collapsed'));
          inside.forEach((item) => setCollapsed(item, collapseThem));
        } else {
          files().find((item) => item.path === entry.path)?.container.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, entry.path);
      row.style.paddingLeft = `${4 + (entry.path.split('/').length - 1) * 10}px`;
      list.append(row);
    }
    tree.append(title, list);
    return tree;
  }

  function toggleTree() {
    const existing = document.querySelector('.repolens-file-tree');
    if (existing) existing.remove(); else document.body.append(buildTree());
  }

  function buildToolbar() {
    const toolbar = document.createElement('div');
    toolbar.className = 'repolens-pr-toolbar';
    const heading = document.createElement('span');
    heading.textContent = 'Repo Lens review tools';
    const count = document.createElement('small');
    count.className = 'repolens-file-count';
    const regex = document.createElement('input');
    regex.placeholder = 'regex: collapse matching files';
    regex.setAttribute('aria-label', 'File pattern to collapse');
    regex.addEventListener('input', () => regex.setCustomValidity(''));
    const addLines = button('+ lines', () => toggleLines('add', addLines), 'Hide or show added lines');
    const delLines = button('− lines', () => toggleLines('del', delLines), 'Hide or show removed lines');
    const collapse = button('Collapse match', () => {
      if (!collapseMatching(regex.value)) { regex.setCustomValidity('Enter a valid regular expression'); regex.reportValidity(); }
    });
    const cycling = document.createElement('label');
    cycling.className = 'repolens-cycle';
    const check = document.createElement('input');
    check.type = 'checkbox';
    check.checked = localStorage.getItem('repolens:cycle-tabs') === 'true';
    check.addEventListener('change', () => localStorage.setItem('repolens:cycle-tabs', String(check.checked)));
    cycling.append(check, document.createTextNode(' ` / ~ tabs'));
    toolbar.append(heading, count, button('Collapse all', () => setAll(true)), button('Expand all', () => setAll(false)), addLines, delLines,
      button('Whitespace', toggleWhitespace, 'Toggle GitHub whitespace mode'), button('File tree', toggleTree), regex, collapse, cycling);
    return toolbar;
  }

  // Idempotent. Runs after any page change: shows or removes the toolbar, hooks
  // file headers that appeared since last time (diffs load lazily), and restores
  // the collapsed state saved for this page.
  function refresh() {
    queued = false;
    const toolbar = document.querySelector('.repolens-pr-toolbar');
    const currentFiles = files();
    if (!scanEnabled || !isReviewPage() || (!/\/pull\/\d+\/(?:files|changes)(?:\/|$)/.test(location.pathname) && !currentFiles.length)) {
      toolbar?.remove();
      document.querySelector('.repolens-file-tree')?.remove();
      if (!scanEnabled) {
        document.querySelectorAll('.repolens-file-collapsed').forEach((header) => header.classList.remove('repolens-file-collapsed'));
        document.querySelectorAll('[id^="diff-"], .file.js-file').forEach((file) => [...file.children].forEach((child) => { child.style.display = ''; }));
        for (const selector of ['.blob-code-addition, .gi, code[data-diff-type="addition"]', '.blob-code-deletion, .gd, code[data-diff-type="deletion"]']) qs(selector).forEach((line) => { (line.closest('tr, .diff-line-row') || line).style.display = ''; });
      }
      return;
    }
    if (loadedFor !== location.pathname) { loadedFor = location.pathname; collapsed = readSet(); }
    if (!toolbar) document.body.append(buildToolbar());
    const count = document.querySelector('.repolens-file-count');
    if (count) {
      const label = currentFiles.length ? `${currentFiles.length} ${currentFiles.length === 1 ? 'file' : 'files'}` : 'Waiting for diff';
      if (count.textContent !== label) count.textContent = label;
    }
    for (const item of currentFiles) {
      if (collapsed.has(item.path) && !item.header.classList.contains('repolens-file-collapsed')) setCollapsed(item, true);
      if (hooked.has(item.header)) continue;
      hooked.add(item.header);
      item.header.addEventListener('click', (event) => {
        if (event.target.closest('a, button, input, summary')) return;
        setCollapsed(item, !item.header.classList.contains('repolens-file-collapsed'));
      });
    }
    if (hidden.add || hidden.del) applyLineVisibility();
  }

  let queued = false;
  const schedule = () => { if (!queued) { queued = true; requestAnimationFrame(refresh); } };
  new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
  document.addEventListener('turbo:load', schedule);
  window.addEventListener('popstate', schedule);

  document.addEventListener('keydown', (event) => {
    if (!isReviewPage() || localStorage.getItem('repolens:cycle-tabs') !== 'true') return;
    if (event.key !== '`' && event.key !== '~') return;
    if (event.target.closest?.('input, textarea, select, [contenteditable="true"]') || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    cycleTab(event.key === '~' || event.shiftKey ? -1 : 1);
  });
  refresh();
})();
