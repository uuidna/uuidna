// lane — WHO IS RUNNING, READ FROM THE PROCESS TABLE, NEVER FROM A VARIABLE (the owner: "no boolean should be manually
// set"; ruled by the PSG conductor 2026-12-13). Four ambient switches told a process it ran inside something:
// UUIDNA_CHAIN (inside the hook chain), UUIDNA_PROVE_ALL (inside the release's forced re-prove), the court's fuse and
// UUIDNA_TRACK_LATEST (inside the act that tracks upstream).
// Any shell could export them. A lane is a pid file one process takes for the length of its work; a process is inside
// it when the lane's holder is live and is that process or one of its ancestors (src/hook-chain.ts heldFor). The
// one-writer lock is read the same way: land holds it with purpose 'land', so a hook under land knows it is land's.
// Liveness is kill 0, never a clock; a dead holder's file is ignored and reclaimed on the next take.
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, rmSync, writeSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { ROOT } from './api.js'
import { ancestorsOf, currentWriter } from './one-writer.js'
import { carried, heldFor, type ChainRecord } from '../hook-chain.js'

/** the hook chain's lane: one chain at a time (scripts/chain.ts takes it for its run) */
export const CHAIN_LANE = join(ROOT, '.uuidna', 'chain', 'pid')
/** the forced re-prove's lane: prove-all takes it while `npm run lean` runs under it */
export const PROVE_ALL_LANE = join(ROOT, '.uuidna', 'prove-all.pid')
/** the upstream-tracking lane: track-latest takes it while one of its steps runs under it */
export const TRACK_LATEST_LANE = join(ROOT, '.uuidna', 'track-latest.pid')

const alive = (pid: number): boolean => { try { process.kill(pid, 0); return true } catch { return false } }

/** laneHolder(path) → the live pid that holds the lane, or null (no file, or a dead holder) */
export function laneHolder(path: string): number | null {
  if (!existsSync(path)) return null
  const pid = Number(readFileSync(path, 'utf8').trim())
  return Number.isInteger(pid) && pid > 0 && alive(pid) ? pid : null
}

/** takeLane(path) → this process holds the lane now; false while a live holder has it. A dead holder's file is reclaimed. */
export function takeLane(path: string): boolean {
  mkdirSync(dirname(path), { recursive: true })
  if (laneHolder(path) !== null) return false
  rmSync(path, { force: true })
  try { const fd = openSync(path, 'wx'); writeSync(fd, String(process.pid)); closeSync(fd); return true } catch { return false }
}

/** freeLane(path) → the lane is let go, if this process holds it */
export function freeLane(path: string): void {
  if (laneHolder(path) === process.pid) rmSync(path, { force: true })
}

/** underLane(path, purpose) → this process runs under the lane's live holder. No holder, no process walk. */
export function underLane(path: string, purpose: string): boolean {
  const pid = laneHolder(path)
  return pid !== null && heldFor({ pid, purpose }, purpose, ancestorsOf(process.pid))
}

/** underWriter(purpose) → this process runs under the live one-writer holder of that purpose (land: its own commits
 *  and pushes) */
export function underWriter(purpose: string): boolean {
  const w = currentWriter()
  return w !== null && heldFor(w, purpose, ancestorsOf(process.pid))
}

let proving: boolean | undefined
/** provingAll() → this process runs under prove-all: every kernel spawn is forced and no proof cache is read. A
 *  process's ancestry does not change while it runs, so it is asked once. */
export const provingAll = (): boolean => (proving ??= underLane(PROVE_ALL_LANE, 'prove-all'))

let tracking: boolean | undefined
/** trackingLatest() → this process runs under track-latest: the feeds are read live and the committed mirrors follow
 *  them. Asked once, like provingAll. */
export const trackingLatest = (): boolean => (tracking ??= underLane(TRACK_LATEST_LANE, 'track-latest'))

const CHAIN_DIR = dirname(CHAIN_LANE)
/** chainRecordPath(sha) → .uuidna/chain/<sha>.json, rewritten at every exit of the chain for that commit */
export const chainRecordPath = (sha: string): string => join(CHAIN_DIR, `${sha}.json`)

/** readChainRecord(sha) → the chain's record for that commit, or null when absent or not one */
export function readChainRecord(sha: string): Omit<ChainRecord, 'next'> | null {
  if (!/^[0-9a-f]{40}(?:[0-9a-f]{24})?$/.test(sha) || !existsSync(chainRecordPath(sha))) return null
  try {
    const r = JSON.parse(readFileSync(chainRecordPath(sha), 'utf8')) as ChainRecord
    if (r.sha !== sha || typeof r.branch !== 'string' || !Array.isArray(r.plan) || !Array.isArray(r.exits)) return null
    return { sha: r.sha, branch: r.branch, plan: r.plan, exits: r.exits, log: r.log, ...(r.readiness ? { readiness: r.readiness } : {}) }
  } catch { return null }
}

/** chainCarried(sha) → what the green exits of that commit's chain established (the tree and receipt the deploy
 *  proved), read from its record; {} when there is none */
export const chainCarried = (sha: string): ReturnType<typeof carried> => {
  const r = readChainRecord(sha)
  return r ? carried(r.exits) : {}
}
