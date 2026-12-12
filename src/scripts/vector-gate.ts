#!/usr/bin/env node
// @non-harmonic: reads the vector catalog and lean/vectors, asks qpu, prints, and exits with the verdict.
//
// vector-gate — the hooks' door for uuidna/uuidna#26: pre-commit and pre-push run it before their fuse, and it exits
// non-zero while a single vector is unverified by Lean (src/vector-gate.ts says what verified means). One qpu call:
// `seal {texts, brief}` over every receipt's content. Its record goes to UUIDNA_EXIT_OUT (src/exit-record.ts).
//
//   node dist/scripts/vector-gate.js            the cheap check: receipts sealed as recorded
//   node dist/scripts/vector-gate.js --prove    the strong one: every source re-run through qpu's `lean`, same receipt
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from '../boundary.js'
import { judgeVectors, receiptContentOf, type SealItem } from '../vector-gate.js'
import { recordExit } from './exit-out.js'
import { inlineHits, lean, readCatalog, readStore, sealBrief } from './vector-host.js'

const meta = recordExit('vector-gate', { census: 0, verified: 0, refusals: 0, next: '' as string })
const prove = process.argv.includes('--prove')

const catalog = readCatalog()
const store = readStore()
const files = new Map<string, string>()
for (const e of store.entries) { const p = join(ROOT, e.file); if (existsSync(p)) files.set(e.file, readFileSync(p, 'utf8')) }
const contents = store.entries.map((e) => receiptContentOf({ messages: e.messages, ok: e.ok, source: files.get(e.file) ?? '', toolchain: e.toolchain }))

let seal: SealItem[] | null = null
try { seal = await sealBrief(contents) } catch (e) { process.stderr.write(`vector-gate: qpu seal — ${(e as Error).message}\n`) }

if (prove && seal) {
  for (const [i, e] of store.entries.entries()) {
    const a = await lean(files.get(e.file) ?? '')
    if (!a.ok || a.receipt?.address !== e.receipt) seal[i] = { address: a.receipt?.address ?? 'rejected', sha256: 'not re-proved' }
  }
}

const v = judgeVectors(catalog, inlineHits(catalog), store, files, seal)
Object.assign(meta, { census: v.census, verified: v.verified, refusals: v.refusals.length, next: v.next })
const tally = new Map<string, number>()
for (const r of v.refusals) tally.set(r.kind, (tally.get(r.kind) ?? 0) + 1)
process.stdout.write(`vector-gate${prove ? ' --prove' : ''}: ${v.verified}/${v.census} vectors verified by Lean`
  + (v.ok ? ' — GREEN\n' : ` — RED (${[...tally].map(([k, n]) => `${n} ${k}`).join(', ')})\n`))
for (const r of v.refusals.slice(0, 20)) process.stdout.write(`  ${r.kind.padEnd(10)} ${r.subject} — ${r.detail}\n`)
if (v.refusals.length > 20) process.stdout.write(`  … and ${v.refusals.length - 20} more\n`)
process.stdout.write(`next: ${v.next}\n`)
process.exitCode = v.ok ? 0 : 1
