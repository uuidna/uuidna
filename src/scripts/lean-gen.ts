// lean-gen — the ONE compute → generate → verify pipeline, shared by every lean:* generator (DRY). A generator
// computes its facts (each a decidable JS predicate paired with a Lean proposition or full theorem), and calls
// emit(): it checks every fact holds in JS, writes lean/<File>.lean and lean/<file>-manifest.json (the microdata
// bridge — {key,name} per theorem), and shells out to `lean` to verify the file compiles sorry-free. One helper,
// no repetition. Integrity.
import { writeFileSync, readFileSync, existsSync, mkdirSync, renameSync, rmSync } from 'node:fs'
import { execFile } from 'node:child_process'
import { join, dirname } from 'node:path'
import { toUuid } from '../address.js'
import { hmacSha256 } from '../sha256.js'

import { ROOT, poolByHandle } from './api.js'
import { provingAll } from './lane.js'
import { handleOf } from '../handle.js'   // THE one derivation — see handle.ts
export { ROOT }

// THE DELTA GATE — the gate proves only what MOVED (verify_beats_recompute_by_magnitudes). lean/proof-cache.json
// maps each generated file to the content-address of the last text the KERNEL ITSELF verified; byte-identical
// content carries that prior signature, recomputable by anyone from the address, so the spawn is skipped. A
// changed wing's address moves and always re-proves; a stale cache can only cause EXTRA proving
// pass. prove-all forces every spawn under it (the full recalibration door, like heartbeats --all).
const CACHE_PATH = join(ROOT, 'lean', 'proof-cache.json')
export const readProofCache = (): Record<string, string> => {
  try { return existsSync(CACHE_PATH) ? JSON.parse(readFileSync(CACHE_PATH, 'utf8')) : {} } catch { return {} }
}
const writeProofCache = (c: Record<string, string>): void => {
  const sorted: Record<string, string> = {}
  for (const k of Object.keys(c).sort()) sorted[k] = c[k]!
  writeFileSync(CACHE_PATH, JSON.stringify(sorted, null, 1) + '\n')
}

// ── THE SIGNED PROOF CACHE (queue captain-item 4, the MECHANISM half — the policy flip stays the captain's).
// The hole this closes: proof-cache.json is committed and nothing validated it, so an entry naming the current
// text's address made the delta gate answer "verified by receipt" for text the kernel never signed. Now a mint
// on a host holding UUIDNA_PROOF_KEY writes `address|hmac(key, file:address)` — and a KEY-BEARING host
// DISTRUSTS any entry that is unsigned or mis-signed, re-proving instead. A keyless host keeps today's floor
// (address match), honestly weaker; the release's prove-all stays the final authority either way. The
// key is a machine secret in the environment, never committed — only a real kernel run on a keyed host mints.
const PROOF_KEY = process.env.UUIDNA_PROOF_KEY
const utf8 = (s: string): Uint8Array => new TextEncoder().encode(s)
const hexOf = (b: Uint8Array): string => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')
/** the entry a REAL kernel run mints: signed where the host holds the key, bare address where it does not. */
export const signProofEntry = (file: string, address: string): string =>
  PROOF_KEY ? address + '|' + hexOf(hmacSha256(utf8(PROOF_KEY), utf8(file + ':' + address))) : address
/** may this entry stand for this file's current address? A key-bearing host requires the signature. */
export const proofEntryValid = (entry: string | undefined, file: string, address: string): boolean => {
  if (!entry) return false
  const bar = entry.indexOf('|')
  const addr = bar === -1 ? entry : entry.slice(0, bar)
  if (addr !== address) return false                      // the text moved — always re-prove
  if (!PROOF_KEY) return true                             // keyless: address match is the (weaker, named) floor
  if (bar === -1) return false                            // keyed host, unsigned entry: distrust, re-prove
  return entry.slice(bar + 1) === hexOf(hmacSha256(utf8(PROOF_KEY), utf8(file + ':' + address)))
}
export const m9 = (n: number): number => ((n % 9) + 9) % 9
// range — THE ONE range walk every generator's js mirror shares. `(List.range n).all (…)` is the commonest shape
// in the ledger, and its JS twin was being re-declared per generator as `const R8 = [0,1,…,7]`; declared once here,
// the boilerplate cannot regrow (one-receipt dry objects to any re-declaration, with the exact fix).
// THE CASE COUNTER. Mass — how many cases a `by decide` actually settles — was being recovered downstream by
// regexing the RENDERED statement for `List.range 16`, which is reading prose about the algebra rather than the
// algebra. That parser needed teaching about list literals, then about conjuncts, and would have rated a theorem
// by a numeral in a comment. The count is not a thing to recover: the generator WALKS the domain to compute the
// fact, so the walk itself is the measurement. `range` is the shared helper every emitter already uses, so it
// tallies what it hands out while a fact is being computed, and emit() reads the tally off the same run that
// proves the JS side. Nothing is parsed.
//
// THE TALLY MUST NOT CARE HOW A WING WALKS. Counting only `range` calls was a second parser in disguise: it saw
// the wings that use the shared helper and reported every other wing as deciding one case. Run over the whole
// ledger, that read as "97% of enumerating theorems have a JS mirror that walks nothing" — and it was false. `seal_ten` walks
// `[0..9].every(...)` and `s.map(dz)` with array literals, which the helper-counter cannot see. So the count is
// taken at the ITERATION itself: for the length of one fact's check, the array methods a walk is made of tally
// what they visit. Any helper, any literal, any shape — if it iterates, it counts.
const WALKERS = ['every', 'some', 'map', 'filter', 'forEach', 'reduce', 'find', 'findIndex', 'flatMap'] as const
let walked = 0
let tallying = false
const originals = new Map<string, unknown>()
const startTally = (): void => {
  walked = 0
  if (tallying) return
  tallying = true
  for (const m of WALKERS) {
    const orig = (Array.prototype as unknown as Record<string, (...a: unknown[]) => unknown>)[m]!
    originals.set(m, orig)
    ;(Array.prototype as unknown as Record<string, unknown>)[m] = function (this: unknown[], ...args: unknown[]) {
      walked += this.length
      return orig.apply(this, args)
    }
  }
}
const endTally = (): number => {
  if (tallying) for (const m of WALKERS)
    (Array.prototype as unknown as Record<string, unknown>)[m] = originals.get(m)
  tallying = false
  return walked
}
export const range = (n: number): number[] => Array.from({ length: n }, (_, i) => i)
// One shared exec buffer for every `lean` shell-out across the pipeline (generators, the audit, the heartbeat probe)
// — a Lean file's stdout/stderr never approaches this, but a single constant keeps the cap consistent
// per call site.
export const MAXBUF = 64 * 1024 * 1024

// Axiom-free primitives — kept HERE so every generator shares ONE definition (DRY). Lean's native `Nat.xor` (`^^^`)
// and `List.getD` are defined by well-founded recursion over `Nat.bitwise`, whose `by decide` path borrows the
// `propext` axiom — so a theorem using them is NOT kernel-only. These structural-recursion replacements compute the
// SAME values and depend on NO axioms (verified by scripts/lean-axioms), keeping the ledger's trust base at the
// leanprover/lean4 kernel alone. lxorDef(width) sizes the fuel to the values a wing takes — every recursion step past
// the widest value is kernel work that decides nothing (measured: one six-cube translation, 12.8 s at fuel 8, 9.5 s at
// the six bits its cells need). LXOR_DEF keeps the 8-bit fuel (0..255) the shared wings were proved with.
export const lxorDef = (width: number, scope = 'wider than any xor the ledger\n-- takes'): string => `-- lxor — bitwise XOR as decidable, AXIOM-FREE arithmetic. Lean's native \`^^^\` (Nat.xor) is defined by well-founded
-- recursion over Nat.bitwise, whose \`by decide\` proof term borrows the \`propext\` axiom — so a theorem stated with it
-- is NOT kernel-only. This structural recursion over an ${width}-bit fuel (covers 0..${(1 << width) - 1}, ${scope}) folds the SAME value with NO axiom; scripts/lean-axioms proves it. \`lxor a b\` = a XOR b.
def lxorAux : Nat → Nat → Nat → Nat
  | 0, _, _ => 0
  | Nat.succ w, a, b => (if a % 2 == b % 2 then 0 else 1) + 2 * lxorAux w (a / 2) (b / 2)
def lxor (a b : Nat) : Nat := lxorAux ${width} a b`
export const LXOR_DEF = lxorDef(8)
// nth AND nthR ARE TWO VOCABULARIES, NOT ONE, and shipping them as one block left four wings carrying a
// definition no theorem in them reaches. Measured by src/axiom-reach.ts: of the five wings that include this
// preamble, ALL use `nth` and only Matching uses `nthR`, so Comparisons, Installs, Software and Waves each
// declared a matrix-row indexer nothing there indexes. The axiom index called them "unused defs" and it was
// right about these four — unlike the fifteen helpers it also listed, which a cited def reaches one hop away.
// A wing now includes exactly the vocabulary its theorems use.
export const NTH_DEF = `-- nth — list indexing as decidable, AXIOM-FREE structural recursion. Lean's \`List.getD\` routes through the
-- \`propext\` axiom under \`by decide\`; this recursion does not (scripts/lean-axioms proves it). \`nth l i\` = the
-- i-th Nat of l (0 past the end).
def nth : List Nat → Nat → Nat
  | [], _ => 0
  | x :: _, 0 => x
  | _ :: xs, Nat.succ n => nth xs n`

/** NTHR_DEF — matrix-row indexing, included ONLY by a wing whose theorems index rows. Independent of NTH_DEF. */
export const NTHR_DEF = `-- nthR — the same recursion one level up: \`nthR m i\` = the i-th row of a Nat matrix ([] past the end).
def nthR : List (List Nat) → Nat → List Nat
  | [], _ => []
  | x :: _, 0 => x
  | _ :: xs, Nat.succ n => nthR xs n`

// A single fact: stmt is the Lean proposition (a `theorem key : stmt := by decide` is generated), OR lean is a
// full theorem string. name is the human/microdata label (also carried into the manifest, and — for a full `lean`
// theorem — kept as a `--` comment above it so the file stays self-documenting). why is an alternate label the
// generators fold into name. js is the decidable JS check: every fact must hold before a single line is written.
export interface Fact {
  key: string
  stmt?: string
  lean?: string
  name?: string
  why?: string
  js?: () => boolean
  defs?: string
  skill?: string  // the CAPABILITY this fact demonstrates — authored inline (the single source)
  /** the DOIs of the textbook, paper or standard the prose's claim about the world rests on. emit appends them to
   *  the doc and the manifest name, so the kernel-signed text names its source and gen-references resolves it */
  source?: readonly string[]
}

/** sourced(prose, dois) → the prose with its sources stated in the form references.ts reads back. A fact with no
 *  source keeps its prose byte for byte, so only the wings that gain a source move. */
export const sourced = (prose: string, dois: readonly string[] = []): string =>
  dois.length ? `${prose.replace(/\s+$/, '')} Source: ${dois.map((d) => `DOI ${d}`).join('; ')}.` : prose

// emit's arguments: the target Lean file, its header comment, the facts to prove, and shared Lean defs. `skill` is
// the file-level default capability (most domains are uniform); a Fact's own `skill` overrides it per fact.
export interface EmitArgs {
  file: string
  header: string
  facts: Fact[]
  defs?: string
  skill?: string
}

/** proofsOf(facts) → the header's account of how this wing's proofs are checked, read from the proofs: the tactics
 *  are the words after `by` in each fact's lean, and a fact without a lean field is `by decide` (emit writes it so).
 *  Exactly {decide} keeps the standing text byte-for-byte, because every decide-only wing's sealed address is the
 *  address of that text. */
export function proofsOf(facts: readonly Fact[]): string {
  const tactics = [...new Set(facts.flatMap((f) => (f.lean ? [...f.lean.matchAll(/\bby\s+([a-z_]+)/g)].map((m) => m[1]!) : ['decide'])))].sort()
  if (tactics.join() === 'decide') return 'Every proof `by decide`'
  return tactics.length ? `Every proof checked by the kernel (by ${tactics.join(', by ')})` : 'Every proof checked by the kernel'
}

/** chunkedSum(values) → Lean that sums a long list of numbers WITHOUT a fold as deep as the list.
 *
 *  THE CENSUS WINGS BREAK WHEN THE LEDGER GROWS, AND THEY BREAK SILENTLY UNTIL THEY DON'T. Audit, Infinity and
 *  Prose each state a per-wing count list and fold it to a total; `List.foldl` recurses once per element, so the
 *  statement decides right up until the ledger gains enough wings to pass the kernel's default recursion depth,
 *  and then a wing that nobody edited fails. That is exactly what happened when this tree gained 22 Fermat wings:
 *  three untouched wings died at 141 entries having been fine at 119.
 *
 *  The cheap remedy is `set_option maxRecDepth`, and this tree refuses it — Colour.lean says NO WING BUYS ITS OWN
 *  CEILING, and Software.lean carries the record of such a raise being taken back out. So the list is folded in
 *  two levels instead: chunks of at most `size`, each summed, then the chunk totals summed. Depth becomes
 *  max(size, count/size) rather than count, which is ~24 instead of 141 at this ledger's size and keeps falling
 *  behind growth rather than racing it. The arithmetic is identical; only the association changes.
 *
 *  It is a helper rather than three copies because three copies is how the next one gets missed. */
/** chunkWidth(n) → ⌈√n⌉, the block width that minimises a blocked walk's recursion depth.
 *
 *  THE NUMBER IS DERIVED, AND THE DERIVATION IS SEALED. A flat `.all` over n recurses n deep; blocked at width c
 *  it recurses c + ⌈n/c⌉, which is smallest at c = √n and bounded by 2c + 1 — decided by the kernel over a table
 *  of sizes in Recursion.lean (chunk_width_is_the_ceiling_root_*, blocked_walk_depth_is_bounded_by_twice_the_root_*).
 *
 *  It replaces four constants that were chosen by hand — blocks of 32, batches of 10 moduli, a 320 residue budget,
 *  a 2,500 pair budget — after `maximum recursion depth has been reached` was hit five times in one session and
 *  four of the five guesses were wrong. A width nobody can recompute is a width that will be wrong again; this one
 *  is a function of the walk it is chunking.
 *
 *  Integer root by remainder: the library call settles no theorem and is hard-rejected tree-wide. */

// ── THE ARITHMETIC EVERY NUMBER-THEORY WING NEEDS, ONCE ─────────────────────────────────────────────────────
//
// These were copy-pasted across the wings sealed on 2026-09-06 — imin, imax and gcdOf into three generators
// each, unitsOf, powMod, orderOf and the block emitter into two — while chunkedSum and chunkedList sat in this
// file doing exactly what a shared helper should. Seven duplicates written by the same hand in one session, and
// the tree's duplication finder could not see them: it compares whole-FILE shape, and these are functions inside
// files that are otherwise unalike. A copy is two rules the moment either is edited, which is how the same
// recursion-depth defect reached three census wings at once earlier the same day.
//
// The library forms of min/max/abs/sqrt are absent on purpose: a call that settles no theorem is hard-rejected
// tree-wide, so the integer versions are written out where a reader can check them.
/**
 * leanList — a Nat list literal from a JS array, which is the single most duplicated line in the generators.
 *
 * FIVE COPIES ACROSS FOUR FILES when this was written: `list` in lean-diagonal and lean-land-rights, `L` in
 * lean-sicross, and BOTH `vec` and `list` in lean-plancklattice — two byte-identical functions in one file, each
 * used for different tables, neither aware of the other. lean-plancklattice's own comment called `list` "the local
 * renderer every generator here keeps its own copy of", so the duplication was known and simply never collected.
 *
 * It is one line, and that is the argument for collecting it rather than against. The emitted text is the INPUT TO
 * THE KERNEL: five independent spellings of the same literal is five places a separator or a bracket can drift, and
 * a drifted literal does not fail loudly — it emits a different-but-valid Lean term and proves something adjacent
 * to what the generator meant. `chunkedList` and `chunkedSum` already live here for the same reason.
 */
export const leanList = (xs: readonly number[]): string => `[${xs.join(', ')}]`

export const imin = (a: number, b: number): number => (a < b ? a : b)
export const imax = (a: number, b: number): number => (a > b ? a : b)
export const gcdOf = (a: number, b: number): number => (b === 0 ? a : gcdOf(b, a % b))
export const lcmOf = (a: number, b: number): number => (a * b) / gcdOf(a, b)

/** the residues coprime to m — the unit group of Z/m, as the wings walk it */
export const unitsOf = (m: number): number[] =>
  Array.from({ length: m }, (_, i) => i).filter((x) => gcdOf(x, m) === 1)

/** a^e mod m by square-and-multiply; its agreement with a^e % m is sealed as pmod_is_modular_exponentiation */
export const powMod = (a: number, e: number, m: number): number => {
  let r = 1 % m, b = a % m, k = e
  while (k > 0) { if (k % 2 === 1) r = (r * b) % m; b = (b * b) % m; k = (k - (k % 2)) / 2 }
  return r
}

/** the multiplicative order of a unit modulo m */
export const orderOf = (a: number, m: number): number => {
  let k = 1, x = a % m
  while (x !== 1) { x = (x * a) % m; k += 1 }
  return k
}

/** blocksOf(m) → the residues 0..m-1 as literal Lean blocks at the sealed root width, so a walk over them
 *  recurses at ceil(sqrt(m)) rather than m. countExprOf pairs it with countP for the common "count the residues
 *  satisfying P" shape that three wings were each spelling out for themselves. */
export const blocksOf = (m: number): string => {
  const w = chunkWidth(m), out: string[] = []
  for (let i = 0; i < m; i += w) {
    const xs: number[] = []
    for (let x = i; x < imin(i + w, m); x++) xs.push(x)
    out.push('[' + xs.join(',') + ']')
  }
  return '[' + out.join(',') + ']'
}

const countExprOf = (m: number, pred: string): string =>
  `(${blocksOf(m)}.map (fun c => c.countP (fun x => ${pred}))).foldl (· + ·) 0`

export function chunkWidth(n: number): number {
  if (n <= 1) return 1
  let c = 1
  while (c * c < n) c += 1
  return c
}

export function chunkedSum(values: readonly number[], size = chunkWidth(values.length)): string {
  const chunks: number[][] = []
  for (let i = 0; i < values.length; i += size) chunks.push([...values.slice(i, i + size)])
  if (chunks.length <= 1) return `[${values.join(',')}].foldl (· + ·) 0`
  return `([${chunks.map((c) => `[${c.join(',')}]`).join(',')}].map (fun c => c.foldl (· + ·) 0)).foldl (· + ·) 0`
}

/** chunkedList(values) → the same values as a list OF LISTS, so a walk over them nests instead of running flat.
 *
 *  chunkedSum fixed the FOLDS. It did not fix the two other things these census wings do with a per-wing list:
 *  compare it to another list, and check every entry is zero. Both recurse once per element exactly as foldl does,
 *  so Infinity and Software kept failing at 141 wings after their sums were fixed — the same defect wearing a
 *  different operator. Chunking the literal itself covers all three: `[[a,b],[c,d]] = [[a,b],[c,d]]` decides at
 *  depth max(size, count/size), and so does `.all (fun c => c.all p)`.
 *
 *  Emitted as a list-of-lists rather than flattened back, because `List.flatten` would put the recursion straight
 *  back. The nesting is visible in the statement, which is honest: a reader sees the chunking and can see it does
 *  not change what is being claimed. */
export function chunkedList(values: readonly number[], size = chunkWidth(values.length)): string {
  const chunks: number[][] = []
  for (let i = 0; i < values.length; i += size) chunks.push([...values.slice(i, i + size)])
  return `[${chunks.map((c) => `[${c.join(',')}]`).join(',')}]`
}

/** docComment(prose) → a real Lean `/-- … -/` DOC COMMENT, attached to the declaration that follows it.
 *
 *  THE PROSE BELONGS TO THE PROOF. Every generator already carried a sentence per fact — `name`, or
 *  `why` — and that sentence went into lean/<file>-manifest.json and into src/theorems/generated.ts while the .lean
 *  file itself got, at most, an ordinary `--` comment and usually nothing at all. So the one artifact a reader can
 *  check independently, and the one artifact the kernel signs, was the one artifact with no prose in it: the docs
 *  said what a theorem meant, the Lean said what it proved, and nothing held the two together.
 *
 *  A `/--` doc comment is part of the declaration. It rides inside the text `emit` addresses, so the file's
 *  content-address covers the sentence as well as the statement: change the prose and the address moves, the delta
 *  gate misses, and the kernel re-verifies. Prose can no longer drift from the proof it describes without the build
 *  noticing — which is exactly what a `--` comment could not give, since nothing downstream ever read one.
 *
 *  Wrapped greedily at 108 columns because the ledger's longest sentence is 1,197 characters and a single line that
 *  long is not readable in the file it documents. The wrap is deterministic — same prose, same bytes — or it would
 *  re-address every wing on every run and the delta gate would never hit. `-/` cannot appear inside a doc comment
 *  (it would close it early and Lean would fail to parse the theorem that follows), so it is escaped rather than
 *  trusted: today no name in the ledger contains one, and "today none do" is not a property. */
export function docComment(prose: string, width = 108): string {
  // `-/` was escaped from the start: it would close the doc comment early. `/-` was not, and it is the same
  // fault in the other direction — Lean block comments NEST, so a stray opener inside a doc comment swallows
  // everything after it and the file ends "unterminated comment" with no line near the real cause. It is not a
  // theoretical risk: the prose "+/-1 mod 9" opened four of them in one sentence, and the wing failed to parse
  // at a line eighteen further on. Any sentence containing +/- or and/or or a date like 3/-1 would do it.
  const clean = String(prose).replace(/\s+/g, ' ').trim().replace(/-\//g, '-\\/').replace(/\/-/g, '\\/-')
  if (!clean) return ''
  const lines: string[] = []
  let line = ''
  for (const word of clean.split(' ')) {
    if (line && line.length + 1 + word.length > width) { lines.push(line); line = word } else line = line ? line + ' ' + word : word
  }
  if (line) lines.push(line)
  return lines.length === 1 ? `/-- ${lines[0]} -/\n` : `/-- ${lines.join('\n    ')} -/\n`
}

// One helper, no repetition: JS-check every fact, write lean/<File>.lean + its manifest, verify sorry-free.
/** THE FIRST LINE emit() WRITES, AND SO THE ONE TEST OF WHO WROTE A WING. Every generated wing opens with
 *  `-- lean/<File> — GENERATED. <TITLE> — <blurb>`; lean-ledger reads the title from it, and handKeptOf reads
 *  authorship from it. One pattern, stated here beside the line that writes it. */
export const GENERATED_HEADER = /^--\s*lean\/\S+\s+—\s*GENERATED\.\s*([\s\S]*)$/

/** handKeptOf(wings) → the wings no generator wrote, sorted: those whose first line is not emit()'s header.
 *
 *  lean-all proved the generated wings and a TYPED list of hand-written names (uuidna/uuidna#17). Measured
 *  2026-12-07: three of its six names no longer existed, and lean/45bcb8b0.lean, a sealed lead that no generator
 *  writes, was on no list, so the prove pass never read it and proof-cache.json held no receipt for it while its
 *  seventeen theorems stood in the ledger. A list of names is a second copy of what the tree already says; the
 *  first line is the reading, so a new hand-kept wing is proved the day it appears. */
export const handKeptOf = (wings: readonly { file: string; text: string }[]): string[] =>
  wings.filter((w) => !GENERATED_HEADER.test(w.text.split('\n', 1)[0] ?? '')).map((w) => w.file).sort()

export function emit({ file, header, facts, defs = '', skill }: EmitArgs): number {
  // one pass: each fact's JS is run ONCE, its verdict checked and its walk tallied on the same execution, so
  // the recorded mass belongs to the computation that was actually validated.
  //
  // AND THIS IS THE ONLY PLACE THAT AUDIT BELONGS. Many wing generators used to run their own copy —
  // `for (const f of FACTS) if (!f.js()) throw …` on the line above their emit() call — which did the same work a
  // second time and did it worse: it called f.js() unguarded, so a fact with no JS mirror threw instead of being
  // skipped, and it tallied nothing, so the walk it spent was not counted anywhere. Purged 2026-09-27, with every
  // wing's bytes fingerprinted before and after to prove the output did not move.
  //
  // The generators that never had the copy were already covered by this loop, so the effect of removing it is one
  // fewer pass over the facts in the wings that had it, and one law in one place. A generator that adds the copy back
  // is paying twice for an audit it already gets.
  const cases = new Map<string, number>()
  const fail: Fact[] = []
  for (const f of facts) {
    if (!f.js) continue
    startTally()
    let ok: unknown
    try { ok = f.js() } finally { const w = endTally(); cases.set(f.key, w > 0 ? w : 1) }
    if (ok !== true) fail.push(f)
  }
  if (fail.length) { console.log('✗ ' + file + ' — JS check failed: ' + fail.map((f) => f.key).join(', ')); process.exit(1) }
  // A doc comment attaches to ONE declaration, and a Fact's `lean` field is free to carry several theorems in one
  // string. Prefixing the fact would document the first and leave the rest bare, so the comment goes before EVERY
  // `theorem` in the block: the sentence is the fact's, and each theorem the fact seals is entitled to it. No
  // generated wing writes a multi-theorem fact today — this changes nothing in the current tree and is here so that
  // the first one to do so is documented rather than silently half-documented.
  const proseOf = (f: Fact): string => sourced(f.name || f.why || f.stmt || f.key, f.source)
  const body = facts.map((f) => {
    const doc = docComment(proseOf(f))
    return f.lean ? f.lean.replace(/^theorem\s/gm, doc + 'theorem ') : doc + `theorem ${f.key} : ${f.stmt} := by decide`
  }).join('\n\n')
  const lean = `-- lean/${file} — GENERATED. ${header} ${proofsOf(facts)}, sorry-free, no Mathlib, and axiom-free — depends on NO axiom beyond the leanprover/lean4 kernel (verified by scripts/lean-axioms; not even propext).\n\n${defs ? defs.trim() + '\n\n' : ''}${body}\n`
  // The manifest carries {key, name, skill} — the microdata bridge. skill is the inline, authored capability
  // (a Fact's own skill, else the file-level default); omitted when neither is set, so the ledger falls back.
  const manifestPath = join(ROOT, 'lean', file.replace('.lean', '').toLowerCase() + '-manifest.json')
  const manifest = JSON.stringify(facts.map((f) => { const s = f.skill ?? skill; const c = cases.get(f.key) ?? 1; const name = sourced(f.name || f.stmt || f.key, f.source); return s ? { key: f.key, name, skill: s, cases: c } : { key: f.key, name, cases: c } }), null, 0) + '\n'
  // THE DELTA GATE, decided BEFORE any write: byte-identical content means the kernel's prior signature stands,
  // so an unchanged wing costs neither the spawn NOR the two file writes — the whole step is verify-by-receipt.
  // (Both files must exist: a deleted artifact must be rewritten even when the address matches.)
  const leanPath = join(ROOT, 'lean', file)
  const address = toUuid(lean)
  const cache = readProofCache()
  // The skip is only sound if the file ON DISK is the text the cache describes. Existence is not enough: a run
  // that wrote the file and then FAILED verification leaves a different text behind with the cache unmoved, so a
  // later correct run would match the cache, skip the write, and leave the bad file standing. Compare content.
  const onDisk = existsSync(leanPath) ? readFileSync(leanPath, 'utf8') : ''
  if (proofEntryValid(cache[file], file, address) && onDisk === lean && existsSync(manifestPath) && !provingAll()) {
    // THE MANIFEST IS NOT THE PROOF. A fact's skill or name lives only in the manifest, never in the Lean text, so a
    // skill-only change left the text — and the receipt — unchanged and the old manifest standing: six universals kept
    // skill quantum after their facts said infinity (2026-09-15). The kernel's work is still skipped; the manifest is
    // rewritten whenever it says something different.
    if (readFileSync(manifestPath, 'utf8') !== manifest) writeFileSync(manifestPath, manifest)
    console.log('✓ lean/' + file + ' — ' + facts.length + ' theorems, verified by receipt (unchanged at ' + handleOf(address) + '; the kernel signed this exact text — node dist/scripts/prove-all.js re-proves)')
    return facts.length
  }
  writeFileSync(leanPath, lean)
  writeFileSync(manifestPath, manifest)
  // THE SPAWN IS QUEUED, NOT TAKEN (see PENDING below). Everything above this line is this generator's own work
  // and stays exactly where it was; the kernel call is the one part that belongs to the machine rather than to
  // the wing, and it is the part that was costing 97% of the gate.
  PENDING.push({ file, path: leanPath, address, theorems: facts.length })
  return facts.length
}

/** A wing written to disk and waiting for the kernel's signature. */
export interface PendingProof { file: string; path: string; address: string; theorems: number }

// ── THE KERNEL SPAWNS BELONG TO THE MACHINE, NOT TO THE WING ────────────────────────────────────────────────
//
// Each generator used to prove its own wing inline: write the file, block on `lean`, cache, return. Correct, and
// strictly sequential — ~90 wings, one kernel process at a time, timed by the gate's own census at 114,402 ms
// on a 16-core machine, which is 97% of the concurrent phase's floor while fifteen cores did nothing. THAT NUMBER
// IS A READING OF AN INSTRUMENT AND CARRIES ITS INSTRUMENT'S NAME: it is what the kernel spawns cost under
// leanprover/lean4 v4.33.0 driven from Node.js v24 on one 16-core host, and the authority for it is nothing more
// than that toolchain on that machine. A different toolchain version, a different host, or a different core count
// will move it, so it is quoted as an observation and never as a constant. What does NOT move with the version is
// the shape the observation exposed — one queue of ninety against fifteen idle lanes — and the change below is
// justified by the shape, not by the milliseconds. The gate had
// been fanning its checks out across the machine for some time; the single step inside those checks that dominates
// every run was still a queue of one.
//
// The wings are independent by construction — each is a standalone .lean file with no Mathlib and no cross-imports
// (that is why `by decide` works at all), so nothing orders one against another. Independence is the licence to
// run them TOGETHER, the same reasoning gate-all already applies one level up. So emit() writes and REGISTERS, and
// the entry points drain this queue across the host's real lanes.
//
// THE CACHE IS WRITTEN ONCE, AFTER. Ninety concurrent writers to one proof-cache.json is a lost-update race that
// would silently drop signatures and cost re-proving later. It is written once when the drain finishes — and it is
// written EVEN IF a wing failed, so the work the kernel did sign is never thrown away by a sibling's failure.
const PENDING: PendingProof[] = []
/** what is written and still unsigned — a caller may inspect it, and the drain empties it */
export const pendingProofs = (): readonly PendingProof[] => PENDING

/** queueProof(p) — put a wing this module did not generate into the SAME pool.
 *
 *  PENDING was reachable only from emit(), so only GENERATED wings could be scheduled, and the hand-written ones
 *  — Uuidna, Vortex, OneLeap, AntiFraud, SailingSeals, DisputedTopics — were proved by a serial execSync loop in
 *  lean-all: six kernel spawns, one after another, on one core of eight, every full run. Nothing about them
 *  required that; they are standalone files like any wing, and nothing orders one against another. The private
 *  queue was the whole reason, so the queue gets a door rather than the caller getting a second scheduler.
 *
 *  A caller that queues MUST drain: the exit guard above fails the process for anything left unproved, and that
 *  guard now covers hand-written wings too — which the execSync path could never have given them. */
export const queueProof = (p: PendingProof): void => { PENDING.push(p) }

// THE QUEUE MAY NOT BE ABANDONED. Deferring the spawn buys the machine, and it opens one hole that the inline
// version could not have: a process that writes wings and exits WITHOUT draining leaves generated .lean files on
// disk that no kernel ever signed — and they look exactly like signed ones. That is the failure this tree refuses
// everywhere else (a claim with no proof behind it), so it is made loud here rather than left to discipline: any
// exit with the queue non-empty names the unproved wings and fails, whatever the exit code was going to be.
process.on('exit', () => {
  if (!PENDING.length) return
  process.exitCode = 1
  console.error(`\n✗ lean-gen — ${PENDING.length} wing(s) were WRITTEN AND NEVER PROVED: ${PENDING.map((p) => p.file).join(', ')}`)
  console.error('  A generated wing with no kernel signature is a claim with no proof. The entry point must call provePending().')
})

// ── THE KERNEL'S RESULT IS SAVED AND PASSED ON, NEVER RE-COMPUTED (the captain, 2026-09-14: "things need to be
// remembered at each step instead of saved and passed to the next"). A wing compiled with `lean -o` leaves its .olean:
// the kernel-checked environment, 51 KB for EquilibriumXor1, whose elaboration peaks at 5.1 GB and 51.8 s. Every later
// question about that wing imports it instead: its axioms came back in 0.20 s at 401 MB, 8 of 8, whatever the wing
// weighs. The file is addressed by the toolchain and the exact text compiled, so a moved byte or a new Lean can never
// read a stale one; it is renamed into place only after the kernel accepts, so a saved .olean exists only for an
// accepted wing.
export const savedOleanOf = (file: string, text: string): string =>
  join(ROOT, 'dist', 'olean', toUuid(readFileSync(join(ROOT, 'lean-toolchain'), 'utf8').trim() + '\n' + text), file.replace(/\.lean$/, '.olean'))
/** savingTo(olean) → the `-o` arguments that write the kernel's result beside its final place, then keep it (commit)
 *  only once the kernel accepted, or throw the partial file away (discard) */
export const savingTo = (olean: string): { args: string[]; commit: () => void; discard: () => void } => {
  mkdirSync(dirname(olean), { recursive: true })
  const partial = `${olean}.${process.pid}.partial`
  return { args: ['-o', partial], commit: () => renameSync(partial, olean), discard: () => rmSync(partial, { force: true }) }
}

/** provePending(lanes) → run the queued kernel verifications concurrently; returns what failed.
 *
 *  A wing that fails prints the kernel's OWN diagnostic named to its file, exactly as the inline spawn did — the
 *  fan-out changes when the spawns happen, never what a failure tells you. */
export async function provePending(lanes: number): Promise<{ proved: number; failed: PendingProof[] }> {
  const queued = PENDING.splice(0, PENDING.length)
  if (!queued.length) return { proved: 0, failed: [] }
  const cache = readProofCache()
  const failed: PendingProof[] = []
  // THE WING'S OWN ADDRESS CHOOSES ITS LANE (handle.ts's laneOf). A wing's address is the content-address of its
  // Lean text, so the assignment is a property of what is being proved rather than of who happened to finish
  // first: the same wing proves on the same lane every run, on every host. That is what makes a proof sweep
  // COMPARABLE run to run — and comparability is not a luxury here, because the last defect of the day was a
  // generator whose self-timing moved a decade for no reason but which siblings it shared the machine with.
  const results = await poolByHandle(queued.map((p) => ({ address: p.address, run: () => new Promise<boolean>((resolve) => {
    const save = savingTo(savedOleanOf(p.file, readFileSync(p.path, 'utf8')))
    execFile('lean', [...save.args, p.path], { cwd: ROOT, maxBuffer: MAXBUF }, (err, stdout, stderr) => {
      if (!err) { save.commit(); return resolve(true) }
      save.discard()
      const diag = (String(stdout || '') + String(stderr || '')).trim()
      console.error('✗ lean/' + p.file + ' — Lean verification FAILED:\n' + (diag || String(err)))
      resolve(false)
    })
  }) })), lanes)
  results.forEach((ok, i) => {
    const p = queued[i]!
    if (ok) { cache[p.file] = signProofEntry(p.file, p.address); console.log('✓ lean/' + p.file + ' — ' + p.theorems + ' theorems, verified sorry-free (receipt ' + handleOf(p.address) + ' cached — the next unchanged run verifies free).') }
    else failed.push(p)
  })
  writeProofCache(cache)   // every signature the kernel DID give, kept — a sibling's failure discards nobody's work
  return { proved: results.filter(Boolean).length, failed }
}
