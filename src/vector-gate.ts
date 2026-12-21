// vector-gate — NO COMMIT AND NO PUSH WHILE A SINGLE VECTOR IS UNVERIFIED BY LEAN (the captain, 2026-12-08: "fail
// commit and push if even a single vector is unverivied via lean"; uuidna/uuidna#26).
//
// A vector is verified when, and only when, all of these hold:
//   - it is a variant in the catalog (src/vector-catalog.ts) — a published vector still typed inside a test, or a
//     vector file outside the catalog's shape, refuses until it moves in;
//   - its product has a Lean port (src/vector-lean.ts PORTS);
//   - the KERNEL proved it: `decide +kernel` (the owner, 2026-12-09, asked whether native_decide receipts count: "No,
//     kernel only"). native_decide trusts Lean's compiler, which Lean pins as an axiom of its own
//     (<thm>._native.native_decide.ax_1_1); a variant the generator compiles is refused as `native` until it is
//     ported for the kernel or split into kernel-sized steps. The source on disk is the generator's (no drift), so the
//     generator's proofOf is exactly the tactic Lean was given;
//   - a receipt entry (lean/vectors/receipts.json) names the source that proves it, that source is on disk exactly as
//     the generator writes it from the catalog today (no drift), and the entry was accepted with no messages;
//   - the entries chain: each was checked `-- after` the receipt before it, each product's first after genesis;
//   - a CHAINED variant (the owner on #26, 2026-12-08: "Split, chain receipts"), one too large for a single source, counts
//     only when every step of its chain has such an entry, in step order, each step starting where the one before it
//     ended, the first at the variant's start and the last at its end — for SLH-DSA, the public key's root. A missing,
//     failed or unlinked step leaves the variant unverified;
//   - qpu seals each entry's receipt content ("lean;" + canonicalText({messages, ok, source, toolchain}), exactly
//     what qpu's receiptOf addresses) to the recorded receipt address AND the recorded SHA-256, in one `seal` call.
//
// RESIDUAL RISK, NAMED: a receipt is a content address, not a signature. It proves the source, the verdict and the
// toolchain have not changed since the receipt was recorded; it does not prove by itself that qpu's prover issued it,
// since anyone can compute the address of a body that claims ok:true. `vector-gate --prove` closes that by re-running
// every source through qpu's `lean` tool and requiring the same receipt back; the hooks run the cheap check, and a
// qpu that signed its receipts would let them run the strong one for the same price.
// A SECOND RISK, NAMED (measured by the #25 session, 2026-12-08): the receipt binds the source as qpu was SENT it, not
// what Lean read. The same source came back rejected once and accepted once, both receipts sealing exactly over it, so
// an acceptance does not by itself prove Lean read every byte. A prefix that parses would be accepted too. That is a qpu
// door defect, qpu lead lean-door-checks-its-own-text. Until it is fixed, each source's axiom assertions come last, so a cut that drops a
// theorem drops them all; a cut that drops only assertions is still not caught (scripts/vector-host.ts verdictOf).
//
// Pure: the host half (src/scripts/vector-gate.ts) reads the files and makes the one qpu call.
import { theoremOf, variantId, type CatalogFile, type InlineHit } from './vector-catalog.js'
import { CHAIN_BUDGET, PORTS, overBudgetOf, partsOf, proofOf, sourceOf, stepFileOf, stepTheoremOf, type Port, type Step } from './vector-lean.js'
import { sha256Hex } from './core/crypt/index.js'

/** one checked source: what qpu's `lean` tool answered for it, and where it sits in the chain; step, for one step of a
 *  chained variant, is the step it proves (its single case is that step's theorem) */
export interface ReceiptEntry {
  file: string; product: string; cases: string[]; after: string
  ok: boolean; messages: unknown[]; toolchain: string; receipt: string; sha256: string; step?: Step
}
/** lean/vectors/receipts.json */
export interface ReceiptStore { entries: ReceiptEntry[] }
/** what qpu's `seal {texts, brief}` answers for one text */
export interface SealItem { address: string; sha256: string; text?: string }

/** canonicalText(value) → qpu's canonical JSON (src/quantum/uuid/programs/1/6/4/f/0/6/2/1 in qpu): keys sorted, undefined
 *  members dropped, bigint as "<n>n", non-finite numbers as strings — the text a receipt address is the fold of */
export function canonicalText(value: unknown): string {
  if (typeof value === 'bigint') return `"${value}n"`
  if (Array.isArray(value)) return `[${value.map(canonicalText).join(',')}]`
  if (value !== null && typeof value === 'object') {
    const o = value as Record<string, unknown> & { toJSON?: () => unknown }
    if (typeof o.toJSON === 'function') return canonicalText(o.toJSON())
    return `{${Object.keys(o).filter((k) => o[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${canonicalText(o[k])}`).join(',')}}`
  }
  if (typeof value === 'number' && !Number.isFinite(value)) return `"${value}"`
  return JSON.stringify(value) ?? 'null'
}

/** receiptContentOf(body) → the text qpu's receiptOf('lean', body) is the address of */
export const receiptContentOf = (body: { messages: unknown[]; ok: boolean; source: string; toolchain: string }): string =>
  `lean;${canonicalText({ messages: body.messages, ok: body.ok, source: body.source, toolchain: body.toolchain })}`

/** why a vector is not verified */
export type RefusalKind = 'inline' | 'unported' | 'unverified' | 'native' | 'drift' | 'chain' | 'link' | 'rejected' | 'tampered' | 'unmeasured' | 'stray' | 'over-budget'
export interface Refusal { kind: RefusalKind; subject: string; detail: string }
/** the gate's verdict: green only with no refusal at all */
export interface Verdict { ok: boolean; census: number; verified: number; refusals: Refusal[]; next: string }

/** the exact next command for each kind of refusal */
export const NEXT: Readonly<Record<RefusalKind, string>> = {
  inline: 'move the vector into its product file under src/tests/vectors/ and have the test read it from there',
  unported: 'add the product\'s port to PORTS in src/vector-lean.ts',
  unverified: 'npm run x -- vector-receipts',
  native: 'prove it by the kernel (decide +kernel): lower its cost to KERNEL_BUDGET or split it into kernel-sized steps (Port.chain and Port.step) in src/vector-lean.ts, then npm run x -- vector-receipts   # the owner, 2026-12-09: "No, kernel only"',
  drift: 'npm run x -- vector-receipts',
  chain: 'npm run x -- vector-receipts',
  link: 'npm run x -- vector-receipts   # each step starts where the step before it ended, the first at the variant\'s start, the last at its end',
  rejected: 'read the Lean messages in lean/vectors/receipts.json, fix the port or the vector, then npm run x -- vector-receipts',
  tampered: 'npm run x -- vector-receipts   # a receipt qpu does not seal as recorded is re-checked, never trusted',
  unmeasured: 'rerun when https://qpu.uuidna.com/mcp answers — an unreachable qpu verifies nothing',
  stray: 'npm run x -- vector-receipts   # it removes every Lean source under lean/vectors the catalog no longer generates',
  'over-budget': 'remove it from src/tests/vectors/ and name it owed to Lean as a lead, with its kernel cost, measured or projected',
}

/** judgeVectors(catalog, inline, store, files, seal, ports) → the verdict. files is every Lean source under
 *  lean/vectors, by path; seal is qpu's answer for store.entries in order, or null when qpu could not be asked. */
export function judgeVectors(catalog: readonly CatalogFile[], inline: readonly InlineHit[], store: ReceiptStore,
  files: ReadonlyMap<string, string>, seal: readonly SealItem[] | null, ports: Readonly<Record<string, Port>> = PORTS): Verdict {
  const refusals: Refusal[] = []
  for (const h of inline) refusals.push({ kind: 'inline', subject: h.line ? `${h.file}:${h.line}` : h.file, detail: h.line ? `${h.literal.slice(0, 16)}… is a published vector no catalog file holds` : h.literal })
  const bySlug = new Map(catalog.map((c) => [c.product.slug, c]))
  for (const c of catalog) if (!ports[c.product.lean]) refusals.push({ kind: 'unported', subject: c.product.slug, detail: `no Lean port named ${c.product.lean}` })
  if (!seal) refusals.push({ kind: 'unmeasured', subject: 'qpu seal', detail: 'qpu was not reached, so no receipt was checked' })

  const verified = new Set<string>()
  /** variants an accepted, sealed receipt proves only by native_decide: named once, as native */
  const compiled = new Set<string>()
  /** the accepted steps of each chained variant, in chain order */
  const stepsOf = new Map<string, Step[]>()
  // each product's receipts chain from genesis on their own, so products can be proved in parallel (uuidna/qpu#2676)
  const heads = new Map<string, string>()
  store.entries.forEach((e, i) => {
    const prior = heads.get(e.product) ?? 'genesis'
    heads.set(e.product, e.receipt)
    if (e.after !== prior) { refusals.push({ kind: 'chain', subject: e.file, detail: `checked after ${e.after}, but the receipt before it in its product is ${prior}` }); return }
    if (!e.ok || e.messages.length) { refusals.push({ kind: 'rejected', subject: e.file, detail: `qpu's lean answered ok:${e.ok} with ${e.messages.length} message(s)` }); return }
    const c = bySlug.get(e.product)
    const port = c ? ports[c.product.lean] : undefined
    if (!c || !port) { refusals.push({ kind: 'drift', subject: e.file, detail: `its product ${e.product} is not in the catalog with a port` }); return }
    if (e.step) { judgeStep(c, port, e, seal?.[i] ?? null); return }
    const part = partsOf(c, ports).find((p) => p.file === e.file)
    const want = part ? sourceOf(c, part, e.after, ports) : null
    if (!part || want !== files.get(e.file)) { refusals.push({ kind: 'drift', subject: e.file, detail: part ? 'the source on disk is not what the catalog generates today' : 'the catalog no longer generates this file' }); return }
    if (part.variants.map((v) => theoremOf(v)).join() !== e.cases.join()) { refusals.push({ kind: 'drift', subject: e.file, detail: 'the receipt names other cases than the source proves' }); return }
    const why = untrusted(e, seal?.[i])
    if (why) { refusals.push({ kind: 'tampered', subject: e.file, detail: why }); return }
    if (!seal) return
    for (const v of part.variants) {
      const id = variantId(c.product, v)
      if (proofOf(port, v) === 'native') { compiled.add(id); refusals.push({ kind: 'native', subject: id, detail: `proved by native_decide in ${e.file}, which trusts Lean's compiler; only the kernel counts` }) }
      else verified.add(id)
    }
  })

  /** untrusted(e, s) → why e's receipt is not to be trusted, or null. Checked, never trusted: the recorded SHA-256 is
   *  recomputed HERE over the content it seals, so a seal answer that only echoes the store cannot pass a hash written
   *  by hand (the owner's word relayed 2026-12-11: a qpu receipt is verified, the hash recomputed over the sealed input
   *  at least); and qpu, when it answered, must seal that content to the recorded address and SHA-256. */
  function untrusted(e: ReceiptEntry, s: SealItem | null | undefined): string | null {
    const here = sha256Hex(receiptContentOf({ messages: e.messages, ok: e.ok, source: files.get(e.file) ?? '', toolchain: e.toolchain }))
    if (here !== e.sha256) return `the store records SHA-256 ${e.sha256.slice(0, 12)}…, but the content it seals hashes here to ${here.slice(0, 12)}…`
    if (seal && (!s || s.address !== e.receipt || s.sha256 !== e.sha256)) return `qpu seals its content to ${s?.address ?? 'nothing'} / ${s?.sha256?.slice(0, 12) ?? '-'}…, the store says ${e.receipt} / ${e.sha256.slice(0, 12)}…`
    return null
  }

  /** one step of a chained variant: the same drift and seal checks as a single source, then the link to the step before */
  function judgeStep(c: CatalogFile, port: Port, e: ReceiptEntry, s: SealItem | null): void {
    const step = e.step!
    const v = e.cases.length === 1 ? c.variants.find((x) => stepTheoremOf(x, step) === e.cases[0]) : undefined
    const chain = v ? port.chain?.(v) : null
    if (!v || !chain || step.of !== chain.steps || e.file !== stepFileOf(c, v, step.index)) { refusals.push({ kind: 'drift', subject: e.file, detail: 'the catalog no longer chains this step' }); return }
    if (sourceOf(c, { file: e.file, variants: [v], step }, e.after, ports) !== files.get(e.file)) { refusals.push({ kind: 'drift', subject: e.file, detail: 'the source on disk is not what the catalog generates today' }); return }
    const why = untrusted(e, s)
    if (why) { refusals.push({ kind: 'tampered', subject: e.file, detail: why }); return }
    if (!seal) return
    const id = variantId(c.product, v)
    const done = stepsOf.get(id) ?? []
    const before = done.at(-1)
    const start = step.index === 0 ? chain.start : before?.to
    if (done.length !== step.index || step.from !== start) {
      const why = done.length !== step.index ? `step ${done.length + 1} is the next this chain accepts` : step.index === 0 ? `the variant starts from ${chain.start}` : `step ${step.index} ended at ${start}`
      refusals.push({ kind: 'link', subject: e.file, detail: `step ${step.index + 1} of ${step.of} starts from ${step.from}, but ${why}` })
      return
    }
    stepsOf.set(id, [...done, step])
  }

  let census = 0
  for (const c of catalog) for (const v of c.variants) {
    census++
    const id = variantId(c.product, v)
    // a vector its job cannot prove in one run is owed to Lean, never counted: it leaves the catalog for a lead
    const port = ports[c.product.lean]
    if (port && overBudgetOf(port, v)) {
      refusals.push({ kind: 'over-budget', subject: id, detail: `its kernel cost, ${port.cost(v)} s, exceeds the ${CHAIN_BUDGET} s its job has (src/vector-job.ts)` })
      continue
    }
    const chain = ports[c.product.lean]?.chain?.(v)
    if (chain) {
      const done = stepsOf.get(id) ?? []
      const last = done.at(-1)
      if (done.length < chain.steps) refusals.push({ kind: 'unverified', subject: id, detail: `step ${done.length + 1} of ${chain.steps} has no sealed, accepted, linked Lean receipt` })
      else if (last?.to !== chain.end) refusals.push({ kind: 'link', subject: id, detail: `its last step reaches ${last?.to ?? 'nothing'}, but the variant ends at ${chain.end}` })
      else verified.add(id)
      continue
    }
    if (!verified.has(id) && !compiled.has(id)) refusals.push({ kind: 'unverified', subject: id, detail: 'no sealed, accepted, chained Lean receipt proves it' })
  }
  // a source on disk that no receipt names was generated for a vector that has since left the catalog, or was never
  // checked: either way it states a theorem nothing verifies here (uuidna/uuidna#35)
  const named = new Set(store.entries.map((e) => e.file))
  for (const f of files.keys()) if (!named.has(f)) refusals.push({ kind: 'stray', subject: f, detail: 'a Lean source under lean/vectors that no receipt names' })
  const first = refusals[0]
  return { ok: refusals.length === 0, census, verified: verified.size, refusals, next: first ? NEXT[first.kind] : 'none — every vector is verified by Lean' }
}
