// census — MEASUREMENT HAS ONE LEAN-DERIVED SOURCE (lead 7cc6cbb6).
//
// statementCensus() is the census; countsGaps holds prose; expectedGaps refuses frozen expected* = N.
// censusGaps refuses a generator that freezes total_theorems: N into a drain artifact — the captain-complete
// freeze at 1307 while the ledger moved past 2000 was exactly that class.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { statementCensus, shapeCensus, shapeCensusOf, shapeOf, theorems, PRINCIPLES } from './index.js'
import { censusGaps, quantifiesStatement } from './scripts/one-receipt.js'

test('a ∀ binder quantifies in every form Lean writes it, and a point fact does not — the universal-name finder, both ways', () => {
  for (const s of ['∀ l : Fin 128, l.val < 128', '∀ a b c m : Nat, a ≤ m → a ≤ m + m',
    '∀ (f : Nat → Nat) (n : Nat), f n = f n', "∀ p q dx' dy' : Nat, q = p + dx' → dx' = dx'"])
    assert.ok(quantifiesStatement(s), `quantifies: ${s}`)
  for (const s of ['(2 * 64 = 128) ∧ (2 ^ 7 = 128)', '¬ lead_2d552f1f', 'a + b + b + c ≤ 4 * m'])
    assert.ok(!quantifiesStatement(s), `a point fact quantifies over nothing: ${s}`)
})

test('statementCensus is the Lean-derived census — entries match theorems().length', () => {
  const c = statementCensus()
  assert.equal(c.entries, theorems().length, 'entries are the key count from the same compiled ledger')
  assert.equal(c.entries, c.distinct + c.renamings, 'renamings = entries − distinct by construction')
  assert.ok(PRINCIPLES.length > 0, 'principles are a live axis of the same source')
})

test('censusGaps is clean on the live generators', () => {
  assert.deepEqual(censusGaps(), [], 'no generator may freeze a second theorem census into a drain artifact')
})

// THE SHAPE CENSUS (uuidna/uuidna#18, 2026-12-07). The headline counts keys, and a count of keys says nothing of what
// they are made of: measured that day, 65,536 of 72,408 keys were one sentence stated at 65,536 different numbers.
// A shape is a statement with its numerals set aside, so the composition is read from the ledger, never typed.
test('a shape is the statement with its numerals set aside — the same sentence at two numbers is one shape', () => {
  assert.equal(shapeOf('reassembles 0 = true ∧ castsFifteens 0 = true'), shapeOf('reassembles 38872 = true ∧ castsFifteens 38872 = true'))
  assert.equal(shapeOf('reassembles 38872 = true ∧ castsFifteens 38872 = true'), 'reassembles N = true ∧ castsFifteens N = true')
  assert.notEqual(shapeOf('2 + 2 = 4'), shapeOf('2 * 2 = 4'), 'a different sentence is a different shape')
})

test('shapeCensusOf counts keys per shape and names the largest, with the distinct statements and the files it spans', () => {
  const c = shapeCensusOf([
    { statement: 'f 1 = true', file: 'A.lean' }, { statement: 'f 2 = true', file: 'A.lean' }, { statement: 'f 2 = true', file: 'B.lean' },
    { statement: '2 + 2 = 4', file: 'C.lean' },
  ])
  assert.equal(c.entries, 4)
  assert.equal(c.shapes, 2)
  assert.deepEqual(c.largest, { shape: 'f N = true', keys: 3, distinct: 2, files: ['A.lean', 'B.lean'] })
  assert.equal(c.rest, 1, 'the keys outside the largest shape')
})

test('shapeCensus is read from the same ledger as the key count, and its parts add up', () => {
  const c = shapeCensus()
  assert.equal(c.entries, theorems().length)
  assert.equal(c.largest.keys + c.rest, c.entries, 'largest + rest = entries by construction')
  assert.ok(c.shapes >= 1 && c.shapes <= statementCensus().distinct, 'setting numerals aside can only merge statements, never split them')
  assert.ok(c.largest.distinct <= c.largest.keys)
})
