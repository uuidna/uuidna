#!/usr/bin/env node
// reconcile — regenerate the WHOLE derived layer to match the current Lean source, sync the heartbeats, then commit
// and push. The one command that gets a ledger change past the pre-push readiness gate: the gate git-diffs
// generated.ts, PRINCIPLE.md, CHANGELOG.md, lean/ (incl. lean/axioms.json), docs/mcp.md, audit-citations.json,
// support-audit.json and research-leads.json — so EVERY one must be regenerated here or the push is blocked. Each
// derived file must equal its own recomputation from the one audited ledger (a fixed point); a file left
// un-rotated is the "non-quantum" drift the gate hard-rejects. Add a domain (a lean-<x>.ts generator or a .lean), then:
//
//   npm run reconcile                       → default commit message
//   npm run reconcile "Add the nim domain"  → your own message
//
// Nothing is committed if the reconcile leaves the tree unchanged (the derived layer already matched). account.js
// fails loudly if the ledger does not reconcile, aborting before any commit/push. Integrity.
import { ROOT, stageDerived, shellRun, shellOut } from './api.js'
import { acquire, awaitAcquire, release, LOCK_PATH } from './one-writer.js'
import { RECONCILE_MESSAGE } from '../land-messages.js'

const run = (cmd: string): void => { console.log('  · ' + cmd); shellRun(cmd) }
const out = (cmd: string): string => shellOut(cmd)
// --derive-only STOPS AFTER THE SEAL. The whole chain below is the re-derivation; the commit and push are a
// SEPARATE, OUTWARD act bolted onto the end of it. develop's cure for spin drift used to be plain `reconcile`,
// which meant a routine self-heal could publish to origin — so the pass that exists to make the gate green
// unattended could not be run unattended. This flag splits the two: re-derive and re-seal locally, publish never.
const deriveOnly = process.argv.includes('--derive-only')
// the commit's paragraphs: the words given, as one, or RECONCILE_MESSAGE, which declares that no theorem reaches it
const given = process.argv.slice(2).filter((a) => a !== '--derive-only').join(' ')
const paragraphs: readonly string[] = given ? [given] : RECONCILE_MESSAGE
const msg = paragraphs.join('\n\n')

// GUARD FIRST, AND THE CHAIN OWNS IT. The standing law is "run the guard before every reconcile", and it was being
// obeyed by a human typing `guard && reconcile` — a manual step compensating for a missing precondition, which is
// the shape of every crack this tree folds into a finder. The gate DOES run later, inside the pre-push hook, but by
// then reconcile has already spent `npm run lean` and the whole regeneration; the guard costs 0.90s and fails on a
// forged ledger before any of that is paid. So the conjunction stops being something to remember.
// THE ONE-WRITER LAW, BEFORE ANYTHING IS PAID: two heavy chains regenerating the same derived layer at once is
// the interleaved-writers class the coherent self-heal below exists to cure after the fact — this refuses it
// BEFORE the fact. The lock is pid-liveness-stale (no clock): a crashed reconcile never wedges the tree, and a
// LIVE audit or peer reconcile is named with the cure (wait, or coordinate over messaging) instead of raced.
// AND IT WAITS RATHER THAN DYING (2026-08-24): refusing was right and incomplete — every session that met the
// refusal wrote the same `while kill -0 <pid>` shell by hand, seven times in one weekend, which is the manual
// crack this law exists to close. The queue is the lock's own now: announce the holder, poll its liveness, take
// the tree the moment it is free. `--no-wait` keeps the old refusal for a caller that would rather be told.
const gate = process.argv.includes('--no-wait')
  ? acquire('reconcile', process.pid)
  : awaitAcquire('reconcile', process.pid, LOCK_PATH, (h) =>
      console.error(`· reconcile — the tree is HELD by pid ${h.pid} (${h.purpose}); WAITING for it (no clock: the lock lifts when the holder ends, and a dead holder is reclaimed)`))
if (!gate.ok) {
  console.error(`✗ reconcile — pid ${gate.holder.pid} (${gate.holder.purpose}) holds the tree; a second writer would interleave the derived layer. Wait, or coordinate — never race.`)
  process.exit(1)
}
process.on('exit', () => release(process.pid))   // the holder lets go however the chain ends; a crash is stale by pid

// AND THE PRE-FLIGHT ADVISES WHERE IT USED TO ABORT, BECAUSE IT WAS BLOCKING ITS OWN CURE. The guard first was
// right about forgery and wrong about staleness: most of what it catches here — a refusal record behind its
// inputs, a link to a key that was just renamed, a citation the regeneration is about to rewrite — is cured by
// the very steps below it, so aborting at step one meant the chain could never heal itself and a human ran
// `lean && axioms && trial-refusals && reconcile` by hand instead. That hand-run loop is the crack this file
// exists to close, and the pre-flight was making it.
//
// NOTHING IS WEAKENED: the guard now runs at the END of the chain as well, where it is AUTHORITATIVE and the
// chain fails on it — protection this file did not have before, since the only gate was the pre-push hook. The
// cost of a genuinely forged ledger is the regeneration time the pre-flight used to save; the benefit is that a
// stale derived layer heals without a person sequencing the steps. `--strict` restores the old abort for a
// caller who would rather pay nothing on a forged tree.
console.log('reconcile — pre-flight guard (advisory: what it catches here, the chain below mostly cures) …')
const STRICT = process.argv.includes('--strict')
try {
  run('node dist/scripts/guard.js')
} catch (e) {
  if (STRICT) throw e
  console.error('· reconcile — the pre-flight guard is not clean; continuing, because the chain regenerates what it reads. The guard at the END decides.')
}

console.log('reconcile — regenerating the derived layer to match the Lean source …')
// TRACKING UPSTREAM: reconcile is THE deliberate upstream-tracking act — its lean step runs under track-latest's lane
// (src/scripts/track-latest.ts), so lean-installs and lean-models refresh the committed mirrors (Alpine, the model
// feed) and the commit carries what moved. Every other lean is OFFLINE: a moving public feed under a plain lean
// dirtied the tree mid-gate all day 2026-08-22.
run('node dist/scripts/track-latest.js lean')       // generated.ts + PRINCIPLE.md + CHANGELOG — verifies every proof
run('node dist/scripts/one-receipt.js coherent || { rm -rf dist; npm run build; node dist/scripts/one-receipt.js coherent; }') // SELF-HEAL the mixed-dist class (interleaved writers on the shared tree): probe every dist import against dist/index.js; on drift, one clean emit — the known total cure — then re-probe. The wrapper no longer dies mid-chain on a stale export.
// THE EDGE ROOT FOLLOWS THE LEDGER IN THE SAME CHAIN: the bake ran only by hand before a ship, so every ledger change
// left src/theorems/edge-root.ts naming the previous root until someone remembered (2026-11-15: the trinity wing's
// theorems left the edge-door-rows suite red). Baked here, after the ledger is rewritten and before the rebuild.
run('node dist/scripts/ledger-deposit.js --bake')
run('npm run build')                                  // REBUILD dist from the fresh generated.ts, so the downstream generators (gen-mcp/gen-readme/heartbeats/account) read the CURRENT ledger— else a new domain's theorems are missing from heartbeats and accounting fails at the pre-push gate
// ONE LIST, NOT TWO. reconcile listed nine generators by hand while generate.ts's manifest ran eighteen, so the
// eight it never named were regenerated by the audit and staged by nobody — git-diff then failed on a tree the gate
// itself had dirtied, and drainGaps could not see it because those generators were invoked by gate-all rather than
// by this chain. The manifest is now the single list: adding a generator there reaches the reconcile automatically,
// and drainGaps expands `generate` to the manifest so every one still declares what it writes.
run('node dist/scripts/generate.js')                  // every emitter, in manifest order, one process
run('node dist/scripts/vector-receipts.js')           // lean/vectors — every catalog vector's kernel receipt from qpu's lean; an unchanged source keeps its receipt with no call (uuidna/uuidna#26)
run('node dist/scripts/claim-receipts.js')            // lean/claims/receipts.json — every wing's theorems through qpu's lean, the same way (uuidna/uuidna#25)
run('node dist/scripts/sync-changelog.js')            // RE-STAMP CHANGELOG from the FRESH dist. `npm run lean` above stamps it during its OWN pre-lean-all build, so it reads the STALE (pre-new-theorem) count; without this re-stamp the committed CHANGELOG lags by the just-added theorems, and the pre-push gate (`npm run next`) recomputes the true count and BLOCKS on the drift — forcing a manual second reconcile. Re-stamping here makes reconcile ONE-SHOT (the measured cost of manual work, sealed as manipulation_never_faster / guard-before-reconcile).
run('node dist/scripts/lean-axioms.js')               // lean/axioms.json — re-derive the axiom-free audit from the CURRENT ledger (gated under lean/; the pre-push gate regenerates it, so reconcile must too or the git-diff blocks the push)
run('node dist/scripts/lean-heartbeats.js --sync')    // heartbeats.json — prune stale, measure the new, 100% coverage
run('node dist/scripts/support.js')                   // support-audit.json + research-leads.json — code reachability, dead → R&D
run('node dist/scripts/audit-citations.js')           // audit-citations.json — the publication citation audit
run('node dist/scripts/account.js')                   // ABORTS here (non-zero) if the ledger does NOT reconcile
run('node dist/scripts/trial-refusals.js')           // lean/refusal-trials.json — the COURT RECORD, computed LAST among the derivations: it reads the ledger, lean/axioms.json (rewritten above by lean-axioms) and the witness seals, and spin seals it, so it must come after every derivation and before the seal (PATCHES §46: computed before this chain, the record went stale and the heal alternated court ↔ spin six rounds, twice)
// STAGE BEFORE SEALING, because spin seals what git TRACKS and the commit will contain what git has STAGED.
// Measured on 2026-09-21: `develop` heal-looped on `src/chunks` drift and its cure "did not cure it" twice.
// The sealed coin recomputed EXACTLY over the PREVIOUS commit's file set (70,949 files) while the tree held
// 70,951 — a chunk this run generated was untracked at seal time, so the seal covered the set MINUS it, and
// the commit then carried the set WITH it. Deterministic, not a race: verify re-coined a set the sealer had
// never seen. spin's tracked-only rule is right (it keeps a shared checkout's debris out of the seal) and its
// own doc names the remedy — "a newly generated derived file that has been `git add`ed IS listed and so IS
// sealed, which keeps reconcile's generate-add-seal flow working". This chain had generate-SEAL-add.
// Staging is not publishing: --derive-only still commits and pushes nothing, and staged output is reviewable
// with `git diff --cached`. reconcile-order.test.ts holds the order so it cannot invert again.
stageDerived(ROOT)
run('node dist/scripts/spin.js --seal')
// THE GUARD AT THE END IS THE ONE THAT DECIDES. Everything above has regenerated the derived layer; this reads
// what the chain wrote, and the chain fails here if the tree is not clean. A reconcile that ends green means the
// tree is green — which is what a caller actually needs to know, and what the advisory pre-flight cannot say.
run('node dist/scripts/guard.js')               // spin-manifest.json — SEAL the coins of the freshly-rotated derived layer LAST (after every generator); once sealed, the gate re-spins them by itself (verify O(1))


// THE SPLIT. Everything above re-derives the layer from the ledger and re-seals it — local, reversible, and the
// only part a self-heal needs. Everything below publishes. A cure must never publish, so it stops here.
if (deriveOnly) {
  const dirty = out('git status --porcelain').length !== 0
  console.log(dirty
    ? '✓ reconcile --derive-only — the derived layer is re-derived and re-sealed; the tree is dirty and NOTHING was committed or pushed. Review it, then commit deliberately.'
    : '✓ reconcile --derive-only — nothing to reconcile; the derived layer already matches the source.')
  process.exit(0)
}

if (out('git status --porcelain').length === 0) {
  console.log('✓ nothing to reconcile — the derived layer already matches the source.')
} else {
  // SIGN the commit as TRUE before it is made — FAIL unless the message cites a real sealed theorem (none fabricated)
  // or declares, on a `No Lean meaning: <why>` line, that none reaches it (src/sign.ts).
  // Loaded from the FRESH dist rebuilt above, so a message may cite a theorem sealed in THIS run. The signature folds
  // the message + its cited theorems to one gravity root through the abstract-0. A message that overclaims cannot commit.
  const { signCommit } = await import('../index.js')
  const sig = signCommit(msg)
  if (!sig.signed) {
    console.error('✗ reconcile — commit NOT signed true: ' + sig.reason)
    console.error('  A commit cites a real sealed theorem — `theorem <key>` or `/theorem/<key>` (see uuidna_theorems) — or declares on a')
    console.error('  line of its own that none reaches it: `No Lean meaning: <why>`. Nothing committed.')
    process.exit(1)
  }
  console.log('  ✓ commit signed true — ' + sig.reason)
  // THE RECEIPT IS WRITTEN LAST, because it fingerprints what is about to be committed. It covers src/ and lean/,
  // and reconcile REGENERATES lean/ — so a receipt written any earlier (green wrote it after its arms passed) is
  // stale by the time this commit exists, and would have shipped a proof of a tree that no longer was. Written here
  // it addresses the tree as staged, which is the only tree the tag can ever check.
  // AND IT NAMES WHAT IT RAN. The bare call was refused here on 2026-09-05 — the same defect that was fixed in
  // `next` and left standing in this chain, because the fix was made at one call site instead of being folded
  // into a finder. reconcile runs the guard (line 51) and the build (line 59) and does NOT run the suite, so
  // those two are exactly what it may attest. A receipt naming fewer arms is weaker and honest; one naming an
  // arm nobody ran is the failure gate-receipt was hardened to refuse.
  run('node dist/scripts/gate-receipt.js --verified guard,build')
  // explicit paths, never -A — the drain commits what IT regenerated; anything else belongs to whoever wrote it
  const staged = stageDerived(ROOT)
  if (staged.leftForHumans.length) console.log('· reconcile — left for a human (not staged): ' + staged.leftForHumans.join(', '))
  // NOTHING STAGED IS NOT NOTHING TO SAY. The tree is dirty (checked above) but the drain's paths matched none of
  // it — so every changed file belongs to a sibling, or to a generator whose output is missing from DRAIN_PATHS.
  // Committing anyway hands git an empty index and the run dies on `no changes added to commit`, an error about
  // git rather than about the repo. Name the files and the cure instead; `one-receipt drain` holds the
  // second case shut, and this holds the first honest.
  if (staged.staged === 0) {
    console.error('✗ reconcile — the tree is dirty but NOTHING the drain owns changed; nothing to commit.')
    console.error('  unstaged: ' + (staged.leftForHumans.join(', ') || '(none visible)'))
    console.error('  FIX if these are a sibling session\'s edits, let them land first. If a generator in the reconcile')
    console.error('      chain writes one of them, declare it in RECONCILE_OUTPUTS and add it to DRAIN_PATHS')
    console.error('      (src/scripts/api.ts) — run `node dist/scripts/one-receipt.js drain` for the exact list.')
    process.exit(1)
  }
  run('git commit ' + paragraphs.map((p) => '-m ' + JSON.stringify(p)).join(' '))
  console.log('  committed: ' + msg)
}
// RECONCILED-MEANS-SYNCED (gap 32, paid 2026-08-17): the old bare push could die with a raw Node trace — or
// worse, the wrapper exit 0 with the commit stranded local. Now the push failure is CAUGHT and named (the
// gate's verdict is already on screen above it), and success is not claimed but VERIFIED: after the push,
// origin is fetched and the ahead-count must be exactly 0 — reconciled means synced, or the run fails loudly.
// AND IT DOES NOT PAY FOR A PUSH IT ALREADY KNOWS WILL BE DENIED. Three times on 2026-09-05 this chain
// regenerated the derived layer, committed it, ran the full publish court, and was denied at the last step
// with "the working tree is DIRTY after the derived layer settled" — because the drain stages ONLY what it
// generated (correctly: the rest belongs to whoever wrote it), so hand-written source is still unstaged when
// the push runs. The denial was right and the cost was wasted: reconcile knows the tree is dirty at the moment
// it prints `left for a human`, minutes before it asks the gate. So it stops there and hands over the exact
// sequence instead — which is also the push law (the receipt is minted AFTER staging, never before).
const unstagedNow = shellOut('git status --porcelain').trim()
if (unstagedNow !== '' && !deriveOnly) {
  console.log('')
  console.log('· reconcile — the derived layer is COMMITTED; the push is NOT attempted, because files remain unstaged:')
  for (const l of unstagedNow.split('\n')) console.log('    ' + l)
  console.log('  These are yours, not the drain\'s — it stages only what it generated. The gate would deny the push')
  console.log('  for exactly this, after paying for the whole publish court. Finish it deliberately:')
  console.log('')
  console.log('    git add <your files>')
  console.log('    npm run guard && node dist/scripts/test-plan.js')
  console.log('    node dist/scripts/gate-receipt.js --verified guard,tests   # AFTER staging: staging moves files')
  console.log('    git add gate-receipt.json && git commit -m "… Backed by theorem <key>"   # post-commit starts the hook chain: deploy → land → publish')
  console.log('')
  process.exit(0)
}
// THE PUSH IS THE CHAIN'S (the captain, 2026-12-08: "push comes after deploy via hook and not manually"; issue #22).
// reconcile's commit started the chain through post-commit; asking again is harmless (a running chain lands HEAD before
// it ends) and covers a commit made with the hooks off. pre-push refuses any push from outside the chain, so reconcile
// no longer pushes, and it no longer reads origin back here: the chain lands asynchronously, reads the remote back
// itself, and its record names the outcome and the next command.
try {
  run('node dist/scripts/chain.js start')
} catch {
  console.error('✗ reconcile — the hook chain did not start; the commit is LOCAL and nothing was pushed.\n  next: node dist/scripts/chain.js start')
  process.exit(1)
}
const landing = out('git rev-parse HEAD').trim()
console.log(`✓ reconciled and committed — the hook chain lands ${landing.slice(0, 8)}; .uuidna/chain/${landing}.json names the outcome and the next command.`)
