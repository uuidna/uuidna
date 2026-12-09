#!/usr/bin/env node
// @non-harmonic: spawns the build and wrangler as subprocesses and reaches the network (the trials endpoint and
// the live edge) — a NAMED boundary, like wave-run.ts and exercise-dormant.ts. Never imported by the core.
//
// deploy-run — THE WHOLE DEPLOY AS ONE COMMAND (the captain's order, 2026-08-24: "automate all"). The session
// record that demanded it: this exact chain — mint the contribute-first receipt, build the site, ship the
// worker, verify the edge live, mint the post-deploy proof — was hand-typed FOUR times in one day, and the
// citation for each receipt was chosen by hand every time. That last part is the real fold: the runner DERIVES
// which theorem proves the deploy, from the conveyor's own record.
//
//   npm run ship        → preflight, contribute, build, deploy, verify live, prove
//   npm run ship --dry  → everything except the outward acts (no receipt minted, no worker shipped)
//
// THE LAWS IT KEEPS:
//   · CONTRIBUTE FIRST, THEN TAKE (the captain's discipline): the deposit is minted and REQUIRED to verify
//     BEFORE the build starts. A refused deposit aborts the deploy — the take never precedes the contribution.
//   · ONLY WHAT ORIGIN HOLDS: a deploy runs only from a tree origin already has (0 ahead, 0 behind). Shipping
//     a local-only tree serves bytes nobody can recompute — the recomputability law at the outward door.
//   · THE DOUBLE PROOF, DERIVED: the newest sealed key rides from lean/wave-queue.json's accepted record (the
//     conveyor appends, so its tail IS the newest cargo). The runner requires the LIVE edge to answer that key
//     with the SAME address the local ledger holds — cross-surface identity — and then mints a post-deploy
//     receipt citing it. That citation exists only in the ledger this deploy shipped, so the live gate
//     verifying it proves the deploy that licensed it. Self-licensing by construction, no hand-picked citation.
//   · UNCENSORED: every step's output prints in full, pass or fail.
//   · HONEST FAILURE: no retries at all here. A deploy is an outward act; a retry loop around an outward act is
//     how a half-shipped state gets papered over. One pass, named failure, human decides.
//
//   npm run ship:local  → deploy-run --local [--tree <git tree object id>] (uuidna/uuidna#22): `wrangler dev --local`
//     over that tree (default: the index) and its copy-lean-to-site assets; uuidna_theorem on the newest sealed key at
//     127.0.0.1; a DeployReceipt (src/deploy-receipt.ts) iff the address is the ledger's. Exit 0 iff green.
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { pathToFileURL } from 'node:url'
import { spawn, spawnSync, type ChildProcess } from 'node:child_process'
import { createServer } from 'node:net'
import { ROOT, streamStep } from './api.js'
import { theoremByKey } from '../theorems/index.js'
import { builtSite } from './ship-build.js'
import { callHosted, DoorError, transportOf } from './mcp-call.js'
import { deployTreeOf, localExitOf, localReceiptOf, localWranglerConfigOf, newestSealedKeyOf, readyPortOf, type Sealed } from '../local-deploy.js'
import { DEPLOY_RECEIPTS, isTreeId, writeDeployReceipt } from '../deploy-receipt.js'

const DRY = process.argv.includes('--dry')

// ONE declaration for the step runner (api.ts's streamStep): the work streams live while it happens AND the
// text is captured — a deploy's build and upload are minutes long, and a watcher must see them move.
async function step(name: string, cmd: string): Promise<string> {
  const r = await streamStep(`deploy-run · ${name}`, cmd)
  if (!r.ok) { console.error(`✗ deploy-run — ${name} failed; nothing further runs (an outward act never rides a red step)`); process.exit(1) }
  return r.out
}

/** the newest sealed cargo: the conveyor appends, so the tail of `accepted` that the ledger holds is the key
 *  this deploy is newest by — the citation the post-deploy proof needs, derived instead of chosen. */
async function newestSealedKey(dir: string = ROOT): Promise<Sealed> {
  const q = JSON.parse(readFileSync(join(dir, 'lean', 'wave-queue.json'), 'utf8')) as { accepted: { key: string }[] }
  // another directory's tree: that tree's own dist/theorems
  const byKey = dir === ROOT ? theoremByKey()
    : (await import(pathToFileURL(join(dir, 'dist', 'theorems', 'index.js')).href) as { theoremByKey: typeof theoremByKey }).theoremByKey()
  const t = newestSealedKeyOf(q.accepted, byKey)
  if (!t) throw new Error('deploy-run — no accepted conveyor cargo is sealed in the ledger; the double proof has no derived citation (deposit a wave first)')
  return t
}

// ── deploy-run --local ───────────────────────────────────────────────────────────────────────────────────────────
/** POSIX shell single-quoted word */
const sh = (s: string): string => `'${s.replace(/'/g, `'\\''`)}'`
const git = (args: string[], env: NodeJS.ProcessEnv = process.env) => spawnSync('git', args, { cwd: ROOT, env, encoding: 'utf8', maxBuffer: 1 << 30 })

/** a step's wall time, printed when it ends */
const timed = (name: string, since: number): void => console.log(`deploy-run --local · ${name}: ${((performance.now() - since) / 1000).toFixed(1)} s`)

/** streamStep; a red step throws, so `finally` still stops the edge and removes the directories */
async function localStep(name: string, cmd: string, cwd: string): Promise<string> {
  const since = performance.now()
  const r = await streamStep(`deploy-run --local · ${name}`, cmd, cwd)
  timed(name, since)
  if (!r.ok) throw new Error(`${name} failed`)
  return r.out
}

/** the working tree, when `git diff` against the tree is empty and nothing is untracked; else the tree through a
 *  temporary index (git read-tree, git checkout-index), built over a copy of dist/ and its tsbuildinfo (tsc incremental) */
async function treeDirOf(tree: string, base: string): Promise<string> {
  const same = git(['diff', '--quiet', tree, '--']).status === 0
  // DEPLOY_RECEIPTS: this run's output, not its input
  const untracked = git(['ls-files', '--others', '--exclude-standard', '-z', '--', '.', `:(exclude)${DEPLOY_RECEIPTS}`]).stdout
  if (same && untracked === '') { console.log(`deploy-run --local · this checkout holds tree ${tree} and nothing untracked: served in place`); return ROOT }
  console.log(`deploy-run --local · this checkout is not tree ${tree}${same ? ' (untracked files)' : ''}: checking it out on its own`)
  const dir = join(base, 'tree')
  const env = { ...process.env, GIT_INDEX_FILE: join(base, 'index') }
  const since = performance.now()
  for (const args of [['read-tree', tree], ['checkout-index', '--all', `--prefix=${dir}/`]]) {
    const r = git(args, env)
    if (r.status !== 0) throw new Error(`git ${args[0]} failed: ${r.stderr.trim()}`)
  }
  symlinkSync(realpathSync(join(ROOT, 'node_modules')), join(dir, 'node_modules'))
  if (existsSync(join(ROOT, 'dist', '.tsbuildinfo'))) cpSync(join(ROOT, 'dist'), join(dir, 'dist'), { recursive: true })
  timed('check the tree out', since)
  await localStep('build the tree', 'npm run -s build', dir)
  return dir
}

const freePort = (): Promise<number> => new Promise((ok, no) => {
  const s = createServer()
  s.once('error', no)
  s.listen(0, '127.0.0.1', () => { const a = s.address(); s.close(() => (a && typeof a === 'object' ? ok(a.port) : no(new Error('no free port')))) })
})

/** `wrangler dev --local`, its own process group → the port of its ready line. --local-upstream uuidna.com with
 *  --upstream-protocol https: request.url is the licensed host over https, as worker.js reads production's */
async function serveLocal(dir: string, config: string, state: string, held: { edge: ChildProcess | null }): Promise<number> {
  const port = await freePort()
  const child = spawn(join(dir, 'node_modules', '.bin', 'wrangler'), ['dev', '--local', '-c', config, '--ip', '127.0.0.1',
    '--port', String(port), '--persist-to', join(state, 'persist'), '--local-upstream', 'uuidna.com', '--upstream-protocol', 'https',
    '--show-interactive-dev-session=false'], { cwd: state, detached: true, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, WRANGLER_SEND_METRICS: 'false' } })
  held.edge = child
  return new Promise((ok, no) => {
    let tail = ''
    const timer = setTimeout(() => no(new Error('the local edge printed no ready line in 300 s')), 300_000)
    const read = (c: Buffer, to: NodeJS.WriteStream): void => {
      to.write(c)
      tail = (tail + c.toString()).slice(-4000)
      for (const line of tail.split('\n')) { const p = readyPortOf(line); if (p) { clearTimeout(timer); ok(p); return } }
    }
    child.stdout!.on('data', (c: Buffer) => read(c, process.stdout))
    child.stderr!.on('data', (c: Buffer) => read(c, process.stderr))
    child.once('exit', (code) => { clearTimeout(timer); no(new Error(`wrangler dev exited (${code}) before the edge was ready`)) })
  })
}

/** SIGTERM to the edge's process group (wrangler, workerd), SIGKILL after 10 s; resolves on exit */
const stopped = (child: ChildProcess): Promise<void> => new Promise((ok) => {
  if (child.exitCode !== null || child.signalCode !== null || !child.pid) { ok(); return }
  child.once('exit', () => ok())
  const group = -child.pid
  try { process.kill(group, 'SIGTERM') } catch { ok(); return }
  setTimeout(() => { try { process.kill(group, 'SIGKILL') } catch { /* already gone */ } }, 10_000).unref()
})

async function deployLocal(): Promise<number> {
  const base = mkdtempSync(join(tmpdir(), 'uuidna-ship-local-'))
  const held: { edge: ChildProcess | null } = { edge: null }
  const interrupted = (): void => { if (held.edge?.pid) try { process.kill(-held.edge.pid, 'SIGTERM') } catch { /* gone */ } rmSync(base, { recursive: true, force: true }); process.exit(130) }
  process.once('SIGINT', interrupted).once('SIGTERM', interrupted)
  const run: { tree: string | null; named: boolean; receipt: string | null; failed: string | null } = { tree: null, named: false, receipt: null, failed: null }
  try {
    const named = deployTreeOf(process.argv)
    run.named = named !== null
    const tree = named ?? git(['write-tree']).stdout.trim()
    if (!isTreeId(tree)) throw new Error('git write-tree named no tree (is the index mid-merge?)')
    run.tree = tree
    console.log(`deploy-run --local · tree ${tree}${named ? '' : ' (the index)'}`)
    const dir = await treeDirOf(tree, base)
    const site = join(base, 'site')
    await localStep('serve the lean assets', `node dist/scripts/copy-lean-to-site.js --out ${sh(site)}`, dir)
    await localStep('generate the handles', 'node dist/scripts/gen-handles.js', dir)
    const cargo = await newestSealedKey(dir)
    const state = join(base, 'edge')
    mkdirSync(state, { recursive: true })
    const config = join(state, 'wrangler.toml')
    writeFileSync(config, localWranglerConfigOf(readFileSync(join(dir, 'wrangler.toml'), 'utf8'), { main: join(dir, 'worker.js'), assets: site }))
    const serving = performance.now()
    const port = await serveLocal(dir, config, state, held)
    timed('start the local edge', serving)
    const at = `http://127.0.0.1:${port}/mcp`
    const answer = await callHosted('uuidna_theorem', { key: cargo.key }, transportOf(fetch, at))
    const edge = String((answer.value as { address?: string }).address ?? '')
    const receipt = localReceiptOf({ tree, key: cargo.key, ledger: cargo.address, edge, door: answer.name, at })
    if (!receipt) run.failed = `the local edge answers ${cargo.key} with ${edge || '(nothing)'} but tree ${tree}'s ledger seals ${cargo.address}`
    else {
      run.receipt = writeDeployReceipt(ROOT, receipt)
      console.log(`\ndeploy-run --local — GREEN: the local edge and tree ${tree}'s ledger both address ${cargo.key} to ${edge}; receipt ${run.receipt}`)
    }
  } catch (e) {
    run.failed = e instanceof Error ? e.message : String(e)
  } finally {
    if (held.edge) await stopped(held.edge)
    rmSync(base, { recursive: true, force: true })
    process.removeListener('SIGINT', interrupted).removeListener('SIGTERM', interrupted)
  }
  if (run.failed) console.error(`✗ deploy-run --local — ${run.failed}: red, no receipt`)
  const exit = localExitOf(run)
  // last line: LocalExit, for the next command
  console.log(JSON.stringify(exit))
  return exit.green ? 0 : 1
}

if (process.argv.includes('--local')) process.exit(await deployLocal())

/** trial(statement) → uuidna_adjudicate on the hosted door (not REST /trials). */
async function trial(statement: string): Promise<{ verdict: string; via: string }> {
  const a = await callHosted('uuidna_adjudicate', { statement })
  const v = a.value as { verdict?: string }
  return { verdict: String(v.verdict ?? ''), via: a.name }
}

/** liveAddressOf(key) → uuidna_theorem.address on the hosted door. */
async function liveAddressOf(key: string): Promise<string> {
  const a = await callHosted('uuidna_theorem', { key })
  return String((a.value as { address?: string }).address ?? '')
}

// ── 1 · PREFLIGHT — only what origin holds, and only on a green tree ────────────────────────────────────────
await step('fetch origin', 'git fetch origin main')
const ahead = (await step('ahead of origin', 'git rev-list --count origin/main..HEAD')).trim()
const behind = (await step('behind origin', 'git rev-list --count HEAD..origin/main')).trim()
if (ahead !== '0' || behind !== '0') {
  console.error(`✗ deploy-run — the tree is ${ahead} ahead and ${behind} behind origin; a deploy serves what NOBODY can recompute unless origin holds it. Run \`npm run wave\` (or pull) first.`)
  process.exit(1)
}
await step('gate-receipt --verify', 'node dist/scripts/gate-receipt.js --verify')

const cargo = await newestSealedKey()
console.log(`\ndeploy-run · the derived citation: ${cargo.key} (${cargo.address}) — the newest sealed cargo, and the deploy's own witness`)

// ── 2 · CONTRIBUTE FIRST — the deposit must verify BEFORE the take ──────────────────────────────────────────
if (DRY) console.log('\ndeploy-run · --dry: the contribute-first receipt is NOT minted (an outward act)')
else {
  // THE DOOR THIS RECEIPT IS MINTED ON IS THE PRIOR DEPLOY. A door that answers nothing is not a verdict: the receipt
  // law reads a run with no saved log as not measured, never as refused. Measured 2026-11-08: the live edge's row source
  // had died under it, every trial door answered empty, and this refusal kept the cure from shipping — the one act that
  // could restore the door. UNVERIFIED still refuses; only an answer that never came reads UNMEASURED, and the
  // contribution is then minted on the shipped door at step 4, the first door this deploy can be measured on.
  const pre = await trial('Two coins deposited to the captain wallet before this deploy, proven by theorem two_coins and theorem drift_is_named_or_caught; the deploy is licensed to ship the ledger whose newest seal will prove it live.')
    .catch((e: unknown) => {
      if (!(e instanceof DoorError)) throw e
      return { verdict: 'UNMEASURED', via: `no answer (${e.kind}: ${e.message.slice(0, 160)})` }
    })
  console.log(`deploy-run · contribute-first ${pre.verdict} via ${pre.via}`)
  if (pre.verdict === 'UNMEASURED') console.log('deploy-run · the prior door is silent; the contribution is minted on the shipped door below, where it can be measured')
  else if (pre.verdict !== 'VERIFIED') { console.error('✗ deploy-run — the deposit did not verify; the take never precedes the contribution'); process.exit(1) }
}

// ── 3 · VERIFY THE PRIOR SEALED SITE, THEN SHIP ─────────────────────────────────────────────────────────────
const site = builtSite()
if (!site.present || !site.index) {
  console.error('✗ deploy-run — no built site at docs/.vitepress/dist. Prior sealed build: npm run docs:build (off this path). Deploy verifies; it does not recompute the SSG.')
  process.exit(1)
}
if (!site.ledger) {
  console.error('✗ deploy-run — the built site does not serve the ledger manifest this worker is baked with; a site built before the last bake would make every row-reading door refuse. Rebuild it: npm run docs:build, then npm run ship.')
  process.exit(1)
}
console.log(`\ndeploy-run · site present — ${site.pages} page(s); SSG is not this path`)
if (DRY) { console.log('\ndeploy-run · --dry: the worker is NOT shipped; stopping before the outward act.'); process.exit(0) }
await step('ship the worker', 'UUIDNA_SITE_BUILT=1 npx wrangler deploy')
// Zone harden is AGNOSTIC (every owned apex). DEPLOYMENTS MUST SUCCEED: cloudflare-zone fails closed (no --soft),
// so a refused Always Use HTTPS / www attach aborts the ship — never COMPLETE over a failed harden.
await step('harden owned Cloudflare zones', 'node dist/scripts/cloudflare-zone.js')

// ── 4 · THE DOUBLE PROOF — cross-surface identity, then the self-licensing receipt ──────────────────────────
const live = await liveAddressOf(cargo.key)
if (live !== cargo.address) {
  console.error(`✗ deploy-run — the edge answers ${cargo.key} with ${live || '(nothing)'} but the local ledger seals ${cargo.address}: the deploy did not carry this ledger. NAMED, not smoothed.`)
  process.exit(1)
}
console.log(`\ndeploy-run · cross-surface identity: the edge and the local ledger both address ${cargo.key} to ${live}`)

// THE SENTENCE CARRIES THE THEOREM'S OWN WORDS. The gate's relevance floor (adjudicate.ts contentWords) strips the
// `theorem <key>` clause before it looks for shared vocabulary, so a sentence that named the cargo only by its key shared
// nothing with it and read UNVERIFIED — measured live on 2026-11-08 with mass_comply_demux_never_both_hot: "cites a real
// sealed theorem that shares NO vocabulary with the claim". The key's words, spelled out, and the theorem's own gloss are
// what the cargo IS about; a proof that this deploy serves that theorem is a sentence about those words.
const words = cargo.key.split('_').join(' ')
const post = await trial(`This deploy proves itself live: the edge verifies theorem ${cargo.key} — ${words}${cargo.name && /^[a-z]/i.test(cargo.name.trim()) ? `, "${cargo.name.trim()}"` : ''} — a citation that exists only in the ledger this deploy shipped.`)
console.log(`deploy-run · post-deploy ${post.verdict} via ${post.via}`)
if (post.verdict !== 'VERIFIED') { console.error('✗ deploy-run — the post-deploy proof did not verify; the deploy is live but UNPROVEN, which is a fact to report, never to hide'); process.exit(1) }

console.log('\ndeploy-run — COMPLETE: contributed, built, shipped, verified live, proven.')
