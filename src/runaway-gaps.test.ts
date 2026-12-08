import { test } from 'node:test'
import assert from 'node:assert/strict'
import { runawayGapsOf, runawayGaps } from './scripts/one-receipt.js'

const source = (name: string, ...lines: string[]): { name: string; text: string } => ({ name, text: lines.join('\n') })
const REPORTER = '--test-reporter=./dist/scripts/test-receipt.js'

test('a runner that holds every file in one process without the receipt reporter is a gap: nothing could stop its stall', () => {
  const gaps = runawayGapsOf([source('package.json', '{', `    "test": "node --test --test-isolation=none 'dist/**/*.test.js'",`, '}')])
  assert.equal(gaps.length, 1)
  assert.match(gaps[0]!.what, /package\.json:2/)
  assert.match(gaps[0]!.what, /one process/)
  assert.match(gaps[0]!.fix, /test-receipt\.js/)
})

test('the same runner carrying the reporter passes, in a script and in a flags list', () => {
  assert.deepEqual(runawayGapsOf([
    source('package.json', `    "test": "node --test --test-isolation=none ${REPORTER} 'dist/**/*.test.js'",`),
    source('src/scripts/test-plan.ts', `const FLAGS = ['--max-old-space-size=8192', '--test', '--test-isolation=none', '${REPORTER}']`),
    source('.github/workflows/ci.yml', `        run: node --test --test-isolation=none ${REPORTER} dist/a.test.js`),
  ]), [])
})

test('a runner that gives each file its own process is not this finding: one stuck file does not hold the others', () => {
  assert.deepEqual(runawayGapsOf([source('package.json', '    "test:docs": "node --test docs/.vitepress/theme/*.test.ts",')]), [])
})

test('a comment that names the flag starts no runner', () => {
  assert.deepEqual(runawayGapsOf([
    source('src/scripts/a.ts', '// the tests run in this process (--test-isolation=none), so its maxRSS is the peak', ' * with --test-isolation=none one file stalls all', '  /* --test-isolation=none */'),
    source('.github/workflows/ci.yml', '      # node --test --test-isolation=none dist/a.test.js'),
  ]), [])
})

test('every runner is named, each by its own line', () => {
  const gaps = runawayGapsOf([
    source('src/scripts/a.ts', 'const a = 1', `const FLAGS = ['--test', '--test-isolation=none']`),
    source('.github/workflows/ci.yml', 'jobs:', '  x:', '        run: node --test --test-isolation=none dist/a.test.js'),
  ])
  assert.deepEqual(gaps.map((g) => /^\S+/.exec(g.what)![0]), ['src/scripts/a.ts:2', '.github/workflows/ci.yml:3'])
})

test('this tree starts no single-process runner without the watch', () => {
  assert.deepEqual(runawayGaps(), [])
})
