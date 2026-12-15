// receipts-current — the drain leaves every cross-gateway receipt CURRENT on the tree it commits. A receipt is served
// only while the ledger, its inputs, its program and the files it read have not moved (receipt-memo); one the drain
// minted and then moved past would be recomputed on every read, the 215 s and 191 s the receipts exist to save. Like a
// bake that lags its source, a receipt that lags its tree fails here, with the command that re-mints it.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PUBLICATIONS_READS } from './publish.js'
import { DECODE_READS } from './quantum-audit-ratios.js'
import { ledgerDigest, readReceipt, type Reads } from './receipt-memo.js'
import { ROOT, hostFs } from './boundary.js'

test('the drain leaves the publications, coverage and decode receipts current: each is served on the tree it committed', () => {
  const receipts: [string, Reads][] = [['publications', PUBLICATIONS_READS], ['coverage', PUBLICATIONS_READS], ['decode', DECODE_READS]]
  for (const [name, reads] of receipts) {
    assert.notEqual(readReceipt(name, ROOT, ledgerDigest(), hostFs, reads), null,
      `lean/${name}-receipt.json is not current on this tree; re-mint it: npm run x -- gen-receipts`)
  }
})
