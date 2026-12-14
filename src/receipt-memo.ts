// receipt-memo — PROVE ONCE PER LEDGER STATE, VERIFY AT EVERY GATEWAY (the captain, 2026-09-12: "external computation
// is a crack unless in coordinated waves; coordinate using receipts; each receipt is also cross gateways").
//
// MEASURED: publications() composes 178 monographs in 215 s and uuidnaDecode() walks the ledger in 191 s. Both are pure
// functions of the immutable ledger, both were memoised PER PROCESS, and every fresh process — a gate, a CLI, a test
// plan, a measurement — paid them again. This is the third time today the same cure was needed (the falsifier verdicts
// were the first), so it is one module: a receipt is {key, value} where key is the ledger's own digest; a generator
// MINTS it at reconcile (the drain law — nothing else writes), and any gateway READS it in O(1) when the key matches
// the ledger it is running against, recomputing in memory otherwise. A moved ledger misses; a stale receipt is never
// served as current. Deterministic: no clock, no randomness; the digest is the same on every machine.
// The disk is reached through boundary.ts, so the module loads at the edge; there the baked receipts answer.
import { ROOT, hostFs, nodeBuiltin, rootReads, type HostFs } from './boundary.js'
import { toUuid } from './address.js'
import { THEOREMS, edgeFacts } from './theorems/index.js'
import type { LeanTheorem } from './theorems/generated.js'
import { EDGE_SLICES } from './edge-slices/generated.js'

/** ledgerDigestOf(rows) → the receipts' key: every field of every row, each row one JSON object with its fields in
 *  name order, so no two fields run together and a field added to the row is folded without a change here. A minted
 *  value may read any field (a monograph prints each docstring); keyed on key, statement and file alone, a drain that
 *  moved only a docstring kept the key, and the publications receipt served a note's old address as current. */
export const ledgerDigestOf = (rows: readonly LeanTheorem[]): string =>
  toUuid(rows.map((t) => JSON.stringify(t, Object.keys(t).sort())).join('\n'))

let _digest: string | null = null
/** the ledger's identity for receipts: every field of every row, folded once per process */
// At the edge the rows are not resident, so the digest is the one the bake folded on the host from the same ledger —
// the same identity every baked receipt is keyed by (edgeFacts().digest); folding at the edge refused every door that
// reads a receipt, uuidna_pentagram_monographs among them (2026-11-08).
export const ledgerDigest = (): string => (_digest ??= edgeFacts()?.digest ?? ledgerDigestOf(THEOREMS))

export const receiptPath = (name: string, root: string = ROOT, fs: HostFs | null = hostFs): string =>
  fs ? fs.path.join(root, 'lean', `${name}-receipt.json`) : `${root}/lean/${name}-receipt.json`

/** what a minted value reads beyond the ledger rows: the inputs it is composed from that the ledger does not carry (a
 *  monograph's title and blurb), and the module that computes it, named by its own URL (import.meta.url) */
export interface Reads { readonly inputs: unknown; readonly program: string }

/** programTextsOf(program) → the text of the module at that URL and of each module it imports by a relative path, as
 *  [specifier, text] in specifier order: the program as it runs, named relative to itself so a clean worktree of the
 *  same commit reads the same pairs. One level of imports is what the key reaches. [] where there is no filesystem. */
export function programTextsOf(program: string, fs: HostFs | null = hostFs): (readonly [string, string | null])[] {
  const toPath = nodeBuiltin<{ fileURLToPath: (u: string) => string }>('node:url')?.fileURLToPath
  if (!fs || !toPath) return []
  const entry = toPath(program)
  const text = fs.readFileSync(entry, 'utf8')
  const dir = fs.path.dirname(entry)
  const specs = [...new Set([...text.matchAll(IMPORTED)].map((m) => (m[1] ?? m[2]) as string))].sort()
  const textOf = (spec: string): string | null => {
    const p = fs.path.join(dir, spec)
    return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null
  }
  return [['.', text], ...specs.map((s) => [s, textOf(s)] as const)]
}
/** a relative import in a module's text: `from './x.js'`, `import './x.js'`, `import('./x.js')` */
const IMPORTED = /\bfrom\s*['"](\.{1,2}\/[^'"]+)['"]|\bimport\s*\(?\s*['"](\.{1,2}\/[^'"]+)['"]/g

/** what a repo-relative path holds now: a file's text, a directory's entry names, or null where nothing is */
const holdingOf = (root: string, p: string, fs: HostFs): string | string[] | null => {
  const full = fs.path.join(root, p)
  if (!fs.existsSync(full)) return null
  try { return fs.readFileSync(full, 'utf8') } catch { return fs.readdirSync(full, { withFileTypes: true }).map((e) => e.name).sort() }
}

/** readsKeyOf(reads, paths) → one address over the inputs, the program's texts and what each recorded path holds now.
 *  The paths are read here straight from the disk, not through the boundary, so checking a receipt records nothing. */
export function readsKeyOf(reads: Reads, paths: readonly string[], root: string = ROOT, fs: HostFs | null = hostFs): string {
  const held = fs ? paths.map((p) => [p, holdingOf(root, p, fs)]) : paths
  return toUuid(JSON.stringify([reads.inputs, programTextsOf(reads.program, fs), held]))
}

/** readReceipt(name) → the minted value iff its key is THIS ledger's digest and, where the mint recorded what the value
 *  read, the reader's inputs, program and those paths still fold to the recorded address; null otherwise (never stale).
 *  A receipt that recorded its reads is served only to a reader that checks them, and one that recorded none only to
 *  a reader that has none. The file answers where there is one; where there is none (the edge, an installed package)
 *  the receipt gen-edge-slices baked answers by the ledger digest alone: the edge has no disk to re-read, and the bake
 *  runs in the drain that minted the receipt, over the same program. */
export function readReceipt<T>(name: string, root: string = ROOT, digest: string = ledgerDigest(), fs: HostFs | null = hostFs, reads: Reads | null = null): T | null {
  const p = receiptPath(name, root, fs)
  if (fs && fs.existsSync(p)) {
    try {
      const r = JSON.parse(fs.readFileSync(p, 'utf8')) as { key?: string; reads?: { paths: string[]; key: string }; value?: T }
      if (r.key !== digest || r.value === undefined) return null
      if (!reads || !r.reads) return !reads && !r.reads ? r.value : null
      return readsKeyOf(reads, r.reads.paths, root, fs) === r.reads.key ? r.value : null
    } catch { return null }
  }
  const baked = EDGE_SLICES.receipts[name]
  return baked && baked.key === digest ? baked.value as T : null
}

/** mintReceipt(name, value) — the drain's act: sealed under the ledger digest it was computed against and, given what
 *  the value reads, under those reads too: the paths the boundary was asked for so far in this process (a superset of
 *  the value's own, never fewer) and one address over them, the inputs and the program */
export function mintReceipt<T>(name: string, value: T, root: string = ROOT, digest: string = ledgerDigest(), fs: HostFs | null = hostFs, reads: Reads | null = null, paths: readonly string[] = rootReads()): string {
  if (!fs) throw new Error(`receipt-memo: minting ${name} writes lean/${name}-receipt.json on the host's disk, and this surface has no filesystem — mint at reconcile`)
  const p = receiptPath(name, root, fs)
  const recorded = reads ? { reads: { paths: [...paths], key: readsKeyOf(reads, paths, root, fs) } } : {}
  fs.writeFileSync(p, JSON.stringify({ name, key: digest, ...recorded, value }) + '\n')
  return p
}
