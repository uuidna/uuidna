// killable — THE PROBE THAT CAN BE KILLED, held once. A synchronous runaway (a backtracking regex, a product of
// big naturals) never yields the event loop, so nothing inside the same process can stop it or even report it:
// node:test's own timeout never fires and the assertion after the call is never reached. Only a separate process
// can be killed. redos-bounds wrote this probe for the regexes; the Lean evaluator's work meter and the suite's
// stall watch need the same one, and a second hand copy would be the shape the tree refuses.
import { spawnSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

/** The kill budget of one probe: a regression is a named failure after this long, not a stalled run. */
export const PROBE_TIMEOUT_MS = 15000

/** What one probe did: what it printed on each stream, how it ended, and whether the budget had to end it. */
export type ProbeRun = { out: string; err: string; status: number | null; signal: string | null; timedOut: boolean }

/**
 * Run one program in a killable child and report how it ended.
 *
 * THE PROGRAM GOES THROUGH A FILE, NOT THE COMMAND LINE: adversarial input is big by construction (a forged SVG is
 * 64 KB, past what Windows accepts as a command line at all), and input is data — it belongs in a file the child
 * reads, where its size is nobody's limit.
 * @wing proof
 * @kind function
 */
export const probeRunOf = (program: string, timeout: number = PROBE_TIMEOUT_MS): ProbeRun => {
  const file = join(mkdtempSync(join(tmpdir(), 'killable-probe-')), 'probe.mjs')
  writeFileSync(file, program)
  const r = spawnSync(process.execPath, [file], { timeout, killSignal: 'SIGKILL' })
  const timedOut = (r.error as NodeJS.ErrnoException | undefined)?.code === 'ETIMEDOUT'
  if (r.error && !timedOut) throw new Error(`the probe never ran, so nothing was measured: ${r.error.message}`)
  return { out: String(r.stdout ?? ''), err: String(r.stderr ?? ''), status: r.status, signal: r.signal, timedOut }
}

/**
 * What the program printed, or null if — and ONLY if — it had to be killed.
 *
 * A PROBE THAT CANNOT RUN SAYS SO: "killed at the budget" and "never launched" are different answers, and only the
 * kill returns null. Anything else throws with what the child said, so an absent instrument never delivers a verdict.
 * @wing proof
 * @kind function
 */
export const probeOf = (program: string, timeout: number = PROBE_TIMEOUT_MS): string | null => {
  const r = probeRunOf(program, timeout)
  if (r.timedOut || r.signal !== null) return null   // the runaway the caller exists to catch
  if (r.status !== 0) throw new Error(`the probe never ran, so nothing was measured (exit ${String(r.status)}): ${r.err.trim().slice(0, 300)}`)
  return r.out
}

/** Whether the program finished inside the budget: false if — and only if — it had to be killed. */
export const completes = (program: string, timeout: number = PROBE_TIMEOUT_MS): boolean => probeOf(program, timeout) !== null
