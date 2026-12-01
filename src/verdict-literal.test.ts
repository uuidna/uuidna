// verdict-literal — THE FINDER THAT REFUSES A VERDICT TYPED AS A LITERAL, ON TRIAL. A finder only ever run against a
// clean tree is only ever seen passing, so each direction is exercised here: a literal is named with its file and line,
// a computed or undecided verdict is not, and the live tree carries none.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { verdictLiteralGaps, VERDICT_LITERAL } from './scripts/one-receipt.js'

test('a verdict typed as true or false is named, with its file and line', () => {
  const gaps = verdictLiteralGaps({
    'src/a.ts': 'const x = 1\nreturn { holds: false, denied: "key" }',
    'src/b.ts': 'export const r = { valid: true }',
    'src/c.ts': '// a law with holds:false is red',
  })
  assert.deepEqual(gaps.map((g) => g.what.split(' ')[0]), ['src/a.ts:2', 'src/b.ts:1', 'src/c.ts:1'])
  for (const w of ['holds', 'valid', 'verified', 'passed', 'proved', 'sealed']) {
    assert.ok(VERDICT_LITERAL.test(`${w}: true`), w)
    assert.ok(VERDICT_LITERAL.test(`${w} : false`), w)
  }
})

test('a verdict computed from its check, or undecided, is not named', () => {
  const gaps = verdictLiteralGaps({
    'src/ok.ts': [
      'return { holds: r.ok, valid: address !== undefined }',
      'return { holds: null, denied: "tool" }',
      'const sealed = !morph; const label = { morph: true }',
      'const truthy = { holdsLike: true, passedOn: false }',
    ].join('\n'),
  })
  assert.deepEqual(gaps, [])
})

test('the tree carries no verdict typed as a literal', () => {
  const gaps = verdictLiteralGaps()
  assert.deepEqual(gaps.map((g) => g.what), [], 'every verdict is computed from what decides it, or null')
})
