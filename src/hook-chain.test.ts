// hook-chain — the finder must be silent on the whole chain and fire on each missing piece; a finder shown only a
// clean tree gives the same output whether it found nothing or was unable to look.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from './scripts/api.js'
import { CHAIN_ENV, carried, chainEnv, chainPlan, hookChainGaps, hookChainGuardGaps, landExitOf, nextCommand, pendingSteps, prCreateArgs, pushedShas, readinessArg, type StepExit } from './hook-chain.js'

const tree = (p: string): string | undefined => (existsSync(join(ROOT, p)) ? readFileSync(join(ROOT, p), 'utf8') : undefined)

const whole = (): Map<string, string> => new Map([
  ['package.json', JSON.stringify({ scripts: { prepare: 'node hooks/install.mjs' } })],
  ['hooks/install.mjs', "execFileSync('git', ['config', 'core.hooksPath', 'hooks'], { stdio: 'inherit' })"],
  ['hooks/pre-commit', 'node dist/scripts/chain.js deployed --index || exit 1\nif [ -n "$UUIDNA_OS_MCP" ]; then echo "pre-commit: fused — court"; exit 0; fi'],
  ['hooks/post-commit', 'git lfs post-commit "$@" || exit $?\n[ -n "$UUIDNA_CHAIN" ] && exit 0\nnode dist/scripts/chain.js start'],
  ['hooks/pre-push', 'if [ -z "$UUIDNA_CHAIN" ]; then exit 1; fi\nprintf x | node dist/scripts/chain.js deployed --pushed || exit 1\nif [ -n "$UUIDNA_OS_MCP" ]; then echo "pre-push: fused — court"; exit 0; fi'],
  ['src/quantum/os/exec/index.ts', "    'gate-all': 'node dist/scripts/gate-all.js',\n    push: 'node dist/scripts/chain.js start',"],
])

test('the committed chain is whole: hookChainGuardGaps reads the tree and names nothing', () => {
  assert.deepEqual(hookChainGuardGaps(tree), [])
})

test('CONTROL — the guard finder fires through its reader: the real tree with pre-push gutted is one gap, named with its fix', () => {
  const gutted = (p: string): string | undefined => (p === 'hooks/pre-push' ? 'node dist/scripts/chain.js deployed --pushed\n' : tree(p))
  const gaps = hookChainGuardGaps(gutted)
  assert.equal(gaps.length, 1)
  assert.match(gaps[0]!.what, /hooks\/pre-push/)
  assert.match(gaps[0]!.fix, /issue #22/)
  assert.equal(hookChainGuardGaps(() => undefined).length, 7, 'a tree with none of the files names all seven pieces')
})

test('a whole chain reads clean', () => {
  assert.deepEqual(hookChainGaps(whole()), [])
})

test('an empty tree names all seven pieces', () => {
  assert.equal(hookChainGaps(new Map()).length, 7)
})

test('a push applet that pushes by hand is named: `next --push` would go around the chain', () => {
  const files = whole()
  const byHand = ['git', 'push', 'origin', '"$(git rev-parse --abbrev-ref HEAD)"'].join(' ')
  files.set('src/quantum/os/exec/index.ts', `    push: \`${byHand}\`,`)
  const gaps = hookChainGaps(files)
  assert.equal(gaps.length, 1)
  assert.match(gaps[0]!, /applet/)
})

test('a script that pushed by hand before the chain and pushes again is named: reconcile, sentry, one-receipt, state', () => {
  const byHand = ['git', 'push', 'origin', 'HEAD'].join(' ')
  for (const f of ['src/scripts/reconcile.ts', 'src/scripts/sentry.ts', 'src/scripts/one-receipt.ts', 'src/scripts/state.ts']) {
    const files = whole()
    files.set(f, `const a = 1\nrun('${byHand}')\n`)
    const gaps = hookChainGaps(files)
    assert.equal(gaps.length, 1, f)
    assert.ok(gaps[0]!.includes(f), `${f} must be named: ${gaps[0]}`)
    files.set(f, `// it used to run('${byHand}')\n * and the doc said ${byHand}\nrun('node dist/scripts/chain.js start')\n`)
    assert.deepEqual(hookChainGaps(files), [], `${f}: a comment naming the old push is not a push`)
  }
})

test('a push applet that names the chain only in a comment is named', () => {
  const files = whole()
  files.set('src/quantum/os/exec/index.ts', "    // push: 'node dist/scripts/chain.js start',\n    push: 'true',")
  assert.equal(hookChainGaps(files).length, 1)
})

test('a missing prepare script is named: the chain would never be installed', () => {
  const files = whole()
  files.set('package.json', JSON.stringify({ scripts: {} }))
  const gaps = hookChainGaps(files)
  assert.equal(gaps.length, 1)
  assert.match(gaps[0]!, /prepare/)
})

test('an installer that does not point git at hooks/ is named', () => {
  const files = whole()
  files.set('hooks/install.mjs', "execFileSync('git', ['config', 'core.hooksPath', '.husky'])")
  assert.equal(hookChainGaps(files).length, 1)
})

test('a post-commit that starts the chain without skipping inside it is named: the chain would restart on its own commits', () => {
  const files = whole()
  files.set('hooks/post-commit', 'node dist/scripts/chain.js start')
  assert.equal(hookChainGaps(files).length, 1)
})

test('a pre-push that lets a push by hand through is named', () => {
  const files = whole()
  files.set('hooks/pre-push', 'node dist/scripts/chain.js deployed --pushed')
  const gaps = hookChainGaps(files)
  assert.equal(gaps.length, 1)
  assert.match(gaps[0]!, new RegExp(CHAIN_ENV))
})

test('a deploy check placed after the fuse is named: the fuse would exit before it runs', () => {
  const files = whole()
  files.set('hooks/pre-push', 'if [ -z "$UUIDNA_CHAIN" ]; then exit 1; fi\nif [ -n "$UUIDNA_OS_MCP" ]; then echo "pre-push: fused — court"; exit 0; fi\nnode dist/scripts/chain.js deployed --pushed')
  files.set('hooks/pre-commit', 'if [ -n "$UUIDNA_OS_MCP" ]; then echo "pre-commit: fused — court"; exit 0; fi\nnode dist/scripts/chain.js deployed --index')
  assert.equal(hookChainGaps(files).length, 2)
})

test('a comment that names a check is not the check', () => {
  const files = whole()
  files.set('hooks/pre-push', '# if [ -z "$UUIDNA_CHAIN" ]; then exit 1; fi\nnode dist/scripts/chain.js deployed --pushed')
  assert.equal(hookChainGaps(files).length, 1)
})

test('chainPlan proves the deploy before anything leaves the machine, on main and on a branch', () => {
  assert.deepEqual(chainPlan('main'), ['deploy-local', 'land', 'ship'])
  assert.deepEqual(chainPlan('hook-chain'), ['deploy-local', 'land', 'open-pr'])
})

test('chainPlan names no step for a detached HEAD: there is no branch to push', () => {
  assert.deepEqual(chainPlan('HEAD'), [])
  assert.deepEqual(chainPlan(''), [])
})

test('chainEnv strips the index and directory a hook was handed, keeps -c config, and marks the chain', () => {
  const env = chainEnv({
    PATH: '/bin', GIT_INDEX_FILE: '/repo/.git/next-index-1.lock', GIT_DIR: '/repo/.git', GIT_WORK_TREE: '/repo',
    GIT_PREFIX: 'src/', GIT_CONFIG_PARAMETERS: "'core.hookspath'='hooks'",
  }, 'abc123')
  assert.equal(env.GIT_INDEX_FILE, undefined)
  assert.equal(env.GIT_DIR, undefined)
  assert.equal(env.GIT_WORK_TREE, undefined)
  assert.equal(env.GIT_PREFIX, undefined)
  assert.equal(env.GIT_CONFIG_PARAMETERS, "'core.hookspath'='hooks'")
  assert.equal(env.PATH, '/bin')
  assert.equal(env[CHAIN_ENV], 'abc123')
})

test('pushedShas reads the commits a push sends and skips a deleted ref', () => {
  const zero = '0'.repeat(40)
  const a = 'a'.repeat(40)
  const b = 'b'.repeat(40)
  const stdin = `refs/heads/x ${a} refs/heads/x ${zero}\nrefs/heads/gone ${zero} refs/heads/gone ${b}\n\n`
  assert.deepEqual(pushedShas(stdin), [a])
})

// ── EVERY EXIT PASSES ITS METADATA TO THE NEXT COMMAND ─────────────────────────────────────────────────────────────
const SHA = 'c'.repeat(40)
const TREE = 'd'.repeat(40)
const PUSHED = 'e'.repeat(40)
const at = '2026-12-08T00:00:00.000Z'
const deployOk: StepExit = { step: 'deploy-local', ok: true, at, tree: TREE, receipt: `.uuidna/deploy/${TREE}.json`, door: 'http://127.0.0.1:8787' }
const landOk: StepExit = { step: 'land', ok: true, at, tree: TREE, pushed: PUSHED }
const landRed: StepExit = { step: 'land', ok: false, at, why: 'land stopped at mint' }

test('pendingSteps resumes at the first step whose last exit is not green', () => {
  const plan = chainPlan('hook-chain')
  assert.deepEqual(pendingSteps(plan, []), plan)
  assert.deepEqual(pendingSteps(plan, [deployOk, landRed]), ['land', 'open-pr'])
  assert.deepEqual(pendingSteps(plan, [deployOk, landRed, landOk]), ['open-pr'])
  assert.deepEqual(pendingSteps(plan, [deployOk, landOk, { step: 'open-pr', ok: true, at, pr: 'https://x/pull/1' }]), [])
})

test('carried hands the next step what the green exits before it established, the latest winning', () => {
  const c = carried([deployOk, landRed, landOk])
  assert.equal(c.receipt, `.uuidna/deploy/${TREE}.json`)
  assert.equal(c.door, 'http://127.0.0.1:8787')
  assert.equal(c.pushed, PUSHED)
  assert.equal(carried([deployOk, landRed]).pushed, undefined, 'a red exit hands nothing on')
})

test('nextCommand names the exact next command at every exit', () => {
  const plan = chainPlan('hook-chain')
  assert.equal(nextCommand({ sha: SHA, branch: 'hook-chain', plan, exits: [deployOk, landRed] }), `node dist/scripts/chain.js resume ${SHA}`)
  assert.equal(nextCommand({ sha: SHA, branch: 'hook-chain', plan, exits: [deployOk, landOk, { step: 'open-pr', ok: true, at, pr: 'https://x/pull/1' }] }), 'gh pr view https://x/pull/1')
  assert.equal(nextCommand({ sha: SHA, branch: 'main', plan: chainPlan('main'), exits: [deployOk, landOk, { step: 'ship', ok: true, at }] }), 'npm run state')
  assert.match(nextCommand({ sha: SHA, branch: 'HEAD', plan: [], exits: [] }), /^git switch -c /)
})

// THE PULL REQUEST IS TITLED BY THE CHAIN'S OWN COMMIT (2026-12-13). gh's --fill-first takes the oldest commit the branch
// holds and main does not, and a squash merge leaves a long-lived branch's commits outside main's history: after #30
// was squashed, hook-chain's next pull request would have opened as "Keep the ci-audit-fixes worktree's work on its
// branch" (d960536c, 2026-12-09), sixteen commits deep in work main already has.
test('the chain opens its pull request titled by the commit that started it, never by the branch\'s oldest commit', () => {
  const message = 'Pull requests open against main\n\nThe base is read from git.\nNo Lean meaning: no theorem decides it.\n'
  assert.deepEqual(prCreateArgs('hook-chain', 'main', message),
    ['pr', 'create', '--base', 'main', '--head', 'hook-chain', '--title', 'Pull requests open against main', '--body', 'The base is read from git.\nNo Lean meaning: no theorem decides it.'])
  assert.deepEqual(prCreateArgs('hook-chain', 'main', 'One line only\n'),
    ['pr', 'create', '--base', 'main', '--head', 'hook-chain', '--title', 'One line only', '--body', ''], 'a subject alone opens with an empty body, never a filled one')
  // CONTROL: the arguments carry the message they are given, and nothing gh would fill from the branch
  assert.notDeepEqual(prCreateArgs('hook-chain', 'main', 'Another subject\n'), prCreateArgs('hook-chain', 'main', message))
  assert.ok(!prCreateArgs('hook-chain', 'main', message).some((a) => a.startsWith('--fill')), 'nothing is filled from the branch')
  // a stacked branch opens against the base it was cut from (src/pr-base.ts reads it), titled the same way
  assert.deepEqual(prCreateArgs('seal-check-objects', 'hook-chain', 'One line only\n'),
    ['pr', 'create', '--base', 'hook-chain', '--head', 'seal-check-objects', '--title', 'One line only', '--body', ''])
})

test('landExitOf reads the record land leaves at every exit (exit-record kind land), and nothing else', () => {
  const rec = (o: Record<string, unknown>): string => JSON.stringify({ kind: 'land', ...o })
  assert.deepEqual(landExitOf(rec({ ok: true, code: 0, stage: 'landed', branch: 'hook-chain', pushed: PUSHED, tree: TREE })),
    { ok: true, stage: 'landed', branch: 'hook-chain', pushed: PUSHED, tree: TREE })
  assert.deepEqual(landExitOf(rec({ ok: false, code: 1, stage: 'mint', branch: 'main' })), { ok: false, stage: 'mint', branch: 'main' })
  assert.equal(landExitOf(rec({ ok: true, code: 0, stage: 'landed', branch: 'x', pushed: 'HEAD', tree: TREE })), null, 'a pushed value that is not a commit id is no record')
  assert.equal(landExitOf(rec({ ok: true, code: 0, stage: 'landed', branch: 'x', pushed: PUSHED })), null, 'a green land that names no tree is no record')
  assert.equal(landExitOf(rec({ ok: true, code: 1, stage: 'landed', branch: 'x', pushed: PUSHED, tree: TREE })), null, 'a green verdict over a red exit code is no record')
  assert.equal(landExitOf(JSON.stringify({ kind: 'state', ok: true, code: 0, stage: 'landed', branch: 'x', pushed: PUSHED, tree: TREE })), null, 'another script\'s record is not land\'s')
  assert.equal(landExitOf('not json'), null)
  assert.equal(landExitOf(''), null)
})

test('readinessArg hands the chain next\'s readiness receipt and nothing else a shell could read', () => {
  assert.equal(readinessArg(['--readiness=fee0a146-caf8-8f70-9e36-d54123c86143']), ' --readiness=fee0a146-caf8-8f70-9e36-d54123c86143')
  assert.equal(readinessArg(['x', '--readiness=$(rm -rf ~)', '--readiness=abc;ls']), '', 'a value with shell syntax is not a receipt')
  assert.equal(readinessArg(['--force', 'main']), '')
  assert.equal(readinessArg([]), '')
})
