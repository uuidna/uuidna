import { test } from 'node:test'
import assert from 'node:assert/strict'
import { testRunCommand, failureTail } from './green-said.js'

// FOUND 2026-12-09: green's tests arm failed on the merged landing tree and named no test. It ran the suite with the
// default reporter, joined stdout before stderr and quoted the last 15 lines, so stderr that tests print on purpose
// (a probe's "to-err", a CLI's usage text) was all it showed; finding the 15 failures took a second full suite run.
test('the tests arm runs the suite through the failure-printing reporter', () => {
  const cmd = testRunCommand(['dist/a.test.js', 'dist/b.test.js'])
  assert.match(cmd, /--test-reporter=\.\/dist\/scripts\/test-receipt\.js/, 'test-receipt prints every failure in full and the counts')
  assert.match(cmd, /--test-isolation=none dist\/a\.test\.js dist\/b\.test\.js$/)
})

test('a failing arm quotes stdout last, so stderr noise cannot push the failures out of the tail', () => {
  const stdout = '✗ cross-surface — the shipped claims artefact agrees with the live ledger\n✗ tests — 15 of 4114 FAILED'
  const stderr = Array.from({ length: 30 }, (_, i) => `usage line ${i}`).join('\n')
  const tail = failureTail(stdout, stderr, 15)
  assert.match(tail, /15 of 4114 FAILED/)
  assert.match(tail, /✗ cross-surface/)
})
