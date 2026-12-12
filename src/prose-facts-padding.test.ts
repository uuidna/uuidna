/**
 * EVERY TERM IN THE AUDIT OF THE PROSE IS ONE THE KERNEL COULD REFUSE.
 *
 * lean-prose seals a census of the ledger's own doc comments into Audit.lean. Three of its statements were written when
 * the counts they compare were all above one, and they degenerated when two of those counts reached nothing:
 *
 *   prose_beats_restatement : (0 < 72336) ∧ (0 + 72336 = 72336)          no bare doc is left, so the claim prints x = x
 *   prose_audit_total       : (0 < 288) ∧ (0 < 4) ∧ (72336 = 72336 + 0)  no undocumented theorem is left, the same
 *   prose_folds_receipt     : … ∧ (2 < 9)                                a residue mod 9 is below nine for every sum
 *
 * The padding census named all six on 2026-12-07. The cure the file states for itself is to hand the kernel the per-wing
 * counts and let it do the arithmetic, so each statement here must also be one the second evaluator decides: a statement
 * only one implementation can read has lost its falsifier leg.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { proseFacts } from './scripts/lean-prose.js'
import { paddingCensus } from './padding-conjunct.js'
import { holds } from './involution/index.js'

test('no prose fact carries a conjunct that holds whatever its numerals are', () => {
  const sealed = proseFacts().map((f) => ({ key: f.key, statement: f.stmt ?? '', file: 'Audit.lean' }))
  assert.deepEqual(paddingCensus(sealed).findings.map((f) => `${f.key}: ${f.conjunct}`), [])
})

test('the second evaluator decides every prose fact, and decides it true', () => {
  for (const f of proseFacts()) assert.equal(holds(f.stmt ?? ''), true, f.key)
})

test('every prose fact holds on the live tree by its own witness', () => {
  for (const f of proseFacts()) assert.equal(f.js?.(), true, f.key)
})
