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
