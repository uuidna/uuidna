// green — an arm whose measurement fails says so, and the run still ends with a verdict. Found 2026-12-08 by a peer session:
// with github.com unreachable, the first arm's `git fetch origin` threw after 75 s, and the throw crashed the whole gate
// before build, guard or tests ran — no verdict at all, not even UNMEASURED. Run the way a person runs it, as a process.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from './api.js'

test('CONTROL — an origin that cannot be fetched is UNMEASURED, named, and stops the run; it never crashes the gate', () => {
  const green = join(ROOT, 'dist', 'scripts', 'green.js')
  if (!existsSync(green)) return   // source-run before a build; the dist-run is the binding one
  // origin's own URL is rewritten to a path that does not exist (url.<base>.insteadOf, which wins outright; a second
  // remote.origin.url would only be added beside the first), so the fetch fails at once and no later arm is reached
  const origin = spawnSync('git', ['remote', 'get-url', 'origin'], { cwd: ROOT, encoding: 'utf8' }).stdout.trim()
  assert.ok(origin, 'the repository names an origin')
  const r = spawnSync(process.execPath, [green], {
    cwd: ROOT, encoding: 'utf8', timeout: 120_000,
    env: { ...process.env, GIT_CONFIG_COUNT: '1', GIT_CONFIG_KEY_0: `url.${join(ROOT, '.uuidna', 'no-such-origin')}.insteadOf`, GIT_CONFIG_VALUE_0: origin },
  })
  assert.equal(r.signal, null, 'the gate answered inside two minutes; a fetch that fails must not walk on into the heavy arms')
  const said = `${r.stdout}${r.stderr}`
  assert.equal(r.status, 1, said.slice(-800))
  assert.match(said, /behind\s+UNMEASURED/, 'the arm reports that it could not measure')
  assert.match(said, /fix the INSTRUMENT/, 'and says the cure is in the instrument, not the tree')
  assert.doesNotMatch(said, /^\s+at .*green\.js/m, 'no uncaught stack: the gate answered')
  assert.match(said, /✗ green — behind failed/, 'and the run ends with the gate\'s own verdict line')
})
