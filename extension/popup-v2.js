// Toolbar popup. Every piece of text from a page or from the API is inserted with
// textContent (never innerHTML): titles come from web pages we do not control.
const itemsEl = document.querySelector('#items');
const authEl = document.querySelector('#auth');
const saveButton = document.querySelector('#save-page');
let tab = 'work';
let workspace = null;

function send(message) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(message, (reply) => resolve(chrome.runtime.lastError ? undefined : reply));
  });
}

function h(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key === 'class') node.className = value;
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value);
  }
  node.append(...children.filter((child) => child !== null && child !== undefined && child !== false));
  return node;
}

const isWebUrl = (value) => /^https?:\/\//i.test(value || '');

// ---- GitHub scan switch -------------------------------------------------
const scanToggle = document.querySelector('#scan-toggle');
chrome.storage.local.get({ githubScanEnabled: true }).then((value) => { scanToggle.checked = value.githubScanEnabled !== false; });
scanToggle.addEventListener('change', () => chrome.storage.local.set({ githubScanEnabled: scanToggle.checked }));

// ---- Account ------------------------------------------------------------
async function drawAuth() {
  const status = await send({ type: 'auth:status' });
  authEl.replaceChildren();
  if (status && status.authenticated) {
    authEl.append(h('span', {}, 'Signed in as ', h('b', {}, String(status.user && status.user.login))),
      h('button', { type: 'button', onclick: async () => { await send({ type: 'auth:logout' }); await drawAuth(); await load(); } }, 'Sign out'));
  } else {
    authEl.append(h('span', {}, status && status.error ? 'Account service unreachable' : 'Saved in this browser'),
      h('button', { type: 'button', onclick: () => send({ type: 'auth:login' }) }, 'Sign in to sync'));
  }
}

// ---- Workspace lists ----------------------------------------------------
function row(item, { title, meta, tag, url, onRemove }) {
  const heading = isWebUrl(url)
    ? h('a', { class: 'item-title', href: url, target: '_blank', rel: 'noreferrer', onclick: (event) => { event.preventDefault(); chrome.tabs.create({ url }); } }, title)
    : h('b', { class: 'item-title' }, title);
  return h('article', { class: 'item' },
    h('div', { class: 'item-head' }, heading,
      onRemove && h('button', { type: 'button', class: 'item-remove', title: 'Remove', 'aria-label': `Remove ${title}`, onclick: onRemove }, '×')),
    h('small', {}, meta),
    tag && h('div', { class: 'tag' }, tag));
}

function draw() {
  itemsEl.replaceChildren();
  if (!workspace || workspace.error) {
    itemsEl.append(h('div', { class: 'empty' }, workspace && workspace.error ? workspace.error : 'Could not load your workspace.'));
    return;
  }
  let rows = [];
  if (tab === 'work') {
    rows = workspace.tracked.map((item) => row(item, { title: item.title || item.url || item.id, meta: item.repo || '', tag: item.stage || 'Saved', url: item.url,
      onRemove: async () => { workspace = await send({ type: 'workspace:delete', id: item.id }) || workspace; draw(); } }));
  } else if (tab === 'bookmarks') {
    rows = workspace.bookmarks.map((item) => row(item, { title: item.title || item.url, meta: item.url || '', tag: item.program, url: item.url,
      onRemove: async () => { workspace = await send({ type: 'workspace:delete-bookmark', id: item.id }) || workspace; draw(); } }));
  } else {
    rows = (workspace.programs || []).map((name) => row(null, { title: name, meta: 'Contribution path', tag: 'Current profile' }));
  }
  if (!rows.length) {
    itemsEl.append(h('div', { class: 'empty' }, 'Nothing here yet.', h('br'), 'Save something from GitHub to get started.'));
    return;
  }
  itemsEl.append(...rows);
}

async function load() {
  itemsEl.replaceChildren(h('div', { class: 'empty' }, 'Loading workspace…'));
  const result = await send({ type: 'workspace:get' });
  workspace = result ? { tracked: [], bookmarks: [], programs: [], ...result } : { error: 'Repo Lens could not reach its service. Try again in a moment.' };
  draw();
}

document.querySelectorAll('[data-tab]').forEach((button) => button.addEventListener('click', () => {
  tab = button.dataset.tab;
  document.querySelectorAll('[data-tab]').forEach((other) => {
    other.classList.toggle('selected', other === button);
    other.setAttribute('aria-selected', String(other === button));
  });
  draw();
}));

document.querySelector('#dashboard').addEventListener('click', () => chrome.tabs.create({ url: RepoLensConfig.dashboardUrl }));

// activeTab (granted by opening this popup) lets us read the current tab's URL and title.
saveButton.addEventListener('click', async () => {
  const [active] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!active || !isWebUrl(active.url)) {
    saveButton.textContent = 'Only web pages can be saved';
    return;
  }
  saveButton.disabled = true;
  saveButton.textContent = 'Saving…';
  const result = await send({ type: 'workspace:bookmark', item: { id: `bookmark:${active.url.split('#')[0]}`, url: active.url, title: active.title || active.url, description: '', tags: [], program: null, savedAt: new Date().toISOString() } });
  saveButton.textContent = !result || result.error ? 'Try again' : 'Saved ✓';
  if (result && !result.error) workspace = { ...workspace, ...result };
  draw();
  saveButton.disabled = false;
});

drawAuth();
load();

// Cards tilt toward the pointer (skipped when the user prefers reduced motion).
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  itemsEl.addEventListener('pointermove', (event) => {
    const card = event.target.closest('.item');
    if (!card) return;
    const box = card.getBoundingClientRect();
    card.style.setProperty('--ry', `${(((event.clientX - box.left) / box.width) - 0.5) * 8}deg`);
    card.style.setProperty('--rx', `${-(((event.clientY - box.top) / box.height) - 0.5) * 8}deg`);
  });
  itemsEl.addEventListener('pointerout', (event) => {
    const card = event.target.closest('.item');
    if (card) { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); }
  });
}
