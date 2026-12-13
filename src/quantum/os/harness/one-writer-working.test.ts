// one-writer working() — THE STUCK SIGNAL IS WORK, NOT TIME (queue lead 123). The ceiling used to call any
// long-held lane STUCK, and on 2026-08-24 it accused a holder whose children were `npm run lean` and `tsc`,
// mid-cure: an operator obeying that message would have killed a working landing. A clock cannot tell busy
// from stuck; a live child can. Tested BOTH ways, because a predicate that cannot answer no is not a test.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn, type ChildProcess } from 'node:child_process'
import { working } from '../../../scripts/one-writer.js'

// A HOLDER OF ITS OWN (2026-09-13). The control used to ask this test's own process, and the suite runs every file in
// ONE process, so a child another file left running made "no child" read true and failed a correct predicate. Each
// question now goes to a dedicated holder whose children are known: one with none, and one whose single child ends
// when the test says so while the holder stays alive.
// THE TEST WAITS ON THE WORK, NOT ON A CLOCK (2026-12-13). It waited a fixed 300 ms for the busy holder's child to
// exist and 1200 ms for it to end, and the land mint of 316cfb3c, fourteen runners deep, asked pgrep before the
// child existed: "a live child IS the work made observable", false !== true, 1 of 2804 — the clock this file's own
// header refuses, kept in its own test. Each holder now says when it is up, when its child is spawned and when its
// child is reaped, and every assertion waits for those words. NO CLOCK AT ALL (the owner, via the PSG conductor,
// 2026-12-13: "no clock in a test"): every holder and its child live exactly as long as their stdin pipe, so a holder
// ends when the test ends it or the test's process ends, and a wait ends with its holder, failing by name.
/** heard(holder) → until(word): settles once the holder has printed that word on a line of its own, and rejects by
 *  name if the holder exits first. No timer: a wait ends with the word or with the holder. */
const heard = (holder: ChildProcess): ((word: string) => Promise<void>) => {
  let out = ''
  holder.stdout!.setEncoding('utf8').on('data', (d: string) => { out += d })
  return (word) => new Promise((resolve, reject) => {
    const said = (): boolean => out.split('\n').includes(word)
    const check = (): void => { if (said()) { stop(); resolve() } }
    const gone = (): void => { stop(); reject(new Error(`the holder exited before it said "${word}"`)) }
    const stop = (): void => { holder.stdout!.off('data', check); holder.off('exit', gone) }
    holder.stdout!.on('data', check)
    holder.on('exit', gone)
    check()
  })
}
/** a holder's life is its stdin: open while the test holds the pipe, over when the test closes it or dies */
const LIVES_ON_STDIN = "process.stdin.resume(); process.stdin.on('end', () => process.exit(0))"

test('a holder with a live child reads WORKING, and the same holder reads not-working once it ends', async () => {
  // the children are spawned through the runtime we are already standing in, not through a POSIX name: `sleep` is not
  // a program on every host, and a spawn that fails leaves the predicate reading false for want of a CHILD rather
  // than for want of work — the control would then pass and prove nothing.
  const idle = spawn(process.execPath, ['-e', `${LIVES_ON_STDIN}; process.stdout.write('up\\n')`],
    { stdio: ['pipe', 'pipe', 'ignore'] })
  const busy = spawn(process.execPath, ['-e', [
    `const c = require('node:child_process').spawn(process.execPath, ['-e', ${JSON.stringify(LIVES_ON_STDIN)}], { stdio: ['pipe', 'ignore', 'ignore'] })`,
    "c.on('spawn', () => process.stdout.write('spawned\\n'))",
    "c.on('exit', () => process.stdout.write('reaped\\n'))",
    "process.stdin.on('data', () => c.stdin.end())",
    "process.stdin.on('end', () => { c.kill(); process.exit(0) })",
  ].join('; ')], { stdio: ['pipe', 'pipe', 'ignore'] })
  const idleSaid = heard(idle)
  const busySaid = heard(busy)
  try {
    await idleSaid('up')
    assert.equal(working(idle.pid!), false, 'the control: no child, no work — the honest stuck signal')
    await busySaid('spawned')
    assert.equal(working(busy.pid!), true, 'a live child IS the work made observable')
    const reaped = busySaid('reaped')
    busy.stdin!.write('end\n')
    await reaped
    assert.equal(working(busy.pid!), false, 'and the signal returns when the work ends, the holder still alive')
  } finally {
    idle.kill()
    busy.kill()
  }
})

test('a holder that ends without its word fails the wait by name: a wait ends with its holder, never on a clock', async () => {
  const silent = spawn(process.execPath, ['-e', LIVES_ON_STDIN], { stdio: ['pipe', 'pipe', 'ignore'] })
  try {
    const waiting = heard(silent)('spawned')
    silent.stdin!.end()
    await assert.rejects(waiting, /the holder exited before it said "spawned"/)
  } finally {
    silent.kill()
  }
})

test('a pid that cannot have children answers no rather than throwing', () => {
  assert.equal(working(999999), false, 'an absent pid has no children — a verdict, never an exception')
})
