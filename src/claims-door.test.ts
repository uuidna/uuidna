// claims-door · the wings cut for qpu's `lean` tool (uuidna/uuidna#25): every wing on disk cuts, every source fits the
// door, every theorem lands in a source, and the judgement refuses what it must.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from './boundary.js'
import { GENESIS, READ_MARK, SEAL_REQUEST_LIMIT, casesOf, contentsOf, halvedCut, judgeClaims, sealBytes, misread, sourceOf, unitsOf, utf8Of, wingOf, witnessCost, witnessOf, type ClaimEntry, type Wing } from './claims-door.js'
import { SOURCE_LIMIT } from './vector-lean.js'
import { receiptContentOf } from './vector-gate.js'
import { sha256Hex } from './core/crypt/index.js'

const RECEIPT = '269b5f57-e027-5f0a-95b0-a80070e7c403'

test('witnessCost is the witness length', () => {
  for (const n of [1, 2, 63, 64, 65, 200]) {
    const names = Array.from({ length: n }, (_, i) => `t_${i}_${'x'.repeat(i % 7)}`)
    assert.equal(witnessCost(n, names.reduce((s, x) => s + x.length, 0)), witnessOf(names).length, `${n} names`)
  }
  assert.equal(witnessCost(0, 0), 0)
})

test('a synthetic wing: comments travel with their theorem, references keep theorems together, a definition pins one', () => {
  const src = [
    '-- header',
    'def base : Nat := 3',
    'def uses : Nat := base + (if pinned then 1 else 0)',
    '/-- doc of a -/',
    'theorem a : base = 3 := by decide',
    'theorem b : base + 1 = 4 := by',
    '  have := a',
    '  decide',
    'theorem pinned : True := trivial',
    '/- prose that says',
    'theorem fake : False',
    '-/',
    'theorem c : 2 = 2 := rfl',
    '',
  ].join('\n')
  const units = unitsOf(src)
  assert.equal(units.map((u) => u.text).join(''), src, 'the units join back to the wing')
  assert.deepEqual(units.flatMap((u) => (u.theorem ? [u.theorem] : [])), ['a', 'b', 'pinned', 'c'], 'a theorem inside a block comment is prose')
  assert.match(units.find((u) => u.theorem === 'a')!.text, /^\/-- doc of a -\//)
  const w = wingOf('Synthetic', src)
  assert.deepEqual(w.always, ['pinned'])
  const tiny = wingOf('Synthetic', src, sourceOf(w, { index: 0, theorems: ['a', 'b'] }, RECEIPT).length + 64)
  const home = (t: string): number => tiny.parts.findIndex((p) => p.theorems.includes(t))
  assert.equal(home('a'), home('b'), 'b names a, so they share a source')
  for (const p of tiny.parts) assert.ok(casesOf(tiny, p).includes('pinned'), 'every source keeps the pinned theorem')
  const s = sourceOf(tiny, tiny.parts[0]!, GENESIS)
  assert.match(s, /^-- after genesis\nimport Lean\n-- header\n/)
  assert.match(s, /run_cmd uuidna_claims_axiom_free \[``/)
})

test('every source ends with a read check whose counts are its own UTF-8 bytes and characters', () => {
  const src = 'def word : String := "четири ∧ 𝔽"\ntheorem w : word.length = 10 := by decide\n'
  const w = wingOf('W', src)
  for (const after of [GENESIS, RECEIPT]) {
    const s = sourceOf(w, w.parts[0]!, after)
    const m = /run_cmd uuidna_claims_read_whole (\d+) (\d+)\n$/.exec(s)
    assert.ok(m, 'the read check is the last line')
    assert.equal(Number(m[1]), Buffer.byteLength(s, 'utf8'), 'bytes as Lean counts them')
    assert.equal(Number(m[2]), [...s].length, 'characters as Lean counts them, an astral one once')
    assert.ok(s.indexOf('run_cmd uuidna_claims_axiom_free') < s.indexOf('run_cmd uuidna_claims_read_whole'), 'the read check comes after the witness')
  }
  assert.deepEqual(utf8Of('a∧𝔽'), [1 + 3 + 4, 3])
  assert.equal(misread([{ line: 9, column: 0, severity: 'error', text: `${READ_MARK} Lean read 463 bytes in 455 characters, but 1462 bytes in 454 characters were sent` }]), true)
  assert.equal(misread([{ line: 9, column: 0, severity: 'error', text: 'expected token' }]), false)
  assert.equal(misread([]), false)
})

test('a cut caps the theorems per source, keeps theorems that name each other together, and halves to one', () => {
  const src = ['def k : Nat := 1', ...Array.from({ length: 7 }, (_, i) => `theorem t${i} : k = 1 := rfl`), 'theorem u : k = 1 := t0', ''].join('\n')
  assert.equal(wingOf('W', src).parts.length, 1, 'uncut, the wing is one source')
  const w = wingOf('W', src, undefined, 3)
  assert.ok(w.parts.every((p) => p.theorems.length <= 3 || p.theorems.includes('u')), JSON.stringify(w.parts))
  assert.equal(w.parts.findIndex((p) => p.theorems.includes('t0')), w.parts.findIndex((p) => p.theorems.includes('u')), 'u names t0, so they share a source')
  assert.deepEqual(w.parts.flatMap((p) => p.theorems).sort(), ['t0', 't1', 't2', 't3', 't4', 't5', 't6', 'u'], 'every theorem placed once')
  assert.equal(halvedCut({ index: 0, theorems: ['a', 'b', 'c', 'd', 'e'] }), 3)
  assert.equal(halvedCut({ index: 0, theorems: ['a', 'b'] }), 1)
  assert.equal(halvedCut({ index: 0, theorems: ['a'] }), null, 'one theorem cannot be cut smaller')
})

test('every wing on disk cuts, every source fits the door, every theorem is in exactly one source', () => {
  const dir = join(ROOT, 'lean')
  let theorems = 0, sources = 0
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.lean'))) {
    const src = readFileSync(join(dir, f), 'utf8')
    const units = unitsOf(src)
    assert.equal(units.map((u) => u.text).join(''), src, `${f} joins back`)
    const declared = (src.match(/^theorem\s/gm) ?? []).length
    const w = wingOf(f, src)
    const placed = w.parts.flatMap((p) => p.theorems)
    assert.equal(placed.length + w.always.length, new Set([...placed, ...w.always]).size, `${f}: no theorem placed twice`)
    assert.ok(placed.length + w.always.length <= declared, `${f}: no theorem invented`)
    for (const p of w.parts) {
      const s = sourceOf(w, p, RECEIPT)
      assert.ok(s.length <= SOURCE_LIMIT, `${f}#${p.index} is ${s.length} characters`)
      // and its receipt, which the seal door takes in one body: the source with the wrapper a receipt adds
      const body = sealBytes(receiptContentOf({ messages: [], ok: true, source: s, toolchain: 'leanprover/lean4:v4.33.0' }))
      assert.ok(body <= SEAL_REQUEST_LIMIT, `${f}#${p.index}: its receipt is ${body} bytes, past the ${SEAL_REQUEST_LIMIT} the seal door answers`)
      sources++
    }
    theorems += placed.length + w.always.length
  }
  assert.ok(theorems > 1000 && sources >= readdirSync(dir).filter((x) => x.endsWith('.lean')).length, `${theorems} theorems in ${sources} sources`)
})

test('the judgement: green only for an accepted, chained, sealed source per part', () => {
  const src = 'def k : Nat := 1\ntheorem one : k = 1 := by decide\ntheorem two : k + 1 = 2 := by decide\n'
  const w: Wing = wingOf('W', src)
  const wings = new Map([['W', w]])
  const entryOf = (p: number, after: string, receipt: string, ok = true): ClaimEntry =>
    ({ wing: 'W', part: p, cases: casesOf(w, w.parts[p]!), after, ok, messages: ok ? [] : ['error'], toolchain: 'leanprover/lean4:v4.33.0', receipt,
      sha256: sha256Hex(receiptContentOf({ messages: ok ? [] : ['error'], ok, source: sourceOf(w, w.parts[p]!, after), toolchain: 'leanprover/lean4:v4.33.0' })) })
  const store = { entries: w.parts.map((p, i) => entryOf(p.index, i ? `r${i - 1}` : GENESIS, `r${i}`)) }
  const sealed = store.entries.map((e) => ({ address: e.receipt, sha256: e.sha256 }))
  const green = judgeClaims(wings, new Map(), store, sealed)
  assert.equal(green.ok, true, JSON.stringify(green.refusals))
  assert.equal(green.verified, green.census)

  assert.equal(judgeClaims(wings, new Map(), store, null).ok, false, 'an unreached qpu verifies nothing')
  assert.equal(judgeClaims(wings, new Map(), { entries: [] }, []).refusals[0]!.kind, 'unverified')
  assert.equal(judgeClaims(wings, new Map(), store, sealed.map((s) => ({ ...s, sha256: 'other' }))).refusals[0]!.kind, 'drift')
  const rejected = { entries: [entryOf(0, GENESIS, 'r0', false), ...store.entries.slice(1)] }
  assert.equal(judgeClaims(wings, new Map(), rejected, sealed).refusals[0]!.kind, 'rejected')
  const unchained = { entries: store.entries.map((e) => ({ ...e, after: 'elsewhere' })) }
  assert.equal(judgeClaims(wings, new Map(), unchained, sealed).refusals[0]!.kind, 'chain')
  assert.equal(judgeClaims(wings, new Map([['Big', 'too large']]), store, sealed).refusals[0]!.kind, 'uncut')
  // checked, never trusted: the hash is recomputed here over the sealed content, so a seal answer that only echoes the
  // store cannot pass a hash written by hand: the recomputed hash differs from the written one (the owner's word relayed 2026-12-11)
  const forged = { entries: store.entries.map((e, i) => (i ? e : { ...e, sha256: 'f'.repeat(64) })) }
  const echoed = judgeClaims(wings, new Map(), forged, forged.entries.map((e) => ({ address: e.receipt, sha256: e.sha256 })))
  assert.equal(echoed.refusals[0]!.kind, 'tampered', JSON.stringify(echoed.refusals))
  assert.match(echoed.refusals[0]!.detail, /hashes here to/)
})

// THE GATE SAYS WHY A RECEIPT CANNOT BE CHECKED, AND KEEPS WHAT CAN (2026-12-21). qpu's edge answers HTTP 403
// mcp_access_denied to a `seal` body past 65,000 bytes, and 233 of 526 receipt contents are that large alone. The gate
// sent them anyway, one 403 aborted the seal of every text, and the whole census read "0 verified" under "qpu was not
// reached" — true of no claim. A receipt the door cannot take (because the host refuses its size with a 403) is now named `unsealable` by its size, and the claims that
// do seal still count.
test('a receipt past the door\'s request limit is unsealable, named by its size, and does not blank the rest', () => {
  const toolchain = 'leanprover/lean4:v4.33.0'
  const small: Wing = wingOf('Small', 'def k : Nat := 1\ntheorem one : k = 1 := by decide\n')
  // cut at the Lean door's own limit, as the wings were before the receipt's room was left (an old receipt that is past the seal door)
  const big: Wing = wingOf('Big', `def k : Nat := 1\n-- ${'x'.repeat(64_500)}\ntheorem two : k + 1 = 2 := by decide\n`, SOURCE_LIMIT)
  const entryOf = (w: Wing, receipt: string): ClaimEntry => {
    const p = w.parts[0]!
    return { wing: w.name, part: p.index, cases: casesOf(w, p), after: GENESIS, ok: true, messages: [], toolchain, receipt,
      sha256: sha256Hex(receiptContentOf({ messages: [], ok: true, source: sourceOf(w, p, GENESIS), toolchain })) }
  }
  const store = { entries: [entryOf(small, 'r-small'), entryOf(big, 'r-big')] }
  const wings = new Map([['Small', small], ['Big', big]])
  assert.ok(sealBytes(contentsOf(wings, store)[1]!) > SEAL_REQUEST_LIMIT, 'positive control: the big receipt is past the limit')
  assert.ok(sealBytes(contentsOf(wings, store)[0]!) <= SEAL_REQUEST_LIMIT, 'positive control: the small one fits')
  // the gate's host sends only what fits, and leaves the rest null in order (claim-host sealAll)
  const sealed = [{ address: 'r-small', sha256: store.entries[0]!.sha256 }, null]
  const v = judgeClaims(wings, new Map(), store, sealed)
  assert.equal(v.refusals.length, 1, JSON.stringify(v.refusals))
  assert.equal(v.refusals[0]!.kind, 'unsealable')
  assert.equal(v.refusals[0]!.subject, 'Big#0')
  assert.match(v.refusals[0]!.detail, /bytes, past the 65000 qpu's door answers/)
  assert.equal(v.verified, 1, 'the claim that did seal still counts')
  assert.equal(v.ok, false, 'an unchecked receipt keeps the gate RED: unsealable is a refusal, never a pass')
  assert.deepEqual(v.valid, [true, false])
  // CONTROL: a seal the host could not ask for at all is still `unmeasured`, never `unsealable`
  assert.equal(judgeClaims(wings, new Map(), store, null).refusals[0]!.kind, 'unmeasured')
  // CONTROL: a small receipt with no seal is drift, not unsealable
  assert.equal(judgeClaims(new Map([['Small', small]]), new Map(), { entries: [entryOf(small, 'r-small')] }, [null]).refusals[0]!.kind, 'drift')
})
