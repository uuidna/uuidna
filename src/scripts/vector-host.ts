// @non-harmonic: reads the catalog, the tests and lean/vectors from disk, and speaks to qpu's door over the network.
//
// vector-host — the host half both vector scripts share: the catalog files, the inline-vector finder run over every
// test, the receipt store, and the two qpu tools (`lean`, `seal`) reached through the house door (scripts/mcp-call.ts),
// pointed at qpu (UUIDNA_QPU_URL, default https://qpu.uuidna.com/mcp — the hosted uuidna door does not serve them).
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { ROOT } from '../boundary.js'
import { CATALOG_DIR, catalogFileOf, cataloguedHex, inlineVectorsOf, type CatalogFile, type InlineHit } from '../vector-catalog.js'
import { receiptContentOf, type ReceiptStore, type SealItem } from '../vector-gate.js'
import { SEAL_REQUEST_LIMIT, sealBytes } from '../claims-door.js'
import { DoorError, callOnce, transportOf } from './mcp-call.js'

export const QPU = process.env.UUIDNA_QPU_URL || 'https://qpu.uuidna.com/mcp'
export const STORE = 'lean/vectors/receipts.json'

/** leanSources() → every Lean source under lean/vectors, by path from the root: the ones the store names and any it
 *  does not (a stray the gate refuses and vector-receipts removes) */
export function leanSources(): string[] {
  const out: string[] = []
  const go = (dir: string): void => {
    if (!existsSync(join(ROOT, dir))) return
    for (const e of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
      if (e.isDirectory()) go(`${dir}/${e.name}`)
      else if (e.name.endsWith('.lean')) out.push(`${dir}/${e.name}`)
    }
  }
  go('lean/vectors')
  return out.sort()
}

/** catalogProduct(slug) → one product's catalog file, src/tests/vectors/<slug>.json. THE ONE OPENER (uuidna/uuidna#34):
 *  the tests read a product through it, readCatalog is it over every file, and the security audit counts a catalog
 *  file as opened when a test calls it (OPENER). A file is named by its product's slug; one that is not is refused. */
export function catalogProduct(slug: string): CatalogFile {
  const file = `${CATALOG_DIR}/${slug}.json`
  const c = catalogFileOf(file, readFileSync(join(ROOT, file), 'utf8'))
  if (c.product.slug !== slug) throw new Error(`${file}: holds product "${c.product.slug}" — a catalog file is named by its product's slug`)
  return c
}

/** the catalog: every product file under src/tests/vectors, by name, each through the one opener */
export function readCatalog(): CatalogFile[] {
  const dir = join(ROOT, CATALOG_DIR)
  if (!existsSync(dir)) return []
  return readdirSync(dir).filter((f) => f.endsWith('.json')).sort().map((f) => catalogProduct(f.slice(0, -'.json'.length)))
}

const walk = (dir: string, out: string[] = []): string[] => {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name.startsWith('.')) continue
    const p = join(dir, e.name)
    if (e.isDirectory()) walk(p, out)
    else if (e.name.endsWith('.test.ts')) out.push(p)
  }
  return out
}

/** inlineHits(catalog) → every published vector typed in a test and held by no catalog file, plus every vector file
 *  under src/tests that is not in the catalog's shape (its vectors are invisible to the census until it is) */
export function inlineHits(catalog: readonly CatalogFile[]): InlineHit[] {
  const held = cataloguedHex(catalog)
  const hits: InlineHit[] = []
  for (const f of walk(join(ROOT, 'src')).sort()) hits.push(...inlineVectorsOf(relative(ROOT, f), readFileSync(f, 'utf8'), held))
  const tests = join(ROOT, 'src/tests')
  if (existsSync(tests)) for (const f of readdirSync(tests).filter((x) => /^vectors.*\.json$/.test(x)).sort()) {
    hits.push({ file: `src/tests/${f}`, line: 0, literal: 'a vector file outside the catalog shape (src/tests/vectors/<product>.json)' })
  }
  return hits
}

/** the receipt store, empty when none was written */
export function readStore(): ReceiptStore {
  const p = join(ROOT, STORE)
  return existsSync(p) ? (JSON.parse(readFileSync(p, 'utf8')) as ReceiptStore) : { entries: [] }
}

const door = () => transportOf(fetch, QPU)

/** what qpu's `lean` tool answers; a busy or cold prover answers a code and the seconds to wait, with no receipt */
export interface LeanAnswer {
  ok: boolean; verdict: string; ms: number; messages: unknown[]; toolchain: string; receipt: { address: string }
  code?: string; retryAfterSeconds?: number
}
/** lean(source) → qpu's prover on one source. A rejection is isError at the door, so callOnce throws it: see verdictOf */
export async function lean(source: string): Promise<LeanAnswer> {
  return (await callOnce(door(), 'lean', { source })).value as LeanAnswer
}

/** answerInError(e) → the prover's answer a door error carries, or null. qpu's `lean` tool marks a rejection isError,
 *  so callOnce throws it with the answer's JSON as its message, the door's ledger line after it (measured 2026-12-08) */
export function answerInError(e: unknown): LeanAnswer | null {
  const a = jsonInError(e) as Partial<LeanAnswer> | null
  return a && (typeof a.receipt?.address === 'string' || typeof a.retryAfterSeconds === 'number') ? (a as LeanAnswer) : null
}
/** jsonInError(e) → the JSON object a tool's door error carries (the tool's own answer, with the door's ledger line after
 *  it), or null */
function jsonInError(e: unknown): Record<string, unknown> | null {
  if (!(e instanceof DoorError) || e.kind !== 'tool') return null
  const text = e.message.slice(Math.max(0, e.message.indexOf('{')))
  for (const candidate of [text, text.split('\n')[0] ?? '']) {
    try {
      const a = JSON.parse(candidate) as unknown
      if (a && typeof a === 'object' && !Array.isArray(a)) return a as Record<string, unknown>
    } catch { /* not this candidate */ }
  }
  return null
}

/** noVerdictOf(e) → why qpu's `lean` gave no verdict on a source, and the exact next command. "time_limit" (measured by
 *  the #25 session, 2026-12-08: 65 `by decide` theorems in 54,158 characters fit the door's 65,536 characters but not
 *  its 300 s) is the source's own cost, so asking again cannot help. Asking again is for an answer that says so: a
 *  prover not yet there (`prover_unavailable`, which vector-receipts waits out), a network that carried nothing, or an
 *  answer carrying `retryable: true`. Everything else is a decision, and a decision does not change by being asked
 *  again — measured 2026-12-25: a JSON-RPC refusal carries no code at all, and the old reading called that retryable,
 *  so one refused source spent four waits over seven and a half minutes to be refused identically each time. */
export function noVerdictOf(e: unknown): { code: string; retryable: boolean; next: string } {
  const j = jsonInError(e)
  const code = typeof j?.code === 'string' ? j.code : e instanceof DoorError && e.kind === 'net' ? 'unreachable' : 'no-verdict'
  if (code === 'time_limit') {
    return {
      code, retryable: false,
      next: 'cut the source smaller: raise its port\'s cost in src/vector-lean.ts (partsOf sizes each source to SOURCE_SECONDS), or chain a variant too large for one source (Port.chain and Port.step), then npm run x -- vector-receipts',
    }
  }
  const retryable = code === 'unreachable' || code === 'prover_unavailable' || j?.retryable === true
  return { code, retryable, next: `npm run x -- vector-receipts   # qpu gave no verdict (${code}); the rerun keeps every receipt recorded before it` }
}

/** what verdictOf needs: the prover, qpu's seal, and a clock to wait out a busy prover — injected in tests */
export interface Prover {
  ask: (source: string) => Promise<LeanAnswer>
  seal: (texts: readonly string[]) => Promise<SealItem[]>
  wait: (ms: number) => Promise<void>
}
const QPU_PROVER: Prover = { ask: lean, seal: sealBrief, wait: (ms) => new Promise((r) => setTimeout(r, ms)) }

/** verdictOf(source, prover, tries) → the prover's verdict bound to THIS source, accepted or rejected, with qpu's
 *  SHA-256 of its receipt content. An answer counts only when qpu seals the content of this source with that verdict to
 *  the receipt the prover gave; an answer bound to any other text is asked again. A busy prover is asked again after the
 *  wait it names. It throws after `tries` answers with no verdict on this source, and rethrows a door error that carries
 *  no answer.
 *
 *  WHAT THE SEAL DOES NOT CATCH (measured by the #25 session, 2026-12-08). The receipt binds the source as SENT, not
 *  what Lean read. Cipher#0 came back "expected token" at a `∧` once and accepted once, and both receipts seal exactly
 *  over the same source. So Lean misread the bytes it was given, and a misread that parses — a prefix cut between two
 *  declarations — would come back accepted. That is a qpu door defect, qpu lead lean-door-checks-its-own-text: Lean must read exactly the
 *  bytes the receipt names. On this side every source ends with one `#guard_msgs` axiom assertion per theorem, after
 *  all the theorems (vector-lean sourceOf). A prefix cut that drops a theorem also drops every assertion, but a cut
 *  that drops only assertions is not caught. A misread rejection heals itself: vector-receipts never keeps an ok:false
 *  entry, so its next run asks again. */
export async function verdictOf(source: string, prover: Prover = QPU_PROVER, tries = 5): Promise<LeanAnswer & { sha256: string }> {
  let last = 'no answer'
  for (let attempt = 0; attempt < tries; attempt++) {
    let a: LeanAnswer
    try { a = await prover.ask(source) } catch (e) { const carried = answerInError(e); if (!carried) throw e; a = carried }
    if (!a.receipt?.address) {
      last = `no verdict: ${JSON.stringify(a).slice(0, 200)}`
      if (typeof a.retryAfterSeconds === 'number') { await prover.wait(a.retryAfterSeconds * 1000); continue }
      throw new Error(`qpu's lean gave no verdict: ${JSON.stringify(a).slice(0, 300)}`)
    }
    const [s] = await prover.seal([receiptContentOf({ messages: a.messages ?? [], ok: a.ok, source, toolchain: a.toolchain })])
    if (s && s.address === a.receipt.address) return { ...a, messages: a.messages ?? [], sha256: s.sha256 }
    last = `the prover answered ${a.verdict} for another text (its receipt ${a.receipt.address}; this source with that verdict seals to ${s?.address ?? 'nothing'})`
  }
  throw new Error(`qpu's lean gave no verdict on this source in ${tries} tries — ${last}`)
}
/** THE DOOR'S REQUEST BODY LIMIT, MEASURED 2026-12-21 (the session that found the vector gate RED with mcp_access_denied):
 *  a `seal` request of 65,000 bytes is answered 200 and one of 66,000 bytes is answered HTTP 403 mcp_access_denied,
 *  so the edge refuses a body past 64 KiB (65,536 bytes) with no word about size. The gate sealed every Lean source in
 *  ONE call, 765,189 characters over 53 sources, so it was refused outright; a request of 5 sources (34,536 bytes) was
 *  answered. A batch stays under this, less the envelope the JSON-RPC wrapper adds (a few hundred bytes). */
export const SEAL_BODY_BUDGET = 60_000

/** batchesOf(texts, budget) → the texts in order, cut into runs whose JSON bodies each fit the budget. A text that alone
 *  exceeds it travels alone, and the door's own refusal says so: it is never dropped or cut. */
export function batchesOf(texts: readonly string[], budget: number = SEAL_BODY_BUDGET): string[][] {
  const out: string[][] = []
  let run: string[] = []
  let bytes = 0
  for (const t of texts) {
    const size = Buffer.byteLength(JSON.stringify(t), 'utf8') + 1
    if (run.length && bytes + size > budget) { out.push(run); run = []; bytes = 0 }
    run.push(t); bytes += size
  }
  if (run.length) out.push(run)
  return out
}

/** sealBrief(texts) → qpu's SHA-256 and address of each text, in order, one call for each batch that fits the door */
export async function sealBrief(texts: readonly string[]): Promise<SealItem[]> {
  const sealed: SealItem[] = []
  for (const batch of batchesOf(texts)) {
    // a lone text past the limit is refused by the edge as mcp_access_denied, which names no cause: say it here
    const alone = batch.length === 1 ? sealBytes(batch[0]!) : 0
    if (alone > SEAL_REQUEST_LIMIT) throw new Error(`a text of ${alone} bytes is past the ${SEAL_REQUEST_LIMIT} the door's edge answers (it refuses a larger body as mcp_access_denied)`)
    const v = (await callOnce(door(), 'seal', { texts: batch, brief: true })).value as { items?: SealItem[] }
    if (!Array.isArray(v.items) || v.items.length !== batch.length) throw new Error(`qpu seal answered ${v.items?.length ?? 'no'} items for ${batch.length} texts`)
    for (const x of v.items) sealed.push({ address: x.address, sha256: x.sha256 })
  }
  return sealed
}
