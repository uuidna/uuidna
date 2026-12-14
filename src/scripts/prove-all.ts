#!/usr/bin/env node
// @non-harmonic: spawns the lean chain as a subprocess — a NAMED boundary, like wave-run.ts and all-run.ts.
//
// prove-all — FORCE EVERY KERNEL SPAWN, DECIDED BY THE PROGRAM AND NOT BY WHICHEVER SHELL npm PICKED.
//
// THE RELEASE GATE COULD NOT RUN ON A WINDOWS HOST, AND HAD NEVER RUN ON THIS ONE (2026-08-25, found by a peer
// session running the slow chain by hand). `npm run audit` — which is also `prepublishOnly`, so it IS the publish
// gate — carried exactly one env-prefixed link out of thirty-six:
//
//     UUIDNA_PROVE_ALL=1 npm run lean
//
// `VAR=value cmd` is POSIX shell syntax. npm runs scripts through its script-shell, which is unset here
// (`npm config get script-shell` → null), so npm falls back to cmd.exe, which has no such form. The chain died at
// link 2 with "'UUIDNA_PROVE_ALL' is not recognized as an internal or external command" — before the kernel,
// before generate, guard, spin, the tests, and before the `git diff --exit-code` that decides whether the derived
// layer is honest. Reproduced in a throwaway package.json to be sure it was the FORM and not the chain.
//
// WHY NOBODY SAW IT. The same chain is executed two ways. gate-all READS scripts.audit, classifies each step and
// spawns it through the host's resolved shell (os/host), where the prefix works — and reports 31 green. npm runs
// the identical string through cmd.exe and dies. Both call themselves the audit; only the computed one has ever
// executed here, and gate-receipt then verifies some arms at O(1) instead of re-running them. A green gate was
// standing in for a release gate nobody had run.
//
// THE FIX IS NOT TO TEACH THE RUNNER THE PREFIX. gate-all already parses `VAR=value` to classify a step, so three
// lines would have made it inject the variable too — and that is uuidna absorbing the cost of the offence, which
// widens the gap between the two chains rather than closing it. The gap IS the finding.
//
// So the decision moves out of the shell and into the program, and then out of the environment too (the owner: "no
// boolean should be manually set"; ruled by the PSG conductor 2026-12-13). The flag was UUIDNA_PROVE_ALL, read six
// times three layers down, and any shell could export it. Now the runner takes a lane (.uuidna/prove-all.pid,
// src/scripts/lane.ts) for the length of the lean chain, and a consumer is forced exactly when that lane's live holder
// is one of its ancestors (provingAll). No variable is set, so none can be set by hand; to force a re-prove, run this.
import { spawnSync } from 'node:child_process'
import { relative } from 'node:path'
import { ROOT } from './api.js'
import { shellOrExit } from '../os/host/index.js'
import { PROVE_ALL_LANE, freeLane, laneHolder, takeLane } from './lane.js'

/** the lane this runner holds while the lean chain runs; the consumers read its holder, never a variable */
export { PROVE_ALL_LANE }

/** the chain this forces — npm's own `lean` script, unchanged and undivided. It is spawned rather than inlined
 *  so there is exactly ONE definition of what proving the ledger means; a second copy carrying the force would be
 *  the duplication `one-receipt dry` refuses, and would drift the day the lean chain grows a step. */
export const PROVED_CHAIN = 'npm run lean'

if (process.argv[1]?.endsWith('prove-all.js')) {
  const shell = shellOrExit('prove-all')
  if (!takeLane(PROVE_ALL_LANE)) {
    console.error(`✗ prove-all — pid ${laneHolder(PROVE_ALL_LANE)} is re-proving the ledger now; one forced re-prove at a time`)
    process.exit(1)
  }
  console.log(`prove-all — every kernel spawn under pid ${process.pid} is forced (${relative(ROOT, PROVE_ALL_LANE)}): ${PROVED_CHAIN}`)
  let r: ReturnType<typeof spawnSync>
  try { r = spawnSync(shell.file, shell.argv(PROVED_CHAIN), { cwd: ROOT, env: shell.env(process.env), stdio: 'inherit' }) }
  finally { freeLane(PROVE_ALL_LANE) }
  // THREE OUTCOMES, the same distinction the arc receipt and the shell throwers now carry: `status` is null when
  // the command never STARTED, and reporting that as a failed proof would send a reader hunting a kernel error
  // that never happened. The release gate must not proceed on either, but it must SAY which.
  if (r.error || r.status === null) {
    console.error(`✗ prove-all — the lean chain could not be RUN: ${r.error?.message ?? `killed by ${r.signal}`}`)
    console.error('  this is a fact about this host, not about the ledger — no theorem was disproved, none was proved either')
    process.exit(1)
  }
  if (r.status !== 0) {
    console.error(`✗ prove-all — the lean chain exited ${r.status} with every spawn forced: the ledger did not re-prove from the kernel`)
    process.exit(r.status)
  }
  console.log('✓ prove-all — the ledger re-proved from the kernel, every spawn forced')
}
