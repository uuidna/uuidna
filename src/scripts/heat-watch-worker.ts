// heat-watch-worker — the watch's own thread (see heat-watch.ts). It imports nothing of the tree: it must start in
// a moment and keep counting while the run's thread is stuck, so everything it needs arrives as data.
import { parentPort, workerData } from 'node:worker_threads'
import { writeSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

const { beats, tickMs, silence, stall } = workerData as { beats: SharedArrayBuffer; tickMs: number; silence: number; stall: number }
const view = new Int32Array(beats)
let seen = Atomics.load(view, 0)
let quiet = 0
let last = 'the run began'
parentPort?.on('message', (label: unknown) => { last = String(label) })

// stderr by its descriptor: a worker's process.stderr is a stream carried by the run's thread — the one that is
// stuck — and has no descriptor of its own (measured: the first version wrote through it and said nothing)
const STDERR = 2
const say = (line: string): void => { try { writeSync(STDERR, `${line}\n`) } catch { /* stderr is closed: nothing left to tell */ } }

/** Every process this run started, deepest first: a run stopped with its children left running is the leak again. */
const startedBy = (root: number): number[] => {
  let rows: number[][]
  try { rows = execFileSync('ps', ['-axo', 'pid=,ppid='], { encoding: 'utf8' }).split('\n').map((line) => line.trim().split(/\s+/).map(Number)) } catch { return [] }
  const out: number[] = []
  const walk = (pid: number): void => { for (const [child, parent] of rows) if (parent === pid && child !== undefined && child > 0) { walk(child); out.push(child) } }
  walk(root)
  return out
}

setInterval(() => {
  const now = Atomics.load(view, 0)
  if (now !== seen) { seen = now; quiet = 0; return }
  quiet += 1
  const seconds = (quiet * tickMs) / 1000
  if (quiet >= stall) {
    say(`✗ heat — the run's thread has not turned for ${seconds}s. The last test event was: ${last}. The test at or after it did not return, so the run is stopped, with every process it started: a run that does not end is a failure, not a wait.`)
    for (const pid of startedBy(process.pid)) { try { process.kill(pid, 'SIGKILL') } catch { /* already gone */ } }
    process.kill(process.pid, 'SIGKILL')
  } else if (quiet % silence === 0) {
    say(`⏱ heat — the run's thread has not turned for ${seconds}s. The last test event was: ${last}`)
  }
}, tickMs)
