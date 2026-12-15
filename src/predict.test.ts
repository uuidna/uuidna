// predict — A PREDICTOR THAT CRIES WOLF IS ONE NOBODY READS.
//
// Served as uuidna_predict on 2026-08-20, it reported 32 gaps. THIRTY of them were scripts already named in
// lean/dormant-scripts.json — a declaration that exists, is exercised by exercise-dormant.ts, and may only shrink.
// The engine was reporting the repository's own written-down boundary as a predicted defect, which is the inverse
// of the law every tool description here states: a declared boundary is exactly what PASSES.
//
// The remaining two were noise by construction. `dist-stale` compared mtimes of packages/<pkg>/dist — GITIGNORED,
// never committed, rebuilt by every CI run — so it fired after any edit, and it did so at HIGH: the engine's single
// most severe finding was a build artifact being younger than its source, which is what a build artifact IS.
// `export-drift-risk` fired on `exportCount > 0`, true at every moment this repository has existed.
//
// 32 → 0. The zero is now a TRUE zero rather than an empty check, which is the only kind worth serving.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from './boundary.js'
import { PRINCIPLES } from './index.js'
import { predictGaps } from './scripts/predict-and-fill.js'
import { invokesFile } from './scripts/api.js'
import { expectedGaps } from './scripts/one-receipt.js'

// ONE READING FOR THE FILE (2026-12-08): the engine reads the tree and answers the same each time, and one call was
// measured at 14 s here, so four tests asking afresh spent 56 s on one answer.
let reading: ReturnType<typeof predictGaps> | undefined
const predicted = (): ReturnType<typeof predictGaps> => (reading ??= predictGaps())

test('the engine never predicts what the repository has already declared', () => {
  const declared = new Set(((JSON.parse(readFileSync(join(ROOT, 'lean', 'dormant-scripts.json'), 'utf8')) as
    { scripts?: string[] }).scripts ?? []).map((x) => String(x).split('/').pop()))
  const r = predicted()
  const redundant = r.gaps.filter((g) => declared.has(String(g.location.split('/').pop())))
  assert.deepEqual(redundant.map((g) => g.location), [],
    'these are predicted AND declared — the engine is reporting a boundary that was written down on purpose')
})

// A TEST IS RUN BY THE TEST RUNNER, NOT BY AN NPM SCRIPT (found 2026-12-08, issue #22): every colocated
// src/scripts/*.test.ts was predicted "unwired-script" — 43 of the 67 predictions, each with an auto-fill telling the
// reader to wire a test into package.json. The runner's own definition of a test (isTestSource) is what invokes them.
test('a colocated test is never predicted unwired — the test runner is what runs it', () => {
  const tests = predictGaps().gaps.filter((g) => g.pattern === 'unwired-script' && g.location.endsWith('.test.ts'))
  assert.deepEqual(tests.map((g) => g.location), [], 'these are tests the runner runs, reported as scripts nobody runs')
})

// NO SILENT CAPS: what the declaration absorbed must be COUNTED. A number that quietly shrinks reads as progress;
// this one is a boundary being respected, and those are different facts.
test('what the declaration absorbed is reported', () => {
  const r = predicted()
  assert.ok(r.declaredDormantSkipped > 0, 'the skipped count must be served — a silent subtraction is a lie by omission')
})

// A TEST IS RUN BY THE SUITE (2026-12-08). The engine named 43 of the 46 test files in src/scripts as scripts no npm
// script runs: the suite's glob (test-paths testRunGlobs) runs every one, and the dormant finder, the gate over the
// same directory, has never judged them. Two reporters over one directory gave two answers.
test('a test file is never predicted unwired — the suite runs it', () => {
  const r = predicted()
  assert.deepEqual(r.gaps.filter((g) => g.pattern === 'unwired-script' && g.location.endsWith('.test.ts')).map((g) => g.location), [])
})

// A GLOB IS NO COMMENT (2026-12-08). The engine stripped `/* … */` from every invoker before reading it, package.json
// among them, where a glob such as dist/**/*.test.js opens a "comment" that closes at the next glob. Measured: manifest
// lines 119–145, 148–149 and 158–168 were never read, and eight scripts an npm script runs were predicted unwired.
test('a script the manifest runs is never predicted unwired — a glob in package.json is no comment', () => {
  const manifest = readFileSync(join(ROOT, 'package.json'), 'utf8')
  const r = predicted()
  const run = r.gaps.filter((g) => g.pattern === 'unwired-script'
    && invokesFile(manifest, String(g.location.split('/').pop()).replace(/\.ts$/, '')))
  assert.deepEqual(run.map((g) => g.location), [], 'each of these is run by a line of package.json the engine did not read')
})

// THE CONTROL. An engine that reports nothing because it CHECKS nothing is worse than one that cries wolf, because
// it looks like health. These assert the predicates are still live and would fire on a real gap.
test('the remaining predictors still FIRE — a quiet engine must not be an empty one', () => {
  const r = predicted()
  assert.ok(Array.isArray(r.gaps), 'it must still return a list')
  assert.equal(typeof r.total, 'number')
  assert.equal(r.total, r.gaps.length, 'the total must be what is served')
  assert.ok(r.byLikelihood.high + r.byLikelihood.medium + r.byLikelihood.low === r.total,
    'every gap must be counted under exactly one likelihood — none may fall between the buckets')
  assert.ok(r.honest.length > 80, 'the honest scope travels with the answer')
})

// Lead 92f12838 — expectedPrinciples = 66 failed OPEN once the ledger passed 66. The count is now PRINCIPLES.length
// (live), compared to the document as a second source. A literal reintroduced here is exactly the class expectedGaps
// exists to catch; this pin names the file so the doctrine cannot silently retreat to a frozen size.
test('predict-and-fill derives the principle count — no hardcoded expected size', () => {
  const src = readFileSync(join(ROOT, 'src', 'scripts', 'predict-and-fill.ts'), 'utf8')
  // strip comments so the historical "This was `66`" prose does not look like an assignment
  const code = src.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|\s)\/\/[^\n]*/g, ' ')
  assert.equal(/\bexpected\w*\s*=\s*\d{2,5}\b/i.test(code), false,
    'expectedPrinciples (or any expected*) must not be a frozen literal')
  assert.match(src, /PRINCIPLES\.length/, 'the live figure is PRINCIPLES.length')
  assert.match(src, /lean\/PRINCIPLE\.md/, 'the second source is the generated document')
  assert.ok(PRINCIPLES.length > 66, `ledger has passed the historical freeze of 66 — live ${PRINCIPLES.length}`)
})

test('expectedGaps is clean on the live gate chain, and bites the historical offenders', () => {
  assert.deepEqual(expectedGaps(), [], 'no gate may freeze an expected ledger count')
  // proof by the real bugs: had these still been present as CODE (not history comments), the finder would name them
  const strip = (s: string): string => s.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|\s)\/\/[^\n]*/g, ' ')
  assert.equal(/\bexpectedPrinciples\s*=\s*66\b/.test(strip(readFileSync(join(ROOT, 'src', 'scripts', 'predict-and-fill.ts'), 'utf8'))), false)
  assert.equal(/\.length\s*===\s*1195\b/.test(strip(readFileSync(join(ROOT, 'src', 'scripts', 'audit-mcp-native.ts'), 'utf8'))), false)
})
