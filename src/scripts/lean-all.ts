#!/usr/bin/env node
// lean-all — run EVERY generator, verify EVERY hand-written proof, regenerate the ledger. Auto-discovers
// dist/scripts/lean-*.js, so a NEW domain needs NO package.json wiring: drop src/scripts/lean-<domain>.ts, run
// `npm run lean`, and it is generated, verified sorry-free, and folded into the receipt. Best cost per theorem —
// write the facts, nothing else. Order does not matter for correctness (the derivation order is the PRINCIPLE
// metadata, not the run order). Integrity.
// THE DELTA GATE: generators execute by dynamic import in ONE process (a spawn per generator would pay node
// startup each), and the hand-written proofs ride the same receipt cache as the generated wings — a
// byte-identical file's prior kernel signature stands, a changed file always re-proves, and UUIDNA_PROVE_ALL=1
// forces every spawn.
//
// WHAT THE CACHE CAN AND CANNOT PROMISE. A STALE entry is safe: the text moved, its address moved, the file
// re-proves. A FORGED entry was not — proof-cache.json is committed, and before the signed cache nothing
// validated it, so an entry naming the current text's address made this gate answer "verified by receipt" for
// text the kernel never signed. NOW (queue captain-item 4, the mechanism half): a host holding
// UUIDNA_PROOF_KEY mints `address|hmac` entries and DISTRUSTS any entry unsigned or mis-signed — the forgery
// is caught locally on keyed hosts. A keyless host keeps the weaker address-match floor, named; and the
// RELEASE still consults no cache: `npm run audit` sets UUIDNA_PROVE_ALL=1, so everything shipped is
// kernel-signed in that run regardless of any key.
import { readdirSync, existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { readProofCache, proofEntryValid, pendingProofs, provePending, queueProof } from './lean-gen.js'
import { toUuid } from '../address.js'
import { ROOT } from './api.js'
import { laneBudget, LEAN_JOB_BYTES } from '../os/host/index.js'
import { handleOf } from '../handle.js'   // THE one derivation — see handle.ts

const SCRIPTS = join(ROOT, 'dist', 'scripts')
const LEAN = join(ROOT, 'lean')

// 1) every generator — dist/scripts/lean-*.js — imported into THIS process (top-level executes on import).
// A failing generator prints its own cause (emit names the file and the Lean diagnostic) and exits; the
// try/catch only adds the step name for anything that throws without exiting.
// THE AXIOM WITNESS IS NOT A GENERATOR, AND RUNNING IT HERE MADE IT CERTIFY A LEDGER IT NEVER SAW (2026-08-25).
// lean-axioms.js matches `lean-*.js` and was not skipped, so the audit was imported in step 1 — BEFORE step 3
// regenerates src/theorems/generated.ts. It reads `theorems()`, which resolves to the COMPILED ledger from the
// previous build, so on any run that adds theorems it audits the previous generation and says so in the present
// tense. Caught in the act: one run printed "theorems audited : 1699/1699" and a confident "every theorem depends
// on NO axioms", then printed "2101 Lean theorems" for the ledger it had just written. 402 theorems were never
// asked about, and lean/axioms.json was written with the stale total as though it were the whole ledger.
//
// The green is what makes it dangerous. An audit that cannot see a theorem returns exactly what an audit that
// cleared it returns — audited == axiomFree either way — so the healthy case and the broken case print the same
// line. Nothing here was wrong about the 1699 it did see; the defect is that the 402 it did not see were counted
// as covered by the sentence "the whole ledger".
//
// Nothing is lost by skipping it: `npm run axioms` is `npm run build && node dist/scripts/lean-axioms.js`, which
// rebuilds first and therefore audits the ledger that now exists, and the gate runs exactly that as its own step.
// This removes a WRONG run, not a run. And this is the second time the pattern list has misfiled a non-generator
// — prove-all.js was the first — which is the standing argument that a name-shaped rule is the wrong mechanism
// for deciding what a file DOES; it is left named here rather than rewritten under a bug fix.
const SKIP = new Set(['lean-gen.js', 'lean-ledger.js', 'lean-all.js', 'lean-heartbeats.js', 'lean-one.js', 'lean-axioms.js']) // heartbeats is an on-demand cost probe; lean-one is the single-domain dispatcher; lean-axioms is the AUDIT and must run after the rebuild
const generators = readdirSync(SCRIPTS).filter((f) => /^lean-.*\.js$/.test(f) && !SKIP.has(f)).sort()

// NO SECOND GATE. A run-cache sat here: it hashed each generator's source with the ledger and skipped the run
// when neither had moved, worth about seven seconds. It also wrote lean/generator-cache.json, and it changed
// WHICH generators fired on a given pass — so proof-cache and the wing manifests moved differently run to run,
// and spin refused a seal the same gate had invalidated. Ten pushes died on that.
//
// emit() already holds the delta: it content-addresses the generated text and the kernel's prior signature
// stands when the bytes are identical. That is one mechanism, and it was enough. A second gate over the first
// bought seconds and cost the fixed point — harmony did not need the intervention.
for (const g of generators) {
  try {
    await import(pathToFileURL(join(SCRIPTS, g)).href)
  } catch (e) {
    console.error('\n✗ lean-all — generator FAILED: ' + g + '\n  ' + String(e).slice(0, 300))
    process.exit(1)
  }
}

// 1a) THE HAND-AUTHORED WINGS JOIN THE SAME POOL. No generator writes these, so they used to be proved by a
// serial execSync loop AFTER the concurrent phase — six spawns one at a time on one core while the other seven
// idled, on every full run. They are standalone files exactly like generated wings: nothing imports, nothing
// orders one against another, and their kernel cost is the same kind of cost. The only reason they ran serially
// was that the lane queue had no public door. Queued here, BEFORE the drain, they are scheduled by their own
// content-address like everything else — same lanes, same comparability run to run, same receipt cache, and the
// same exit guard that fails a process leaving any wing written-but-unproved.
const HAND_WRITTEN = ['Uuidna.lean', 'Vortex.lean', 'OneLeap.lean', 'AntiFraud.lean', 'SailingSeals.lean', 'DisputedTopics.lean'].filter((f) => existsSync(join(LEAN, f)))
const handCache = readProofCache()
for (const f of HAND_WRITTEN) {
  const path = join(LEAN, f)
  const text = readFileSync(path, 'utf8')
  const address = toUuid(text)
  if (proofEntryValid(handCache[f], f, address) && !process.env.UUIDNA_PROVE_ALL) {
    console.log('✓ lean/' + f + ' — hand-written, verified by receipt (unchanged at ' + handleOf(address) + ')')
    continue
  }
  queueProof({ file: f, path, address, theorems: (text.match(/^theorem /gm) ?? []).length })
}

// 1b) THE KERNEL, ACROSS THE MACHINE. Every generator above wrote its wing and QUEUED its verification rather
// than blocking on it; the wings are independent standalone files, so nothing orders one against another and the
// whole queue drains over however many lanes capacity() reports for the host it is running on. This is the step the
// gate's own census named as the critical path — 114,402 ms of the 114,409 ms floor, one kernel process at a time
// on a sixteen-core machine.
//
// THOSE MILLISECONDS ARE A READING OF ONE HOST THROUGH ONE TOOLCHAIN, NOT A CONSTANT, and the authority for them is
// the instrument rather than any standards body: they were taken on (leanprover/lean4, v4.33.0, 2026) driven from
// (Node.js v24, 2026) on a sixteen-core Windows machine. A different Lean version, a different core count or a
// slower disk moves the figure, and none of it is sealed — the instrument is named here precisely so a reader who
// sees another number can tell a changed machine from a changed repository. Naming the toolchain buys provenance,
// not proof: the kernel below confirms theorems, and it has never confirmed a timing.
// THE WIDTH IS THE ENTANGLED ONE, NOT THE CPU COUNT. `capacity()` with no per-job footprint considers only
// cores — it says so in its own `binds` field, "memory not considered" — so this asked for ten lean processes on
// a machine whose memory admits about twelve at 2,696 MB each, and never subtracted the jobs another session had
// already started. Measured consequence on this host: 88% system time and 15.5 GB of swap. `laneBudget` passes
// the measured footprint so the memory point can bind, and subtracts neighbours it can actually see; yielding is
// unilateral, so it needs no agreement between sessions. The captain uncapped the ARBITRARY ceilings — the
// two-lane reserve and the halving — and this is what he uncapped them in favour of: five measured constraints
// intersecting, with `binds` naming which one won.
const { lanes, binds } = laneBudget(LEAN_JOB_BYTES, '[l]ean ')
const queued = pendingProofs().length
if (queued) console.log(`lean-all — ${queued} wing(s) to prove, ${lanes} lanes (${binds}) …`)
const { failed } = await provePending(lanes)
if (failed.length) {
  console.error(`\n✗ lean-all — ${failed.length} wing(s) FAILED the kernel: ${failed.map((f) => f.file).join(', ')}`)
  process.exit(1)
}

// 2) LEAN'S OWN HEX AND KERNEL DEPS for every wing (term-hex), asked through the MCP door's hosted prover and saved
// under each wing's address with the door's receipt; a wing the door does not answer stays undecided and is named.
{
  const { askAll } = await import(pathToFileURL(join(SCRIPTS, 'term-hex.js')).href) as typeof import('./term-hex.js')
  const th = await askAll()
  for (const f of th.failed) console.error(`⚠ lean-all — term-hex lean/${f.file} stays undecided: ${f.why}`)
  console.log(`✓ lean-all — term-hex: ${th.theorems} theorem(s) across ${th.asked - th.failed.length} of ${th.asked} wing(s) carry Lean's term hex through the door`)
}

// 3) regenerate the single derived ledger (src/theorems/generated.ts + lean/PRINCIPLE.md) from all lean/*.lean.
try {
  await import(pathToFileURL(join(SCRIPTS, 'lean-ledger.js')).href)
} catch (e) {
  console.error('\n✗ lean-all — ledger regeneration FAILED\n  ' + String(e).slice(0, 300))
  process.exit(1)
}
console.log('✓ lean-all — ' + generators.length + ' generators + ' + HAND_WRITTEN.length + ' hand-written proofs, one process, auto-discovered, verified, folded.')
