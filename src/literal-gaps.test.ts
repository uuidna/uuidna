import { test } from 'node:test'
import assert from 'node:assert/strict'
import { bareLiteralClause } from './scripts/one-receipt.js'

// A BARE LITERAL COMPARISON IS NOT A THEOREM, and the finder must catch it under BOTH spellings of each operator —
// the unicode glyph and its ASCII twin. mombh_verified_ne_solved reached the ledger as `(3 >= 1) ∧ (0 < 1) ∧ (30 > 3)`
// because the clause regex read ≥ but not its ASCII twin `>=` (2026-12-08): a finder blind to one spelling lets the
// shape through under it. These test the matcher directly so the control survives the theorems themselves being cleared.
const bare = (c: string): boolean => bareLiteralClause().test(c.trim())

test('the bare-literal clause catches the unicode operators', () => {
  for (const c of ['3 ≠ 1', '0 < 1', '30 > 3', '9 ≤ 11', '11 ≥ 9', '2 = 2', '(3 : Nat) ≥ 1'])
    assert.ok(bare(c), `should catch ${c}`)
})

test('the bare-literal clause catches the ASCII twin of every operator', () => {
  for (const c of ['3 >= 1', '9 <= 11', '3 != 4'])
    assert.ok(bare(c), `the ASCII twin must be caught, or the shape slips through under it: ${c}`)
})

test('a conjunct with an operation between the literals is NOT bare', () => {
  // THE CONTROL: the finder must tell a real computation from a bare comparison, or its zero means nothing. Each of
  // these is a surviving MoM-BH* conjunct — the kernel checks an arithmetic, so the name is not doing the work.
  for (const c of ['77 - 14 = 63', '4 * 7 <= 30', '136 / 4 = 34', '¬ (18 >= 100)'])
    assert.ok(!bare(c), `a computing clause must not be flagged: ${c}`)
})
