/**
 * A LEAN DEFINITION WITH PARAMETERS IS A DEFINITION, NOT A CITATION.
 *
 * The citations finder reads the phrase `theorem <key>` as a citation unless it is the Lean definition form, and it knew
 * one definition form only: `theorem <key> : <prop>`. The qpu unit's page (src/quantum/processing/unit/proof/index.ts) prints
 * two theorems that take parameters, exactly as index.lean states them:
 *
 *   theorem follow_the_coins (app : Nat) : …
 *   theorem cooling_strictly_decreases (t a b n : Nat) (ht : 0 < t) … : …
 *
 * A binder sits between the name and the colon, so the finder read both as bare mentions of keys the ledger does not
 * hold, and reported two fabricated citations on 2026-12-07. Prose that follows a key with a parenthesis is still a
 * citation: license.ts and mcp.ts write `theorem <key> (commission 110 = 2)`, and that has to stay checked. What
 * separates the two is a binder, names then a colon, straight after the bracket.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { ROOT } from './boundary.js'
import { citationsGaps, citedTheoremKeysOf } from './scripts/one-receipt.js'

test('a definition without parameters is not a citation', () => {
  assert.deepEqual(citedTheoremKeysOf('theorem hexbit_is_four_qubits : 32 * 4 = 128 := by decide'), [])
})

test('a definition with one binder is not a citation', () => {
  assert.deepEqual(citedTheoremKeysOf('theorem follow_the_coins (app : Nat) : app + coins = app + theory + practice := by rw [theory]'), [])
})

test('a definition with several names in a binder, and several binders, is not a citation', () => {
  const lean = 'theorem cooling_strictly_decreases (t a b n : Nat) (ht : 0 < t) (ha : 0 < a) (hab : a < b) : t * a ^ n * a < t * a ^ n * b :='
  assert.deepEqual(citedTheoremKeysOf(lean), [])
})

test('an implicit binder is a binder', () => {
  assert.deepEqual(citedTheoremKeysOf('theorem follow_the_coins {app : Nat} : app + coins = app + theory + practice := rfl'), [])
})

test('a bare mention is a citation', () => {
  assert.deepEqual(citedTheoremKeysOf('the width is fixed by theorem hexbit_is_four_qubits, which both obey'), ['hexbit_is_four_qubits'])
})

test('a mention followed by a parenthesis of prose is still a citation', () => {
  assert.deepEqual(citedTheoremKeysOf('theorem hexbit_is_four_qubits (32·4 = 128, 8·4 = 32), the address algebra'), ['hexbit_is_four_qubits'])
  assert.deepEqual(citedTheoremKeysOf('theorem n_qubit_dimension (n qubits span 2^n amplitudes). The'), ['n_qubit_dimension'])
})

test('the live tree cites no theorem the ledger does not hold', () => {
  assert.deepEqual(citationsGaps(), [])
})

// THE FINDER ANSWERS WHEN ASKED ALONE (2026-12-08). The reader above was a `const` written below the command dispatch
// of one-receipt, so `one-receipt citations` reached it before it existed and died on a ReferenceError, while guard
// and state, which call it later, stayed clean. The command is run here as a caller runs it.
test('one-receipt citations runs from the command line', () => {
  const r = spawnSync(process.execPath, [join(ROOT, 'dist', 'scripts', 'one-receipt.js'), 'citations'], { encoding: 'utf8' })
  assert.doesNotMatch(r.stderr, /ReferenceError/)
  assert.equal(r.status, 0, r.stderr.split('\n').slice(0, 6).join('\n'))
})
