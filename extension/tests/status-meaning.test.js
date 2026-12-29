const test = require('node:test')
const assert = require('node:assert/strict')
const { prFacts, prStateLine } = require('../lib/mypr.js')
const { extractIssueFacts, issueStatus } = require('../lib/claims.js')
const config = require('../config.js')

const pull = (state, mergedAt = null, draft = false) => ({
  state, merged_at: mergedAt, draft, created_at: '2026-01-01T00:00:00Z',
  user: { login: 'contributor' }, author_association: 'NONE',
  pull_request: { merged_at: mergedAt },
})

test('public PR states have plain meanings independent of sign-in', () => {
  assert.match(prStateLine(prFacts(pull('open'))).parts[0], /open\./)
  assert.match(prStateLine(prFacts(pull('open', null, true))).parts[0], /draft/)
  assert.match(prStateLine(prFacts(pull('closed'))).parts[0], /closed without merging/)
  assert.match(prStateLine(prFacts(pull('closed', '2026-02-01T00:00:00Z'))).parts[0], /merged/)
})

test('personal PR guidance follows the public state', () => {
  const line = prStateLine(prFacts(pull('open')), { parts: ['Review requested changes.'], notes: ['Example'] })
  assert.equal(line.parts.join(''), 'This PR is open. Review requested changes.')
  assert.deepEqual(line.notes, ['Example'])
})

test('an unassigned issue with a linked open PR is not presented as free', () => {
  const issue = { state: 'open', assignees: [] }
  const timeline = [{ event: 'cross-referenced', created_at: '2026-02-01T00:00:00Z', source: { issue: { repository: { full_name: 'owner/repo' }, number: 5, html_url: 'https://github.com/owner/repo/pull/5', state: 'open', pull_request: { merged_at: null }, user: { login: 'someone' } } } }]
  const facts = extractIssueFacts(issue, timeline, config, { repo: 'owner/repo' })
  assert.equal(issueStatus(facts, config).level, 3)
})
