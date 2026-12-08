// heat-watch — the stall watch, tried on a thread that really stops turning.
//
// Both programs run in a killable child (quantum/os/harness/killable): the first is the stall itself, and a test must
// not be the stall it exists to report. The watch is given a 20 ms tick so the silence it names is 0.2 s and the
// stall it stops is 2 s; the ratios between them are the watch's own, not this file's.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PROBE_TIMEOUT_MS, probeRunOf } from '../quantum/os/harness/killable.js'

const WATCH = JSON.stringify(new URL('./heat-watch.js', import.meta.url).href)
const TICK_MS = 20
const alive = (pid: number): boolean => { try { process.kill(pid, 0); return true } catch { return false } }

test('a thread that stops turning is named, then the run and every process it started are stopped', async () => {
  const r = probeRunOf(`
    import { spawn } from 'node:child_process'
    import { writeSync } from 'node:fs'
    import { heatWatchOf } from ${WATCH}
    const watch = heatWatchOf(${TICK_MS})
    const started = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { stdio: 'ignore' })
    writeSync(1, String(started.pid))
    watch.saw('test:start the stuck one (families/job/index.test.js)')
    await new Promise((turn) => setTimeout(turn, ${TICK_MS * 5}))
    for (;;) {}
  `)
  const started = Number(r.out.trim())
  try {
    assert.equal(r.timedOut, false, `the watch did not stop a thread stuck for ${PROBE_TIMEOUT_MS} ms: the probe had to`)
    assert.equal(r.signal, 'SIGKILL', 'a run stopped for a stall ends by the signal, so every caller reads it as a failure')
    assert.match(r.err, /⏱ heat — .*the stuck one \(families\/job\/index\.test\.js\)/, 'the silence was not named, with the last test event, before the stop')
    assert.match(r.err, /✗ heat — .*the stuck one/, 'the stop did not say what it stopped')
    assert.ok(started > 0, 'the stuck program did not report the process it started')
    // the parent reaps it a moment after both are killed: wait for that, bounded
    for (let i = 0; i < 100 && alive(started); i++) await new Promise((turn) => setTimeout(turn, TICK_MS))
    assert.equal(alive(started), false, 'a process the run started was left running: the leak the watch exists to end')
  } finally {
    if (started > 0 && alive(started)) process.kill(started, 'SIGKILL')   // this test leaves nothing behind either way
  }
})

test('a thread that keeps turning is left alone, and the watch does not hold the run open', () => {
  // twice the stall, with the loop turning every millisecond: nothing may be stopped, and the program ends by itself
  const r = probeRunOf(`
    import { heatWatchOf } from ${WATCH}
    heatWatchOf(${TICK_MS}).saw('test:start a long honest one')
    const until = Date.now() + ${TICK_MS * 200}
    await new Promise((done) => { const t = setInterval(() => { if (Date.now() > until) { clearInterval(t); done() } }, 1) })
    console.log('done')
  `)
  assert.equal(r.timedOut, false)
  assert.equal(r.signal, null, `a thread that kept turning was stopped: ${r.err}`)
  assert.equal(r.status, 0)
  assert.match(r.out, /done/)
  assert.doesNotMatch(r.err, /✗ heat/)
})

test('a watch that was stopped says nothing more: the run ended, and the silence after it is not a stall', () => {
  const r = probeRunOf(`
    import { heatWatchOf } from ${WATCH}
    const watch = heatWatchOf(${TICK_MS})
    await new Promise((turn) => setTimeout(turn, ${TICK_MS * 5}))
    watch.stop()
    const until = Date.now() + ${TICK_MS * 150}
    while (Date.now() < until) {}
    console.log('done')
  `)
  assert.equal(r.signal, null, `a stopped watch stopped the run: ${r.err}`)
  assert.equal(r.status, 0)
  assert.equal(r.err, '')
  assert.match(r.out, /done/)
})
