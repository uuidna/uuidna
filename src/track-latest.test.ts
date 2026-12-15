// track-latest.test — TRACKING UPSTREAM IS A LANE, NOT A VARIABLE (the PSG conductor, 2026-12-13, on the owner's "no
// boolean should be manually set": "UUIDNA_TRACK_LATEST: same family, same treatment. The command that tracks the
// feeds holds a lane, and the two fetchers read ancestry, as prove-all now does."). The variable was set by
// reconcile's lean step and by two steps of port.yml, and read by lean-installs, lean-models and port-update. Any
// shell could export it, and a mirror refreshed from a moving feed mid-gate is what it was kept out of the gate for.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from './boundary.js'
import { TRACK_LATEST_LANE, laneHolder } from './scripts/lane.js'
import { TRACKED } from './scripts/track-latest.js'

const read = (f: string): string => readFileSync(join(ROOT, f), 'utf8')
/** a file's lines that are not comments: what runs, or what a reader is told to type */
const codeLines = (f: string): string[] => read(f).split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*|#)/.test(l))

test('the command that tracks the feeds holds a lane, and the fetchers read their ancestry', () => {
  assert.equal(TRACK_LATEST_LANE, join(ROOT, '.uuidna', 'track-latest.pid'), 'one lane, under the tree')
  const runner = read('src/scripts/track-latest.ts')
  assert.match(runner, /takeLane\(TRACK_LATEST_LANE\)/, 'the runner takes the lane')
  assert.match(runner, /freeLane\(TRACK_LATEST_LANE\)/, 'and lets it go')
  assert.match(runner, /env: shell\.env\(process\.env\)/, 'its step runs in the environment it was given: nothing is added')
  assert.deepEqual(TRACKED, { lean: 'npm run lean', 'port-update': 'node dist/scripts/port-update.js' },
    'what runs under the lane is a closed list: the lean chain, whose fetchers refresh the mirrors, and the freshness check')
  for (const f of ['lean-installs', 'lean-models', 'port-update']) assert.match(read(`src/scripts/${f}.ts`), /trackingLatest\(\)/, `${f} reads the lane`)
})

test('no script, workflow, package script or door description sets or reads UUIDNA_TRACK_LATEST', () => {
  const files = [
    ...readdirSync(join(ROOT, '.github', 'workflows')).filter((f) => /\.ya?ml$/.test(f)).map((f) => `.github/workflows/${f}`),
    ...readdirSync(join(ROOT, 'src', 'scripts')).filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts')).map((f) => `src/scripts/${f}`),
    'package.json', 'src/mcp.ts',
  ]
  const hits = files.flatMap((f) => codeLines(f).flatMap((l, i) => (l.includes('UUIDNA_TRACK_LATEST') ? [`${f}: ${l.trim().slice(0, 80)}`] : [])))
  assert.deepEqual(hits, [], 'a variable any shell can export is not how a process learns it tracks upstream')
})

test('reconcile tracks through the runner, and port.yml asks freshness under it', () => {
  assert.match(read('src/scripts/reconcile.ts'), /run\('node dist\/scripts\/track-latest\.js lean'\)/, 'reconcile\'s lean step is the tracking act')
  assert.match(read('.github/workflows/port.yml'), /uuidna_ci '\{"step":"track-latest","args":"port-update"\}' --local/,
    'the daily freshness check reads upstream under the lane')
})

test('a step outside the list is refused before the lane is taken', () => {
  const r = spawnSync(process.execPath, [join(ROOT, 'dist', 'scripts', 'track-latest.js'), 'not-a-step'], { cwd: ROOT, encoding: 'utf8' })
  assert.equal(r.status, 2, r.stderr)
  assert.match(r.stderr, /lean \| port-update/, 'the refusal names the steps there are')
  assert.equal(laneHolder(TRACK_LATEST_LANE) === r.pid, false, 'and it left no lane held')
  if (existsSync(TRACK_LATEST_LANE)) assert.notEqual(readFileSync(TRACK_LATEST_LANE, 'utf8').trim(), String(r.pid))
})
