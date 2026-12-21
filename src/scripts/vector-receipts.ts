#!/usr/bin/env node
// @non-harmonic: writes lean/vectors/*.lean and lean/vectors/receipts.json, and speaks to qpu's door.
//
// vector-receipts — checks every product's Lean source through qpu's `lean` tool, product by product in parallel workers,
// each source opening `-- after <the previous receipt of its product>` — the receipts passed to each other (uuidna/uuidna#26). A
// source whose bytes and predecessor are unchanged keeps its receipt without a new call; the first one that changes
// re-chains every source after it. A chained variant (too large for one kernel check) follows its product's single
// sources, one source per step, in step order (src/vector-lean.ts stepPartsOf). It stops at the first source the
// prover rejects and prints the prover's messages. A source the catalog no longer generates is removed (#35).
// Each answer is sealed on the spot (vector-host verdictOf): a rejection the door throws is recorded as the verdict it
// is, and an answer qpu does not seal to THIS source's content was given for another text and is asked again.
// Then one `seal {texts, brief}` records each receipt content's SHA-256 beside its address (qpu's fold separates
// content but is not collision-resistant; the digest is). Its record goes to UUIDNA_EXIT_OUT.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { ROOT } from '../boundary.js'
import { theoremOf } from '../vector-catalog.js'
import { PORTS, partsOf, sourceOf, stepPartsOf, stepTheoremOf, type Part } from '../vector-lean.js'
import { receiptContentOf, type ReceiptEntry } from '../vector-gate.js'
import { recordExit } from './exit-out.js'
import { STORE, leanSources, noVerdictOf, readCatalog, readStore, sealBrief, verdictOf } from './vector-host.js'
import { VECTOR_JOB } from '../vector-job.js'
import { sha256Hex } from '../core/crypt/index.js'

/** the receipts store, written whole: the entries in chain order */
function saveStore(es: readonly ReceiptEntry[]): void {
  mkdirSync(dirname(join(ROOT, STORE)), { recursive: true })
  writeFileSync(join(ROOT, STORE), JSON.stringify({ entries: es }, null, 2) + '\n')
}

const meta = recordExit('vector-receipts', { sources: 0, checked: 0, kept: 0, removed: 0, rejected: '' as string, noVerdict: '' as string, next: '' as string, fold: '' as string })
const prior = new Map(readStore().entries.map((e) => [e.file, e]))
const started = Date.now()

const catalog = readCatalog().filter((c) => PORTS[c.product.lean]).sort((a, b) => (a.product.slug < b.product.slug ? -1 : 1))
/** a product's sources in chain order: its single-check sources, then each chained variant's steps (walked once) */
const walked = new Map<string, Part[]>()
const partsIn = (c: (typeof catalog)[number]): Part[] => {
  if (!walked.has(c.product.slug)) walked.set(c.product.slug, [...partsOf(c), ...stepPartsOf(c)])
  return walked.get(c.product.slug)!
}

// EACH PRODUCT'S RECEIPTS CHAIN FROM GENESIS ON THEIR OWN (src/vector-gate.ts), so products go to qpu in parallel
// workers (uuidna/qpu#2676 asks qpu to scale its provers to match); within a product the chain stays in order
const done = new Map<string, ReceiptEntry[]>()
const priorOf = (slug: string): ReceiptEntry[] => [...prior.values()].filter((e) => e.product === slug)
/** the store, whole, in catalog order: a product reached keeps what this run has proved, one not reached keeps its prior */
const flat = (): ReceiptEntry[] => catalog.flatMap((c) => done.get(c.product.slug) ?? priorOf(c.product.slug))
let halted = false
/** how often and how long (ms, times the try) a worker waits on prover_unavailable before the run stops */
const PROVER_TRIES = 6, PROVER_WAIT_MS = 20_000

async function chainOf(c: (typeof catalog)[number]): Promise<void> {
  const mine: ReceiptEntry[] = []
  done.set(c.product.slug, mine)
  let after = 'genesis'
  for (const part of partsIn(c)) {
    if (halted) return
    const source = sourceOf(c, part, after)
    const cases = part.step ? [stepTheoremOf(part.variants[0]!, part.step)] : part.variants.map((v) => theoremOf(v))
    meta.sources++
    const old = prior.get(part.file)
    let e: ReceiptEntry
    // kept only when the file on disk — the bytes written when its receipt was recorded — is the source generated now,
    // after the same predecessor; a file edited since, or a catalog changed since, is checked again
    const path = join(ROOT, part.file)
    const onDisk = existsSync(path) ? readFileSync(path, 'utf8') : null
    if (old && old.ok && old.after === after && onDisk === source && old.cases.join() === cases.join() && JSON.stringify(old.step) === JSON.stringify(part.step)) {
      e = old
      meta.kept++
    } else {
      // THE JOB'S LIMIT (src/vector-job.ts), the same number vector-lean reads as the chain budget: no new check
      // starts once it has passed; the store keeps every receipt so far, and the next run continues from here
      if (Date.now() - started >= VECTOR_JOB.minutes * 60_000) {
        if (!halted) {
          meta.noVerdict = `${part.file}: the job's ${VECTOR_JOB.minutes}-minute limit passed`
          meta.next = 'npm run x -- vector-receipts   # continues the chains where this run stopped'
          process.stdout.write(`STOPPED before ${part.file}: the job's ${VECTOR_JOB.minutes}-minute limit (src/vector-job.ts) passed\n`)
        }
        halted = true
        return
      }
      const t0 = Date.now()
      let a: Awaited<ReturnType<typeof verdictOf>>
      // a cold or busy prover answers prover_unavailable (qpu's container pool is the limit uuidna/qpu#2676 asks to lift):
      // the worker waits and asks again, a little longer each time, before the run stops on it
      let tries = 0
      const ask = async (): Promise<Awaited<ReturnType<typeof verdictOf>>> => {
        try { return await verdictOf(source) } catch (err) {
          if (noVerdictOf(err).code !== 'prover_unavailable' || ++tries >= PROVER_TRIES || halted) throw err
          await new Promise((r) => setTimeout(r, PROVER_WAIT_MS * tries))
          return ask()
        }
      }
      try { a = await ask() } catch (err) {
        // no verdict on this source (time_limit, an unreachable or cold prover): the run stops, and its exit record
        // says why and what to run next, rather than a crash with no next command
        const why = noVerdictOf(err)
        meta.checked++
        if (!halted) {
          meta.noVerdict = `${part.file}: ${why.code}`
          meta.next = why.next
          process.stdout.write(`NO VERDICT ${part.file} (${why.code}): ${String((err as Error).message).split('\n')[0]!.slice(0, 300)}\n`)
        }
        halted = true
        return
      }
      meta.checked++
      e = { file: part.file, product: c.product.slug, cases, after, ok: a.ok, messages: a.messages, toolchain: a.toolchain, receipt: a.receipt.address, sha256: a.sha256, ...(part.step ? { step: part.step } : {}) }
      process.stdout.write(`${a.ok ? 'accepted' : 'REJECTED'} ${part.file} (${cases.length} variants, ${a.ms} ms, ${Date.now() - t0} ms round trip) → ${a.receipt.address}\n`)
    }
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, source)
    mine.push(e)
    after = e.receipt
    // the store so far, after every source: each entry carries the SHA-256 qpu sealed when it answered (verdictOf), so a
    // run stopped part-way keeps every receipt it was given, and the next run starts where it stopped. MEASURED
    // 2026-12-09: a run stopped after 114 accepted sources, 1.7 h in, had kept none, because the store was written once
    saveStore(flat())
    if (!e.ok) {
      if (!meta.rejected) {
        meta.rejected = part.file
        for (const m of e.messages) process.stdout.write(`  ${JSON.stringify(m).slice(0, 600)}\n`)
      }
      halted = true
      return
    }
  }
}

/** the pool: VECTOR_JOB.workers products at a time, each taking the next product when it finishes one */
const queue = [...catalog]
await Promise.all(Array.from({ length: VECTOR_JOB.workers }, async () => {
  for (let c = queue.shift(); c && !halted; c = queue.shift()) await chainOf(c)
}))
const entries = flat()

// a source the catalog no longer generates (its vector left the catalog, uuidna/uuidna#35) is removed, with the
// directories it leaves empty: the gate refuses a Lean source no receipt names (src/vector-gate.ts, stray)
const generated = new Set(catalog.flatMap((c) => partsIn(c).map((p) => p.file)))
for (const f of leanSources()) {
  if (generated.has(f)) continue
  rmSync(join(ROOT, f))
  meta.removed++
  process.stdout.write(`removed ${f} — the catalog no longer generates it\n`)
  for (let d = dirname(f); d.startsWith('lean/vectors/') && readdirSync(join(ROOT, d)).length === 0; d = dirname(d)) rmdirSync(join(ROOT, d))
}

// the fold, in hex: the heads of the product chains, in catalog order, folded into one digest the exit record carries
meta.fold = sha256Hex(catalog.map((c) => `${c.product.slug}:${done.get(c.product.slug)?.at(-1)?.receipt ?? priorOf(c.product.slug).at(-1)?.receipt ?? 'genesis'}`).join('\n'))
const seal = await sealBrief(entries.map((e) => receiptContentOf({ ...e, source: sourceOfEntry(e) })))
function sourceOfEntry(e: ReceiptEntry): string {
  const c = catalog.find((x) => x.product.slug === e.product)!
  return sourceOf(c, partsIn(c).find((p) => p.file === e.file)!, e.after)
}
seal.forEach((s, i) => {
  if (s.address !== entries[i]!.receipt) throw new Error(`qpu seals ${entries[i]!.file} to ${s.address}, its prover receipt is ${entries[i]!.receipt}`)
  entries[i]!.sha256 = s.sha256
})
saveStore(entries)
if (!meta.noVerdict) meta.next = meta.rejected ? `fix ${meta.rejected} (messages above), then npm run x -- vector-receipts` : 'npm run x -- vector-gate'
process.stdout.write(`vector-receipts: ${entries.length} source(s), ${meta.checked} checked by qpu, ${meta.kept} kept, ${meta.removed} removed — fold ${meta.fold.slice(0, 16)} — next: ${meta.next}\n`)
process.exitCode = meta.rejected || meta.noVerdict ? 1 : 0
