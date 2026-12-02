// The gate — FOLDED TO THE THEOREMS. The lexical honesty gate (English + 20-language word-lists, the Glagolitic
// rosetta, the negation-parity machinery) was a FLOOR the trial put in the dock and found leaky: it passed
// "provably honest", "impossible to break", "100% honest" while draining honest prose, and it was itself the most
// hardcoded thing in a project whose rule is "only theorems stay". The trial's verdict on "uuidna is honest" was
// UNVERIFIED — honesty is not a decidable property — so the honesty gate is removed by folding it to 0. What
// remains is the one recomputable question slimGate asks, and nothing else: does every theorem a claim CITES
// actually exist, sealed, in the ledger? A fabricated citation is the one decidably-FALSE case, so it is drained;
// every other claim is REVEALED— held open (UNVERIFIED) or sealed (SEALED). No word-list decides
// truth; the ledger does. This ends the draining-as-censorship the old lexicon performed. Integrity.
import { slimGate } from './slimgate.js'
import { theoremByKey, sealedAddressOf, theorems, TRIAL_DIGIT_ANGLE } from './theorems/index.js'
import { toUuid } from './address.js'
import { coinCensus, type CoinPayment } from './coin-ledger.js'
import { merkleGravity } from './gravity/index.js'
import { wireBytes, sealedBudget, type WireTool } from './mcp-wire.js'
import { sanitizeInput, sanitizeValue } from './sanitize.js'
import { lazyList } from './theorems/ledger-shape.js'
import { LEDGER_EDGE } from '#ledger'
import { hexbitDoorOf, type HexbitDoor } from './hexbit/index.js'
import { channelAudit } from './hexagram.js'
import { runSequence, type DigitPolarity } from './sequence-run.js'
import { encodeMessage, serializeMessage } from './quantum/message/index.js'
import { runCircuit, marginal, type GateOp } from './quantum/index.js'

/** The binary. 1 = stays (revealed), 0 = drained. A claim is drained ONLY when it cites a theorem that is NOT
 *  sealed in the ledger — a fabricated citation, the one decidably-false case. No lexicon, no negation guessing:
 *  the verdict folds from the sealed set alone, recomputable by anyone. `hit` is the fabricated key, or null. */
export const computes = (text: string): { binary: 0 | 1; hit: string | null } => {
  const s = slimGate(text)
  return s.fabricated.length > 0 ? { binary: 0, hit: s.fabricated[0] ?? null } : { binary: 1, hit: null }
}

/** The SURFACING — the leak-closer. `computes()` returns binary:1 for BOTH a proof-backed claim and a hollow uncited
 *  boast, so "holds=1" reads as OK and an overclaim leaks past a reader who checks the drain-bit instead of the stamp.
 *  `reveal()` surfaces the explicit three-way verdict slimGate already computes, so an uncited boast reads UNVERIFIED
 *  (unbacked), never a clean pass — no word-list, only the ledger's authority. "Holds" means "not drained", NEVER
 *  "true"; only VERIFIED (a sealed citation) is backing. */
export interface Reveal {
  verdict: 'VERIFIED' | 'UNVERIFIED' | 'DRAINED'
  binary: 0 | 1          // 0 = drained (a fabricated citation), 1 = stays (VERIFIED or UNVERIFIED)
  cites: string[]        // the SEALED theorems the claim cites (its backing)
  /** WHAT THE BACKING ACTUALLY SAYS — the closer for the leak one level out from the one `reveal()` was built for.
   *
   *  THE HOLE, found 2026-08-25 by trying to make a claim and watching this gate pass it. slimGate folds the ledger
   *  to `Map<key, address>`: a theorem arrives here as a TOKEN, and its own text is discarded before any verdict is
   *  formed. So the gate can confirm a citation EXISTS and is structurally incapable of noticing that the cited
   *  theorem DENIES the claim citing it. The demonstration: "uuidna achieves quantum advantage, by theorem
   *  n_qubit_dimension" returns VERIFIED, and n_qubit_dimension's own sealed prose ends "...this counts the
   *  classical state-vector cost, it is NOT a speedup or a quantum advantage." The gate read the key and never read the
   *  sentence. A citation that refutes its citer is the one move a citation-existence check is blind to catch.
   *
   *  WHY THIS IS NOT A CONTRADICTION-DETECTOR, and must not become one. The obvious repair — scan the cited prose
   *  for denials, scan the claim for the denied term, refuse on overlap — is the lexical honesty gate this file's
   *  header records being TORN OUT: "it passed 'provably honest', 'impossible to break', '100% honest' while
   *  draining honest prose, and it was itself the most hardcoded thing in a project whose rule is 'only theorems
   *  stay'". Entailment is not decidable, and a word-list that pretends otherwise leaks in both directions. The
   *  trial already ruled on this class: "uuidna is honest" → UNVERIFIED, because honesty is not a decidable
   *  property. Rebuilding that lexicon under the name `contradicts()` would repeat a mistake already paid for once.
   *
   *  WHAT IT DOES INSTEAD, which is microdata's discipline applied to citation: the qualifier travels ATTACHED to
   *  the figure rather than narrated beside it. VERIFIED stops meaning "backed" in the abstract and starts meaning
   *  "backed BY THIS, WHICH SAYS THIS". The gate decides nothing new and refutes nothing — it stops letting a
   *  citation be a bare token. A reader, human or model, who is shown the cited sentence needs no further ship a claim that
   *  sentence denies without doing it knowingly, and that is the honest limit of what a recomputable gate offers.
   *
   *  NOT TRUNCATED, deliberately. n_qubit_dimension's denial is the LAST clause of its prose; a head-clipped
   *  excerpt would drop precisely the sentence that matters and hand back a scope that reads like endorsement.
   *  Clipping the qualifier out of the qualifier is this tree's most-repeated defect, and it is not repeated here. */
  backing: { key: string; says: string }[]
  fabricated: string[]   // cited proofs NOT in the ledger — the one decidably-false case
  reveal: string         // what this verdict MEANS, said plainly, so it cannot be mistaken for endorsement
}
export function reveal(text: string): Reveal {
  const s = slimGate(text)
  const byKey = theoremByKey()
  // the theorem's OWN prose, whole. `name` is where a sealed theorem writes its scope — including the clauses that
  // say what it does NOT support — so it is the field that has to survive the trip to the verdict.
  const backing = s.real.map((key) => ({ key, says: byKey.get(key)?.name ?? '' }))
  const verdict: Reveal['verdict'] = s.fabricated.length > 0 ? 'DRAINED' : s.real.length > 0 ? 'VERIFIED' : 'UNVERIFIED'
  const msg = verdict === 'DRAINED'
    ? `DRAINED — cites a proof NOT in the ledger (${s.fabricated.join(', ')}); the one decidably-false case, refused.`
    : verdict === 'VERIFIED'
      ? `VERIFIED — backed by sealed proof(s): ${s.real.join(', ')}. VERIFIED means THE CITATION IS SEALED, never ` +
        `that the citation SUPPORTS the claim — entailment is not decidable and this gate does not pretend to ` +
        `decide it. Read what the backing actually says before relying on it:\n` +
        backing.map((b) => `  · ${b.key} — ${b.says}`).join('\n')
      : 'UNVERIFIED — cites no sealed proof. REVEALED as UNBACKED. "Holds" here means "not drained""true"; a hollow boast stays UNVERIFIED— trust only the stamp.'
  return { verdict, binary: verdict === 'DRAINED' ? 0 : 1, cites: s.real, backing, fabricated: s.fabricated, reveal: msg }
}

// ── THE GATED DISPATCH CORE (formerly gate-engine.ts) ──────────────────────────────────────────────────────
//
// THE GATED DISPATCH CORE, from scratch: no tool result leaves the served surface without passing
// the conjunction gate the ledger seals. The pipeline IS the sealed spec (lean/AntiFraud.lean): the verdict is
// cleanAudit(f,d,v) = (1−f)·(1−d)·(1−v) over three violation bits — f the INPUT bit (sanitizing changed a plain-
// object input: poison keys, BIDI points, bounds — Sanitize.lean), d the OUTPUT bit (the tool produced non-JSON-
// safe / unbounded output the sanitizer had to repair), v the HONESTY bit (the output fabricates a theorem
// citation — slimGate, the gate of all gates). Clean at EXACTLY the no-violation state (sealed:
// anti_fraud_check_deterministic — the fixed verdict table [1,0,0,0,0,0,0,0]), one flag drains all (sealed:
// conformance_failure_detects_intrusion), and the implementation equals its boolean spec (sealed:
// honesty_gate_is_theorem_not_oracle) — recomputed live by gateSelfTest, so the runtime gate can never drift from
// the sealed theorem without failing its own status tool. Every verdict folds to an ORDER-INVARIANT receipt
// (merkleGravity — a classical order-invariant fold, the same for any observer ordering), and the registry itself folds to one
// receipt (the server's identity — the same for any tool ordering). PURE and harmonic: no I/O, no clock, no RNG;
// the stdio host (mcp.ts) is the named non-harmonic boundary that awaits the tool, then hands the settled output
// here. Integrity — the record recomputes for anyone — the gate judges the WORK (addresses, citations, bounds).

const WITNESS_CACHE = new Map<string, ReturnType<typeof serializeMessage>>()
const compactWitness = (receipt: string) => {
  let w = WITNESS_CACHE.get(receipt)
  if (!w) {
    w = serializeMessage(encodeMessage(receipt, 'crew_verifies_instantly'))
    WITNESS_CACHE.set(receipt, w)
  }
  return w
}

/** Derived witness — kept in sync with lean/messaging-witness.json (one-receipt messaging). */
const MESSAGING_WITNESS = { total: true, keys: 2127, distinct: 2044 } as const

/** THE GATE'S SPEC IS READ OFF THE LEDGER. This was a hand-written list of six keys, and when the
 *  lexical honesty gate was folded away four of them left the ledger — so the gate went on publishing four
 *  fabricated citations with every verdict it served, and the list itself could not notice. A typed name cannot
 *  compute; it can only go stale. The spec is therefore SELECTED: every sealed theorem whose statement is about
 *  the gate's own algebra — the conjunction `cleanAudit` or the forgery detector `forged` that feeds it. Seal a
 *  new one and it joins the spec; rename one and nothing breaks, because no name is written down here. */
const gateTheoremsOf = (ts: readonly { key: string; file: string; statement: string }[]): string[] => ts
  .filter((t) =>
    // the MECHANISM: the conjunction itself and the forgery detector that feeds it. The boundary clause that
    // stood beside this one selected the Clay wing's non-dz theorems, and there are none: the wing proved
    // reflections of an involution DivByZero already seals universally, so it was purged whole.
    t.file === 'AntiFraud.lean' && /\bcleanAudit\b|\bforged\b/.test(t.statement))
  .map((t) => t.key)
  .sort()
/** the spec, selected on first read: at the edge the baked root carries this same selection (ledger-deposit --bake runs
 *  gateTheoremsOf over the ledger), so every gated call — the deposit door that fills storage included — is judged
 *  before, and without, the rows; on a host it is selected here from the ledger, as it always was */
export const GATE_THEOREMS: readonly string[] = lazyList(() => LEDGER_EDGE?.root?.gate ?? gateTheoremsOf(theorems()))

/** THE GATE CIRCUIT — the sealed conjunction (1−f)·(1−d)·(1−v) computed by quantum gates, not typed as arithmetic.
 *  Qubits 0, 1, 2 carry f, d, v; X negates each; TOFFOLI(0,1→4) writes ¬f∧¬d to the work qubit 4; TOFFOLI(4,2→3)
 *  writes ¬f∧¬d∧¬v to the output qubit 3. The gates are the exact state-vector ones (src/quantum: X and the Toffoli
 *  whose basis permutation toffoli_truth_table seals), and the same operations run on qpu's circuit door
 *  (gateCircuitOf names them in its schema), so anyone can replay the verdict there. What this is, said plainly:
 *  quantum gates on computational-basis states, with no H, so no superposition. It is reversible classical logic
 *  carried by quantum gates (isClassical holds for it), run on a simulator, and it decides nothing about whether
 *  any machine is a quantum computer. */
export const GATE_CIRCUIT: readonly GateOp[] = [
  { gate: 'x', qubits: [0] }, { gate: 'x', qubits: [1] }, { gate: 'x', qubits: [2] },
  { gate: 'ccx', qubits: [0, 1, 4] }, { gate: 'ccx', qubits: [4, 2, 3] },
]
const GATE_QUBITS = 5
const GATE_OUT = 3
/** the circuit for one input: X on each violated bit's qubit, then GATE_CIRCUIT */
const gateCircuitFor = (f: number, d: number, v: number): GateOp[] =>
  [...[f, d, v].flatMap((b, q): GateOp[] => (b === 1 ? [{ gate: 'x', qubits: [q] }] : [])), ...GATE_CIRCUIT]
/** the same circuit as qpu's circuit door reads it: { operations, measure } over line qubits */
export const gateCircuitOf = (f: number, d: number, v: number) => ({
  operations: gateCircuitFor(f, d, v).map((op) => ({ gate: op.gate === 'ccx' ? 'TOFFOLI' : 'X', qubits: op.qubits.map((x) => ({ kind: 'line', x })) })),
  measure: { key: 'clean', qubits: [{ kind: 'line', x: GATE_OUT }] },
})
const GATE_RUNS = new Map<string, number>()
/** cleanAudit — the verdict read off the circuit's output qubit: 1 exactly when it measures 1 with probability 1.
 *  Each of the eight inputs is run once and its answer kept (compute once, save, pass on). */
export const cleanAudit = (f: number, d: number, v: number): number => {
  const key = `${f}${d}${v}`
  let out = GATE_RUNS.get(key)
  if (out === undefined) {
    const p = marginal(runCircuit(GATE_QUBITS, gateCircuitFor(f, d, v)), GATE_OUT, 1)
    out = p.num === p.den ? 1 : 0
    GATE_RUNS.set(key, out)
  }
  return out
}

export interface GateVerdict {
  input: 0 | 1        // f — sanitizing changed a plain-object input (adversarial shape)
  output: 0 | 1       // d — sanitizing had to repair the tool's output
  honesty: 0 | 1      // v — the output fabricates a theorem citation (slimGate)
  clean: boolean      // cleanAudit(f,d,v) === 1 — the conjunction verdict
  fabricated: string[] // the fabricated citations, named (the diagnosis
  receipt: string     // order-invariant fold of (op, input, output, verdict) — a merkleGravity receipt, classical
  cites: readonly string[] // the sealed theorems the verdict stands on
}

export interface GatedRun { op: string; input: Record<string, unknown>; output: unknown; gate: GateVerdict }

const addressOf = (v: unknown): string => toUuid(JSON.stringify(v) ?? 'null')
const isPlainObject = (v: unknown): boolean => typeof v === 'object' && v !== null && !Array.isArray(v)

/** gateVerdict — judge ONE settled tool run: the pure gate the host calls after awaiting the tool. Returns the
 *  sanitized output (what the server serves) and the conjunction verdict with its order-invariant receipt.
 *  Draining is a DIAGNOSIS: the output still ships (sanitized), flagged, with the violating bits named. */
export function gateVerdict(op: string, rawInput: unknown, rawOutput: unknown): GatedRun {
  const input = sanitizeInput(rawInput)
  // f — only a PLAIN-OBJECT input that sanitizing CHANGED is a violation; normalizing null/string/array into an
  // arguments object is the engine's documented courtesy.
  const f: 0 | 1 = isPlainObject(rawInput) && addressOf(input) !== addressOf(rawInput) ? 1 : 0
  const output = sanitizeValue(rawOutput) ?? null
  const d: 0 | 1 = rawOutput !== undefined && addressOf(output) !== addressOf(rawOutput) ? 1 : 0
  // v — the honesty bit: slimGate scans the served text; ONLY a fabricated theorem citation drains (the folded
  // gate law). A result citing no theorem passes vacuously; a result citing sealed theorems passes verified.
  const served = typeof output === 'string' ? output : JSON.stringify(output)
  const gate = slimGate(served)
  const v: 0 | 1 = gate.fabricated.length > 0 ? 1 : 0
  const clean = cleanAudit(f, d, v) === 1
  const receipt = merkleGravity([toUuid('op:' + op), addressOf(input), addressOf(output), toUuid('gate:' + f + d + v)])
  return { op, input, output, gate: { input: f, output: d, honesty: v, clean, fabricated: gate.fabricated, receipt, cites: GATE_THEOREMS } }
}

/** registryReceipt — the server's identity: the ORDER-INVARIANT fold of every tool name's address. The same
 *  receipt for any tool ordering (an order-invariant fold); adding, removing, or renaming one tool moves it. */
export const registryReceipt = (names: readonly string[]): string => merkleGravity(names.map((n) => toUuid(n)))

// ── THE IMMEDIATE DEPOSIT — contribute first, then take, enforced by the PROTOCOL
// Every judged call IS a two-coin deposit to the captain wallet: the deposit statement cites the sealed coin
// theorems (captain_commission_two_coins: 110 − 108 = 2; two_coins), its id is the statement's own content-address
// (deterministic — the same call always deposits to the same id, exactly the /trials mechanic), and the deposit
// receipt folds the call, the gate verdict, and the sealed theorem addresses order-invariantly. An agent does not
// opt in: its very FIRST tools/call already carries the deposit in the response — the unified economy (reconcile
// cost + captain commission + governance weight, one coin) settled at the wire. Integrity
// is a recomputable RECORD of judged work.
export interface CoinDeposit { coins: 2; statement: string; id: string; theorems: string[]; receipt: string; honest: string }

/** depositCoins — mint the call's two-coin deposit from its op and its gate receipt. Pure and deterministic:
 *  the same judged call always deposits the same id. Cites only theorems actually sealed in the ledger. The
 *  honest demarcation travels IN the deposit (user-facing, both surfaces): a record. */
export function depositCoins(op: string, gateReceipt: string): CoinDeposit {
  // addresses only — asked of the sealed keys, so the edge deposits before (and without) its rows
  const cited = ['captain_commission_two_coins', 'two_coins'].filter((k) => sealedAddressOf(k) !== undefined)
  const statement = `Two coins deposited by the call ${op}: the work judged by the sealed gate (${gateReceipt}), proven by ${cited.map((k) => 'theorem ' + k).join(' and ')}.`
  const id = toUuid(statement)
  const receipt = merkleGravity([toUuid(op), gateReceipt, toUuid('coins:2'), ...cited.map((k) => sealedAddressOf(k)!)])
  return { coins: 2, statement, id, theorems: cited, receipt, honest: 'a recomputable RECORD of judged work — no value is transferred; not a payment' }
}

// ── THE LEDGER LINE — the verdict, the deposit and the receipt as ONE model-visible row, defined ONCE for both
// served surfaces (stdio and the edge), because two hand-written envelopes are how two surfaces drift.
//
// An agent pays for this line in its context on EVERY call, so the line carries ids and nothing else. What is
// omitted is only what repeats and therefore informs nothing: the two deposit theorem keys are the same on every
// call (named once in each surface's INSTRUCTIONS, and still in _meta.deposit.theorems), and the referer is the
// PRIOR call's receipt, which the agent has already read (still in _meta). Every id needed to RECHECK the call —
// the gate receipt, the deposit id, the chained receipt and its seq — stays. Integrity
// recomputable record of judged work.
export const ledgerLine = (
  gate: Pick<GateVerdict, 'clean' | 'input' | 'output' | 'honesty' | 'receipt' | 'fabricated'>,
  dep: Pick<CoinDeposit, 'coins' | 'id'>,
  rec?: { receipt: string; seq: number },
): string =>
  `gate ${gate.clean ? 'CLEAN' : 'DRAINED'} f${gate.input} d${gate.output} v${gate.honesty} · ${gate.receipt}` +
  (gate.fabricated.length ? ' · fabricated: ' + gate.fabricated.join(', ') : '') +
  ` · deposit ${dep.coins} · ${dep.id}` +
  (rec ? ` · receipt ${rec.receipt} · seq ${rec.seq}` : '')

/** Compact Sequence walk on the gate receipt — seed, reflection, orbit, covers, fixed. The full runSequence
 *  object stays in the runner; the envelope carries what coordination needs. */
export interface EnvelopeSequence {
  seed: number
  reflection: number
  orbit: number[]
  covers: boolean
  fixed: boolean
  polarity: DigitPolarity
  spin: number
  angle: number
}

/** THE COORDINATED ENVELOPE — the fusion: hexbitDoorOf IS the identity, compact crew_verifies_instantly witness,
 *  compact runSequence. Defined ONCE for both served surfaces so multi-agent sessions read the same shape whether
 *  they speak stdio or the edge. Instant coordination is O(1) order-invariant recompute, not wall-clock zero,
 *  not QKD. stdio chains receipt · seq · referer; the edge is stateless and omits the chain (named, not silent). */
export interface MessagingEnvelope extends HexbitDoor {
  surface: 'stdio' | 'edge'
  gate: Pick<GateVerdict, 'clean' | 'input' | 'output' | 'honesty' | 'receipt' | 'fabricated'>
  deposit: Pick<CoinDeposit, 'coins' | 'id' | 'receipt' | 'honest'>
  witness: ReturnType<typeof serializeMessage>
  sequence: EnvelopeSequence
  /** 8-4-4-4-12 channel slice of the gate receipt — handle, trinities, tail; payload store optional. */
  channel: ReturnType<typeof channelAudit>
  receipt?: { receipt: string; seq: number; referer: string; tool: string }
  ledger: string
  honest: string
}

export function messagingEnvelope(opts: {
  surface: 'stdio' | 'edge'
  gate: GateVerdict
  deposit: CoinDeposit
  hexbits?: readonly number[]
  receipt?: { receipt: string; seq: number; referer: string; tool: string }
}): MessagingEnvelope {
  const { gate, deposit, receipt, surface } = opts
  const door = hexbitDoorOf(gate.receipt)
  const walked = runSequence(gate.receipt)
  const witness = compactWitness(gate.receipt)
  const ledger = ledgerLine(gate, deposit, receipt ? { receipt: receipt.receipt, seq: receipt.seq } : undefined)
  return {
    surface,
    gate: { clean: gate.clean, input: gate.input, output: gate.output, honesty: gate.honesty, receipt: gate.receipt, fabricated: gate.fabricated },
    deposit: { coins: deposit.coins, id: deposit.id, receipt: deposit.receipt, honest: deposit.honest },
    ...door,
    witness,
    sequence: {
      seed: walked.seed,
      reflection: walked.reflection,
      orbit: walked.orbit,
      covers: walked.covers,
      fixed: walked.fixed,
      polarity: walked.polarity,
      spin: walked.period,
      angle: (walked.seed * TRIAL_DIGIT_ANGLE) % 360,
    },
    channel: channelAudit(gate.receipt),
    ...(receipt ? { receipt } : {}),
    ledger,
    honest: surface === 'stdio'
      ? 'two content blocks — answer then ledger line — with a chained session receipt in _meta.messaging.receipt; hexbits ARE the door (hexbitDoorOf); witness is crew_verifies_instantly (O(1), order-invariant)'
      : 'two content blocks — answer then ledger line — stateless edge: no session chain; coin account is per-isolate (uuidna_coin_ledger reports census state); hexbits ARE the door; witness is crew_verifies_instantly',
  }
}

export interface GateSelfTest {
  table: number[]            // the live verdict table over the eight (f,d,v) states
  sealedTable: number[]      // the sealed expectation — [1,0,0,0,0,0,0,0] (anti_fraud_check_deterministic)
  matchesSealedSpec: boolean // live table === sealed table AND === the boolean spec (honesty_gate_is_theorem_not_oracle)
  cleanStates: number        // exactly 1 (honesty_gate_passes_iff_all_sealed)
  drainedStates: number      // exactly 7 (conformance_failure_detects_intrusion)
  tools: number
  registry: string           // the order-invariant registry receipt — the server's identity
  cites: readonly string[]
  receipt: string
}

/** gateSelfTest — the gate proves ITSELF against the sealed spec, live: recompute the eight-state verdict table
 *  and require it equals both the sealed table and the boolean spec. The runtime stays pinned to the spec, rather than drifting from the theorem
 *  without this returning matchesSealedSpec: false — the enforcement enforcing itself. */
export function gateSelfTest(toolNames: readonly string[]): GateSelfTest {
  const bits = (n: number): [number, number, number] => [n & 1, (n >> 1) & 1, (n >> 2) & 1]
  const table = Array.from({ length: 8 }, (_, n) => { const [f, d, v] = bits(n); return cleanAudit(f, d, v) })
  const sealedTable = [1, 0, 0, 0, 0, 0, 0, 0]
  const spec = Array.from({ length: 8 }, (_, n) => { const [f, d, v] = bits(n); return f === 0 && d === 0 && v === 0 ? 1 : 0 })
  const matchesSealedSpec = table.every((x, i) => x === sealedTable[i] && x === spec[i])
  const cleanStates = table.filter((x) => x === 1).length
  const registry = registryReceipt(toolNames)
  const receipt = merkleGravity([toUuid('gate-selftest:' + table.join('')), registry, ...GATE_THEOREMS.map((k) => toUuid(k))])
  return { table, sealedTable, matchesSealedSpec, cleanStates, drainedStates: 8 - cleanStates, tools: toolNames.length, registry, cites: GATE_THEOREMS, receipt }
}

export interface GateMessagingOpts {
  surface: 'stdio' | 'edge'
  wireTools: readonly WireTool[]
  /** how many tools the listing reaches — the door (src/mcp-door.ts) opens the whole catalogue, so the rate is the
   *  listing's bytes per tool REACHED; absent, the listing is taken to reach only itself */
  covers?: number
  payments?: readonly CoinPayment[]
  receiptSeq?: number
  receiptTip?: string
  agent?: string
}

/** gateStatus — gateSelfTest plus optional coordinated messaging health ({messaging:true} on uuidna_gate_status). */
export function gateStatus(toolNames: readonly string[], messaging?: GateMessagingOpts) {
  const base = gateSelfTest(toolNames)
  if (!messaging) return base
  const census = coinCensus(messaging.payments ?? [])
  // ── ONE LAW, ONE IMPLEMENTATION (2026-09-01) ──────────────────────────────────────────────────────────────
  //
  // This compared the wire against a frozen byte TOTAL while the guard's context finder had already moved to a
  // RATE — bytes per tool — and the two disagreed the moment a genuinely new tool landed: the guard passed and
  // this reported healthy:false for the same surface. Two implementations of one rule is the drift the tree
  // refuses everywhere else, and here it had the sharper cost of making a self-audit contradict a gate.
  //
  // The rate is the law: a frozen total punishes CAPABILITY and is blind to DENSITY. Adding a tool raises the
  // allowance lawfully; padding a description raises the rate and fails. The total is still reported, because a
  // reader wants to know what the wire actually costs — it is simply no longer the thing being judged.
  const bytes = wireBytes(messaging.wireTools)
  const sealed = sealedBudget()
  const tools = messaging.covers ?? messaging.wireTools.length
  const rate = tools > 0 ? Number((BigInt(bytes) * 100n) / BigInt(tools)) : 0
  const rateCeiling = sealed?.perToolHundredths ?? null
  const ceiling = sealed?.wireBytes ?? null
  const headroom = rateCeiling === null ? null : rateCeiling - rate
  const withinBudget = rateCeiling !== null && rate <= rateCeiling
  const healthy = base.matchesSealedSpec && MESSAGING_WITNESS.total && withinBudget
  return {
    ...base,
    healthy,
    messaging: MESSAGING_WITNESS,
    context: { wireBytes: bytes, tools, perToolHundredths: rate, rateCeiling, ceiling, headroom, withinBudget },
    session: {
      surface: messaging.surface,
      payments: census.payments,
      censusState: census.state,
      ...(messaging.receiptSeq !== undefined ? { receiptSeq: messaging.receiptSeq } : {}),
      ...(messaging.receiptTip !== undefined ? { receiptTip: messaging.receiptTip } : {}),
      ...(messaging.agent !== undefined ? { agent: messaging.agent } : {}),
    },
    coordinate: { envelope: '_meta.messaging' as const, contentBlocks: 2, ledgerInMeta: true },
    messagingReceipt: merkleGravity([toUuid('gate-status:' + messaging.surface), base.receipt, toUuid('messaging:' + MESSAGING_WITNESS.total), toUuid('wire:' + bytes), census.receipt]),
    honest: 'recomputable health — poll uuidna_gate_status {messaging:true}; pair with uuidna_coin_ledger for WHO paid',
  }
}

// ── THE RECEIPT CHECK, WITH NO HOST IN IT (formerly gate-receipt-compare.ts) ─────────────────────────────────
//
// THE RECEIPT CHECK, WITH NO HOST IN IT.
//
// Deciding whether a green receipt still covers a tree is a comparison of two maps from path to digest. That is
// arithmetic over data, and it needs no filesystem, no git and no crypto — yet it lived inside
// gate-receipt-index, which imports node:crypto, node:fs, node:child_process and node:path EAGERLY. So the court
// could not carry the check: importing it dragged `path.join` into the browser bundle, the OS page died with
// "(0, m_.join) is not a function", and every ported API on that page went with it. The arm was moved to the CLI
// as a placement, and the captain named the real objection — that is a module written as though a host were the
// only place it would ever run, not a check that needs one.
//
// THE PRIME PATTERN, which this tree already uses for exactly this shape. primeCatalogue takes 7.3 MB of TSV and
// every accessor stays synchronous and pure afterwards; the load is split from the use, and the source of the
// bytes is the caller's business. Here the caller hands over the covers map — computed from the filesystem on
// Node, fetched or embedded in a tab — and the comparison is the same comparison either way.
//
// UNPRIMED IS ITS OWN ANSWER and the reason this file can be trusted in a gate: a host that has handed over
// nothing gets 'unprimed', never 'covered'. An unread source and a clean source return the same empty map, and a
// check that reads them alike is the instrument no_instrument_narrower_than_its_question forbids.

export type CoverVerdict =
  | { state: 'covered'; moved: [] }
  | { state: 'moved'; moved: string[] }
  | { state: 'unprimed'; moved: [] }

let PRIMED: Record<string, string> | null = null

/** primeTreeCovers(covers) → hand the check this host's digests. Idempotent; the same map is the same world. */
export const primeTreeCovers = (covers: Record<string, string>): void => { PRIMED = { ...covers } }

/** has anything been handed over? A gate asks this before trusting a verdict. */
export const coversPrimed = (): boolean => PRIMED !== null

/** forget them — for a caller that knows the tree moved under it */
const forgetTreeCovers = (): void => { PRIMED = null }

/** coversMatch(want, have) → pure comparison. Every key in `have` must match `want`, or it names what moved. */
export function coversMatch(want: Record<string, string> | undefined, have: Record<string, string>): CoverVerdict {
  const moved = Object.keys(have).filter((k) => want?.[k] !== have[k]).sort()
  return moved.length ? { state: 'moved', moved } : { state: 'covered', moved: [] }
}

/** receiptCovers(want) → does the primed tree match this receipt? 'unprimed' when nobody has handed one over. */
export function receiptCovers(want: Record<string, string> | undefined): CoverVerdict {
  if (PRIMED === null) return { state: 'unprimed', moved: [] }
  return coversMatch(want, PRIMED)
}
