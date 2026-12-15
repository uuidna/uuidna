// track-latest — THE ONE COMMAND THAT TRACKS THE FEEDS (the PSG conductor, 2026-12-13, on the owner's "no boolean
// should be manually set": "UUIDNA_TRACK_LATEST: same family, same treatment. The command that tracks the feeds holds a
// lane, and the two fetchers read ancestry, as prove-all now does."). lean-installs (the Alpine mirror) and lean-models
// (the public model feed) refresh their committed mirror from upstream, and port-update reads Alpine latest-stable,
// only when this command's lane has a live holder among their ancestors (src/scripts/lane.ts trackingLatest). Every
// other run is offline: a moving feed under a plain lean dirtied the tree mid-gate all day 2026-08-22. No variable is
// set, so none can be set by hand. To track upstream, run one step of the list under the lane:
//   node dist/scripts/track-latest.js lean          reconcile's lean step: refresh both mirrors, then prove
//   node dist/scripts/track-latest.js port-update   port.yml's daily check: is the pinned Alpine port still latest
// The step's exit code is this command's, so port-update's CURRENT (0), STALE (1), INCOHERENT (2) and UNREACHABLE (3)
// leave it unchanged. A step that never ran to an exit is 127, as a shell says of a command it could not run.
import { spawnSync } from 'node:child_process'
import { relative } from 'node:path'
import { ROOT } from './api.js'
import { shellOrExit } from '../os/host/index.js'
import { TRACK_LATEST_LANE, freeLane, laneHolder, takeLane } from './lane.js'

/** the steps that track upstream, by name: a closed list, each one command run under the lane */
export const TRACKED: Readonly<Record<string, string>> = {
  lean: 'npm run lean',
  'port-update': 'node dist/scripts/port-update.js',
}

if (process.argv[1]?.endsWith('track-latest.js')) {
  const name = process.argv[2] ?? ''
  const cmd = Object.hasOwn(TRACKED, name) ? TRACKED[name]! : null
  if (cmd === null) {
    console.error(`✗ track-latest — name the step that tracks upstream: ${Object.keys(TRACKED).join(' | ')}`)
    process.exit(2)
  }
  const shell = shellOrExit('track-latest')
  if (!takeLane(TRACK_LATEST_LANE)) {
    console.error(`✗ track-latest — pid ${laneHolder(TRACK_LATEST_LANE)} is tracking upstream now; one tracker at a time`)
    process.exit(2)
  }
  console.log(`track-latest — the feeds are read live under pid ${process.pid} (${relative(ROOT, TRACK_LATEST_LANE)}): ${cmd}`)
  let r: ReturnType<typeof spawnSync>
  try { r = spawnSync(shell.file, shell.argv(cmd), { cwd: ROOT, env: shell.env(process.env), stdio: 'inherit' }) }
  finally { freeLane(TRACK_LATEST_LANE) }
  if (r.error || r.status === null) {
    console.error(`✗ track-latest — ${cmd} never ran to an exit (${r.error?.message ?? `signal ${String(r.signal)}`}); nothing was tracked`)
    process.exit(127)
  }
  process.exit(r.status)
}
