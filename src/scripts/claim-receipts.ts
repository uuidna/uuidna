#!/usr/bin/env node
// @non-harmonic: writes lean/claims/receipts.json, and speaks to qpu's door.
//
// claim-receipts — checks every wing's sources through qpu's `lean` tool (uuidna/uuidna#25), each source opening
// `-- after <the receipt before it>` in its wing. By default it checks one source at a time, so the prover's second
// slot stays free for others; `--slots=2` checks two wings at once when nobody else needs the prover (qpu runs two
// checks at a time). A stored receipt that qpu still seals to the same address for the source as the wing stands today
// is kept with no new call. A wing stops at its first rejected source and prints the prover's messages; the other wings
// go on. The store is written after every source, so a run that is stopped keeps what it established.
//
//   npm run x -- claim-receipts [--wing=<Name>,…] [--max=<n new checks>] [--slots=<1|2>]
//
// Its record goes to UUIDNA_EXIT_OUT.
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { ROOT } from '../boundary.js'
import { CLAIMS_STORE, GENESIS, casesOf, halvedCut, judgeClaims, misread, sourceOf, wingOf, type ClaimEntry, type ClaimStore, type Wing } from '../claims-door.js'
import { recordExit } from './exit-out.js'
import { readClaimStore, readWings, sealStore } from './claim-host.js'
import { noVerdictOf, verdictOf, type LeanAnswer } from './vector-host.js'

const arg = (k: string): string | undefined => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3)
const only = arg('wing') ? new Set(arg('wing')!.split(',')) : undefined
const max = Number(arg('max') ?? Infinity)
/** how many wings go through the prover at once: qpu's `lean` tool runs two checks at a time and queues the rest */
const slots = Math.min(2, Math.max(1, Number(arg('slots') ?? 1) || 1))
/** --dump=<dir> writes every source this run sends, as <wing>-<part>.lean, so a rejection can be read line by line */
const dump = arg('dump')

const meta = recordExit('claim-receipts', { wings: 0, sources: 0, checked: 0, kept: 0, rejected: [] as string[], noVerdict: [] as string[], uncut: [] as string[], recut: [] as string[], misread: [] as string[], next: '' })
const prior = readClaimStore()
/** each wing's cut as the store records it; a time_limit answer halves a wing's cut, and the store keeps it */
const cuts: Record<string, number> = { ...prior.cuts }
const { wings, uncut } = readWings(only, cuts)
meta.wings = wings.size
meta.uncut = [...uncut.keys()]
for (const [w, why] of uncut) process.stdout.write(`UNCUT ${w}: ${why}\n`)

const seal = await sealStore(wings, prior)
const { valid } = judgeClaims(wings, uncut, prior, seal)
const keptAt = new Map<string, ClaimEntry>()
prior.entries.forEach((e, i) => { if (valid[i]) keptAt.set(`${e.wing}#${e.part}`, e) })
// a wing's entries are replaced only once this run has gone through it; every other wing's stay as they were
const out = new Map<string, ClaimEntry[]>()
for (const e of prior.entries) out.set(e.wing, [...(out.get(e.wing) ?? []), e])

/** how many more times a source Lean says it misread is asked */
const MISREADS = 3
/** the waits before asking again, in seconds: the door says a starting container answers within minutes */
const WAITS = [30, 60, 120, 240]
/** set when the prover stayed unreachable through every wait: the sources after it would fail the same way */
let unreachable = false

/** one source through the prover: vector-host's verdictOf, sealed on the spot, and its noVerdictOf on a throw, so the
 *  vectors and the claims read the door one way. "time_limit" comes back as itself: Lean did not decide the source in
 *  300 s, so its wing is cut finer. Any other no-verdict says nothing about the source (measured 2026-12-08: the
 *  network cut the call with EHOSTUNREACH; qpu answered prover_unavailable, "a container that is starting answers
 *  within minutes, so ask again"), so it is asked again after each wait; a source that still gets no verdict is
 *  reported and its wing stops, and the run stops too, since the sources after it would fail the same way.
 *  NOT CAUGHT BY ANY SEAL, measured 2026-12-08: the same 20,056-character Cipher#0 source was rejected once ("expected
 *  token" at 20:82, on a `∧`) and accepted once, and BOTH receipts seal to it exactly. The receipt binds the text sent,
 *  not the text Lean read, so the verdict itself can be wrong; qpu lead lean-door-checks-its-own-text. */
async function check(source: string, where: string): Promise<(LeanAnswer & { sha256: string }) | 'time_limit' | null> {
  for (let i = 0; ; i++) {
    try { return await verdictOf(source) } catch (e) {
      const why = (e as Error).message.slice(0, 300)
      const none = noVerdictOf(e)
      if (none.code === 'time_limit') return 'time_limit'
      if (none.retryable && i < WAITS.length) {
        process.stdout.write(`  ${where}: no verdict (${none.code}), asking again in ${WAITS[i]} s: ${why}\n`)
        await new Promise((r) => setTimeout(r, WAITS[i]! * 1000))
        continue
      }
      unreachable = none.retryable
      process.stdout.write(`  ${where}: no verdict (${none.code}): ${why}\n`)
      return null
    }
  }
}

const write = (): void => {
  const entries = [...out.keys()].sort().flatMap((w) => out.get(w)!)
  mkdirSync(dirname(join(ROOT, CLAIMS_STORE)), { recursive: true })
  const store: ClaimStore = Object.keys(cuts).length ? { entries, cuts } : { entries }
  writeFileSync(join(ROOT, CLAIMS_STORE), JSON.stringify(store, null, 1) + '\n')
}

let stop = false
/** new checks started, against --max: counted before the call, so two slots never start more than max */
let asked = 0

/** one wing's sources in order, each chained after the one before; the store is written after every new receipt.
 *  The wing's stored entries are replaced by the ones this run has: a source this run re-checks gets a new receipt,
 *  so the stored entries after it chained after a receipt that no longer stands. */
async function throughWing(w: Wing): Promise<void> {
  const entries: ClaimEntry[] = []
  let after = GENESIS
  for (const p of w.parts) {
    const cases = casesOf(w, p)
    const old = keptAt.get(`${w.name}#${p.index}`)
    let e: ClaimEntry
    if (old && old.after === after && old.cases.join() === cases.join()) { e = old; meta.kept++ }
    else {
      // the sources after this one chain after a receipt this run will not get, so the wing keeps what it has
      if (stop || asked >= max) { stop = true; break }
      asked++
      const source = sourceOf(w, p, after)
      if (dump) { mkdirSync(dump, { recursive: true }); writeFileSync(join(dump, `${w.name}-${p.index}.lean`), source) }
      const t0 = Date.now()
      let a = await check(source, `${w.name}#${p.index}`)
      meta.checked++
      // Lean's read check failed: it checked another text than the one sent (the door split a character), so the
      // answer is reported with its receipt and the source is asked again
      for (let k = 0; a && a !== 'time_limit' && misread(a.messages ?? []) && k < MISREADS; k++) {
        meta.misread.push(`${w.name}#${p.index} → ${a.receipt.address}`)
        process.stdout.write(`  MISREAD ${w.name}#${p.index} → ${a.receipt.address}: ${(a.messages ?? []).map((m) => JSON.stringify(m).slice(0, 300)).join(' | ')}\n`)
        a = await check(source, `${w.name}#${p.index}`)
        meta.checked++
      }
      if (a && a !== 'time_limit' && misread(a.messages ?? [])) {
        process.stdout.write(`  no verdict: ${w.name}#${p.index} was misread by the door ${MISREADS + 1} times in a row\n`)
        meta.noVerdict.push(`${w.name}#${p.index}`)
        break
      }
      if (a === 'time_limit') {
        // Lean did not decide this source in 300 s: the wing is cut again at half this part's theorems and gone
        // through from genesis, since every part after the first changes with the cut
        const most = halvedCut(p)
        if (most === null) {
          process.stdout.write(`  no verdict: ${w.name}#${p.index} keeps ${p.theorems.length} theorem(s) beside the wing's ${w.always.length} kept in every source, and Lean did not decide it in 300 s — no cut makes it smaller\n`)
          meta.noVerdict.push(`${w.name}#${p.index}`)
          break
        }
        cuts[w.name] = most
        const again = wingOf(w.name, w.units.map((u) => u.text).join(''), undefined, most)
        wings.set(w.name, again)
        meta.recut.push(`${w.name}@${most}`)
        process.stdout.write(`  time_limit ${w.name}#${p.index}: Lean did not decide its ${p.theorems.length} theorems in 300 s — cut again at ${most} per source, ${again.parts.length} sources\n`)
        out.set(w.name, [])
        write()
        return throughWing(again)
      }
      if (!a) { meta.noVerdict.push(`${w.name}#${p.index}`); if (unreachable) stop = true; break }
      e = { wing: w.name, part: p.index, cases, after, ok: a.ok, messages: a.messages ?? [], toolchain: a.toolchain, receipt: a.receipt.address, sha256: a.sha256 }
      process.stdout.write(`${a.ok ? 'accepted' : 'REJECTED'} ${w.name}#${p.index} (${cases.length} theorems, ${source.length} chars, ${a.ms} ms, ${Date.now() - t0} ms round trip) → ${e.receipt}\n`)
      out.set(w.name, [...entries, e])
      write()
    }
    entries.push(e)
    after = e.receipt
    if (!e.ok || e.messages.length) {
      meta.rejected.push(`${w.name}#${p.index}`)
      for (const m of e.messages) process.stdout.write(`  ${JSON.stringify(m).slice(0, 600)}\n`)
      break
    }
  }
  out.set(w.name, entries)
}

const queue = [...wings.values()]
await Promise.all(Array.from({ length: slots }, async () => {
  for (let w = queue.shift(); w && !stop; w = queue.shift()) await throughWing(w)
}))
write()
meta.sources = [...wings.values()].reduce((n, w) => n + w.parts.length, 0)
meta.next = meta.rejected.length ? `fix ${meta.rejected[0]} (messages above), then npm run x -- claim-receipts`
  : meta.noVerdict.length || asked >= max ?'npm run x -- claim-receipts   # to go on from where this run stopped'
  : 'npm run x -- claim-gate'
process.stdout.write(`claim-receipts: ${meta.wings} wing(s), ${meta.sources} source(s), ${meta.checked} checked by qpu, ${meta.kept} kept, ${meta.rejected.length} rejected, ${meta.uncut.length} uncut, ${meta.recut.length} cut again, ${meta.misread.length} misread by the door — next: ${meta.next}\n`)
process.exitCode = meta.rejected.length || meta.uncut.length || meta.noVerdict.length ? 1 : 0
