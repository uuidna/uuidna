import { test } from 'node:test'
import assert from 'node:assert/strict'
import { receiptIsoOf, isoAllOf, timeFieldsOf, isoCallerFailures, ISO_9834_8_VERSIONS, type IsoSealInput } from './receipt-iso.js'
import { receiptGateOf, theoremLinkOf, theoremLinkResolves, receiptSealOf, leanHexOf, leanDepsOf } from './refusal-trials.js'
import { sealedAddressOf, sealedKeyAt } from './theorems/index.js'
import { handleOf } from './handle.js'

const seal: IsoSealInput = { authentic: true, witnessesSealed: true, linksResolve: true, addressCarried: null, auditLink: null }

test('the three-valued conjunction: a decided failure wins, then undecided, then all met', () => {
  assert.equal(isoAllOf([true, true]), true)
  assert.equal(isoAllOf([true, null]), null)
  assert.equal(isoAllOf([null, false, true]), false)
  assert.equal(isoAllOf([]), true)
})

test('every score is recomputed from its clauses, and the totals are the sums', () => {
  const r = receiptIsoOf({ kind: 'law', n: 1 }, seal)
  for (const s of r.standards) {
    assert.equal(s.met + s.failed + s.undecided, s.clauses.length)
    assert.equal(s.score, `${s.met}/${s.clauses.length}`)
    assert.equal(s.holds, isoAllOf(s.clauses.map((c) => c.holds)))
  }
  assert.equal(r.total, r.standards.reduce((a, s) => a + s.clauses.length, 0))
  assert.equal(r.met, r.standards.reduce((a, s) => a + s.met, 0))
  assert.equal(r.holds, isoAllOf(r.standards.flatMap((s) => s.clauses.map((c) => c.holds))))
  assert.deepEqual(r.standards.map((s) => s.standard), ['ISO 8601', 'ISO/IEC 9834-8', 'ISO 15489', 'ISO 14641', 'ISO/IEC 27037', 'ISO/IEC 27001'])
  assert.match(r.sha256, /^[0-9a-f]{64}$/)
})

test('ISO 8601: nothing to check is undecided; a good time passes; a bad or numeric one fails', () => {
  const none = receiptIsoOf({ kind: 'law' }, seal).standards[0]!
  assert.deepEqual(none.clauses.map((c) => c.holds), [null, null, null], 'a receipt with no time field is undecided, never compliant')
  const good = receiptIsoOf({ startedAt: '2026-12-01T16:44:00Z' }, seal).standards[0]!
  assert.deepEqual(good.clauses.map((c) => c.holds), [true, true, true])
  const bad = receiptIsoOf({ startedAt: '01/12/2026', finished: 1764607440000 }, seal)
  assert.deepEqual(bad.standards[0]!.clauses.map((c) => c.holds), [false, null, false])
  assert.equal(isoCallerFailures(bad).length, 2, 'the depositor can fix its own time fields, so the gate names them')
  assert.deepEqual(timeFieldsOf({ a: { created_at: 'x' }, rows: [{ timestamp: 1 }] }).map((f) => f.path), ['a.created_at', 'rows[0].timestamp'])
})

test('ISO/IEC 9834-8: the variant passes and the version 8 address is reported as not registered by the 2014 edition', () => {
  const r = receiptIsoOf({ kind: 'law', n: 1 }, seal)
  const s = r.standards[1]!
  assert.equal(r.address[14], '8', 'toUuid writes version 8 (RFC 9562)')
  assert.deepEqual(s.clauses.map((c) => c.holds), [true, true, ISO_9834_8_VERSIONS.includes(8), true])
  assert.equal(s.holds, false, 'a decided, computed failure of one clause; the rest of the record still scores')
})

test('organisational clauses are undecided with a reason, never met', () => {
  const r = receiptIsoOf({ kind: 'law', n: 1 }, seal)
  const org = r.standards.flatMap((s) => s.clauses).filter((c) => /organisational|competent/.test(c.clause))
  assert.ok(org.length >= 2)
  for (const c of org) assert.equal(c.holds, null, c.clause)
})

test('theorem links: the hex is Lean\'s algebra or undecided, never a hash of text; a tampered link fails', () => {
  const key = sealedKeyAt(0)!
  const link = theoremLinkOf(0, key)
  assert.equal(link.hex, leanHexOf(key), 'the hex is read from what Lean emitted for the row, nothing else')
  assert.equal(link.deps, leanDepsOf(key))
  assert.notEqual(link.hex, link.ledgerAddress?.replace(/-/g, ''), 'the text address never stands in for the hex')
  assert.equal(link.ledgerAddress, sealedAddressOf(key))
  assert.ok(link.door!.endsWith(`/${handleOf(link.ledgerAddress!)}`))
  // with no Lean hex in the row, Lean → hex → Lean has nothing algebraic to check: undecided, not true
  assert.equal(theoremLinkResolves(link), link.hex === null ? null : true)
  assert.equal(theoremLinkResolves({ ...link, ledgerAddress: sealedAddressOf(sealedKeyAt(1)!)! }), false)
  assert.equal(theoremLinkResolves({ ...link, hex: '0'.repeat(32) }), false, 'a forged hex is refused')
  assert.equal(theoremLinkResolves(theoremLinkOf(0, 'no_such_theorem_anywhere')), false)
})

test('the receipt gate: seal, links and ISO computed together; only the caller-fixable failures refuse', () => {
  const g = receiptGateOf({ kind: 'law', n: 1 })
  assert.equal(g.sealed.seal, receiptSealOf({ kind: 'law', n: 1 }).seal)
  assert.equal(g.links.length, g.sealed.witnesses.length)
  assert.deepEqual(g.links.map((l) => l.key), g.sealed.witnesses.map((w) => w.by))
  // the surrounding theorems are the witnesses' kernel deps; while the ledger records none, that is undecided
  assert.equal(g.surroundingKnown, g.links.every((l) => l.deps !== null) ? true : null)
  assert.equal(g.surrounding.length, g.links.reduce((a, l) => a + (l.deps?.length ?? 0), 0))
  assert.notEqual(g.linksResolve, false)
  assert.equal(g.admitted, g.sealed.legal && g.linksResolve !== false && g.callerFailures.length === 0)
  assert.equal(g.admitted, true)
  const bad = receiptGateOf({ kind: 'law', at: 'yesterday' })
  assert.equal(bad.admitted, false, 'a time field that is not ISO 8601 is the depositor\'s to fix')
})
