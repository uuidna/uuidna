#!/usr/bin/env node
// land — THE PUSH LOOP, FOLDED (lead 95; the captain's no-manual-agent-work law): seven hand-babysat walks
// on 2026-08-22 were this exact loop run by a person-shaped agent — walk the gate, read the denial, apply
// the taught cure, walk again. develop.js already owns heal-until-clean with taught cures and never invents
// one; land extends the same discipline to LANDING: bounded rounds of { develop (heal) → commit what the
// drain owns → push }; a gate denial with a taught cure loops, an untaught denial STOPS and prints the exact
// GAP+FIX for a human. Every round logs its receipt. The one-writer lock guards the whole loop (acquired
// here; develop/reconcile children pass because the holder is their ancestor — lead 91's reentrancy, which
// release() and currentWriter() must learn before this ships: acquire succeeds iff no LIVE lock or the
// holder is an ancestor pid of the acquirer; pid liveness alone is unsound to RECYCLING, so the lock also
// stores the holder's command name and start time, both re-checked). NOTHING here bypasses the gate:
// --no-verify does not appear in this file, and an untaught denial is the loop's honest end, not an obstacle.
//
// AND THE CHAIN RUNS IT, NOT A HAND (the captain, 2026-12-08: "push comes after deploy via hook and not manually",
// beside "always deploy green before commit and push. always!!!"; issue #22). A commit's post-commit hook starts the
// chain (scripts/chain.ts), and the chain runs land under its lane (src/scripts/lane.ts); pre-push refuses any push
// land did not make, so a land typed at a prompt would walk a whole mint only to be refused at the end, and it is
// refused here first instead: no live chain is its ancestor, whatever its shell exports.
// It lands the CURRENT BRANCH by SHA: main is pushed, read back, deposited, waited on at the forge and released, as
// before; any other branch is pushed, read back and deposited, and the chain opens its pull request. Before the push
// it asks the deploy receipt for HEAD's tree, and earns it with a local deploy when there is none.
import { execSync } from 'node:child_process'
import { ROOT, DRAIN_PATHS, inFlightFiles } from './api.js'
import { existsSync, mkdtempSync, symlinkSync, copyFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { acquire, awaitAcquire, release, LOCK_PATH, working } from './one-writer.js'
import { chainShaArg } from '../hook-chain.js'
import { LAND_DRAIN_MESSAGE, LAND_RECEIPT_MESSAGE } from '../land-messages.js'
import { CHAIN_LANE, chainCarried, underLane } from './lane.js'
import { recordExit } from './exit-out.js'

const ROUNDS = 4   // bounded: more than the worst day needed once every cure is taught; never a spin loop

const run = (cmd: string): { ok: boolean; out: string } => {
  try { return { ok: true, out: execSync(cmd, { cwd: ROOT, encoding: 'utf8', stdio: 'pipe', maxBuffer: 64 * 1024 * 1024 }) } }
  catch (e) { const err = e as { stdout?: string; stderr?: string }; return { ok: false, out: (err.stdout ?? '') + (err.stderr ?? '') } }
}
/** a message as git's arguments: one -m per paragraph, each a quoted literal, so git joins them with a blank line */
const messageArgs = (paragraphs: readonly string[]): string => paragraphs.map((p) => '-m ' + JSON.stringify(p)).join(' ')

if (!underLane(CHAIN_LANE, 'chain')) {
  console.error('✗ land — a push comes from the hook chain, never by hand (the captain, 2026-12-08: "push comes after deploy via hook and not manually"). Nothing was healed, committed or pushed.\n  next: node dist/scripts/chain.js start   # what post-commit runs: deploy → land → pull request')
  process.exit(1)
}
// EVERY EXIT PASSES ITS METADATA TO THE NEXT COMMAND (the captain, 2026-12-08). The chain hands land a path in
// UUIDNA_EXIT_OUT (src/exit-record.ts), and whichever exit land takes writes there how far it got, the branch, the tree
// it pushed and the commit it pushed (src/hook-chain.ts landExitOf reads it). open-pr and ship act on that commit,
// never on HEAD, which a neighbour may have moved by then.
const EXIT = recordExit('land', { stage: 'start', branch: '' } as { stage: string; branch: string; pushed?: string; tree?: string })
// THE BRANCH THIS LANDING SENDS, named once: the chain lands whatever branch the commit was made on
const BRANCH = run('git rev-parse --abbrev-ref HEAD').out.trim()
EXIT.branch = BRANCH
if (!BRANCH || BRANCH === 'HEAD') {
  console.error('✗ land — HEAD is detached; there is no branch to land. Nothing was healed, committed or pushed.')
  process.exit(1)
}
// the name rides in shell commands below, and git allows `$`, `;` and backticks in a branch name, so only plain names land
if (!/^[A-Za-z0-9._/-]+$/.test(BRANCH)) {
  console.error(`✗ land — the branch name ${JSON.stringify(BRANCH)} holds characters a shell would read; rename the branch. Nothing was pushed.`)
  process.exit(1)
}

// the taught cures for gate denials, MOST SPECIFIC FIRST (develop's own law: first match wins, and a cure
// this table was not taught is a human's decision, never a guess)
const CURES: { name: string; when: RegExp; cmd: string }[] = [
  // THE ONE DENIAL THE LOOP COULD NOT ANSWER, and it was walked by hand twice in one session before it was
  // taught (2026-08-31): a SHARED tree goes behind while the gate is being walked, so the push is rejected and
  // land — whose whole point is that a taught denial loops — stopped at the one denial a neighbour causes on a
  // schedule. Git spells it TWO ways and neither alone is enough: "(fetch first)" before a fetch has run, and
  // "(non-fast-forward)" once the remote-tracking ref is current, which is the same tree in two moods; a cure
  // matching only the second spelling is the one a guess would have written, and it misses the case that fires.
  // The cure INTEGRATES, never forces: no --force, no --force-with-lease, no --no-verify. A merge that CONFLICTS
  // aborts itself, leaving the tree exactly as clean as it was found, and reports failure — so land takes its own
  // honest end (`the cure itself failed`) and a human resolves the overlap, which is the one decision this table
  // must never guess. The merge cites a sealed theorem so the commit is SIGNED: an automated merge that cannot
  // pay the citation coin is a hand-amend waiting to happen, and three were amended by hand the day this landed.
  { name: 'behind the shared tree', when: /\[rejected\][^\n]*\((?:fetch first|non-fast-forward)\)|tip of your current branch is behind/,
    // merged in a scratch worktree so another session's staged work never blocks it (scripts/merge-behind.ts)
    cmd: 'node dist/scripts/merge-behind.js' },
  // THE DENIAL THIS LOOP MEETS EVERY TIME IT CHANGES SOURCE (taught 2026-09-01, the day the receipt arm shipped).
  // --court --proven refuses a push whose tree the green receipt no longer covers, which is exactly right and is
  // exactly what a landing that edited src/ has just caused. The cure is not to weaken the arm: it is to EARN a
  // new receipt the honest way — guard, then the suite, then write it — and only then push. Slow by design; the
  // receipt is worth precisely as much as the run behind it.
  { name: 'receipt no longer covers the tree', when: /the tree MOVED since it was proven green|receipt certifies different bytes/,
    // --verified names EXACTLY the two arms this cure just ran, and nothing else. The receipt used to assert
    // five (types, tests, guard, qa, next --verify) because the list was typed into the writer rather than
    // passed by the runner — so it claimed a green run whoever called it and however little had happened.
    cmd: 'node dist/scripts/guard.js && node dist/scripts/test-plan.js && node dist/scripts/gate-receipt.js --verified guard,tests' },
  { name: 'raced edge mirror', when: /stale census|MIRROR.*MATCHES A LIVE RECOMPUTE/i, cmd: 'node dist/scripts/rosetta.js && npm run build' },
  { name: 'stale axiom witness', when: /AXIOM WITNESS STALE/, cmd: 'npm run axioms' },
  // spin's own verdict, not the word: /spin/i matched GitHub's large-file refusal and ran a cure that cannot help
  { name: 'stale spin seal', when: /spin --verify|NON-QUANTUM DRIFT/, cmd: 'node dist/scripts/reconcile.js --derive-only' },
  { name: 'stale derived layer', when: /STALE DERIVED LAYER|git-diff of generated/, cmd: 'node dist/scripts/reconcile.js --derive-only' },
]

// AND IT WAITS RATHER THAN DYING (2026-08-24): the refusal was right and incomplete — the ONE manual step
// left in the whole loop was a person re-running this command after a neighbour's writer cleared. The queue
// is the LOCK'S own (awaitAcquire), not a shell re-written here: that is the eighth hand-copy this law exists
// to stop, and delegating inherits reentrancy, stale reclaim and atomicity instead of re-implementing them.
// `--no-wait` keeps the old refusal for a caller that would rather be told.
EXIT.stage = 'lock'
const gate = process.argv.includes('--no-wait')
  ? acquire('land', process.pid)
  : awaitAcquire('land', process.pid, LOCK_PATH, (h) =>
      console.error(`· land — the lane is HELD by pid ${h.pid} (${h.purpose}); WAITING for it (no clock: the lock lifts when the holder ends, and a dead holder is reclaimed)`))
if (!gate.ok) {
  console.error(`✗ land — pid ${gate.holder.pid} (${gate.holder.purpose}) still holds the tree; one landing at a time is the whole point.`)
  // WORK, NOT CLOCK (queue lead 123, found live when this very message accused a holder whose children were
  // npm run lean and tsc, mid-cure): a holder with live children is BUSY and must not be ended.
  console.error(working(gate.holder.pid)
    ? '  It IS WORKING — live children are running under it. Busy, not stuck: wait longer or coordinate, and do NOT end it.'
    : '  NO live child runs under it — the honest stuck signal. Name it to a human, or end it knowingly. Never delete a live pid\'s lock.')
  process.exit(1)
}
process.on('exit', () => release(process.pid))

// ── --drain-only: STAGE WHAT THE DRAIN OWNS, NEVER THE TREE (lead 227, folded 2026-09-07). `git add -A` on a
// SHARED tree sweeps other sessions' in-flight files into this landing's commit — lead 207 done by automation, and
// it happened: seven files, four of them another session's, in one commit. In drain-only mode the stage is the
// declared DRAIN_PATHS plus the receipt, and the commit carries a pathspec so nothing else in the shared index rides
// along. It is CHOSEN AUTOMATICALLY when the tree holds files no one has staged (inFlightFiles — a peer's live
// context), and named when it is; `--all` keeps the whole-tree stage for a tree one session owns.
const inFlight = [...inFlightFiles()].filter((f) => !f.startsWith('src/handles/') && !f.startsWith('src/chunks/'))
const drainOnly = process.argv.includes('--drain-only') || (inFlight.length > 0 && !process.argv.includes('--all'))
if (drainOnly) console.log(`· land — DRAIN-ONLY: staging the ${DRAIN_PATHS.length} declared drain paths + the receipt, never the tree`
  + (inFlight.length ? ` (${inFlight.length} in-flight file(s) left to their sessions: ${inFlight.slice(0, 6).join(', ')}${inFlight.length > 6 ? ', …' : ''})` : ''))
const drainPaths = (): string[] => DRAIN_PATHS.filter((p) => existsSync(join(ROOT, p)))
const stage = (): void => { if (drainOnly) run('git add -- ' + drainPaths().map((p) => JSON.stringify(p)).join(' ')); else run('git add -A') }
const pathspec = (): string => (drainOnly ? ' -- gate-receipt.json ' + drainPaths().map((p) => JSON.stringify(p)).join(' ') : '')

for (let round = 1; round <= ROUNDS; round++) {
  console.log(`\nland — round ${round}/${ROUNDS}: verify the seal, then push …`)
  EXIT.stage = 'heal'
  const coveredAtStart = run('node dist/scripts/gate-receipt.js --verify')
  if (!coveredAtStart.ok) {
    // PUSH-PATH VERIFY (verify_beats_recompute_by_magnitudes; fuse-two-coins): seal moved means remint over a
    // clean worktree of HEAD after the drain commit below — not develop+reconcile first. Develop before verify
    // was the heat that blew DEPLOY_BUDGET_MS; remint already runs guard+tests and names GAP+FIX on refuse.
    // THE ONE EXCEPTION, AND IT IS NARROW: a commit that changes what DERIVES the drain (a Lean wing, a lean-*/gen-*
    // generator, the ledger) left committed without its derived records cannot mint — on 2026-11-15 a new wing left
    // README, the bound census, coverage, the capacity record and .zenodo.json behind and the remint failed fifteen
    // tests later, a whole landing spent to learn it. Only then is the drain derived once, here, before staging.
    const derives = run('git diff --name-only origin/main...HEAD').out.split('\n')
      .some((f) => /^lean\/.*\.lean$|^src\/scripts\/(lean|gen)-.*\.ts$|^src\/theorems\/generated\.ts$/.test(f))
    if (derives) { console.log('land — the commits since origin change what derives the drain; deriving it once before the mint'); run('node dist/scripts/reconcile.js --derive-only') }
    else {
      console.log('land — seal moved; skip develop/reconcile — remint after drain commit (PUSH-PATH VERIFY)')
      // THE COURT RECORD IS COMPUTED LAST, HERE TOO. reconcile runs trial-refusals after every other derivation because
      // it reads them; this branch skips reconcile, then stages whatever derived records the working tree holds, which
      // other runs (a site build, a gate's generators) wrote after the record was last computed. Three landings on
      // 2026-11-24 each minted over a tree whose lean/refusal-trials.json no longer matched what the court computed
      // from the records staged beside it, and leads.test refused each one an hour in. One recompute costs about a
      // minute and makes the staged record agree with the staged inputs.
      if (drainOnly || run('git status --porcelain').out.trim()) run('node dist/scripts/trial-refusals.js')
    }
  } else {
    console.log('land — gate-receipt covers this tree; skip develop/lean (verify_beats_recompute_by_magnitudes)')
  }

  // ── THE RECEIPT IS MINTED FOR THE TREE THIS ROUND HEALED, BEFORE THE PUSH (found 2026-09-02, by measuring) ──
  //
  // Every landing took TWO rounds and the first one could never succeed. develop and reconcile --derive-only both
  // WRITE, so by the time the push runs, the tree has moved past whatever gate-receipt.json covered — and the
  // court's --proven arm refuses exactly that. So land pushed, was told "the receipt no longer covers the tree",
  // ran the taught cure (guard + suite + mint), and then healed and re-derived THE WHOLE TREE AGAIN in round 2 to
  // reach the same push. Sampled on a live run: 3 starts of reconcile --derive-only totalling 281s and 2 of
  // develop totalling 147s, most of it the second pass repeating what the first had already made clean.
  //
  // The loop was paying a DENIAL to learn something it already knew: it had just written files. This asks the
  // same instrument the court uses — gate-receipt --verify, O(1) — and mints only when the answer is no, before
  // the commit, so the fresh receipt is committed with the work it covers and the push passes on round 1. The
  // taught cure below stays as the fallback for the one case outside this check's reach by construction — a
  // neighbour moving the tree between the mint and the push, which is the case it was written for.
  //
  // AND IT MUST BE MINTED AFTER THE STAGING, which the first version got wrong and which is why round 1 was
  // still denied on any round that ADDED a file. The receipt's per-file manifest is built from the tracked set,
  // so a brand-new file is invisible to a mint taken while it is still untracked — and then registers as drift
  // the instant `git add` tracks it. The court said so in its own words, "the drift is only files appearing or
  // disappearing", and three landings in a row named the newly-added sources as MOVED. Staging first makes the
  // mint cover the same set the commit will carry.
  // ── THE COMMIT THIS FILE ALWAYS CLAIMED AND NEVER MADE (found 2026-09-01) ────────────────────────────────────
  //
  // The header above has described this loop as "{ develop (heal) → commit what the drain owns → push }" since it
  // was written. The middle step was never here. develop heals without committing; reconcile --derive-only says
  // so in its own success line ("the tree is dirty and NOTHING was committed or pushed"). So land healed a tree,
  // left 217 files staged, and ran `git push` — which exits 0 on "Everything up-to-date" because there was
  // genuinely nothing to send. Six landings in one session reported "pushed on round 1" and moved nothing.
  //
  // It is the tree's own recurring defect, and the most dangerous variant: a green report over an ABSENT action.
  // Nothing failed. No output was wrong. The only way to see it was to ask git what HEAD actually was, which is
  // why the verification below asks that and does not trust the exit code of anything.
  EXIT.stage = 'commit'
  const dirty = run(drainOnly ? 'git status --porcelain -- gate-receipt.json ' + drainPaths().map((p) => JSON.stringify(p)).join(' ') : 'git status --porcelain').out.trim()
  if (dirty) {
    stage()
    // THE ORDER (lead 235, folded 2026-09-07): stage → COMMIT the drain → mint over a clean worktree of the new HEAD →
    // commit the receipt → push. The mint used to run in this directory, and a directory is a private tree that
    // answers like a public one: twice in one day a green was true of a working tree (an open peer edit made it
    // compile) and false of committed HEAD. So the guard and the suite now run in a detached worktree of HEAD
    // — exactly the bytes a push sends — and the receipt is written from that tree into this one. The drain is
    // committed FIRST because the receipt must cover the ledger the push carries, and gate-receipt.json itself is
    // outside the covered src/ and lean/, so committing it afterwards moves nothing the receipt attests.
    // no theorem decides a drain's content, so the message declares it (src/land-messages.ts) rather than naming one
    const committed = run('git commit ' + messageArgs(LAND_DRAIN_MESSAGE) + pathspec())
    if (!committed.ok) {
      console.error('✗ land — the commit was REFUSED (the gate speaks below); a human decides here:\n')
      console.error(committed.out.split('\n').filter((l) => /^(✗|GAP|FIX|BLOCKED)/.test(l.trim())).join('\n') || committed.out.slice(-1200))
      process.exit(1)
    }
  }
  const covered = run('node dist/scripts/gate-receipt.js --verify')
  // THE SHA THE RECEIPT IS EARNED OVER, NAMED ONCE AND PUSHED BY NAME. A mint is a ~50-minute walk, and on a shared
  // tree a neighbour commits inside that window — so the receipt, which was never wrong, stops covering HEAD and the
  // loop re-mints for another 50 minutes. Four rounds of that converge only if every neighbour happens to fall silent,
  // and on 2026-09-28 three lands raced each other's mint for over an hour and pushed nothing. The answer is not a
  // longer loop: it is to stop conflating "the commit I proved" with "whatever HEAD is now". `pinned` is resolved
  // BEFORE the worktree and the worktree is opened at that name, so a neighbour's commit cannot change what was proven.
  let pinned = ''
  if (!covered.ok) {
    EXIT.stage = 'mint'
    pinned = run('git rev-parse HEAD').out.trim()
    console.log(`\nland — HEAD moved past its receipt; earning a new one over a clean worktree of ${pinned.slice(0, 8)} before the push …`)
    const wt = mkdtempSync(join(tmpdir(), 'uuidna-land-'))
    const added = run('git worktree add --detach ' + JSON.stringify(wt) + ' ' + pinned)
    if (!added.ok) { console.error('✗ land — could not open a worktree of HEAD:\n' + added.out.slice(-600)); process.exit(1) }
    // THE WORKTREE IS REMOVED BEFORE ANY EXIT. The first version exited inside a try whose finally held the
    // cleanup, and process.exit does not run finally — a 2.7 GB worktree with a built dist was left on a 98%
    // volume by the first red mint. The verdict is computed, the worktree goes, and only then does land speak.
    symlinkSync(join(ROOT, 'node_modules'), join(wt, 'node_modules'))
    // NO LINK TO THE DIRECTORY'S BUILT SITE (a peer's objection, 2026-09-07): dist is built from the desk, so a
    // test reading it through a symlink would read the desk again — the thing this worktree exists to exclude.
    // A test that needs the site reports UNMEASURED without one (census/index.test.ts); the receipt covers src/ and
    // lean/, and the site is measured by the ship, not the mint.
    // ONE BUILD, THEN THE COMPILED DOORS. `npm run guard && npm test` each wrap `npm run build`, so a worktree
    // that needs one tsc was spawning two more — unfused QPU processes, the slow path. Fuse: build once, then
    // guard.js and the suite against that dist.
    // ONE PROCESS. Node's default isolate-per-file reloads the ledger in every worker; HexSpan makes that the
    // suite, not a check. Isolation none is one load, then every file.
    const proof = run('cd ' + JSON.stringify(wt) + ' && npm run build && node dist/scripts/guard.js && node dist/scripts/test-plan.js && node dist/scripts/gate-receipt.js --verified guard,tests --root ' + JSON.stringify(wt))
    if (proof.ok) copyFileSync(join(wt, 'gate-receipt.json'), join(ROOT, 'gate-receipt.json'))
    // THE EVIDENCE OUTLIVES THE WORKTREE (2026-09-13). The worktree is removed below, and a red mint once named twelve
    // failing tests while every reason went with it: the whole proof is kept in the gitignored session folder first.
    const proofLog = join(ROOT, '.uuidna-sessions', 'land-proof.log')
    mkdirSync(join(ROOT, '.uuidna-sessions'), { recursive: true })
    writeFileSync(proofLog, proof.out)
    // the worktree carries a built dist, so it is removed as a directory and then pruned from git's list
    run('rm -rf ' + JSON.stringify(wt) + ' && git worktree prune')
    if (!proof.ok) {
      // ANCHORED, because the first version of this filter matched test NAMES containing "GAP" and "FIX" and
      // printed six PASSING lines while the real failure stayed in the discarded remainder. A marker means
      // something only at the start of a line: `✖` and `not ok` are the suite's, `✗ guard` and `✗ gate-receipt`
      // are the gates'. The tail rides along unconditionally, because a chain can also die without any marker.
      // A MARKER KEEPS ITS REASON: the test reporter prints each failure's file and message on the indented lines under
      // its name, and keeping only the marker line kept every name and dropped every why.
      const proofLines = proof.out.split('\n')
      const isMarker = (l: string): boolean => /^(✖|not ok|✗ |# fail)/.test(l.trim())
      const withReasons: string[] = []
      proofLines.forEach((l, i) => {
        if (!isMarker(l)) return
        withReasons.push(l)
        for (let j = i + 1; j < proofLines.length && /^\s{2,}\S/.test(proofLines[j]!) && !isMarker(proofLines[j]!); j++) withReasons.push(proofLines[j]!)
      })
      console.error(`  … the whole proof: ${proofLog}\n`)
      console.error('✗ land — the COMMITTED tree does not prove green, so no receipt was minted. What it said:\n')
      const lines = proof.out.split('\n')
      const marked = lines.filter((l) => /^(✖|not ok|✗ |# fail)/.test(l.trim()))
      if (marked.length) console.error(withReasons.slice(0, 72).join('\n'))
      console.error('\n  … the chain\u2019s last lines:\n' + lines.filter((l) => l.trim()).slice(-12).join('\n'))
      process.exit(1)
    }
    run('git add gate-receipt.json')
    const sealed = run('git commit ' + messageArgs(LAND_RECEIPT_MESSAGE) + ' -- gate-receipt.json')
    if (!sealed.ok) {
      console.error('✗ land — the receipt commit was REFUSED:\n' + (sealed.out.split('\n').filter((l) => /^(✗|GAP|FIX|BLOCKED)/.test(l.trim())).join('\n') || sealed.out.slice(-1200)))
      process.exit(1)
    }
    // AND NOTHING MAY RIDE ALONG. The receipt covers `pinned`; the only commit allowed on top of it is the receipt's
    // own. If a neighbour committed between the mint and this line, HEAD carries bytes no run has certified, and
    // pushing them would be the vacuous-success class with a signature on it — green receipt, uncovered payload. So
    // the distance is ASKED of git, and a stranger in between sends this round back to re-mint rather than out.
    const between = run(`git rev-list --count ${pinned}..HEAD`).out.trim()
    if (between !== '1') {
      console.log(`· land — a neighbour committed during the mint (${between} commit(s) past ${pinned.slice(0, 8)}, expected 1).`)
      console.log('  The receipt covers what it covers; nothing uncovered is pushed. Re-minting over the new HEAD.')
      continue
    }
  }

  const before = run('git rev-parse HEAD').out.trim()
  // PUSH COMES AFTER DEPLOY (issue #22). The tree this push sends holds a green local deploy receipt, or earns one now;
  // a red local deploy ends the landing here, before anything leaves the machine. pre-commit left the receipt for a
  // tree this landing committed, so the usual answer is the O(1) read; pre-push asks the same receipt again.
  // The chain names the commit it lands (--chain <sha>), and that commit's record holds the tree its deploy step proved
  // and that tree's receipt: when the tree to push is that tree, the receipt it names is read, not asked for again; a
  // tree this landing changed by its own commits is asked of the receipts, and deployed now if it holds none.
  EXIT.stage = 'deploy'
  const tree = run(`git rev-parse ${before}^{tree}`).out.trim()
  EXIT.tree = tree
  const proven = chainCarried(chainShaArg(process.argv.slice(2)))
  const handed = proven.receipt
  const deployed = tree === proven.tree && handed && existsSync(join(ROOT, handed))
    ? { ok: true, out: `land — tree ${tree.slice(0, 12)} is the tree the chain deployed green (${handed}), handed on by its deploy step` }
    : run(`node dist/scripts/chain.js deployed --tree ${tree}`)
  console.log(deployed.out.trim())
  if (!deployed.ok) {
    console.error(`✗ land — tree ${tree.slice(0, 12)} of ${before.slice(0, 8)} holds no green local deploy, so nothing is pushed (always deploy green before commit and push).`)
    process.exit(1)
  }
  // BY NAME, NEVER BY REF. `git push origin main` sends whatever `main` points at when git reads it, which is not
  // necessarily the commit two lines above certified — and then the remote check below compared origin/main against a
  // SHA that was never sent and printed "NOTHING LANDED" after a push that had in fact succeeded. Pushing
  // `<sha>:<branch>` sends exactly the bytes the receipt covers; a neighbour's later commits are simply not in this
  // landing, and they land in the next one.
  EXIT.stage = 'push'
  const push = run(`git push origin ${before}:refs/heads/${BRANCH}`)
  if (push.ok) {
    // VERIFY THE REMOTE MOVED, because "Everything up-to-date" is also a success. The push is only a landing if
    // origin/<branch> now holds this commit — asked of git, never inferred from an exit code.
    const remote = run(`git rev-parse origin/${BRANCH}`).out.trim()
    if (remote !== before) {
      console.error(`✗ land — push reported success but origin/${BRANCH} is ${remote.slice(0, 8)}, not ${before.slice(0, 8)}. NOTHING LANDED.`)
      process.exit(1)
    }
    // AND THE FORGE IS ASKED, because the court that just passed ran BEFORE the push and is structurally unable
    // to see what happens after it. Measured 2026-09-05: `security` failed on 44 consecutive pushes across three
    // sessions and a full day, every one of them under a green local gate, and nobody was blocked. A landing is
    // not complete because the remote moved; it is complete when the forge agrees. DEPLOYMENTS MUST SUCCEED:
    // forge refuse exits non-zero (incomplete landing, even though the commit is public).
    EXIT.pushed = before
    EXIT.stage = 'deposit'
    console.log(`✓ land — pushed on round ${round}: origin/${BRANCH} is now ${before.slice(0, 8)}.`)
    // THE PROOF GOES WHERE PROOFS LIVE: deposit the receipt's covers on qpu.uuidna.com under this commit.
    const deposited = run(`node dist/scripts/receipt-deposit.js ${before}`)
    console.log(deposited.out.trim())
    if (!deposited.ok) {
      console.error('✗ land — receipt-deposit failed after push; deployments must succeed — cure the deposit.')
      process.exit(1)
    }
    // A BRANCH IS LANDED WHEN ITS REMOTE HOLDS THE PROVEN COMMIT: the forge's checks run on its pull request, which
    // the chain opens next, and nothing is released from a branch. Main goes on to the forge and the release.
    if (BRANCH !== 'main') {
      console.log(`✓ land — ${BRANCH} is landed on origin; the chain opens its pull request, and main is reached only through it.`)
      EXIT.stage = 'landed'
      process.exit(0)
    }
    EXIT.stage = 'forge'
    const forge = run(`node dist/scripts/post-push.js ${before} --wait`)
    console.log(forge.out.trim() || forge.out)
    if (!forge.ok) {
      console.error('✗ land — THE PUSH LANDED AND THE FORGE REFUSED IT. Deployments must succeed; cure on top, not a green exit.')
      process.exit(1)
    }
    console.log('✓ land — the forge agrees. Landing complete.')
    // AND THE RELEASE FOLLOWS THE PUSH (the captain, 2026-09-14: "immediately when pushed release must be made so doi is
    // minted"). release.js skips its own land (HEAD is no longer ahead), asks the forge, and cuts the release only when
    // its gates pass: release-cut runs the leads gate first, so an open lead refuses here and nothing is tagged or
    // minted. Its verdict is printed; a refused release does not rewrite the landing (DOI ≠ deploy).
    EXIT.stage = 'release'
    const released = run('node dist/scripts/release.js')
    EXIT.stage = released.ok ? 'released' : 'landed'
    console.log(released.out.trim())
    console.log(released.ok
      ? '✓ land → release — released; the tag mints the DOI'
      : '· land → release — REFUSED by its own gates (named above). The landing stands; nothing was tagged or minted.')
    process.exit(0)
  }
  // ── THE DENIAL IS READ ALOUD EVEN WHEN A CURE APPLIES (found 2026-09-02, by needing it and not having it).
  //
  // A cured denial printed only the cure's NAME, and `push.out` — the court's actual verdict, with the per-file
  // manifest naming exactly which files moved — was discarded. So when a landing that had just minted a fresh
  // receipt was denied anyway for "the receipt no longer covers the tree", there was nothing to diagnose from:
  // the loop knew which files had moved, said the cure's name, and threw the answer away. That is the same shape
  // this tree already names elsewhere — a gate that knows the finding and prints something else makes the next
  // hand re-run it to learn the accusation. A cure is not a reason to stop reporting.
  // ERRORS FIRST: GitHub's refusal of a 108 MB blob arrived after eleven size warnings, and a cap of twelve lines
  // kept the warnings and cut the one line that said why the push failed.
  const denial = push.out.split('\n').filter((l) => /^(✗|GAP|FIX|CHANGED|APPEARED|VANISHED|MOVED|!|remote:|error:|hint:)/.test(l.trim()))
  const isError = (l: string): boolean => /^(✗|GAP|FIX|!|error:|remote: error:)/.test(l.trim())
  if (denial.length) {
    console.error('  land — the gate said, verbatim:')
    for (const l of [...denial.filter(isError), ...denial.filter((l) => !isError(l))].slice(0, 12)) console.error(`    ${l.trim()}`)
  }
  const cure = CURES.find((c) => c.when.test(push.out))
  if (!cure) {
    console.error('✗ land — the gate denied with NO taught cure. Its verdict follows verbatim; a human decides here:\n')
    console.error(push.out.split('\n').filter((l) => /^(✗|GAP|FIX|!|remote:|error:|hint:)/.test(l.trim())).join('\n') || push.out.slice(-2000))
    process.exit(1)
  }
  console.log(`· land — gate denied; taught cure applies: ${cure.name} → ${cure.cmd}`)
  EXIT.stage = `cure: ${cure.name}`
  const cured = run(cure.cmd)
  if (!cured.ok) { console.error(`✗ land — the cure itself failed (${cure.name}); a human decides here.`); process.exit(1) }
}
EXIT.stage = 'rounds spent'
console.error(`✗ land — ${ROUNDS} rounds spent without a landing; the tree is healthy but the gate keeps moving. A human decides here (and the round log above is the evidence for the next fold).`)
process.exit(1)
