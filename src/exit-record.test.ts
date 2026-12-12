// exit-record — one convention for every exit a pipeline reads: the caller hands a path, the script writes one record
// there at whichever exit it takes, and the caller reads the record rather than the script's prose.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { ROOT } from './scripts/api.js'
import { EXIT_OUT, exitRecordOf } from './exit-record.js'

test('exitRecordOf reads a record of the kind asked for, and only one whose verdict agrees with its code', () => {
  assert.deepEqual(exitRecordOf(JSON.stringify({ kind: 'land', ok: true, code: 0, stage: 'landed' }), 'land'),
    { kind: 'land', ok: true, code: 0, stage: 'landed' })
  assert.deepEqual(exitRecordOf(JSON.stringify({ kind: 'land', ok: false, code: 1, stage: 'mint' }), 'land'),
    { kind: 'land', ok: false, code: 1, stage: 'mint' })
  assert.equal(exitRecordOf(JSON.stringify({ kind: 'state', ok: true, code: 0 }), 'land'), null, 'another script\'s record is not this one\'s')
  assert.equal(exitRecordOf(JSON.stringify({ kind: 'land', ok: true, code: 1 }), 'land'), null, 'a green verdict over a red code is no record')
  assert.equal(exitRecordOf(JSON.stringify({ kind: 'land', ok: false, code: 0 }), 'land'), null, 'nor a red verdict over a green code')
  assert.equal(exitRecordOf(JSON.stringify({ kind: 'land', ok: true }), 'land'), null, 'a record names its exit code')
  assert.equal(exitRecordOf('[1,2]', 'land'), null)
  assert.equal(exitRecordOf('not json', 'land'), null)
  assert.equal(exitRecordOf('', 'land'), null)
})

test('CONTROL — recordExit writes the record at whichever exit a real process takes, with what it established by then', () => {
  const dir = mkdtempSync(join(tmpdir(), 'uuidna-exit-'))
  try {
    const host = pathToFileURL(join(ROOT, 'dist', 'scripts', 'exit-out.js')).href
    const script = join(dir, 'step.mjs')
    writeFileSync(script, `import { recordExit } from ${JSON.stringify(host)}\n`
      + "const meta = recordExit('probe', { stage: 'start' })\nmeta.stage = 'midway'\nmeta.found = 'abc'\nprocess.exit(3)\n")
    const out = join(dir, 'exit.json')
    const r = spawnSync(process.execPath, [script], { env: { ...process.env, [EXIT_OUT]: out }, encoding: 'utf8' })
    assert.equal(r.status, 3)
    assert.deepEqual(exitRecordOf(readFileSync(out, 'utf8'), 'probe'), { kind: 'probe', ok: false, code: 3, stage: 'midway', found: 'abc' })
    const quiet = join(dir, 'none.json')
    const s = spawnSync(process.execPath, [script], { env: { ...process.env, [EXIT_OUT]: '' }, encoding: 'utf8' })
    assert.equal(s.status, 3)
    assert.equal(existsSync(quiet), false, 'with no path handed, nothing is written')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})
