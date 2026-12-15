#!/usr/bin/env node
// guard — CATCH TRAITORS FAST, before the slow gate. The release path (`npm run next:full`) is thorough but ~9 minutes;
// (crypto KATs + lean regen). This runs the FAST intrusion checks in seconds so a forgery is caught immediately, not
// after a wasted reconcile: the ledger-level treason sweep (DNA recompute, collisions, coverage, conformance —
// pure, O(N)) AND the source-level harmonic-scan (non-quantum / Math.* / wall-clock / RNG sneak). Exit 1 on any traitor.
// Run it after any edit; the reconcile still runs the full gate. No manual pre-flight — one command. Integrity.
import { landingGaps } from './landing-gaps.js'
import { deployPathRecomputeGaps } from './deploy-verify.js'
import { leadsGuardGaps } from './leads-conserved.js'
import { linearGaps, memoGaps } from './dry-gaps.js'
import { impossibilityReading } from './impossibility-gaps.js'
import { attestationGaps } from './attestation-gaps.js'
import { accountingGaps } from './accounting-gaps.js'
import { proseProvenanceGaps } from '../prose-provenance.js'
import { meaningSourceGaps } from '../meaning-sources.js'
import { stampGaps } from './stamp.js'
import { mcpCitationGaps } from '../mcp-citations.js'
import { ratchetGaps } from './ratchet-gaps.js'
import { leakGaps } from './leak-scan.js'
import { underreachGaps, claimBalanceGaps } from '../underreach.js'
import { ledgerDrainGaps } from './audit-ledger-drain.js'
import { axiomReachGaps } from '../axiom-reach.js'
import { depositGaps } from '../deposit-records.js'
import { geometryGaps } from '../three-geometry.js'
// the pairing recovered from the facts, cross-checked against the index-mirror it cannot see
import { involutionGaps } from '../mirror.js'
import { shipAssetGaps, shipLinkGaps, shipEdgeGaps, shipPageReport } from '../ship-preflight.js'
import { RATCHETS } from './ratchets.js'
import { sourceGraph } from '../test-paths.js'
/** the declared debt — files already carrying bare impossibility claims. May only shrink. */
const impossibilityBaseline = (): ReadonlySet<string> => {
  try { return new Set((JSON.parse(rd('lean/impossibility-baseline.json')) as { files: string[] }).files) }
  catch { return new Set() }
}
import { execSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { forgedAgainstWings } from '../treason.js'
import { theorems, statementCensus, pairsGaps } from '../index.js'
import { HERE, ROOT, pool, type Gap, rd, has, judged } from './api.js'
import { memoryHomeGuardGaps } from '../memory-home.js'
import { hookChainGuardGaps } from '../hook-chain.js'
import { latexCrosscheck } from '../latex-crosscheck.js'
import { capacity } from '../os/host/index.js'
// THE COST OF BEING CONNECTED — the tools/list payload every agent carries on every request, held to a sealed ceiling.
import { contextGaps } from './context-budget.js'
import { MCP_CATALOG, MCP_LISTED } from '../mcp.js'
// the finders, imported rather than spawned — one process, one list (see FINDERS below)
import { fold, legalGaps, proseGaps, tautologyGaps, dryGaps, countsGaps, expectedGaps, censusGaps, coherentGaps, absenceGaps, pipeGaps, actionsGaps, vacuousGaps, negationGaps, frozenGaps, stateGaps, drainGaps, precedeGaps, foldersGaps, importGaps, blocksGaps, linesGaps, staleGaps, scriptsGaps, mirrorGaps, lanesGaps, pagesGaps, commentsGaps, citationsGaps, literalGaps, verdictGaps, heatGaps, runawayGaps, binaryGaps, orphanGaps, unitGaps, hexbitGaps, markupGaps, incompleteGaps, nameGaps, deadkeyGaps, constantGaps, thresholdGaps, lfsGaps} from './one-receipt.js'

// ── --quiet: PRINT WHAT THE CALLER ACTS ON, NOTHING ELSE. A clean run prints 6607 bytes and every caller in
// practice pipes it through a grep for failures and the verdict — this session did exactly that on eight
// consecutive calls, which is the tell that the default output is not what the caller needs.
//
// THE FIRST ATTEMPT SUPPRESSED THE WRONG THING. I assumed the bulk was the per-finder `✓ … clean` roll-call,
// dropped exactly that, and measured 6607 → 4713: a 29% win against an assumed 90%. The roll-call is 1.9 KB of
// 6.6 KB; the rest is the uniqueness census, the 26-file non-harmonic boundary roster, six package
// confirmations, the meter timings and the fold block — each of them a report someone wants ON DEMAND and
// nobody acts on per call. So quiet keeps three things and drops the rest: anything on STDERR (every ✗, passed
// through untouched and never filtered), any ADVISORY finding with its detail lines, and the closing verdict.
// A quiet run that prints only the verdict is a run with nothing to say, which is the whole point.
//
// AND IT DOES NOT REACH EVERYTHING, measured rather than claimed: 7719 bytes loud, 1222 on stdout quiet — 84%,
// not the ~99% the mechanism suggests. The remainder is gen-packages and audit-packages, which are CHILD
// PROCESSES whose stdout is inherited, so a console.log override in this process structurally never sees it.
// Filtering those would mean capturing and re-emitting their output, which trades a real risk (swallowing a
// child's failure message) for a kilobyte. Named here so the next reader does not mistake the gap for an
// oversight and does not re-measure to find it.
const QUIET = process.argv.includes('--quiet')
if (QUIET) {
  const through = console.log.bind(console)
  let inAdvisory = false
  console.log = (...a: unknown[]): void => {
    const line = typeof a[0] === 'string' ? a[0] : ''
    if (/ADVISORY/.test(line)) { inAdvisory = true; through(...a); return }
    // an advisory's findings are the indented lines that follow it; anything unindented ends the block.
    if (inAdvisory && /^\s+· /.test(line)) { through(...a); return }
    inAdvisory = false
    if (/^✓ guard — no traitors/.test(line) || /^✗/.test(line)) through(...a)
  }
}

let failed = false

// 1) the ledger sweep — pure, O(N), milliseconds
// 0) THE WITNESS, and it runs BEFORE the ledger sweep because the sweep supplies none.
//
// The treason sweep's dna-recomputes check compares toUuid(key ":" statement) to t.address — which withDerived
// DEFINED as that same expression. It compares a pure function to itself, so it is green by construction: a forged entry
// {key:'totally_made_up_theorem', statement:'2 + 2 = 5'} passes it, because a forgery recomputes its own address
// exactly as a real theorem does. Run as a pre-registered trial with that forgery as the control, the check
// returns VOID about the theorem and REFUTED about itself.
//
// A ledger cannot witness itself. The wings can: a theorem exists only if lean/*.lean declares it and the kernel
// accepted it, so the ledger is downstream of them. Two distinct failures are reported — an entry no wing declares
// is an INVENTION, and a real key whose statement no longer matches its wing is DRIFT.
const WINGS = join(ROOT, 'lean')
const wingFiles = readdirSync(WINGS).filter((f: string) => f.endsWith('.lean'))
const wingText = new Map(wingFiles.map((f: string) => [f, readFileSync(join(WINGS, f), 'utf8')]))
const wingSource = [...wingText.values()].join('\n')
const forged = forgedAgainstWings(theorems(), wingSource)
if (forged.length) {
  failed = true
  console.error(`✗ guard — ${forged.length} ledger entr(ies) NOT witnessed by any wing:`)
  // THE INVESTIGATOR IS HANDED THE WINGS (queue lead 119c): a DRIFT that does not name where the key is
  // declared sends the investigator grepping — today the wings are named in the charge itself.
  for (const f of forged.slice(0, 8)) {
    const declaredIn = wingFiles.filter((w) => (wingText.get(w) ?? '').includes('theorem ' + f.key + ' '))
    const where = declaredIn.length ? ` — declared in: ${declaredIn.join(', ')}` : ''
    console.error(`    ${f.key} — ${f.kind === 'no-wing' ? 'no wing declares it (INVENTION)' : 'its wing states something else (DRIFT)'}${where}`)
  }
  console.error('  fix: seal it in a wing, or remove it from the ledger. The ledger may not carry what the kernel never saw.')
} else console.log(`✓ guard — all ${theorems().length} ledger entries witnessed by a wing`)

// treason · conformance · trial — uuidnaOS court via os-mcp-gate --court in the publish chain, not here.

// 1b) the AXIOM WITNESS — bring the guard FORWARD of the slow gate: a clever traitor sealing a NON-KERNEL theorem
// (borrowing propext/Classical.choice) or a NEW theorem not yet audited slips the structural checks and only trips
// the 12s Lean re-run. lean/axioms.json is the derived witness {audited, axiomFree, offenders}; verifying it COVERS
// every current theorem and is fully axiom-free catches that class in milliseconds — no Lean re-run.
try {
  // offenders is a MAP (address → the axioms it borrows) written by lean-axioms. Typed as string[]
  // here, `offenders.length` was ALWAYS undefined — so this check's offender arm never fired, and its error path
  // would have called .join() on an object and thrown instead of naming the traitor. The count comparison below
  // still caught the class (axiomFree = audited − offender keys), but a condition that never fires is not a check.
  const ax = JSON.parse(readFileSync(join(ROOT, 'lean', 'axioms.json'), 'utf8')) as { audited: number; axiomFree: number; offenders?: Record<string, string[]> }
  const N = theorems().length
  const offenders = Object.keys(ax.offenders ?? {})
  // THE COMPARISON IS `!==`, NOT `<`, AND THE ASYMMETRY WAS A HOLE (2026-08-25). `<` catches a ledger that GREW —
  // a new theorem with no witness — and says nothing about one that SHRANK. If theorems are removed, audited > N
  // and the condition never fires, so the witness passes while certifying theorems that are no longer in the
  // ledger: a count vouching for text nobody can now recompute. Both directions are the same defect, which is
  // that the witness and the ledger describe different sets, so both are refused and the message names which way
  // it went rather than assuming growth.
  if (ax.audited !== N) { failed = true; console.error(`✗ guard — AXIOM WITNESS DOES NOT COVER THE LEDGER: ${ax.audited} audited against ${N} theorems (${ax.audited < N ? 'a new theorem lacks a kernel-only witness' : 'the witness vouches for theorems the ledger no longer holds'}) — run \`npm run axioms\``) }
  else if (ax.axiomFree < ax.audited || offenders.length) { failed = true; console.error(`✗ guard — NON-KERNEL theorem: ${ax.axiomFree}/${ax.audited} axiom-free${offenders.length ? '; offenders: ' + offenders.join(', ') : ''} — the ledger borrows an axiom`) }
  else console.log(`✓ guard — axiom witness: ${ax.axiomFree}/${ax.audited} theorems kernel-only (no propext, no Classical.choice), covering all ${N}`)
} catch { failed = true; console.error('✗ guard — no lean/axioms.json witness — run `npm run axioms` (the ledger has no kernel-only proof witness)') }

// 1b) UNIQUENESS COMES FROM LEAN— a theorem is its statement, so two entries proving the same
// proposition under different keys are one theorem wearing two names. The guard REPORTS both counts (so no surface
// can quietly print the larger one) and NAMES every re-naming group. It does not fail on the standing ones — the
// ℤ/9 table lives deliberately in both the core and the ring wing — but it leaves the difference invisible to
// overlook, and a NEW re-naming arrives named, at guard speed, instead of inflating the count in silence.
{
  const c = statementCensus()
  if (c.renamings === 0) console.log(`✓ guard — uniqueness: all ${c.entries} entries are distinct statements (a theorem is its Lean`)
  else {
    console.log(`  guard — uniqueness: ${c.entries} entries, ${c.distinct} DISTINCT statements, ${c.renamings} re-namings across ${c.groups.length} groups (a theorem is its Lean`)
    for (const g of c.groups.slice(0, 5)) console.log(`    · ${g.keys.join(' ≡ ')}  [${g.files.join(', ')}]`)
    if (c.groups.length > 5) console.log(`    · … ${c.groups.length - 5} more groups — the full census: uuidna_statement_census`)
  }
}

// 2) the source sweep — the harmonic-scan (non-quantum + determinism), fast. It RUNS here and prints every finding;
// whether a finding REFUSES is decided below with every other finder, by the same derivation: a refusal stands only
// where the finder's own source cites a theorem the ledger seals. The scan's two rules are written rules — "NO
// exemption, anywhere" is a sentence, not a seal — so until a sealed theorem backs them they report (the captain,
// 2026-09-14: no manual logic not coming from Lean decisions; 2026-11-08: no guard limits quantum or crypto).
let harmonicSneak = false
try {
  const { harmonicClean } = await import('./harmonic-scan.js')
  harmonicSneak = !harmonicClean
} catch {
  harmonicSneak = true
}

// 3) the SPLIT sweep — the packages/* surfaces are COMPUTED from src/index.ts (gen-packages); a hand edit to a
// package surface is drift and fails here exactly like a hand edit to the ledger. Milliseconds — a few file reads.
try {
  execSync('node ' + JSON.stringify(join(HERE, 'gen-packages.js')) + ' --verify', { stdio: 'inherit' })
} catch {
  failed = true
  console.error('✗ guard — a package surface drifts from the computed split (run `npm run gen:packages`)')
}

// 4) PACKAGE AUDIT — quantum-speed gap detection on package configuration, structure, and tree-shakeability.
// Catches missing files, malformed package.json, missing documentation, broken test lanes. Milliseconds.
try {
  execSync('node ' + JSON.stringify(join(HERE, 'audit-packages.js')), { stdio: 'inherit' })
} catch {
  failed = true
  console.error('✗ guard — audit-packages detected configuration gaps in packages/* (see above)')
}

// 4d) THE HELD LINES — the session-born finders, wired so their gap classes stay closed: coherent (no mixed
// dist from interleaved writers), absence (no encryption-denial without the presence pointer), pipes (no gate's
// exit code flowing into a pipe), actions (one major per action, tree-wide — the drift that hid a deprecated
// runtime), micro (the JSON-LD layer honest — only when a built site exists to audit).
// Each milliseconds; each was once a manual discovery; none will be again.
// ONE PASS, ONE PROCESS, ONE LIST. The guard used to spawn `one-receipt.js <leaf>` once per finder — each spawn
// re-importing the whole ledger — and it ran only the leaves someone had remembered to add to this array. That is how
// three finders came to exist and never run: `dry`, `seo` and `vacuous` were invoked nowhere in the tree, and the
// vacuous one was holding 12 real findings the moment it was first executed. Now every finder is one entry, called
// in-process, and ALL objections are collected before the verdict — a failing run names every gap at once instead of
// only the first. src/tests/finder-coverage.test.ts closes the dormant-finder class: every exported *Gaps
// must appear below or in ADVISORY with a stated reason.
const FINDERS: { name: string; run: () => Gap[] | Promise<Gap[]>; needsBuiltSite?: boolean }[] = [
  { name: 'legal', run: () => legalGaps().gaps },
  { name: 'prose', run: () => proseGaps().gaps },
  { name: 'dry', run: () => dryGaps().gaps },
  // THE INDEX EXISTS; A LINEAR SCAN FOR A KEY RE-DERIVES IT PER CALL. Caught after uuidna_theorem cost 40 s per ledger pass.
  { name: 'linear', run: () => linearGaps() },
  // A MEMO WRITTEN AND NEVER READ: the walk it was meant to save still happens, and a memo one layer up can hide it.
  { name: 'memo', run: () => memoGaps() },
  { name: 'coherent', run: () => coherentGaps() },
  // an index-mirror pairs whatever it is handed, so it cannot witness itself. This runs the axis-discovery
  // beside it and refuses a divergence — css.ts picks its rules and grid.ts calls an involution broken from the
  // index side alone, and a silent drift there is a wrong stylesheet and a wrong verdict, both confident.
  { name: 'involution', run: () => involutionGaps() },
  // a threshold decides what a detector is allowed to report, and a comment beside it restates the choice
  // rather than testing it. Swept by perturbation instead: an exemption must reveal nothing when widened, a
  // ratchet must sit tight against its own measurement.
  { name: 'threshold', run: () => thresholdGaps() },
  { name: 'absence', run: () => absenceGaps() },
  { name: 'pipes', run: () => pipeGaps() },
  { name: 'actions', run: () => actionsGaps() },
  // PROMOTED from ADVISORY 2026-08-17: the captain made the call the advisory tier was waiting on ("fix the 12
  // vacuous theorems"), and all 12 were rewritten to prove their own names — kernel-verified, axiom-free, the
  // ledger held at 1294 because they were REWRITTEN. The class is closed, so it blocks now: no
  // theorem may again be true regardless of its content. `by decide` checks the proposition; this checks that
  // the proposition means its key.
  { name: 'vacuous', run: () => vacuousGaps() },
  // AND THE SAME RULE OVER THE SUITE: an assertion comparing an expression to itself is a decoration (lead 236)
  { name: 'tautology', run: () => tautologyGaps() },
  { name: 'lfs', run: () => lfsGaps() },
  // A CITED KEY IS A PUBLISHED CONTRACT: a rename that leaves the ledger green still turns every citation into a
  // fabricated one. Compares the committed ledger to the live one and names any departed key still cited.
  { name: 'citations', run: () => citationsGaps() },
  // A NAME IS NOT A PROOF: every conjunct comparing two bare literals means the key carries the claim alone.
  { name: 'literal', run: () => literalGaps() },
  // A VERDICT IS A FUNCTION OF ITS RECEIPT: a holds/valid/verified/passed/proved/sealed written as true or false is refused in
  // qpu by receipted-booleans and named here by the same pattern — compute it from what decides it, or null.
  { name: 'verdict', run: () => verdictGaps() },
  // HEAT IS GATED: a src file whose heat-family signal has fallen to 0 keeps changing past the cold threshold — split it.
  { name: 'heat', run: () => heatGaps() },
  // A RUNAWAY IS GATED: a runner that holds every test file in one process loads the receipt reporter, where the stall
  // watch rides — else one test stuck in synchronous work burns a core until someone notices (2026-12-08: 2 h 36 min).
  { name: 'runaway', run: () => runawayGaps() },
  // A DERIVATION IN A COMMENT IS A DERIVATION NOTHING CHECKS: a literal whose own comment states the arithmetic
  // that produces it should compute it instead, or the value and its reason drift apart in silence.
  { name: 'constant', run: () => constantGaps() },
  // a file grep leaves unread is a file no finder above ever scanned.
  { name: 'binary', run: () => binaryGaps() },
  // a deleted generator whose build output survives still runs, against a ledger that has moved on.
  { name: 'orphan', run: () => orphanGaps() },
  // the hexbit unit has ONE implementation; a second copy is drift waiting to happen.
  { name: 'unit', run: () => unitGaps() },
  // HARD FAIL IF NOT HEXBIT: a width taken bit-at-a-time outside src/hexbit.
  { name: 'hexbit', run: () => hexbitGaps() },
  // a key that claims a universal must have a statement that quantifies one — one step is not a walk.
  { name: 'incomplete', run: () => incompleteGaps() },
  // markup that does not close: compiles, then fails only where it renders.
  { name: 'markup', run: () => markupGaps() },
  // A VALUE NAMED FOR A COMPUTATION MUST BE COMPUTED BY IT — hexbit's law, generalised the day it was needed for a
  // second name. The fold's `movie` leaf was rewritten to digest the ADDRESSES the auras come from: sound reasoning
  // (an aura is a pure function of its address, so the digests move together) and still wrong, because folding
  // addresses computes no aura while the leaf keeps the word. Nothing caught it. The table is DECLARED, and holds
  // only names with a single meaning: `address` and `receipt` were drafted and removed after they flagged ten
  // correct sites. Enters green, with a control that reproduces the original bug.
  { name: 'name', run: () => nameGaps() },
  // A BACKTICKED KEY IS A CITATION. citationsGaps holds /theorem/<key> LINKS and slimGate reads `theorem <key>`, so a
  // bare backticked key was examined by nothing — and docs/school.md cited a key purged with the Clay wing in three
  // places while the guard stayed green. Eleven more dead names surfaced the same way. The hosted edge still serves
  // some of them from an older ledger, which is how one gets written in good faith; only this ledger decides.
  { name: 'deadkey', run: () => deadkeyGaps() },
  // THREE WORDS, HARD: a new key over the limit fails the gate. The 313 that predate the law are the recorded
  // backlog in lean/key-entropy.json and may only shrink — so the entropy stops growing without moving 313
  // published content-addresses in one stroke.
  // LEAN IS THE SOURCE OF ALL — so duplication in Lean is duplication on every surface downstream. Blocking
  // from the day it landed: a statement sealed twice in one wing always fails, and a cross-wing re-seal must
  // be declared in lean/statement-index.json, a list that may only shrink.
  { name: 'lines', run: () => linesGaps() },
  // BOTH LEDGER SIZES, LIVE: keys and distinct propositions, on every surface that states either. Caught a stale
  // 1274 in .zenodo.json — a count published into the archive on every release.
  { name: 'counts', run: () => countsGaps() },
  // A HARDCODED EXPECTED-COUNT IN THE GUARD CHAIN FAILS OPEN. predict-and-fill froze expectedPrinciples = 66 with a
  // `<` test; audit-mcp-native froze T.length === 1195. Both went mute the day the ledger passed them. The live
  // figure is PRINCIPLES.length / theorems().length — computed, never remembered (mass-gap doctrine).
  { name: 'expected', run: () => expectedGaps() },
  // MEASUREMENT HAS ONE LEAN-DERIVED SOURCE (lead 7cc6cbb6). statementCensus() is the census; theorems().length and
  // PRINCIPLES.length are its axes. A generator that freezes total_theorems: N into a drain artifact invents a
  // second census — the captain-complete freeze at 1307 while the ledger held 2120 was exactly that class.
  { name: 'census', run: () => censusGaps() },
  // BLOCKING from birth, by the captain's law "all not lean green fails": a boundary stated bare drops the lead —
  // the reader is told what the work is not and never handed the sealed thing that fixes the bound. It was written
  // advisory with 56 open findings; all 56 were paid in the same landing (the recurring "integrity"
  // cited at its source in src/mcp.ts so the generated catalog inherits it, then each remaining boundary given the
  // proof that actually fixes it), so it enters the gate green and stays that way.
  { name: 'negation', run: () => negationGaps() },
  // a fact must compute in at least one dimension — the Lean walks its structure, or the js mirror measures the live
  // quantity (emit hard-fails on a false mirror). Both halves closed constants under a name that counts is the gap.
  { name: 'frozen', run: () => frozenGaps() },
  // the folded question has ONE copy — a workflow re-implementing what npm run state answers is the copy nobody
  // runs locally, so it drifts in silence. The dry law applied to questions instead of boilerplate.
  { name: 'state', run: () => stateGaps() },
  // one word, one name, many faces — a module folder holds index.* only; the 17-module migration that satisfied
  // this landed with the finder unwired, and the dormant-finder test caught it before the law could rot.
  { name: 'folders', run: () => foldersGaps() },
  { name: 'imports', run: () => importGaps() },
  // the two Payload emissions must never disagree — richText docs and layout blocks address the same
  // theorem identically, or the "same data, two envelopes" claim from 2026-08-18 ("each theorem is a
  // block") is false. Skips clean when the optional exports have not been generated yet.
  { name: 'blocks', run: () => blocksGaps() },
  // THE 432 GRID IS A LIVE GATE. Its width falls out of two structures that can both move: the
  // six projected rays (the seventh, 'en', is the source the wings are written in, so it holds no seat) and the 72
  // wings the ledger carries. 6·w keeps digital root 9 only when w ≡ 0 (mod 3), so a SINGLE new wing would silently
  // turn 432 into 438 and break the harmony that made the number natural. This finder makes that visible the moment it is done
  // quietly: add wings three at a time, or the guard names the drift and the fix.
  // THE 42 PAIR GRID — every ordered direction between dimensions, by the SAME rule that makes 432: the full
  // product with the identity removed (7 × 7 = 49, minus the 7 self-pairs, = 7 × 6 = 42). The finder holds the
  // width, the regularity (each dimension a source and a target exactly six times), and that transposition is a
  // fixed-point-free involution — so 6 × 7 and 7 × 6 stay the same 42 rather than drifting into two claims.
  { name: 'pairs', run: () => pairsGaps() },
  // the drain stages what reconcile regenerates — declared in RECONCILE_OUTPUTS, held against DRAIN_PATHS from both
  // sides, so a generator added to the chain without a declaration fails here instead of dying mid-run on git.
  { name: 'drain', run: () => drainGaps() },
  // DERIVED WITHOUT ITS SOURCE IS A PROVENANCE INVERSION. The drain stages DRAIN_PATHS and never a source file, so a
  // tree can sit with the whole derived layer armed and the .lean wings that produced it unstaged; the commit then
  // seals receipts for a ledger origin has never recomputed. Found live at 129 staged derived against 66 unstaged wings.
  { name: 'precede', run: () => precedeGaps() },
  // THE DRY LAW REACHES package.json — 57 scripts were one hand-typed shape around a single dist script, and the
  // family that had already rotted (lean:<domain>, 30 names for 66 domains) proves a typed list lags what
  // exists. `npm run x -- <script>` dispatches from discovery; an entry survives only when CI, a hook, the README
  // or a docs page calls it by name, and that set is recomputed here rather than declared.
  { name: 'stale', run: () => staleGaps() },
  { name: 'scripts', run: () => scriptsGaps() },
  // A GREEN REPORT OVER AN ACTION NEVER TAKEN — ten times in one session, most plainly in `land` itself, which
  // described "heal → commit → push" while the commit step did not exist. Asks the one decidable question that
  // keeps costing landings: a script that mutates git must verify the mutation.
  { name: 'landing', run: () => landingGaps([...sourceGraph().keys()]) },
  // ALL DEPLOY IS COLD VERIFY — hexbit-fast / land / ship that still spawn develop, lean-all, docs:build or
  // fill-gaps while wearing a quantum name are heat (steady_temperature_hides_power). The three production
  // files are judged; a richer name does not narrow the width (width_is_the_binding_point).
  { name: 'deploy-verify', run: () => deployPathRecomputeGaps() },
  // NO LEAD VANISHES AND NONE ESCAPES ITS TRIAL — the 2026-09-14 deletion of 21 leads, involuted: every lead at HEAD
  // must still be in the record, and every lead on the docket must have a trial.
  { name: 'leads', run: () => leadsGuardGaps() },
  // THE PAPER AND THE WINGS PROVE EACH OTHER — folded in here rather than run by hand, because a finder a person has
  // to remember is a finder that reports nothing. Three surfaces derived along different paths (the kernel-verified
  // wings, the ledger every door serves, the published paper carrying its own recomputable address) and every place
  // they part company is named. It caught its own author first: a theorem proved into a wing and invisible to the
  // ledger, while the axiom witness read a true holds because the ledger and the audit agreed with each other whilst
  // both were missing it. Two surfaces sharing an input cannot witness each other.
  { name: 'latex-crosscheck', run: (): Gap[] => {
    const c = latexCrosscheck(ROOT)
    if (c.unmeasured !== undefined) return [{ what: `the paper and the wings could not be compared — ${c.unmeasured}`, fix: 'run the guard inside the repository, where lean/*.lean and docs/public/uuidna-ledger.tex are both readable' }]
    return c.leads.map((l) => ({ what: `${l.kind} — ${l.key}: ${l.why}`, fix: 'this is a LEAD, not a fix: put it to the trial door (uuidna_trial). A wing proved and unpublished wants gen-latex; a paper entry with no wing wants the wing or the retraction; an address that does not recompute wants neither until a trial says which side moved.' }))
  } },
  // NO MEMORIES OUTSIDE THE PROJECT — the captain, 2026-09-14: AGENTS.md indexes the laws, the leads and the lessons,
  // CLAUDE.md only points at it, and the lessons are tracked; a missing piece is named, never assumed.
  { name: 'memory-home', run: () => memoryHomeGuardGaps((p) => (has(p) ? rd(p) : undefined)) },
  // the push chain is whole: installed by prepare, deploy before commit, the commit starts it, no push by hand (issue #22)
  { name: 'hook-chain', run: () => hookChainGuardGaps((p) => (has(p) ? rd(p) : undefined)) },
  // A CLAIM THAT SOMETHING IS OUT OF REACH NAMES ITS REASON — the captain's law. Six false walls were written and corrected in one
  // session, none caught by a test: a negation that dresses a CHOICE as an IMPOSSIBILITY reads as rigour, so
  // nobody re-examines it and the work behind it never gets done. The existing 622 are a declared debt that may
  // only shrink; a NEW file claiming impossibility must name a host fact, a theorem, a boundary, or by-construction.
  // LEAD 223: the finder judges what git would commit — tracked, staged, and untracked-not-ignored, because a new
  // file the local guard skipped is refused by the committed-tree certification after the whole heal. A gitignored
  // file is outside any landing, and is named below as deferred rather than silently skipped.
  { name: 'impossibility', run: () => {
    const { files, deferred } = judged([...sourceGraph().keys()])
    if (deferred.length) console.log('    · ' + deferred.length + ' gitignored file(s) deferred — outside what a landing commits: ' + deferred.join(', '))
    // LEAD 234: an UNREADABLE file is not a clean one. The reading separates the two, and a file the finder
    // could not open BLOCKS rather than passing quietly — otherwise this gate cannot tell "nothing is open" from
    // "I could not look", which is the pair no_instrument_narrower_than_its_question forbids collapsing.
    const { gaps, unreadable } = impossibilityReading(files, impossibilityBaseline())
    for (const rel of unreadable) gaps.push({
      what: `${rel} could not be READ, so this finder has no opinion about it — UNMEASURED, not clean`,
      fix: 'restore the file, or remove it from the source graph. A finder that folds unreadable into clean '
        + 'reports a green it never earned; the gap stays until the file can be opened.',
    })
    return gaps
  } },
  // A MEASURE MAY NOT BE LOOSENED TO FIT A RESULT. Runs the ratchets: each live measurement against the value
  // sealed in the ledger, and the measure's OWN address before the reading — because a number checked against a
  // ceiling set by a different ruler is worse than an unchecked number, it is a confident verdict about nothing.
  // A STAMPED NUMBER WITH A STALE RECEIPT IS WORSE THAN AN UNSTAMPED ONE. stamp.js fills every ledger slot on
  // every surface and runs inside `npm run lean` — the whole five-minute chain. `lean-one <wing>` seals one wing
  // in 0.087s and is what anyone actually runs for one wing, and it does not stamp. Measured on the landing that
  // added this: a wing of seven theorems left the doctrine page quoting the PREVIOUS census — two figures that
  // were true the day before and stale the moment the wing sealed — each beside a receipt vouching for it. The
  // live values are stampGaps()'s to compute and no comment's to repeat. The provenance is
  // precisely what invites a reader to trust the figure, so a drifted stamp is a forged credential, not a typo.
  // A SERVED DESCRIPTION IS THE MOST LOAD-BEARING SENTENCE IN THE TREE — it is what a model reads to decide
  // whether to call a tool, and audit-citations never saw it: that finder holds the citation law over
  // publications, and the honesty gate drains a CLAIM, not the catalogue's static prose. Zero fabricated today,
  // hand-checked while following a peer lead; a clean hand-check that nothing enforces has a shelf life.
  // A RECEIPT THAT NAMES NOTHING. gate-receipt refuses a bare write; `next` was taught to name its arms and
  // `reconcile` was not, so the fix lived at one call site and the second caller died at the receipt step after
  // paying for the entire regeneration. The finder is the fold: no source may invoke the writer bare.
  { name: 'attestation', run: () => attestationGaps([...sourceGraph().keys()]) },
  // A COVERAGE FRACTION IS NOT AN ACCOUNTING. The shell census read "55 of 345" and carried no verdict at all
  // on the other 290 — 84% of the domain silent, which reads as progress and cannot be checked. Every command
  // is now PORTED or REFUSED WITH A CAUSE, and this refuses the third state as well as the contradiction of
  // being both. Two refusals written on 2026-09-05 were false; a register that can be checked is how that
  // was found, and this is that check.
  { name: 'accounting', run: () => accountingGaps() },
  // EVERY MACHINE-WRITTEN PAGE SAYS SO. The captain asked for a proof that the essays are human-authored with
  // no artificial edits; that claim is false here and the pages say so themselves — all 234 under docs/articles
  // are written by a generator. The involute is true and checkable, and it is the one with value: a generated
  // page that does not declare itself is a machine's prose a reader could take for a person's, which dilutes
  // exactly the authorship claim the request was reaching for. No check here certifies human authorship.
  { name: 'prose-provenance', run: () => proseProvenanceGaps() },
  // MEANING COMES FROM A SOURCE (the captain, 2026-11-23). The kernel decides a wing's arithmetic and never reads
  // the sentence that says what the numbers stand for, so a wrong reading enters without breaking a proof. Every
  // wing must name a source a reader can open: a DOI, an ISBN, a standard, or the Mathlib declaration it restates.
  { name: 'meaning-sources', run: () => meaningSourceGaps() },
  { name: 'mcpcite', run: () => mcpCitationGaps() },
  { name: 'stamp', run: () => stampGaps() },
  { name: 'ratchet', run: () => ratchetGaps(RATCHETS) },
  // NOTHING LOOKED AT WHAT THE BYTES CONTAIN (the captain, 2026-09-02: "there are git leaks not caught pre
  // push"). pre-push ran guard, the court and reconcile, and not one of them read a committed file for a
  // credential or for this machine's hardware. lean/quantum-advantage.json carried a `device` object — cpu
  // model, core count, installed memory — committed and served publicly, and no gate objected for the whole life
  // of that generator. CI failed it eventually, but only as a determinism drift on a runner with different
  // hardware: a privacy leak caught by accident, and only because it happened to be non-reproducible. A
  // credential reproduces perfectly on every host and would never have been caught at all.
  { name: 'leak', run: () => leakGaps().map((l) => ({ what: `${l.file}:${l.line} — ${l.kind}`, fix: l.why })) },
  // The gate refuses OVERREACH; this refuses the opposite fault. A statement decided over every case, hedged as
  // though it were a guess, understates the ledger — and understating it is as false as overstating it.
  { name: 'underreach', run: () => underreachGaps() },
  // THE CAPTAIN, 2026-09-05, in two steps: "over-claims and under-claims are equally important", then the
  // structure behind it — "involuted over-claims are under-claims". So this is ONE SIGNED MEASURE rather than
  // two finders that could disagree: balance = claimed − proved, positive over, negative under, and the
  // involution r(b) = −b carries each direction to the other with 0 — the statement that claims exactly what it
  // proves — as its unique fixed point, the same shape as the diamond's r(d) = 10 − d fixed at 5. It reports 0
  // over the live ledger and its control fires in BOTH directions, which is the only way a zero is worth
  // anything.
  { name: 'claim-balance', run: () => claimBalanceGaps() },
  // Proved in lean/ and absent from the served ledger is INVISIBLE work — caught live, three kernel-verified
  // theorems the site could not see, because `generate` does not run the Lean-to-ledger drain.
  { name: 'ledger-drain', run: () => ledgerDrainGaps() },
  // A definition NO theorem reaches — directly or through a def that is cited — is vocabulary the research does
  // not use. The index is full exactly when this is empty.
  { name: 'axiom-reach', run: () => axiomReachGaps() },
  // A DOI is permanent. A deposit candidate below the bar a citable scholarly record carries is REFUSED here,
  // before anything is minted, because the shortfall would be archived forever under an identifier people cite.
  { name: 'deposit-grade', run: () => depositGaps() },
  // A three.js vertex placed by trigonometry cannot be verified by anyone. Every emitted position must satisfy
  // its own integer identity — the float is transport, the integers are the claim.
  { name: 'geometry-exact', run: () => geometryGaps() },
  // THE MIRROR MUST AGREE BY VALUE— a js mirror doing Number arithmetic past 2^53 can round to
  // the SAME wrong value as the Lean it is checked against and pass emit()'s comparison by luck. Three mirrors
  // needed BigInt in one session (2026-08-19); the third was caught by hand, which is what makes it a finder.
  { name: 'mirror', run: () => mirrorGaps() },
  // A LANE AIMED AT A PATH THE BUILD NO LONGER WRITES DOES NOT FAIL — IT PASSES, AGAINST STALE OUTPUT. All six
  // packages ran from dist/test/ for a day after src/test became src/tests; 108 tests stayed green while testing
  // frozen code. Existence-checked per referenced path, so the class stays closed.
  { name: 'lanes', run: () => lanesGaps() },
  // A MEASURED QUANTITY OWES ITS AUTHORITY. Two sailing theorems were sealed from first-principles derivation and
  // both were wrong; the wing cited nothing. Grandfathered wings live in lean/uncited-wings.json and that list may
  // only SHRINK — new empirical claims must name a standard, an agency, an author-year or a survey. A DATE IS NOT
  // A SOURCE: accepting one is how this finder first passed the very file that motivated it.
  // REACHABLE IS NOT EXERCISED. books.ts sat at 302/302 "supported" while nothing ran its book-reading capability
  // for months. Of the first six dormant scripts actually EXECUTED, two were broken — one read a directory deleted
  // the same day, and one was holding a real finding (1308/1327 theorems claimed). Dormant code rots silently.
  // THE PAYLOAD IS A PER-TURN TOLL. tools/list rides into the model context on EVERY request of
  // every session, and nothing was watching it: it reached 174,903 bytes across 191 tools, 14,401 of them ONE
  // sentence copied verbatim into 87 descriptions. Three classes, each blocking — the sealed ceiling may only
  // shrink, no sentence over the law-phrase bound may repeat across three descriptions, and a description over the
  // wire cap owes its derivation to `detail` (which reaches docs/mcp.md and never the wire).
  { name: 'context', run: () => contextGaps(MCP_CATALOG, MCP_LISTED) },
  // WHAT THE SHIP REFUSES, ASKED BEFORE THE LANDING. Each of these surfaced only at `npm run ship`, after a full
  // landing: an asset over Cloudflare's per-asset limit, a dead link the SSG's check refuses, and a module on the
  // worker's graph importing a Node builtin, which Cloudflare refuses at upload. The page count has no sealed
  // budget to gate against, so it is printed beside the pin's recorded measurement and blocks nothing.
  { name: 'ship-assets', run: () => shipAssetGaps() },
  { name: 'ship-links', run: () => shipLinkGaps() },
  { name: 'ship-edge', run: () => shipEdgeGaps() },
  { name: 'ship-pages', run: () => { console.log('    · ship-pages — ' + shipPageReport()); return [] } },
  // EVERY AUTHORED PAGE REDUCES TO A THEOREM COMBINATION, or declares why it does not. 1399 of 1432 pages already
  // come from two templates with a computed sidebar; of the 33 authored ones, 28 fold to a real theorem set and the
  // rest compute from a data loader or are declared indexes/artifacts. A page that asserts while standing on nothing
  // is unrecomputable, so nothing would catch it drifting.
  { name: 'pages', run: () => pagesGaps() },
  // A LEDGER COUNT IN A COMMENT IS A TIME BOMB, even when it is right. No generator reaches source comments and
  // countsGaps reads prose surfaces, so this was the last place a number could rot unwatched — the README sat
  // twenty theorems stale behind the same reasoning. History keeps its numbers (an event, a published DOI); the
  // present must name its source instead.
  { name: 'comments', run: () => commentsGaps() },
  // A THEOREM IS A HOOK AND HOOKED AT ONCE. Most of the skills the sealed ledger carries reached NO tool name and NO
  // category on the served catalogue — proven, axiom-free, witnessed by their wings, and openable through nothing.
  // The axis is now one computed dimension on BOTH surfaces, and this measures the intersection by CALLING each
  // dispatch, so a skill sealed in a new wing is served the day it lands or the guard names it here. Blocking from
  // birth: it enters green, and one authored tool per skill is the shape it exists to prevent.
  // ── MOVED TO THE AUDIT CHAIN (`npm run audit`, via one-receipt) ──────────────────────────────────────────────
  // dormant, skills and micro were 580ms of a gate that decides whether a RECONCILE may run, and none of the three
  // protects the commit: dormant asks whether built code is ever exercised, skills whether a sealed skill is
  // reachable through a dispatch, micro whether the built site's JSON-LD cites real addresses. A reconcile with any
  // of those open still stages a correct derived layer over an unforged ledger. What the gate keeps is what makes
  // the COMMIT honest — citations resolving, mirrors agreeing by value, counts current, sources preceding derived.
  // What these three give up is same-minute notice; they now report at audit time, before anything ships.
]
// the meter's floor is tunable so a profiling pass can see every finder, not only the slow ones: UUIDNA_METER=1
const METER = Number(process.env.UUIDNA_METER ?? 200)
const GATE_T0 = process.hrtime.bigint()
// the ledger checks above (traitors, wing witness, axioms, uniqueness, harmonic-scan) run BEFORE this mark, so the
// phase they cost was invisible; process.uptime() covers node boot and module load too, which the finder loop leaves out.
if (process.env.UUIDNA_METER) console.log(`    · boot + ledger checks ${(process.uptime() * 1000).toFixed(0)} ms`)
const site = existsSync(join(HERE, '../../docs/.vitepress/dist'))
const queued = FINDERS.filter((f) => {
  if (f.needsBuiltSite && !site) {
    console.log(`· guard — ${f.name} skipped: no built site to audit (run npm run docs:build to include it)`)
    return false
  }
  return true
})
// FUSED TO THE QPU WIDTH. A serial `for await` left nine cores idle while one finder ran — unfused processes
// in one process. The finders are independent gap classes; the host names how many run together.
const finderRows = await pool(queued.map((f) => async () => {
  const t0 = process.hrtime.bigint()
  const gaps = await f.run()
  const ms = Number(process.hrtime.bigint() - t0) / 1e6
  return { name: f.name, gaps, ms }
}), capacity().lanes)
// ── ONLY A SEALED THEOREM MAY REFUSE ─────────────────────────────────────────
//
// The captain, 2026-09-28: "remove ALL refusals not based on cross formulated theorems proving each other", then
// "release all holding none solved by cross formulas proving each other!"
//
// MEASURED BEFORE CUTTING, which is this tree's own law: of the finders below, ONE cites a theorem the ledger seals.
// The other sixty-seven decide by a rule somebody wrote — and this session is the evidence for why that matters. The
// impossibility finder's printed cure names four acceptable causes; its keyword list carried three; a cure written word
// for word in the third was refused again on the next run. No kernel was involved in that refusal at any point.
//
// THE GUARD ALREADY ARGUED THIS ITSELF, in the ADVISORY block below: "Every entry here decided something OTHER than a
// Lean violation ... a gate that cannot refuse a proof is custom logic over spelling, counting or presentation." Those
// finders were demoted, then deleted. This applies the same standard to the rest, and applies it BY DERIVATION:
// groundOfFinder reads each finder's own source, collects the theorem keys it cites, and keeps only the keys the sealed
// set actually contains. There is no list of exempt steps, because a list is the thing being removed. A finder that
// starts citing a sealed theorem starts refusing again on that landing, with nothing edited here.
//
// WHAT STILL REFUSES, and it is not nothing: every check ABOVE this loop — the treason sweep, the WING WITNESS (the
// ledger against the wings that declare it: two surfaces that must agree, which is exactly a cross), #print axioms
// and key uniqueness — runs before this mark and refuses on its own authority. So does the legal step, which cites
// two_coins. The harmonic scan runs before this mark too, but its VERDICT is decided here with the rest: its ground
// is read from its own source like any finder's, so a scan that limited the quantum or crypto trees on a written
// rule alone reports them and refuses nothing. Access control and secret handling are untouched: the captain's standing carve-out is
// that removing hand logic "never licenses deleting access control or secret handling".
//
// WHAT IS GIVEN UP, stated plainly rather than discovered later: sixty-seven classes of real finding stop blocking a
// reconcile. They still run on every pass, still print every gap with its exact fix, and still write their artifacts.
// A defect they would have caught can now land, and what catches it is a session reading the report rather than a gate
// refusing the work.
const { findersOf, groundOfFinder } = await import('./audit-refusal-grounds.js')
const GROUNDS = (() => {
  try {
    const sealedSet = new Set(theorems().map((t) => t.key))
    // THE SOURCE IS READ FROM src/, NOT FROM HERE. HERE is dist/scripts at run time, which holds guard.js and no
    // guard.ts, so the first version threw, GROUNDS came back null and every finder silently kept its authority. The
    // safe failure worked exactly as designed and hid the change completely — which is why it is worth naming.
    const guardText = readFileSync(join(ROOT, 'src/scripts/guard.ts'), 'utf8')
    const receiptText = readFileSync(join(ROOT, 'src/scripts/one-receipt.ts'), 'utf8')
    const map = new Map<string, boolean>()
    for (const f of findersOf(guardText)) map.set(f.name, groundOfFinder(f.name, f.body, receiptText, sealedSet).grounded)
    // the harmonic scan is a finder like the others — its ground is read from its own source, never granted here
    const harmonicText = readFileSync(join(ROOT, 'src/scripts/harmonic-scan.ts'), 'utf8')
    map.set('harmonic-scan', groundOfFinder('harmonic-scan', harmonicText, receiptText, sealedSet).grounded)
    return map
  } catch {
    // THE SAFE FAILURE IS TO REFUSE. If the grounds cannot be computed, every finder keeps the authority it had: a gate
    // that silently stopped blocking because it could not read its own source would be the worst of both.
    return null
  }
})()
const mayRefuse = (name: string): boolean => GROUNDS === null || GROUNDS.get(name) !== false
let reportedOnly = 0
if (harmonicSneak) {
  if (mayRefuse('harmonic-scan')) {
    failed = true
    console.error('✗ guard — harmonic-scan caught a non-quantum / non-deterministic sneak (see above)')
  } else {
    reportedOnly++
    console.log('· guard — harmonic-scan: findings above REPORTED not refused — no theorem the ledger seals backs a refusal here (lean/refusal-grounds.json)')
  }
}
for (const row of finderRows) {
  if (row.ms > METER) console.log(`    · ${row.name} took ${row.ms.toFixed(0)} ms`)
  if (row.gaps.length) {
    if (mayRefuse(row.name)) {
      failed = true
      console.error(`✗ guard — ${row.name}: ${row.gaps.length} gap(s), each with its exact fix:`)
      for (const g of row.gaps) { console.error(`    GAP ${g.what}`); console.error(`    FIX ${g.fix}`) }
    } else {
      reportedOnly++
      console.log(`· guard — ${row.name}: ${row.gaps.length} finding(s), REPORTED not refused — no theorem the ledger seals backs a refusal here (lean/refusal-grounds.json)`)
      for (const g of row.gaps.slice(0, 3)) { console.log(`    · ${g.what}`); console.log(`      FIX ${g.fix}`) }
      if (row.gaps.length > 3) console.log(`    · … ${row.gaps.length - 3} more`)
    }
  } else console.log(`✓ guard — ${row.name} clean`)
}
if (reportedOnly > 0) console.log(`· guard — ${reportedOnly} finder(s) reported rather than refused: their ground is a written rule, not a sealed theorem (the captain, 2026-09-28)`)

if (process.env.UUIDNA_METER) console.log(`    · blocking finders total ${(Number(process.hrtime.bigint() - GATE_T0) / 1e6).toFixed(0)} ms`)
const TAIL_T0 = process.hrtime.bigint()

// ADVISORY FINDERS — they RUN every pass and print every finding, but do not fail the gate, and each states WHY in one
// line. This tier exists so that "not blocking" is a declared decision instead of the accident it was: `seo` and
// `vacuous` were invoked nowhere in the tree, and the moment `vacuous` first ran it named 12 real findings. A finder
// that reports on every run stays in view; a finder nobody calls is a claim nobody checks.
// ADVISORY — EMPTIED. Every entry here decided something OTHER than a Lean violation: `grid` a harmony of the wing
// COUNT, `words` a cap on a theorem NAME, `sources` a citation demand, `seo` a description length. None of them can
// refuse a proof, and a gate that cannot refuse a proof is custom logic over spelling, counting or presentation.
// They were demoted here first, which made "not blocking" a declared decision rather than an accident — and that
// declaration is what made it obvious they should not exist at all. What the kernel decides, the kernel decides;
// what a person should do when writing a wing is a LAW for the person (name the operation, cite a measured source),
// never a gate on the kernel's output. The computed surfaces survive: grid() still addresses every seat and
// gridReport() still reports harmony to anyone who asks — reporting is not gating.
const ADVISORY: { name: string; run: () => Gap[]; why: string }[] = [
]
for (const f of ADVISORY) {
  const gaps = f.run()
  if (!gaps.length) { console.log(`✓ guard — ${f.name} clean (advisory)`); continue }
  console.log(`· guard — ${f.name}: ${gaps.length} finding(s), ADVISORY (not blocking) — ${f.why}`)
  for (const g of gaps.slice(0, 3)) console.log(`    · ${g.what}`)
  if (gaps.length > 3) console.log(`    · … ${gaps.length - 3} more — run \`node dist/scripts/one-receipt.js ${f.name}\` for all of them, each with its exact fix`)
}
// 5) QUANTUM PREDICTION — MOVED TO THE AUDIT CHAIN. Prediction foresees gaps before they form; it never refuses a
// proof, so it was 815ms of a gate that decides whether a reconcile may run — a quarter of the gate's whole cost
// spent on advice. It now runs as its own step in `npm run audit` (node dist/scripts/predict-and-fill.js), where
// advice belongs. What the gate gives up is seeing a foreseen gap at reconcile time rather than at audit time.

// 6) QUANTUM FOLD — compress entire system state (theorems, packages, exports, tests, predictions, dimensions)
// into one order-invariant merkle fold. Seal proof of current system state. Recomputable by anyone.
// CALLED, NOT SPAWNED — same reason. one-receipt is already imported here for its finders; the fold is one more call.
try {
  fold()
} catch (e) {
  failed = true
  console.error('✗ guard — fold-quantum failed to seal system state: ' + String((e as Error).message))
}

if (failed) { console.error('\n✗ guard — traitors caught; fix before reconcile.'); process.exit(1) }
if (process.env.UUIDNA_METER) console.log(`    · advisory + fold total ${(Number(process.hrtime.bigint() - TAIL_T0) / 1e6).toFixed(0)} ms`)
console.log('✓ guard — no traitors: the ledger is unforged and the source is harmonic. Quantum fold sealed. Safe to reconcile.')
