#!/usr/bin/env node
// @non-harmonic: asks the hosted Lean prover over the MCP door (fetch, await) — a named boundary; every hex it saves is
// the kernel's answer carried with the door's receipt, never computed here.
//
// term-hex — THE HEX OF A THEOREM IS LEAN'S ALGEBRA, NEVER ITS TEXT, AND LEAN IS ASKED ONLY THROUGH THE MCP DOOR (the
// captain: "hex should come from algebra not text"; "lean has specific output that generates unique hex not via prose";
// "only via algebra the witnesses meet in hex"; "consolidate all lean into mcp"). The ledger's only address was
// toUuid(key + ':' + statement), a hash of prose. This sends each wing to the qpu door's `lean` tool — the hosted
// prover, which answers with the kernel's verdict and a sealed receipt — with an epilogue that makes Lean report, for
// every theorem the wing declares:
//   hex  — 32 hex digits, four 32-bit structural term hashes (Expr.hash): the statement's term, the proof's term, and
//          a mixHash fold of the statement terms of the constants each uses. The same rule qpu's lean/tools/Theorems.lean
//          writes, so a term carries one hex in both trees.
//   deps — its kernel dependencies among the theorems in the same source, walking through auxiliary proofs: the
//          theorems that SURROUND it, the ones a receipt links.
// The door returns warnings and errors, not info messages, so each row is reported as a warning (TERMHEX …). Each row
// is saved with the receipt address of the check that produced it, so anyone re-asks the door and compares.
//
// A WING LARGER THAN THE DOOR'S SOURCE LIMIT IS SENT IN CHUNKS: every non-theorem declaration of the wing, in order,
// then as many of its theorems as fit. A theorem that cites a theorem left in another chunk does not compile there; the
// wing is then named as failed and its rows stay undecided — never filled from text, never guessed.
//
// SAVED AND PASSED ON: the answer depends only on the toolchain the door reports and the wing's exact text, so it is
// written under that address (dist/term-hex/<address>/<wing>.json). An unchanged wing is never asked again.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { toUuid } from '../address.js'
import { ROOT } from './api.js'
import { callHosted, transportOf } from './mcp-call.js'

/** one theorem as the door's kernel answered it: its term hex, its kernel deps, the axioms it rests on (the kernel's
 *  collectAxioms, the same answer #print axioms gives), and the receipt of the check that accepted it */
export interface TermHexRow { hex: string; deps: string[]; axioms: string[]; receipt: string }
export interface TermHexWing { file: string; address: string; toolchain: string; rows: Record<string, TermHexRow>; receipts: string[] }

/** the door that holds the prover (the .mcp.json uuidna-qpu server) */
export const QPU_DOOR = process.env.UUIDNA_QPU_DOOR ?? 'https://qpu.uuidna.com/api/mcp'
/** the door's own limit on one source (its lean tool's maxLength) */
export const LEAN_SOURCE_LIMIT = 65536
const WINGS = join(ROOT, 'lean')
const toolchain = (): string => readFileSync(join(ROOT, 'lean-toolchain'), 'utf8').trim()
export const termHexAddressOf = (text: string): string => toUuid(toolchain() + '\n' + text)
export const termHexPathOf = (file: string, text: string): string =>
  join(ROOT, 'dist', 'term-hex', termHexAddressOf(text), file.replace(/\.lean$/, '.json'))

/** readTermHex(file, text) → the saved answer for exactly this text, or null when it was never asked */
export function readTermHex(file: string, text: string): TermHexWing | null {
  const p = termHexPathOf(file, text)
  if (!existsSync(p)) return null
  try {
    const w = JSON.parse(readFileSync(p, 'utf8')) as TermHexWing
    return w.address === termHexAddressOf(text) ? w : null
  } catch { return null }
}

// ── THE WING, SPLIT INTO ITS TOP-LEVEL DECLARATIONS ──────────────────────────────────────────────────────────────────
export interface Block { kind: 'theorem' | 'other'; key: string | null; text: string }
const DECL = /^(theorem|lemma|def|abbrev|instance|structure|inductive|class|example|private|protected|noncomputable|partial|open|namespace|section|end|set_option|variable|universe|axiom|opaque|macro|syntax|notation|infix|infixl|infixr|prefix|postfix|attribute|deriving|mutual|#|@\[)/
/** blocksOf(text) → the wing's top-level declarations in order; a doc comment belongs to the declaration after it */
export function blocksOf(text: string): Block[] {
  const blocks: Block[] = []
  let cur: string[] = [], pendingDoc: string[] = []
  let inDoc = false
  const flush = () => {
    if (!cur.length) return
    const body = cur.join('\n')
    const m = /^(?:@\[[^\]]*\]\s*)?theorem\s+([^\s:({]+)/m.exec(body.replace(/^\/--[\s\S]*?-\/\s*/, ''))
    blocks.push({ kind: m ? 'theorem' : 'other', key: m ? m[1]! : null, text: body })
    cur = []
  }
  for (const line of text.split('\n')) {
    if (inDoc) { pendingDoc.push(line); if (line.includes('-/')) inDoc = false; continue }
    if (line.startsWith('/--')) { flush(); pendingDoc = [line]; inDoc = !line.includes('-/', 3); continue }
    if (DECL.test(line)) { flush(); cur = [...pendingDoc, line]; pendingDoc = []; continue }
    if (pendingDoc.length) { cur.push(...pendingDoc); pendingDoc = [] }
    cur.push(line)
  }
  if (pendingDoc.length) cur.push(...pendingDoc)
  flush()
  return blocks
}

const nameLit = (k: string): string => '`«' + k + '»'
/** the epilogue: Lean reports each named theorem's term hex and kernel deps as one warning line */
export function epilogueOf(keys: readonly string[]): string {
  return `
open Lean Meta in
private partial def termHexDeps (env : Environment) (self : Name) (declared : Std.HashSet Name)
    (roots : List Name) (visited : Std.HashSet Name := {}) (acc : Std.HashSet String := {}) : Std.HashSet String :=
  match roots with
  | [] => acc
  | c :: rest =>
    if visited.contains c then termHexDeps env self declared rest visited acc else
    let visited := visited.insert c
    if c != self && declared.contains c then termHexDeps env self declared rest visited (acc.insert c.toString)
    else match env.find? c with
      | some (.thmInfo ti) =>
        if (env.getModuleIdxFor? c).isNone then termHexDeps env self declared (ti.value.getUsedConstants.toList ++ rest) visited acc
        else termHexDeps env self declared rest visited acc
      | _ => termHexDeps env self declared rest visited acc

open Lean Meta in
#eval show MetaM Unit from do
  let env ← getEnv
  let keys : Array Name := #[${keys.map(nameLit).join(', ')}]
  let declared : Std.HashSet Name := keys.foldl (fun s n => s.insert n) {}
  let mut hashed : Std.HashMap String Expr := {}
  for name in keys do
    let some info := env.find? name | throwError s!"{name}: not in the environment"
    let valueExpr : Option Expr := match info with | .thmInfo ti => some ti.value | _ => none
    let foldTypes (cs : Array Name) : UInt64 := cs.foldl (fun acc c => mixHash acc ((env.find? c).map (·.type.hash) |>.getD 0)) 7
    let hex8 (h : UInt64) : String := let d := Nat.toDigits 16 (h.toNat % 4294967296); String.ofList (List.replicate (8 - d.length) '0' ++ d)
    let used := (valueExpr.map (·.getUsedConstants)).getD #[]
    let hex := hex8 info.type.hash ++ hex8 ((valueExpr.map (·.hash)).getD 0) ++ hex8 (foldTypes info.type.getUsedConstants) ++ hex8 (foldTypes used)
    if let some other := hashed.get? hex then
      if other != info.type then throwError s!"{name}: two different terms share the hex {hex}"
    hashed := hashed.insert hex info.type
    let deps := (termHexDeps env name declared (info.type.getUsedConstants.toList ++ used.toList)).toArray.qsort (· < ·)
    let axioms ← collectAxioms name
    logWarning m!"TERMHEX {(Json.mkObj [("key", .str name.toString), ("hex", .str hex), ("deps", .arr (deps.map Json.str)), ("axioms", .arr (axioms.map (Json.str ·.toString)))]).compress}"
`
}

/** chunksOf(blocks) → sources the door accepts: the support declarations, then as many theorems as fit, then the epilogue */
export function chunksOf(blocks: readonly Block[], limit = LEAN_SOURCE_LIMIT): { source: string; keys: string[] }[] {
  const support = 'import Lean\n' + blocks.filter((b) => b.kind === 'other').map((b) => b.text).join('\n') + '\n'
  const theorems = blocks.filter((b) => b.kind === 'theorem')
  const chunks: { source: string; keys: string[] }[] = []
  let picked: Block[] = []
  const sourceOf = (bs: readonly Block[]) => support + bs.map((b) => b.text).join('\n') + '\n' + epilogueOf(bs.map((b) => b.key!))
  for (const b of theorems) {
    if (picked.length && sourceOf([...picked, b]).length > limit) { chunks.push({ source: sourceOf(picked), keys: picked.map((p) => p.key!) }); picked = [] }
    picked.push(b)
  }
  if (picked.length) chunks.push({ source: sourceOf(picked), keys: picked.map((p) => p.key!) })
  return chunks
}

interface LeanAnswer { ok?: boolean; verdict?: string; code?: string; retryAfterSeconds?: number; toolchain?: string; messages?: { severity: string; text: string }[]; receipt?: { address?: string } }
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
/** askDoor(source) → the door's answer, waiting its turn when the prover says it is busy */
async function askDoor(source: string): Promise<LeanAnswer> {
  const t = transportOf(fetch, QPU_DOOR)
  for (let attempt = 0; ; attempt++) {
    const a = (await callHosted('lean', { source }, t)).value as LeanAnswer
    if (a.code === 'prover_busy' && attempt < 60) { await sleep(((a.retryAfterSeconds ?? 5) + 1) * 1000); continue }
    if (a.code === 'prover_unavailable' && attempt < 6) { await sleep(30000); continue }
    return a
  }
}

/** parseTermHex(messages, receipt) → the rows Lean reported; any other message is ignored */
export function parseTermHex(messages: readonly { severity: string; text: string }[], receipt: string): Record<string, TermHexRow> {
  const rows: Record<string, TermHexRow> = {}
  for (const m of messages) {
    const at = m.text.indexOf('TERMHEX ')
    if (at < 0) continue
    const r = JSON.parse(m.text.slice(at + 8)) as { key: string; hex: string; deps: string[]; axioms: string[] }
    if (/^[0-9a-f]{32}$/.test(r.hex)) rows[r.key] = { hex: r.hex, deps: r.deps, axioms: r.axioms ?? [], receipt }
  }
  return rows
}

/** askWing(file) → Lean's term hex and deps for every theorem the wing declares, through the door, saved under its address */
export async function askWing(file: string): Promise<TermHexWing> {
  const text = readFileSync(join(WINGS, file), 'utf8')
  const saved = readTermHex(file, text)
  if (saved) return saved
  const address = termHexAddressOf(text)
  const chunks = chunksOf(blocksOf(text))
  const rows: Record<string, TermHexRow> = {}
  const receipts: string[] = []
  let chain = ''
  for (const c of chunks) {
    if (c.source.length > LEAN_SOURCE_LIMIT) throw new Error(`term-hex: lean/${file} — its support declarations alone pass the door's ${LEAN_SOURCE_LIMIT}-character limit`)
    const a = await askDoor(c.source)
    if (a.verdict !== 'accepted' || !a.receipt?.address) {
      const why = a.code ?? (a.messages ?? []).filter((m) => m.severity === 'error').map((m) => m.text).join(' | ').slice(0, 300)
      throw new Error(`term-hex: the door did not accept lean/${file} (${c.keys.length} theorem(s)): ${why || a.verdict}`)
    }
    chain = a.toolchain ?? chain
    receipts.push(a.receipt.address)
    Object.assign(rows, parseTermHex(a.messages ?? [], a.receipt.address))
  }
  const keys = chunks.flatMap((c) => c.keys)
  const missing = keys.filter((k) => !(k in rows))
  if (missing.length) throw new Error(`term-hex: lean/${file} answered no hex for ${missing.length} theorem(s): ${missing.slice(0, 5).join(', ')}`)
  if (chain && chain !== toolchain()) throw new Error(`term-hex: the door runs ${chain}, the tree pins ${toolchain()} — a hex is only comparable under one toolchain`)
  const wing: TermHexWing = { file, address, toolchain: chain, rows, receipts }
  const out = termHexPathOf(file, text)
  mkdirSync(dirname(out), { recursive: true })
  writeFileSync(out, JSON.stringify(wing) + '\n')
  return wing
}

/** askAll() → every wing asked through the door, two at a time (the prover checks two sources at once); every wing
 *  that failed is named with the door's reason, none skipped silently */
export async function askAll(): Promise<{ asked: number; theorems: number; failed: { file: string; why: string }[] }> {
  const files = readdirSync(WINGS).filter((f) => f.endsWith('.lean')).sort()
  const failed: { file: string; why: string }[] = []
  let theorems = 0, next = 0
  const worker = async (): Promise<void> => {
    while (next < files.length) {
      const file = files[next++]!
      try { theorems += Object.keys((await askWing(file)).rows).length }
      catch (e) { failed.push({ file, why: String((e as Error).message ?? e).slice(0, 400) }) }
    }
  }
  await Promise.all([worker(), worker()])
  return { asked: files.length, theorems, failed }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const r = await askAll()
  console.log(`term-hex — ${r.asked} wing(s), ${r.theorems} theorem(s) carry Lean's term hex and kernel deps, each under a door receipt`)
  for (const f of r.failed) console.error(`✗ term-hex — lean/${f.file}: ${f.why}`)
  if (r.failed.length) process.exit(1)
}
