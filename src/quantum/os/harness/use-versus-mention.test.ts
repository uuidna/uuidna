// use-versus-mention — the law four separate checks broke in one session (2026-08-19), in two opposite
// directions. A finder that greps source reads alike a line that DOES a thing and a line that TALKS ABOUT it.
// The general rule, stated in api.ts and locked here: EVIDENCE MUST COME FROM SOMEWHERE ELSE — a file is never
// its own witness, and a check is never satisfied by the sentence describing it.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { selfExcluded, invokesFile, invocationIndexOf, invokedIn } from '../../../scripts/api.js'
import { dormantGaps } from '../../../scripts/one-receipt.js'

test('a file is never its own witness — selfExcluded drops only the candidate', () => {
  const sources = new Map([
    ['a.ts', 'node dist/scripts/a.js   // a says it runs itself'],
    ['b.ts', 'nothing to see'],
  ])
  const corpus = selfExcluded('a.ts', sources)
  assert.ok(!corpus.includes('a says it runs itself'), 'the candidate must be excluded from its own evidence')
  assert.ok(corpus.includes('nothing to see'), 'every OTHER source must remain')
})

// ── the FALSE NEGATIVE direction: a script exempting itself by documenting its own compiled name. This is exactly
// how await-live.ts escaped the dormancy check — its usage comment named the built file, and that read as proof
// something ran it. Any dormant script could have hidden the same way.
test('self-reference alone is not an invocation', () => {
  const onlySelf = new Map([['lonely.ts', '// usage: node dist/scripts/lonely.js <arg>']])
  assert.equal(invokesFile(selfExcluded('lonely.ts', onlySelf), 'lonely'), false,
    'a script that only documents its own usage is still dormant')
  const withCaller = new Map([
    ['lonely.ts', '// usage: node dist/scripts/lonely.js <arg>'],
    ['caller.ts', "execSync('node ' + join(HERE, 'lonely.js'))"],
  ])
  assert.equal(invokesFile(selfExcluded('lonely.ts', withCaller), 'lonely'), true,
    'a SIBLING naming it with a runner is a real invocation')
})

// ── the FALSE POSITIVE direction: prose read as an invocation. Widening the match to bare filenames counted a
// path inside a data list, a comment naming a generator, and a call that READS a script's source as if each ran it.
test('a mention without a runner is not an invocation', () => {
  for (const prose of [
    "  'src/economics/auto-harmonise.ts',                  // a path inside a data list",
    '// the file docs/prose-evidence.md is written by gen-prose-evidence.ts',
    "      dimensions: h16(rd('src/scripts/quantum-dimension-scan.ts')),   // READS the source",
  ]) assert.equal(invokesFile(prose, prose.includes('harmonise') ? 'auto-harmonise' : prose.includes('prose-evidence') ? 'gen-prose-evidence' : 'quantum-dimension-scan'), false,
    `prose must not count as an invocation: ${prose.trim().slice(0, 48)}`)
})

test('a constructed path still counts — the runner need not touch the filename', () => {
  // guard.ts spawns audit-packages this way; requiring `node <path>` adjacent missed it entirely
  assert.equal(invokesFile("execSync('node ' + JSON.stringify(join(HERE, 'audit-packages.js')))", 'audit-packages'), true)
})

test('both extensions are invocations — node runs TypeScript directly', () => {
  assert.equal(invokesFile('node src/scripts/await-live.ts https://example.test x', 'await-live'), true)
  assert.equal(invokesFile('node dist/scripts/await-live.js https://example.test x', 'await-live'), true)
})

test('one law, read once: the index answers as invokesFile does over every source but the asker’s own', () => {
  // measured 2026-12-08: the predictor re-joined and re-split a 15 MB, 265k-line corpus once for each of 486 scripts, and
  // that was 138 s of a 218 s site bake. The index reads each source once; the three rules are invokesFile's, unchanged.
  const sources = new Map([
    ['hooks/pre-commit', 'node dist/scripts/chain.js --pre-commit'],
    ['src/scripts/generate.ts', "const EMITTERS = [\n  { file:\n    'gen-feed.js' },\n]"],
    ['.github/workflows/ci.yml', `run: npm run -s mcp -- uuidna_ci '{"step":"ci-thin","args":[]}'`],
    ['src/scripts/self.ts', 'node dist/scripts/self.js   # a script naming itself'],
    ['docs/prose.md', 'the chain.js file is described here, and gen-mute.js too, but nothing runs them'],
  ])
  const joinedBut = (self: string): string => [...sources].filter(([p]) => p !== self).map(([, t]) => t + '\n').join('')
  const index = invocationIndexOf(sources)
  for (const base of ['chain', 'gen-feed', 'ci-thin', 'self', 'gen-mute', 'absent'])
    for (const self of ['', 'src/scripts/self.ts', 'hooks/pre-commit', 'src/scripts/generate.ts', '.github/workflows/ci.yml'])
      assert.equal(invokedIn(index, base, self), invokesFile(joinedBut(self), base), `${base} asked by ${self || 'nobody'}`)
  assert.equal(invokedIn(index, 'self', 'src/scripts/self.ts'), false, 'a file is never its own witness')
  assert.equal(invokedIn(index, 'gen-feed'), true, 'a manifest entry across lines is still an entry')
})

// ── a third runner (2026-12-08): the stall watch (scripts/heat-watch.ts) starts heat-watch-worker.js on a thread of
// its own, because the run's thread is the one that may be stuck. Nothing imports that file and nothing spawns it, so
// the law read a file that runs in every test run as dormant.
test('a worker thread is an invocation — the file runs on its own thread as node runs one in its own process', () => {
  assert.equal(invokesFile("const worker = new Worker(new URL('./stall-worker.js', import.meta.url), { workerData })", 'stall-worker'), true)
  assert.equal(invokesFile('the worker of the watch lives in stall-worker.js', 'stall-worker'), false,
    'the word alone is a mention: the runner is the constructor')
})

test('one law, read once: the index answers as invokesFile does over every source but the asker’s own', () => {
  // measured 2026-12-08: the predictor re-joined and re-split a 15 MB, 265k-line corpus once for each of 486 scripts, and
  // that was 138 s of a 218 s site bake. The index reads each source once; the three rules are invokesFile's, unchanged.
  const sources = new Map([
    ['hooks/pre-commit', 'node dist/scripts/chain.js --pre-commit'],
    ['src/scripts/generate.ts', "const EMITTERS = [\n  { file:\n    'gen-feed.js' },\n]"],
    ['.github/workflows/ci.yml', `run: npm run -s mcp -- uuidna_ci '{"step":"ci-thin","args":[]}'`],
    ['src/scripts/self.ts', 'node dist/scripts/self.js   # a script naming itself'],
    ['docs/prose.md', 'the chain.js file is described here, and gen-mute.js too, but nothing runs them'],
  ])
  const joinedBut = (self: string): string => [...sources].filter(([p]) => p !== self).map(([, t]) => t + '\n').join('')
  const index = invocationIndexOf(sources)
  for (const base of ['chain', 'gen-feed', 'ci-thin', 'self', 'gen-mute', 'absent'])
    for (const self of ['', 'src/scripts/self.ts', 'hooks/pre-commit', 'src/scripts/generate.ts', '.github/workflows/ci.yml'])
      assert.equal(invokedIn(index, base, self), invokesFile(joinedBut(self), base), `${base} asked by ${self || 'nobody'}`)
  assert.equal(invokedIn(index, 'self', 'src/scripts/self.ts'), false, 'a file is never its own witness')
  assert.equal(invokedIn(index, 'gen-feed'), true, 'a manifest entry across lines is still an entry')
})

test('the live tree obeys the law — no script is dormant, and none is exempt by self-reference', () => {
  assert.deepEqual(dormantGaps(), [], 'a gap here means a script is unrun, or the backlog names one that is')
})
