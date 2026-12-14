#!/usr/bin/env node
// gen-receipts — MINT THE CROSS-GATEWAY RECEIPTS ONCE PER LEDGER STATE (a reconcile drain; nothing else writes them).
// coverage: the publications projection (file + theorem keys), 215 s to compose, 9 ms to read. decode: uuidnaDecode(),
// 191 s to walk, O(1) to read. Both keyed on ledgerDigest() and on what each reads beyond it (its inputs, its program
// and the files the boundary recorded): any of those moved makes every gateway miss until this re-mints.
import { PUBLICATIONS_READS, publications } from '../publish.js'
import { DECODE_READS, uuidnaDecode } from '../quantum-audit-ratios.js'
import { ledgerDigest, mintReceipt } from '../receipt-memo.js'
import { ROOT, hostFs } from '../boundary.js'

const key = ledgerDigest()
const pubs = publications()
const rich = mintReceipt('publications', pubs, ROOT, key, hostFs, PUBLICATIONS_READS)
const coverage = mintReceipt('coverage', pubs.map((p) => ({ file: p.file, theorems: p.theorems })), ROOT, key, hostFs, PUBLICATIONS_READS)
const decode = mintReceipt('decode', uuidnaDecode(), ROOT, key, hostFs, DECODE_READS)
console.log(`✓ gen-receipts — minted under ledger ${key.slice(0, 8)}: ${rich} · ${coverage} · ${decode}`)
