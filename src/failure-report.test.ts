// A build that fails says why in its first lines and where in its last. auto-improve printed the last eight lines of
// the docs build's error, which for a bundler error is the tail of the stack, so the weekly improve run was red from
// 2026-08-31 with a log that never named the cause.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { failureReport } from './failure-report.js'

const lines = (n: number): string => Array.from({ length: n }, (_, i) => `line ${i + 1}`).join('\n')

test('failure-report: a long failure keeps the lines that name the cause and the lines that end it, and says how many it left out', () => {
  const out = failureReport(lines(30), 12, 8)
  assert.deepEqual(out.slice(0, 12), Array.from({ length: 12 }, (_, i) => `line ${i + 1}`))
  assert.equal(out[12], '… 10 lines left out …')
  assert.deepEqual(out.slice(13), Array.from({ length: 8 }, (_, i) => `line ${i + 23}`))
})

test('failure-report: the message of a bundler error survives the stack under it', () => {
  const error = ['Build failed with 1 error:', "[UNRESOLVED_IMPORT] Could not resolve './gone.js' in docs/.vitepress/theme/index.ts", ...Array.from({ length: 40 }, (_, i) => `    at frame${i} (file.mjs:${i}:1)`)].join('\n')
  assert.ok(failureReport(error).some((l) => l.includes("Could not resolve './gone.js'")))
})

test('failure-report: a short failure is reported whole, without blank edges', () => {
  assert.deepEqual(failureReport('\n\none\ntwo\n\n'), ['one', 'two'])
  assert.deepEqual(failureReport(lines(20), 12, 8), lines(20).split('\n'))
  assert.deepEqual(failureReport(''), ['unknown'])
})
