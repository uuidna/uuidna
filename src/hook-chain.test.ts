// hook-chain — the finder must be silent on the whole chain and fire on each missing piece; a finder shown only a
// clean tree gives the same output whether it found nothing or was unable to look.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from './scripts/api.js'
import { carried, chainEnv, chainPlan, chainShaArg, heldFor, hookChainGaps, hookChainGuardGaps, landExitOf, nextCommand, pendingSteps, prCreateArgs, pushedShas, readinessArg, type StepExit } from './hook-chain.js'
import { courtReceiptOf, courtReceiptPath, courtTreeOf } from './court-receipt.js'

const tree = (p: string): string | undefined => (existsSync(join(ROOT, p)) ? readFileSync(join(ROOT, p), 'utf8') : undefined)

const whole = (): Map<string, string> => new Map([
  ['package.json', JSON.stringify({ scripts: { prepare: 'node hooks/install.mjs' } })],
  ['hooks/install.mjs', "execFileSync('git', ['config', 'core.hooksPath', 'hooks'], { stdio: 'inherit' })"],
  ['hooks/pre-commit', 'node dist/scripts/chain.js deployed --index || exit 1\nif node dist/scripts/chain.js courted --index; then echo "pre-commit: fused — court"; exit 0; fi'],
  ['hooks/post-commit', 'git lfs post-commit "$@" || exit $?\nnode dist/scripts/chain.js start'],
  ['hooks/pre-push', 'printf x | node dist/scripts/chain.js admits || exit 1\nprintf x | node dist/scripts/chain.js deployed --pushed || exit 1\nif printf x | node dist/scripts/chain.js courted --pushed; then echo "pre-push: fused — court"; exit 0; fi'],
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

test('a post-commit that skips by a variable a hand can set is named: chain.js start skips land\'s own commits by the live lock', () => {
  const files = whole()
  files.set('hooks/post-commit', '[ -n "$UUIDNA_CHAIN" ] && exit 0\nnode dist/scripts/chain.js start')
  const gaps = hookChainGaps(files)
  assert.equal(gaps.length, 1)
  assert.match(gaps[0]!, /hooks\/post-commit.*UUIDNA_CHAIN.*a hand can set/)
})

test('a pre-push that lets a push by hand through is named', () => {
  const files = whole()
  files.set('hooks/pre-push', 'node dist/scripts/chain.js deployed --pushed')
  const gaps = hookChainGaps(files)
  assert.equal(gaps.length, 1)
  assert.match(gaps[0]!, /chain\.js admits/)
})

test('a deploy check placed after the fuse is named: the fuse would exit before it runs', () => {
  const files = whole()
  files.set('hooks/pre-push', 'node dist/scripts/chain.js admits || exit 1\nif node dist/scripts/chain.js courted --pushed; then echo "pre-push: fused — court"; exit 0; fi\nnode dist/scripts/chain.js deployed --pushed')
  files.set('hooks/pre-commit', 'if node dist/scripts/chain.js courted --index; then echo "pre-commit: fused — court"; exit 0; fi\nnode dist/scripts/chain.js deployed --index')
  assert.equal(hookChainGaps(files).length, 2)
})

test('a comment that names a check is not the check', () => {
  const files = whole()
  files.set('hooks/pre-push', '# node dist/scripts/chain.js admits || exit 1\nnode dist/scripts/chain.js deployed --pushed')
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

test('chainEnv strips the index and directory a hook was handed, keeps -c config, and sets no switch', () => {
  const env = chainEnv({
    PATH: '/bin', GIT_INDEX_FILE: '/repo/.git/next-index-1.lock', GIT_DIR: '/repo/.git', GIT_WORK_TREE: '/repo',
    GIT_PREFIX: 'src/', GIT_CONFIG_PARAMETERS: "'core.hookspath'='hooks'",
  })
  assert.equal(env.GIT_INDEX_FILE, undefined)
  assert.equal(env.GIT_DIR, undefined)
  assert.equal(env.GIT_WORK_TREE, undefined)
  assert.equal(env.GIT_PREFIX, undefined)
  assert.equal(env.GIT_CONFIG_PARAMETERS, "'core.hookspath'='hooks'")
  assert.equal(env.PATH, '/bin')
  assert.deepEqual(Object.keys(env).filter((k) => k.startsWith('UUIDNA_')), [], 'the chain is known by its lane and its record, not by a variable')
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

// ── NO SWITCH A HAND CAN SET (the PSG conductor's ruling, 2026-12-13, on the owner's "no boolean should be manually
// set"): the refs git hands the hook, the chain record and the live holder of a lock replace UUIDNA_CHAIN; the court's
// own receipt replaces the UUIDNA_OS_MCP fuse; the prove-all lane replaces UUIDNA_PROVE_ALL.

test('heldFor admits a process under a live holder of that purpose, and nothing else', () => {
  const land = { pid: 40, purpose: 'land' }
  assert.equal(heldFor(land, 'land', [77, 60, 40, 1]), true, 'the hook runs under land')
  assert.equal(heldFor(land, 'land', [40, 1]), true, 'land itself')
  assert.equal(heldFor(land, 'land', [77, 60, 1]), false, 'a push typed in another shell')
  assert.equal(heldFor(land, 'audit', [77, 40, 1]), false, 'held, but for another purpose')
  assert.equal(heldFor(null, 'land', [77, 40, 1]), false, 'no live holder: a reader returns null for a dead one')
})

test('chainShaArg reads the one commit a caller names with --chain, and nothing a shell could carry', () => {
  const sha = 'c'.repeat(40)
  assert.equal(chainShaArg(['--chain', sha]), sha)
  assert.equal(chainShaArg(['--no-wait', '--chain', sha]), sha)
  assert.equal(chainShaArg(['--chain', 'HEAD; rm -rf /']), '')
  assert.equal(chainShaArg(['--chain']), '')
  assert.equal(chainShaArg([]), '')
})

test('a court receipt fuses a hook only for the tree and the mode it judged', () => {
  const t = 'a'.repeat(40)
  const text = JSON.stringify({ tree: t, mode: 'publish', receipt: '0b593ef1-900e-4367-9f6e-1b85a6d68d93', at: '2026-12-13T00:00:00.000Z' })
  assert.equal(courtReceiptOf(text, t, 'publish')?.receipt, '0b593ef1-900e-4367-9f6e-1b85a6d68d93')
  assert.equal(courtReceiptOf(text, 'b'.repeat(40), 'publish'), null, 'another tree')
  assert.equal(courtReceiptOf(text, t, 'daily'), null, 'the publish court does not run the daily QA playbook')
  assert.equal(courtReceiptOf(JSON.stringify({ tree: t, mode: 'daily', receipt: '' }), t, 'daily'), null, 'a court with no receipt fuses nothing')
  assert.equal(courtReceiptOf('{', t, 'daily'), null)
  assert.match(courtReceiptPath('/r', t).replace(/\\/g, '/'), /\/r\/\.uuidna\/court\/a{40}\.json$/)
})

test('a court files its receipt only under a tree it judged: the working tree must be that tree', () => {
  // the court judges this directory (dist and the files it was built from), so its verdict is a tree's only when the
  // directory holds exactly that tree: found 2026-12-13, when a test's daily court filed a receipt for the index tree
  // over a directory with open edits
  const t = { index: 'a'.repeat(40), head: 'b'.repeat(40) }
  assert.equal(courtTreeOf('daily', { ...t, worktreeIsIndex: true, indexIsHead: false }), t.index, 'the staged tree, as pre-commit commits it')
  assert.equal(courtTreeOf('daily', { ...t, worktreeIsIndex: false, indexIsHead: true }), '', 'open edits were judged, not the staged tree')
  assert.equal(courtTreeOf('publish', { ...t, worktreeIsIndex: true, indexIsHead: true }), t.head, 'HEAD\'s tree, as a push sends it')
  assert.equal(courtTreeOf('publish', { ...t, worktreeIsIndex: true, indexIsHead: false }), '', 'staged work beside HEAD was judged')
  assert.equal(courtTreeOf('publish', { ...t, worktreeIsIndex: false, indexIsHead: true }), '', 'open edits beside HEAD were judged')
})

test('a hook that decides by a variable a hand can set is named, whatever the variable', () => {
  for (const [hook, line] of [
    ['hooks/pre-commit', 'if [ -n "$UUIDNA_OS_MCP" ]; then exit 0; fi'],
    ['hooks/pre-push', '[ -n "${UUIDNA_PROVE_ALL}" ] && exit 0'],
  ] as const) {
    const files = whole()
    files.set(hook, files.get(hook)! + '\n' + line)
    const gaps = hookChainGaps(files)
    assert.equal(gaps.length, 1, hook)
    assert.match(gaps[0]!, new RegExp(`${hook}.*a hand can set`))
  }
})

test('the committed hooks, chain, land, court and lean chain read no switch a hand can set', () => {
  const switches = /\$\{?UUIDNA_(?:CHAIN|OS_MCP|PROVE_ALL)\b|process\.env(?:\.|\[['"])UUIDNA_(?:CHAIN|OS_MCP|PROVE_ALL)|process\.env\[(?:CHAIN_ENV|PROVE_ALL)\]|export UUIDNA_OS_MCP/
  const files = ['hooks/pre-commit', 'hooks/post-commit', 'hooks/pre-push', 'src/scripts/chain.ts', 'src/scripts/land.ts',
    'src/quantum/os/court/index.ts', 'src/quantum/os/browser/court/index.ts', 'src/scripts/prove-all.ts', 'src/scripts/lean-all.ts',
    'src/scripts/lean-axioms.ts', 'src/scripts/lean-gen.ts', 'src/scripts/lean-installs.ts', 'src/scripts/lean-models.ts', 'src/scripts/green.ts']
  const read = files.flatMap((f) => (tree(f) ?? '').split('\n').map((l, i) => ({ at: `${f}:${i + 1}`, l })))
    .filter(({ l }) => !/^\s*(#|\/\/|\*|\/\*)/.test(l) && switches.test(l))
  assert.deepEqual(read.map((r) => r.at), [])
})
