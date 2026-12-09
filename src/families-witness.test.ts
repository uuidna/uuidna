/**
 * EVERY WITNESS A FAMILY THEOREM SEALS IS ONE THE KERNEL COULD REFUSE.
 *
 * lean-families writes one theorem per family: the conjunction of the witnesses the family's own test states, each the
 * formula read at the test's arguments. A test that calls a formula with 0 or 1 gets back its other argument, and the
 * witness prints as `a + 0 = a`, `a × 1 = a` or `a ÷ 1 = a`. Those hold for every a, so they say nothing of the method.
 * On 2026-12-07 the padding census named 441 of them across the family wings, 47% of everything it reported. The emitter
 * already refused the nearest case (a formula that is the identity on its witness); this holds the whole class at nothing,
 * read from the wings the kernel signed.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from './scripts/api.js'
import { paddingCensus } from './padding-conjunct.js'

const LEAN = join(ROOT, 'lean')

test('no family wing seals a witness that holds whatever its numerals are', () => {
  const wings = readdirSync(LEAN).filter((f) => /^Families[A-Z]\.lean$/.test(f)).sort()
  const sealed = wings.flatMap((file) =>
    [...readFileSync(join(LEAN, file), 'utf8').matchAll(/^theorem (fam_\w+) : (.*) := by decide$/gm)]
      .map((m) => ({ key: m[1]!, statement: m[2]!, file })))
  assert.ok(sealed.length > 500, `the family wings were read: ${sealed.length} theorems in ${wings.length} wings`)
  const findings = paddingCensus(sealed).findings
  assert.deepEqual(findings.slice(0, 5).map((f) => `${f.key}: ${f.conjunct}`), [], `${findings.length} padded witness(es)`)
})
