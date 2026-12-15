// hand-kept — WHICH WINGS NO GENERATOR WROTE IS READ FROM THE TREE, NOT FROM A LIST (uuidna/uuidna#17, 2026-12-07).
//
// lean-all proved the generated wings and a typed list of six hand-written names. Measured that day: three of the
// six names no longer existed, and lean/45bcb8b0.lean — a sealed lead no generator writes — was on no list, so its
// seventeen theorems stood in the ledger while the prove pass never read the file and proof-cache.json held no
// receipt for it. The first line emit() writes is the one test of who wrote a wing, so the set is derived from it.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { GENERATED_HEADER, handKeptOf, readProofCache, proofEntryValid, ROOT } from './scripts/lean-gen.js'
import { toUuid } from './address.js'

const LEAN = join(ROOT, 'lean')
const wings = (): { file: string; text: string }[] =>
  readdirSync(LEAN).filter((f) => f.endsWith('.lean')).sort().map((file) => ({ file, text: readFileSync(join(LEAN, file), 'utf8') }))

test('a wing whose first line is emit\'s header was written by a generator; any other first line is kept by hand', () => {
  const generated = { file: 'Cern.lean', text: '-- lean/Cern.lean — GENERATED. CERN OPEN DATA — the published integers.\n\ntheorem a : 1 = 1 := by decide\n' }
  const ported = { file: 'Vortex.lean', text: '-- lean/Vortex.lean — the vortex theorems, PORTED into plain Lean 4.\ntheorem b : 2 = 2 := by decide\n' }
  const lead = { file: '45bcb8b0.lean', text: '-- lean/Leadde5612a2.lean — SEALED LEAD de5612a2 of lean/leads.json (trial #1).\n' }
  assert.ok(GENERATED_HEADER.test(generated.text.split('\n')[0]!))
  assert.deepEqual(handKeptOf([ported, generated, lead]), ['45bcb8b0.lean', 'Vortex.lean'], 'sorted, the generated wing left out')
  assert.deepEqual(handKeptOf([{ file: 'Late.lean', text: 'theorem c : 3 = 3 := by decide\n-- lean/Late.lean — GENERATED. only the first line decides\n' }]), ['Late.lean'])
})

test('every wing of this tree no generator wrote carries a kernel receipt for its current text', () => {
  const kept = handKeptOf(wings())
  assert.ok(kept.length > 0, 'the algebra this ledger starts from is kept by hand, so the set is not empty')
  const cache = readProofCache()
  const unread = kept.filter((f) => !proofEntryValid(cache[f], f, toUuid(readFileSync(join(LEAN, f), 'utf8'))))
  assert.deepEqual(unread, [], 'a hand-kept wing with no receipt is in the ledger and was never read by the prove pass: npm run lean')
})
