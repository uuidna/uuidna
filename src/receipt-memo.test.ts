// receipt-memo — a receipt is served only for the ledger it was minted against; each rule has its control.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, existsSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ledgerDigest, ledgerDigestOf, mintReceipt, readReceipt, receiptPath } from './receipt-memo.js'
import type { LeanTheorem } from './theorems/generated.js'

const world = (): string => { const r = mkdtempSync(join(tmpdir(), 'receipt-')); mkdirSync(join(r, 'lean')); return r }

test('absent → null; minted under this digest → the value; the file is where the drain law says', () => {
  const root = world()
  assert.equal(readReceipt('x', root, 'd1'), null)
  const p = mintReceipt('x', { a: 1 }, root, 'd1')
  assert.equal(p, receiptPath('x', root))
  assert.ok(existsSync(p))
  assert.deepEqual(readReceipt('x', root, 'd1'), { a: 1 })
})

// THE CONTROL — a receipt for a moved ledger is never served as current.
test('a different ledger digest MISSES: stale is never current', () => {
  const root = world()
  mintReceipt('x', { a: 1 }, root, 'd1')
  assert.equal(readReceipt('x', root, 'd2'), null)
})

// THE KEY — a minted value is read from whole theorem rows (a monograph prints each docstring), so the key folds every
// field of every row. Keyed on key, statement and file alone, a drain that moved only a docstring kept the old key, and
// the publications receipt went on serving the note's old address as current.
test('the digest moves when any field of a row moves, a docstring alone included: a value never outlives its input', () => {
  const row: LeanTheorem = { key: 'k', name: 'a docstring', statement: '1 = 1', tactic: 'decide', file: 'F.lean', principle: 'p', skill: 's', cases: 1 }
  const moves: Partial<LeanTheorem>[] = [
    { key: 'k2' }, { name: 'another docstring' }, { statement: '2 = 2' }, { tactic: 'rfl' },
    { file: 'G.lean' }, { principle: 'q' }, { skill: 't' }, { cases: 2 },
  ]
  for (const m of moves) {
    assert.notEqual(ledgerDigestOf([{ ...row, ...m }]), ledgerDigestOf([row]), `moving ${Object.keys(m).join()} moves the digest`)
  }
  assert.equal(ledgerDigestOf([{ ...row }]), ledgerDigestOf([row]), 'the same rows fold to the same digest')
  // the fields are told apart, not run together: text shifted from one field into the next is a different ledger
  assert.notEqual(ledgerDigestOf([{ ...row, key: 'k1', statement: '= 1' }]), ledgerDigestOf([{ ...row, key: 'k', statement: '1= 1' }]),
    'the same characters split differently between two fields fold apart')
})

test('the ledger digest is deterministic within a process and shaped like an address', () => {
  assert.equal(ledgerDigest(), ledgerDigest())
  assert.match(ledgerDigest(), /^[0-9a-f-]{36}$/)
})

test('a corrupt receipt file reads as absent, not as a crash', () => {
  const root = world()
  writeFileSync(receiptPath('x', root), '{not json')
  assert.equal(readReceipt('x', root, 'd1'), null)
})

// THE EDGE — no filesystem: a read falls through to the baked receipts, and a mint refuses by name.
test('with no filesystem a read misses to the baked receipts and a mint refuses by name; on the host both work', () => {
  const root = world()
  mintReceipt('x', { a: 1 }, root, 'd1')
  assert.deepEqual(readReceipt('x', root, 'd1'), { a: 1 }, 'the host reads the file it minted')
  assert.equal(readReceipt('x', root, 'd1', null), null, 'the edge has no file to read and nothing baked under x')
  assert.throws(() => mintReceipt('y', 1, root, 'd1', null), /no filesystem/)
})
