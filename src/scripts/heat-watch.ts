// heat-watch — A RUN THAT STOPS TURNING SAYS SO, AND THEN STOPS.
//
// The suite runs every file in one process (--test-isolation=none), so one test stuck in synchronous work — a product
// of big naturals, a backtracking regex, a loop with no exit — stalls all of it. It cannot be stopped or even reported
// from its own thread: the event loop never turns, so no timer fires, node:test's own timeout included, and the
// reporter prints only failures and the final receipt, so a stall and progress read the same. Measured 2026-12-08:
// one run sat 45 minutes on families/merkaba flowOf → lean-eval sympProd, and another, its wrapper killed, kept one
// core at 100% for 2 h 36 min with nobody watching. Heat nobody asked for.
//
// So the watch is another thread. The run's thread beats once a tick while its loop turns; the watch counts ITS OWN
// ticks since the last beat — ticks, not wall time, so a machine that slept is not a stall. After `silence` of them
// it NAMES the silence on stderr with the last test event the reporter saw, and again each `silence` after; at
// `stall` it stops the run: every process the run started, then the run itself, by the signal, so every caller
// reads a failure. A run that does not end is a failure, not a wait.
//
// THE BUDGETS ARE DERIVED, not chosen. A tick is the probe budget — what one synchronous call under test is given
// before it is killed (quantum/os/harness/killable). The silence that is named is that times the mirror's own
// modulus, and the stall that is stopped is that times the modulus again: the tenfold margin test-plan already gives
// a shard over its own history. An honest test that holds the thread for ten probes is named and left to finish.
//
// WHAT IT DOES NOT WATCH: a test that awaits an answer that never arrives. Its loop still turns and it burns nothing,
// so the watch reads it as alive; that wait is held by test-plan's deadline over each shard, ten times its history.
import { Worker } from 'node:worker_threads'
import { MIRROR_BASE } from '../address.js'
import { PROBE_TIMEOUT_MS } from '../quantum/os/harness/killable.js'

/** The watch one run holds: `saw` names the last test event, `stop` ends the watch when the run ends. */
export type HeatWatch = { saw: (label: string) => void; stop: () => void }

/**
 * Start the watch over this thread. `tickMs` is the probe budget unless a test hands it a shorter one; the ratios
 * between a tick, the silence that is named and the stall that is stopped are the watch's own and not a caller's.
 * @wing proof
 * @kind function
 */
export const heatWatchOf = (tickMs: number = PROBE_TIMEOUT_MS): HeatWatch => {
  const beats = new SharedArrayBuffer(Int32Array.BYTES_PER_ELEMENT)
  const view = new Int32Array(beats)
  const worker = new Worker(new URL('./heat-watch-worker.js', import.meta.url), { workerData: { beats, tickMs, silence: MIRROR_BASE, stall: MIRROR_BASE * MIRROR_BASE } })
  // neither the watch nor its beat keeps a finished run open
  worker.unref()
  const beat = setInterval(() => { Atomics.add(view, 0, 1) }, tickMs)
  beat.unref()
  return {
    saw: (label) => worker.postMessage(label),
    stop: () => { clearInterval(beat); void worker.terminate() },
  }
}
