// failure-tail — A FAILED RUN'S VERDICT IS ON STDOUT AND ITS NOISE IS ON STDERR.
//
// green joined the two streams and quoted the last fifteen lines of the join. Measured 2026-12-08: its tests arm
// failed on two tests, stderr held sixteen lines (a usage text, the stall notes), and the gate printed no name and no
// count. Each stream is quoted by its own end, stdout first.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { failureTail } from './api.js'

test('the end of each stream is quoted: noise on stderr does not push the verdict out', () => {
  const stdout = ['· 0a1b2c3d     3      1.5s  x.test.js', '✗ failed: the law holds (x.test.js)', '✗ tests — 1 of 4 FAILED, 3 pass, receipt 00000000'].join('\n')
  const stderr = Array.from({ length: 40 }, (_, i) => `noise ${i}`).join('\n')
  const tail = failureTail(stdout, stderr, 15)
  assert.ok(tail.includes('✗ failed: the law holds (x.test.js)') && tail.includes('1 of 4 FAILED'), 'the verdict and the name are there')
  assert.ok(tail.includes('noise 39') && tail.includes('noise 25') && !tail.includes('noise 24'), 'stderr is cut to its own last fifteen lines')
  assert.ok(tail.indexOf('1 of 4 FAILED') < tail.indexOf('noise 25'), 'stdout first')
})

test('a silent stream adds nothing', () => {
  assert.equal(failureTail('one line\n', ''), 'one line')
  assert.equal(failureTail('', 'only this\n'), 'stderr:\nonly this')
  assert.equal(failureTail('', ''), '')
})
