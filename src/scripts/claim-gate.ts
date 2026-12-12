#!/usr/bin/env node
// @non-harmonic: reads the wings and the claim receipts, and makes the `seal` calls to qpu.
//
// claim-gate — green only when every theorem of every wing is in a source qpu's `lean` tool accepted, chained, and
// sealed as recorded (uuidna/uuidna#25; the judgement is src/claims-door.ts judgeClaims). Prints the census, the first
// refusals and the exact next command. Its record goes to UUIDNA_EXIT_OUT.
import { judgeClaims } from '../claims-door.js'
import { recordExit } from './exit-out.js'
import { readClaimStore, readWings, sealStore } from './claim-host.js'

const meta = recordExit('claim-gate', { census: 0, verified: 0, refusals: 0, next: '' })
const store = readClaimStore()
const { wings, uncut } = readWings(undefined, store.cuts)
const v = judgeClaims(wings, uncut, store, await sealStore(wings, store))
Object.assign(meta, { census: v.census, verified: v.verified, refusals: v.refusals.length, next: v.next })
for (const r of v.refusals.slice(0, 20)) process.stdout.write(`${r.kind.padEnd(10)} ${r.subject}: ${r.detail}\n`)
if (v.refusals.length > 20) process.stdout.write(`… and ${v.refusals.length - 20} more\n`)
process.stdout.write(`claim-gate: ${v.verified} of ${v.census} theorem(s) verified by qpu's Lean, ${v.refusals.length} refusal(s) — next: ${v.next}\n`)
process.exitCode = v.ok ? 0 : 1
