// claims-door — EVERY THEOREM OF EVERY WING IS CHECKED BY QPU'S LEAN, NOT BY THIS MACHINE (uuidna/uuidna#25).
//
// The captain, 2026-12-08: "implement all https://lean-lang.org/doc/api/tactics.html in quantum only verified via lean
// quantum receipts passed to each other". Every wing under lean/ is cut into sources that qpu's `lean` tool accepts
// (at most SOURCE_LIMIT characters). Each source is the whole wing with only some of its theorems kept, so every
// definition, option and comment between them stays where it was:
//   - a theorem whose text names another theorem stays in the same source as it;
//   - a theorem that a definition names stays in every source of its wing.
// The sources of one wing chain. Each opens `-- after <the receipt before it>`, the first `-- after genesis`, so they
// are checked in order, and changing one re-checks the ones after it in that wing only.
//
// THE AXIOM WITNESS RIDES IN THE SOURCE. lean-axioms.ts refuses any axiom (its allowed set is empty), and qpu's `lean`
// tool returns messages only when it rejects. So each source ends by asking the kernel's own `collectAxioms` about
// every theorem it keeps, by name, and throws on any axiom. An accepted receipt then states that each named theorem
// exists and depends on no axiom. Measured 2026-12-08 on qpu.uuidna.com (leanprover/lean4:v4.33.0): a theorem proved
// by `propext` was rejected with "uses_propext depends on axioms [propext]".
//
// LEAN STATES WHAT IT READ, LAST. qpu seals a receipt over the source it was sent, but its prover container decoded
// the request body one network chunk at a time (qpu alpine/prover-server.ts: `text += c` per Buffer), so a multi-byte
// character split across two chunks reached Lean as U+FFFD. Measured 2026-12-08: Cipher#0, FamiliesC#0 and FamiliesH#0
// were each rejected with "expected token" exactly at a `∧` (E2 88 A7), at bytes 1921, 2291 and 35988 of sources that
// another ask accepted. In a comment that changes nothing proved, in notation it is a parse error, but inside a string
// literal (104 in the wings, e.g. Readings.lean) Lean would prove a statement about another string. So every source
// ends with a command that reads Lean's own copy of the file and throws unless its UTF-8 bytes and characters are the
// ones sent; a split character always adds bytes. Measured on qpu: the true counts accepted, a wrong count rejected.
//
// Pure: the host half (src/scripts/claim-receipts.ts) reads the wings and speaks to qpu.
import { receiptContentOf, type SealItem } from './vector-gate.js'
import { sha256Hex } from './core/crypt/index.js'
import { SOURCE_LIMIT } from './vector-lean.js'

/** lean/claims/receipts.json */
export const CLAIMS_STORE = 'lean/claims/receipts.json'
/** the `after` of a wing's first source */
export const GENESIS = 'genesis'
/** room kept for the chain line: `-- after ` and the longest receipt address qpu writes */
const AFTER_ROOM = 64
/** names per witness call: a list literal nests one level per element, so it stays far below maxRecDepth */
const WITNESS_CHUNK = 64
const WITNESS_DEF = 'uuidna_claims_axiom_free'

/** one top-level piece of a wing: a theorem (with the comment just above it), or anything else */
export interface Unit { text: string; theorem: string | null }
/** one source of a wing: the theorems it keeps beyond those every source keeps */
export interface Part { index: number; theorems: string[] }
/** a wing cut for the door */
export interface Wing { name: string; units: Unit[]; always: string[]; parts: Part[] }
/** what qpu's `lean` tool answered for one source, and where that source sits in its wing's chain */
export interface ClaimEntry {
  wing: string; part: number; cases: string[]; after: string
  ok: boolean; messages: unknown[]; toolchain: string; receipt: string; sha256: string
}
/** the receipts, and per wing the most theorems one of its sources keeps beyond those every source keeps. A wing is
 *  in `cuts` only after qpu's `lean` tool answered "time_limit" for one of its sources: the door takes 65,536
 *  characters but Lean decides for at most 300 s, and a wing of `by decide` theorems can fit the first and not the
 *  second (measured 2026-12-08: Equilibrium, 65 theorems in 54,158 characters, did not decide in 300 s). */
export interface ClaimStore { entries: ClaimEntry[]; cuts?: Record<string, number> }

/** halvedCut(part) → the cut to try after Lean did not decide this part in time: half its theorems, or null when it
 *  keeps one theorem or none, which no cut can make smaller */
export const halvedCut = (part: Part): number | null => (part.theorems.length > 1 ? Math.ceil(part.theorems.length / 2) : null)

const THEOREM = /^theorem\s+([^\s:({[]+)/
// a theorem named as `t.symm` or `t.1` still names t: the dot ends the token
const IDENT = /[A-Za-z_À-￿][A-Za-z0-9_'!?À-￿]*/g

/** depthAfter(line, depth) → the block-comment depth at the end of a line that starts at depth (Lean nests `/-`) */
function depthAfter(line: string, depth: number): number {
  for (let i = 0; i < line.length; i++) {
    const c = line[i], d = line[i + 1]
    if (depth === 0 && c === '-' && d === '-') return 0
    if (depth === 0 && c === '"') { for (i++; i < line.length && line[i] !== '"'; i++) if (line[i] === '\\') i++; continue }
    if (c === '/' && d === '-') { depth++; i++; continue }
    if (depth > 0 && c === '-' && d === '/') { depth--; i++ }
  }
  return depth
}

/** unitsOf(src) → the wing cut at every line that opens outside a comment at column 0; their texts join back to src */
export function unitsOf(src: string): Unit[] {
  const starts: number[] = []
  let depth = 0, at = 0
  for (const line of src.split('\n')) {
    if (depth === 0 && line !== '' && !/\s/.test(line[0]!)) starts.push(at)
    depth = depthAfter(line, depth)
    at += line.length + 1
  }
  if (starts[0] !== 0) starts.unshift(0)
  const units: Unit[] = []
  starts.forEach((s, k) => {
    const text = src.slice(s, starts[k + 1] ?? src.length)
    const theorem = THEOREM.exec(text)?.[1] ?? null
    const last = units[units.length - 1]
    // the comment just above a theorem goes where the theorem goes
    if (theorem && last && last.theorem === null && /^(\/-|--)/.test(last.text)) units[units.length - 1] = { text: last.text + text, theorem }
    else units.push({ text, theorem })
  })
  return units
}

const WITNESS_HEAD = [
  'open Lean Elab Command in',
  `def ${WITNESS_DEF} (names : List Name) : CommandElabM Unit := names.forM fun n => do`,
  '  let ax ← collectAxioms n',
  '  unless ax.isEmpty do throwError m!"{n} depends on axioms {ax}"',
  '',
].join('\n')
const CALL_OPEN = `run_cmd ${WITNESS_DEF} [`

/** witnessOf(names) → the closing commands: every name must exist and depend on no axiom */
export function witnessOf(names: readonly string[]): string {
  if (!names.length) return ''
  let calls = ''
  for (let i = 0; i < names.length; i += WITNESS_CHUNK) calls += `${CALL_OPEN}${names.slice(i, i + WITNESS_CHUNK).map((n) => '``' + n).join(', ')}]\n`
  return WITNESS_HEAD + calls
}
const READ_DEF = 'uuidna_claims_read_whole'
/** the start of the message Lean gives when the file it read is not the source sent: the door misread, not a verdict */
export const READ_MARK = `${READ_DEF}:`
const READ_HEAD = [
  'open Lean Elab Command in',
  `def ${READ_DEF} (bytes chars : Nat) : CommandElabM Unit := do`,
  '  let s := (← read).fileMap.source',
  '  unless s.utf8ByteSize == bytes && s.length == chars do',
  `    throwError m!"${READ_MARK} Lean read {s.utf8ByteSize} bytes in {s.length} characters, but {bytes} bytes in {chars} characters were sent"`,
  '',
].join('\n')
const readCall = (bytes: number, chars: number): string => `run_cmd ${READ_DEF} ${bytes} ${chars}\n`
/** the most the read check adds: its definition and a call with the largest counts a door-sized source can have */
const READ_ROOM = READ_HEAD.length + readCall(4 * SOURCE_LIMIT, SOURCE_LIMIT).length

/** utf8Of(s) → [UTF-8 bytes, Unicode characters] of s, as Lean's String.utf8ByteSize and String.length count them */
export function utf8Of(s: string): [number, number] {
  let bytes = 0, chars = 0
  for (const ch of s) { const cp = ch.codePointAt(0)!; bytes += cp < 0x80 ? 1 : cp < 0x800 ? 2 : cp < 0x10000 ? 3 : 4; chars++ }
  return [bytes, chars]
}
/** readWhole(text) → text and the read check whose counts are those of the whole result (the counts' own digits
 *  included: a few rounds reach the fixed point) */
export function readWhole(text: string): string {
  let bytes = 0, chars = 0
  for (;;) {
    const s = text + READ_HEAD + readCall(bytes, chars)
    const [b, c] = utf8Of(s)
    if (b === bytes && c === chars) return s
    bytes = b; chars = c
  }
}

/** witnessCost(count, nameChars) → witnessOf(names).length for `count` names of `nameChars` characters in all */
export function witnessCost(count: number, nameChars: number): number {
  if (!count) return 0
  const chunks = Math.ceil(count / WITNESS_CHUNK)
  return WITNESS_HEAD.length + chunks * (CALL_OPEN.length + 2) + nameChars + 2 * count + 2 * (count - chunks)
}

/** wingOf(name, src, limit, most) → the wing cut into parts that each fit the door and keep at most `most` theorems
 *  beyond those every part keeps (theorems that name each other still travel together), or an Error naming what
 *  cannot fit */
export function wingOf(name: string, src: string, limit = WING_LIMIT, most = Infinity): Wing {
  if (/^import\s/m.test(src)) throw new Error(`${name}: a wing with its own imports is not cut yet (each source opens with import Lean)`)
  const units = unitsOf(src)
  const names = units.flatMap((u) => (u.theorem ? [u.theorem] : []))
  const seen = new Set<string>()
  for (const n of names) { if (seen.has(n)) throw new Error(`${name}: theorem ${n} is declared twice`); seen.add(n) }
  const named = (text: string, self: string | null): string[] => [...new Set(text.match(IDENT) ?? [])].filter((t) => t !== self && seen.has(t))

  // a theorem named by a definition, or by such a theorem, is kept in every source
  const always = new Set<string>()
  for (const u of units) if (!u.theorem) for (const t of named(u.text, null)) always.add(t)
  for (let grew = true; grew;) {
    grew = false
    for (const u of units) if (u.theorem && always.has(u.theorem)) for (const t of named(u.text, u.theorem)) if (!always.has(t)) { always.add(t); grew = true }
  }

  // theorems that name each other travel together
  const root = new Map<string, string>(names.map((n) => [n, n]))
  const find = (n: string): string => { let r = n; while (root.get(r) !== r) r = root.get(r)!; root.set(n, r); return r }
  for (const u of units) if (u.theorem && !always.has(u.theorem)) for (const t of named(u.text, u.theorem)) if (!always.has(t)) root.set(find(u.theorem), find(t))
  const groups = new Map<string, Unit[]>()
  for (const u of units) if (u.theorem && !always.has(u.theorem)) { const r = find(u.theorem); groups.set(r, [...(groups.get(r) ?? []), u]) }

  // a source's length is the chain line, the import, every unit it keeps, the witness over every theorem it keeps, and
  // the read check
  const alwaysNames = units.flatMap((u) => (u.theorem && always.has(u.theorem) ? [u.theorem] : []))
  const skeleton = units.reduce((s, u) => s + (!u.theorem || always.has(u.theorem) ? u.text.length : 0), 0)
  const alwaysChars = alwaysNames.reduce((s, n) => s + n.length, 0)
  const sizeOf = (text: number, count: number, chars: number): number =>
    AFTER_ROOM + 'import Lean\n'.length + skeleton + text + 1 + witnessCost(alwaysNames.length + count, alwaysChars + chars) + READ_ROOM
  const parts: Part[] = []
  let cur: string[] = [], text = 0, chars = 0
  for (const g of groups.values()) {
    const gNames = g.map((u) => u.theorem!), gText = g.reduce((s, u) => s + u.text.length, 0), gChars = gNames.reduce((s, n) => s + n.length, 0)
    const alone = sizeOf(gText, gNames.length, gChars)
    if (alone > limit) throw new Error(`${name}: ${g.length} theorem(s) from ${gNames[0]} make a source of ${alone} characters, more than the ${limit} the door accepts`)
    if (cur.length && (cur.length + gNames.length > most || sizeOf(text + gText, cur.length + gNames.length, chars + gChars) > limit)) { parts.push({ index: parts.length, theorems: cur }); cur = []; text = 0; chars = 0 }
    cur.push(...gNames); text += gText; chars += gChars
  }
  if (cur.length || !parts.length) parts.push({ index: parts.length, theorems: cur })
  return { name, units, always: [...always], parts }
}

/** sourceOf(wing, part, after) → the text qpu's `lean` tool checks for that part: the chain line, the wing with the
 *  part's theorems, the axiom witness, and last the read check */
export function sourceOf(wing: Wing, part: Part, after: string): string {
  const keep = new Set([...part.theorems, ...wing.always])
  const kept = wing.units.filter((u) => u.theorem === null || keep.has(u.theorem))
  const body = kept.map((u) => u.text).join('')
  return readWhole(`-- after ${after}\nimport Lean\n${body}${body.endsWith('\n') ? '' : '\n'}${witnessOf(kept.flatMap((u) => (u.theorem ? [u.theorem] : [])))}`)
}

/** misread(messages) → true when Lean's own read check says the file it checked is not the source sent: the verdict
 *  is then about another text, whatever else the messages say */
export const misread = (messages: readonly unknown[]): boolean =>
  messages.some((m) => typeof (m as { text?: unknown })?.text === 'string' && (m as { text: string }).text.startsWith(READ_MARK))

/** casesOf(wing, part) → the theorems a part's receipt states, in source order */
export const casesOf = (wing: Wing, part: Part): string[] => {
  const keep = new Set([...part.theorems, ...wing.always])
  return wing.units.flatMap((u) => (u.theorem && keep.has(u.theorem) ? [u.theorem] : []))
}

/** contentsOf(wings, store) → the receipt content of every store entry, in store order, for one `seal` call; null where the
 *  entry's wing or part no longer exists */
export function contentsOf(wings: ReadonlyMap<string, Wing>, store: ClaimStore): (string | null)[] {
  return store.entries.map((e) => {
    const w = wings.get(e.wing), p = w?.parts[e.part]
    return w && p ? contentOf(w, p, e) : null
  })
}

/** contentOf(w, p, e) → the content e's receipt seals: the source the wing's part generates after e's predecessor */
const contentOf = (w: Wing, p: Part, e: ClaimEntry): string =>
  receiptContentOf({ messages: e.messages, ok: e.ok, source: sourceOf(w, p, e.after), toolchain: e.toolchain })

/** THE LARGEST `seal` REQUEST BODY QPU'S EDGE ANSWERS, MEASURED 2026-12-21: 65,000 bytes got 200 and 66,000 got HTTP 403
 *  mcp_access_denied, with no word about size (the vector gate was RED on every commit for it, uuidna/uuidna#26). A
 *  text whose JSON is past this cannot be sealed whole, alone or batched: 233 of the 526 claim receipts are 65,000 to
 *  69,011 bytes each, because the Lean door takes a source of SOURCE_LIMIT characters and the receipt wraps it. */
export const SEAL_REQUEST_LIMIT = 65_000

/** WHAT A RECEIPT ADDS TO ITS SOURCE IN A `seal` BODY, MEASURED 2026-12-22 over all 526 stored receipts: at most 3,537 bytes (the
 *  receipt's own fields, and the JSON escapes of the source's newlines and quotes), rounded up to 4,000. A wing is cut so that
 *  source plus this fits SEAL_REQUEST_LIMIT, since the Lean door takes SOURCE_LIMIT characters and the seal door less: with the
 *  cut at SOURCE_LIMIT, 233 receipts of 65,000 to 69,011 bytes were refused alone (uuidna/uuidna#25, uuidna/qpu#2788). */
export const RECEIPT_ROOM = 4_000
/** the most characters a wing's source holds: what the Lean door takes, and what leaves room for the receipt in the seal door */
export const WING_LIMIT = Math.min(SOURCE_LIMIT, SEAL_REQUEST_LIMIT - RECEIPT_ROOM)

/** a text the door's edge refused ALONE (HTTP 403 mcp_access_denied), recorded in the seal's place with the reason. MEASURED
 *  2026-12-21: one receipt of 18,203 characters — its 301-digit theorem `asked_26ca622d` — is refused whole at that size,
 *  while the same digits followed by more digits are accepted. So the refusal is of the content, not of its size, and no
 *  limit can predict it: the host asks one text at a time when a piece is refused, and keeps what that asking returns. */
export interface DeniedSeal { denied: string }

/** sealBytes(text) → the bytes this text weighs in a `seal` request body: its JSON string, UTF-8 */
export const sealBytes = (text: string): number => new TextEncoder().encode(JSON.stringify(text)).length

export type ClaimRefusalKind = 'unverified' | 'drift' | 'tampered' | 'chain' | 'rejected' | 'unmeasured' | 'uncut' | 'unsealable'
export interface ClaimRefusal { kind: ClaimRefusalKind; subject: string; detail: string }
export interface ClaimVerdict { ok: boolean; census: number; verified: number; refusals: ClaimRefusal[]; next: string; valid: boolean[] }

export const CLAIM_NEXT: Readonly<Record<ClaimRefusalKind, string>> = {
  unverified: 'npm run x -- claim-receipts',
  drift: 'npm run x -- claim-receipts',
  tampered: 'npm run x -- claim-receipts   # a receipt whose SHA-256 is not its content\'s is re-checked, never trusted',
  chain: 'npm run x -- claim-receipts',
  rejected: 'read the Lean messages in lean/claims/receipts.json, fix the wing, then npm run x -- claim-receipts',
  unmeasured: 'rerun when https://qpu.uuidna.com/mcp answers: an unreachable qpu verifies nothing',
  uncut: 'read the wing named: a source that cannot fit the door cannot be checked',
  unsealable: 'cut the wing smaller so its receipt content fits the door (SOURCE_LIMIT less the receipt wrapper), then npm run x -- claim-receipts; or raise qpu\'s request limit (qpu#2451)',
}

/** judgeClaims(wings, uncut, store, seal) → the verdict. seal is qpu's answer for contentsOf(wings, store) in order, or
 *  null when qpu could not be asked. valid[i] says whether store.entries[i] still proves its part. */
export function judgeClaims(wings: ReadonlyMap<string, Wing>, uncut: ReadonlyMap<string, string>, store: ClaimStore,
  seal: readonly (SealItem | DeniedSeal | null)[] | null): ClaimVerdict {
  const refusals: ClaimRefusal[] = []
  for (const [w, why] of uncut) refusals.push({ kind: 'uncut', subject: w, detail: why })
  if (!seal) refusals.push({ kind: 'unmeasured', subject: 'qpu seal', detail: 'qpu was not reached, so no receipt was checked' })
  const valid = store.entries.map(() => false)
  const byPart = new Map<string, number>()
  store.entries.forEach((e, i) => byPart.set(`${e.wing}#${e.part}`, i))

  const verified = new Set<string>()
  let census = 0
  for (const w of wings.values()) {
    let after = GENESIS
    for (const p of w.parts) {
      const cases = casesOf(w, p)
      census += p.theorems.length + (p.index === 0 ? w.always.length : 0)
      const subject = `${w.name}#${p.index}`
      const i = byPart.get(subject)
      const e = i === undefined ? undefined : store.entries[i]
      const next = e?.receipt ?? ''
      if (!e) refusals.push({ kind: 'unverified', subject, detail: `${cases.length} theorem(s) with no Lean receipt` })
      else if (e.after !== after) refusals.push({ kind: 'chain', subject, detail: `checked after ${e.after}, but the receipt before it is ${after}` })
      else if (!e.ok || e.messages.length) refusals.push({ kind: 'rejected', subject, detail: `qpu's lean answered ok:${e.ok} with ${e.messages.length} message(s)` })
      else if (e.cases.join() !== cases.join()) refusals.push({ kind: 'drift', subject, detail: 'the receipt names other theorems than the wing keeps in this source today' })
      // checked, never trusted: the hash is recomputed HERE over the content the receipt seals, so a seal answer that
      // only echoes the store cannot pass a hash written by hand: the recomputed hash differs from the written one (the owner's word relayed 2026-12-11)
      else if (sha256Hex(contentOf(w, p, e)) !== e.sha256) refusals.push({ kind: 'tampered', subject, detail: `the store records SHA-256 ${e.sha256.slice(0, 12)}…, but the content it seals hashes here to ${sha256Hex(contentOf(w, p, e)).slice(0, 12)}…` })
      else if (seal) {
        const s = seal[i!]
        // A RECEIPT THE DOOR CANNOT TAKE IS NOT DRIFT: it was never sealed, so qpu has nothing to disagree with. Refused
        // by the edge alone (DeniedSeal) or past its request limit, it is named with the reason, and the claims that DO
        // seal still count.
        const got = s && 'address' in s ? s : null
        const weight = s ? 0 : sealBytes(contentOf(w, p, e))
        if (s && 'denied' in s) refusals.push({ kind: 'unsealable', subject, detail: s.denied })
        else if (!s && weight > SEAL_REQUEST_LIMIT) refusals.push({ kind: 'unsealable', subject, detail: `its sealed content is ${weight} bytes, past the ${SEAL_REQUEST_LIMIT} qpu's door answers: ${weight - SEAL_REQUEST_LIMIT} too many` })
        else if (!got || got.address !== e.receipt || got.sha256 !== e.sha256) refusals.push({ kind: 'drift', subject, detail: `qpu seals this source as the wing stands today to ${got?.address ?? 'nothing'}, the receipt is ${e.receipt}: the wing changed since, or the store was edited` })
        else { valid[i!] = true; for (const t of cases) verified.add(`${w.name}:${t}`) }
      }
      after = next
    }
  }
  const first = refusals[0]
  return { ok: refusals.length === 0, census, verified: verified.size, refusals, valid, next: first ? CLAIM_NEXT[first.kind] : 'none: every theorem is verified by qpu\'s Lean' }
}
