const API = 'http://localhost:8787/api'
const cache = new Map()
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === 'github') { github(message.path).then(sendResponse).catch((error) => sendResponse({ error: error.message })); return true }
  if (message.type === 'workspace') { workspace(message.method || 'GET', message.body).then(sendResponse).catch((error) => sendResponse({ error: error.message })); return true }
})
async function github(path) { const previous = cache.get(path); if (previous && Date.now() - previous.at < 5 * 60 * 1000) return { data: previous.data, cached: true, refreshedAt: previous.at }; const response = await fetch(`https://api.github.com${path}`, { headers: { Accept: 'application/vnd.github+json' } }); if (!response.ok) throw new Error(response.status === 403 ? 'GitHub rate limit reached' : `GitHub returned ${response.status}`); const data = await response.json(); cache.set(path, { data, at: Date.now() }); return { data, cached: false, refreshedAt: Date.now() } }
async function workspace(method, body) { const response = await fetch(`${API}/workspace`, { method, headers: { 'Content-Type': 'application/json', 'X-User-Id': 'demo-user' }, body: method === 'GET' ? undefined : JSON.stringify(body) }); if (!response.ok) throw new Error(`Workspace API returned ${response.status}`); return response.json() }
