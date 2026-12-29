const test = require('node:test')
const assert = require('node:assert/strict')
const config = require('../config.js')
const { computeVerdict } = require('../lib/verdict.js')

function sample(policy) {
  const now = Date.now()
  return {
    archived: false,
    prsLocked: policy === 'collaborators_only',
    prsPolicyKnown: policy !== 'missing',
    pushedAt: now,
    summary: {
      judgedOutside: 73,
      mergedOutside: 73,
      waitingOutside: 0,
      lastOutsideMergeAt: now,
      lastOutsideCloseAt: now,
      medianDaysToMerge: 3,
      merged: 73,
    },
    windows: [],
    waiting: null,
    team: {},
    fallback: null,
    openPrs: 0,
  }
}

test('collaborators_only never reports a repository as open', () => {
  const result = computeVerdict(sample('collaborators_only'), config)
  assert.equal(result.state, 'locked')
  assert.match(result.headline, /Closed to outside PRs/)
})

test('missing repository policy never infers openness from merge history', () => {
  const result = computeVerdict(sample('missing'), config)
  assert.equal(result.state, 'pendingFacts')
  assert.notEqual(result.state, 'open')
})

test('all keeps the normal evidence-based verdict', () => {
  const result = computeVerdict(sample('all'), config)
  assert.equal(result.state, 'open')
})

// ruxailab, Dec 2026: ~1 outside PR a day until 14 Dec, none since. The merge
// history alone still said "Open"; the recent check must step that down.
const withRecent = (recent, judgedInLeadWindow = 40) => ({
  ...sample('all'),
  windows: [{ from: 0, to: 1, total: 40, fetched: 40, judged: judgedInLeadWindow, merged: 30, waiting: 0, others: { judged: judgedInLeadWindow, merged: 30, waiting: 0 } }],
  recent,
})

test('steady outside activity that stopped is reported as paused, not open', () => {
  const result = computeVerdict(withRecent({ days: 14, total: 12, complete: true, outside: 0, newestOutsideAt: null }), config)
  assert.equal(result.state, 'paused')
  assert.match(result.headline, /no outside PRs lately/i)
})

test('recent outside PRs, an incomplete check, a failed check or a slow repo keep the normal verdict', () => {
  assert.equal(computeVerdict(withRecent({ days: 14, total: 12, complete: true, outside: 3, newestOutsideAt: Date.now() }), config).state, 'open')
  assert.equal(computeVerdict(withRecent({ days: 14, total: 400, complete: false, outside: 0, newestOutsideAt: null }), config).state, 'open')
  assert.equal(computeVerdict(withRecent({ error: 'searchLimited' }), config).state, 'open')
  assert.equal(computeVerdict(withRecent({ days: 14, total: 2, complete: true, outside: 0, newestOutsideAt: null }, 4), config).state, 'open')
})

test('summarizeRecent counts only outsiders and flags an incomplete search', () => {
  const { summarizeRecent } = require('../lib/prs.js')
  const item = (login, assoc, type = 'User') => ({ number: 1, user: { login, type }, author_association: assoc, state: 'closed', created_at: new Date().toISOString(), merged_at: null })
  const reply = { data: { total_count: 5, items: [item('a', 'MEMBER'), item('b', 'NONE', 'Bot'), item('c', 'CONTRIBUTOR'), item('team', 'CONTRIBUTOR')] } }
  const result = summarizeRecent(reply, config, Date.now(), new Set(['team']))
  assert.deepEqual([result.outside, result.complete], [1, false])
})
