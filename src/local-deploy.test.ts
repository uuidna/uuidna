// local-deploy · the pure functions of `deploy-run --local` (uuidna/uuidna#22).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from './boundary.js'
import { deployTreeOf, localExitOf, localReceiptOf, localWranglerConfigOf, newestSealedKeyOf, readyPortOf, siteOutOf } from './local-deploy.js'

const TREE = 'a'.repeat(40)

test('the local config is the repository config with no [build] step and absolute main and assets', () => {
  const toml = readFileSync(join(ROOT, 'wrangler.toml'), 'utf8')
  const local = localWranglerConfigOf(toml, { main: '/x/tree/worker.js', assets: '/x/site' })
  assert.doesNotMatch(local, /^\s*\[build\]/m, 'the [build] step verifies an SSG this deploy does not serve')
  assert.doesNotMatch(local, /ship-build/, 'nothing of the [build] table is left behind')
  assert.match(local, /^main = "\/x\/tree\/worker\.js"$/m)
  assert.match(local, /^\[assets\]\ndirectory = "\/x\/site"$/m)
  // every other table and key is the repository's own, byte for byte
  for (const kept of ['[[kv_namespaces]]', 'binding = "SCHOOL"', '[[services]]', 'service = "qpu"', '[[send_email]]',
    'binding = "ASSETS"', 'run_worker_first = true', 'html_handling = "auto-trailing-slash"', 'not_found_handling = "404-page"',
    'compatibility_date = "2026-08-01"', 'name = "uuidna"']) assert.ok(local.includes(kept), `kept: ${kept}`)
})

test('a [build] table is dropped up to the next table, wherever it sits, and paths are written as TOML strings', () => {
  const toml = 'name = "w"\nmain = "worker.js"\n\n[build]\ncommand = "make"\ncwd = "x"\n\n[assets]\ndirectory = "./dist"\nbinding = "ASSETS"\n'
  assert.equal(localWranglerConfigOf(toml, { main: '/a b/w.js', assets: '/s"q' }),
    'name = "w"\nmain = "/a b/w.js"\n\n[assets]\ndirectory = "/s\\"q"\nbinding = "ASSETS"\n')
})

test('a config with no main or no [assets] directory is refused by name, never served half', () => {
  assert.throws(() => localWranglerConfigOf('name = "w"\n[assets]\ndirectory = "./d"\n', { main: '/m', assets: '/s' }), /main/)
  assert.throws(() => localWranglerConfigOf('main = "w.js"\n[assets]\nbinding = "A"\n', { main: '/m', assets: '/s' }), /\[assets\] directory/)
})

test('--out names the site directory; with no flag the outDir stays; a flag with no directory is refused', () => {
  assert.equal(siteOutOf(['node', 'copy.js', '--out', '/tmp/site'], '/root/dist'), '/tmp/site')
  assert.equal(siteOutOf(['node', 'copy.js'], '/root/dist'), '/root/dist')
  assert.throws(() => siteOutOf(['node', 'copy.js', '--out'], '/root/dist'), /--out/)
  assert.throws(() => siteOutOf(['node', 'copy.js', '--out', '--local'], '/root/dist'), /--out/)
})

test('--tree names the tree to deploy; with no flag the index is deployed; anything not a tree id is refused', () => {
  assert.equal(deployTreeOf(['node', 'deploy-run.js', '--local', '--tree', TREE]), TREE)
  assert.equal(deployTreeOf(['node', 'deploy-run.js', '--local']), null)
  assert.throws(() => deployTreeOf(['node', 'deploy-run.js', '--local', '--tree', 'HEAD']), /tree id/)
  assert.throws(() => deployTreeOf(['node', 'deploy-run.js', '--local', '--tree']), /tree id/)
})

test('the ready line gives the port the local edge listens on, colours or not; any other line gives none', () => {
  assert.equal(readyPortOf('[wrangler:info] Ready on http://127.0.0.1:8787'), 8787)
  assert.equal(readyPortOf('\u001b[32m[wrangler:info]\u001b[39m Ready on \u001b[1mhttp://127.0.0.1:61234\u001b[22m'), 61234)
  assert.equal(readyPortOf('⎔ Starting local server...'), null)
  assert.equal(readyPortOf('Ready on'), null)
})

test('the newest sealed key is the tail of the accepted record that the ledger seals', () => {
  const byKey = new Map([['k1', { key: 'k1', address: 'A1', name: 'one' }], ['k3', { key: 'k3', address: 'A3' }]])
  assert.deepEqual(newestSealedKeyOf([{ key: 'k1' }, { key: 'k3' }, { key: 'k4' }], byKey), { key: 'k3', address: 'A3', name: '' })
  assert.deepEqual(newestSealedKeyOf([{ key: 'k3' }, { key: 'k1' }], byKey), { key: 'k1', address: 'A1', name: 'one' })
  assert.equal(newestSealedKeyOf([{ key: 'k4' }], byKey), null)
  assert.equal(newestSealedKeyOf([], byKey), null)
})

test('every exit hands the next command what it reads: green the receipt and the commit, red the failure and the rerun', () => {
  const receipt = `/r/.uuidna/deploy/${TREE}.json`
  const green = localExitOf({ tree: TREE, named: false, receipt, failed: null })
  assert.equal(green.green, true)
  assert.equal(green.tree, TREE)
  assert.equal(green.receipt, receipt)
  assert.match(green.next, /^git commit -m .+ -- /, 'the index is committed by pathspec')
  assert.ok(green.next.includes(receipt), 'and the commit is told which receipt its pre-commit reads')
  const pushed = localExitOf({ tree: TREE, named: true, receipt, failed: null })
  assert.ok(pushed.next.includes('hook chain') && pushed.next.includes(receipt), 'a named tree is the hook chain’s, read by the step that named it')
  assert.doesNotMatch(pushed.next, /^git push/, 'never a push by hand')
  const red = localExitOf({ tree: TREE, named: false, receipt: null, failed: 'serve the lean assets failed' })
  assert.deepEqual([red.green, red.receipt], [false, null])
  assert.match(red.next, /^npm run ship:local/)
  assert.ok(red.next.includes('serve the lean assets failed'), 'the rerun carries the failure it must clear')
  const early = localExitOf({ tree: null, named: false, receipt: null, failed: 'git write-tree named no tree' })
  assert.equal(early.tree, null, 'a run that never knew its tree says so')
  assert.throws(() => localExitOf({ tree: TREE, named: false, receipt: null, failed: null }), /neither/)
})

test('a receipt is made only when the local edge answers the key with the address the ledger seals', () => {
  const at = 'http://127.0.0.1:8787/mcp'
  assert.deepEqual(localReceiptOf({ tree: TREE, key: 'k', ledger: 'A', edge: 'A', door: 'uuidna_theorem', at }),
    { tree: TREE, green: true, key: 'k', address: 'A', door: 'uuidna_theorem', at })
  assert.equal(localReceiptOf({ tree: TREE, key: 'k', ledger: 'A', edge: 'B', door: 'uuidna_theorem', at }), null, 'another address is red')
  assert.equal(localReceiptOf({ tree: TREE, key: 'k', ledger: 'A', edge: '', door: 'uuidna_theorem', at }), null, 'no answer is red')
  assert.equal(localReceiptOf({ tree: TREE, key: 'k', ledger: '', edge: '', door: 'uuidna_theorem', at }), null, 'two empties prove nothing')
  assert.equal(localReceiptOf({ tree: 'HEAD', key: 'k', ledger: 'A', edge: 'A', door: 'uuidna_theorem', at }), null, 'only a tree id is receipted')
})
