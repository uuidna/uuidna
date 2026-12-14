#!/usr/bin/env node
// @non-harmonic: spawns git, the local deploy, land, gh and the production ship, and detaches the chain from the
// commit that started it — a NAMED boundary, like land.ts and deploy-run.ts. Never imported by the core.
//
// chain — THE PUSH, STARTED BY THE COMMIT (the captain, 2026-12-08: "push comes after deploy via hook and not
// manually", beside "always deploy green before commit and push"; issue #22). post-commit runs `chain start`, which
// records the commit and detaches `chain run` for it, returning at once, so a commit never waits on a push. The run proves
// HEAD's tree deployed green (the receipt pre-commit left, or a local deploy now), runs land (heal, certify, push the
// branch by SHA, read the remote back), and then a branch gets its pull request and main gets the production ship,
// which deploy-run allows once origin holds the commit. A commit made while the chain runs is landed by the same chain.
//
// EVERY EXIT PASSES ITS METADATA TO THE NEXT COMMAND (the captain, 2026-12-08). Each step returns what it
// established (src/hook-chain.ts StepExit), the record .uuidna/chain/<sha>.json is rewritten at every exit with the
// exact next command, and the next step reads the record instead of asking git again: land is handed the tree and
// receipt the deploy proved and writes its own exit record, and open-pr and ship act on the commit land pushed —
// never on whatever HEAD is by then.
//
//   chain start [--readiness=<receipt>]  post-commit and the push applet: detach the run; log .uuidna/chain/<sha>.log,
//                               record <sha>.json (next's readiness receipt goes into the record)
//   chain resume <sha>          detach the run again from the first step of <sha>'s record that is not green
//   chain run [--resume <sha>]  the chain itself, for a commit `chain start` recorded
//   chain admits                pre-push: the push is land's (the live one-writer holder, purpose land, above it)
//   chain courted --index       pre-commit's fuse: the daily court's receipt covers the staged tree
//   chain courted --pushed      pre-push's fuse: the publish court's receipt covers every pushed tree
//   chain deployed --index      pre-commit: the staged tree holds a green deploy receipt, deployed here if not
//   chain deployed --tree <id>  the same for one tree (land, before its push)
//   chain deployed --pushed     pre-push: the tip tree of every pushed ref holds a green receipt (git's ref lines on stdin)
import { execFileSync, spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, openSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { prBaseOf } from '../pr-base.js'
import { courtReceiptOf, courtReceiptPath, type CourtMode } from '../court-receipt.js'
import { CHAIN_LANE, chainRecordPath, freeLane, laneHolder, readChainRecord, takeLane, underWriter } from './lane.js'
import { join, relative } from 'node:path'
import { ROOT } from './api.js'
import { deployReceiptPath, isTreeId, readDeployReceipt, type DeployReceipt } from '../deploy-receipt.js'
import { EXIT_OUT } from '../exit-record.js'
import {
  carried, chainEnv, chainPlan, chainShaArg, landExitOf, nextCommand, pendingSteps, prCreateArgs, pushedShas, readinessArg,
  type ChainRecord, type ChainStep, type StepExit,
} from '../hook-chain.js'

const CHAIN_DIR = join(ROOT, '.uuidna', 'chain')
const ROUNDS = 3   // bounded: a commit made while the chain runs is landed by it, and nothing loops without end
const SCRIPT = join(ROOT, 'dist', 'scripts', 'chain.js')

const git = (...args: string[]): string => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim()
const now = (): string => new Date().toISOString()

/** npm(script, cwd, env) → one house command, streamed live; its exit status is the verdict. The script names are this
 *  file's constants, so a shell (npm is npm.cmd on Windows) never carries a value read from outside. */
const npm = (script: string, cwd: string = ROOT, env: NodeJS.ProcessEnv = process.env): number =>
  spawnSync(`npm run ${script}`, { cwd, env, stdio: 'inherit', shell: true }).status ?? 1
const npmOut = (script: string, cwd: string): { status: number; out: string } => {
  const r = spawnSync(`npm run ${script}`, { cwd, encoding: 'utf8', shell: true, maxBuffer: 256 * 1024 * 1024 })
  const out = (r.stdout ?? '') + (r.stderr ?? '')
  process.stdout.write(out)
  return { status: r.status ?? 1, out }
}

// ── THE RECORD, REWRITTEN AT EVERY EXIT ──────────────────────────────────────────────────────────────────────────
const recordPath = chainRecordPath
const logPath = (sha: string): string => join(CHAIN_DIR, `${sha}.log`)

function writeRecord(r: Omit<ChainRecord, 'next'>): ChainRecord {
  const rec: ChainRecord = { ...r, next: nextCommand(r) }
  mkdirSync(CHAIN_DIR, { recursive: true })
  writeFileSync(recordPath(r.sha), JSON.stringify(rec, null, 2) + '\n')
  return rec
}

const readRecord = readChainRecord

// ── THE LOCAL DEPLOY, READ BY ITS RECEIPT ────────────────────────────────────────────────────────────────────────
// A deploy that does not know --local would take the flag for noise and run the real one, so the capability is read
// off the compiled script before it is ever started: without it, nothing deploys and nothing commits or pushes.
const DEPLOY_RUN = join(ROOT, 'dist', 'scripts', 'deploy-run.js')
const deploysLocally = (): boolean => existsSync(DEPLOY_RUN) && readFileSync(DEPLOY_RUN, 'utf8').includes("'--local'")
const receiptLine = (r: DeployReceipt): string => `${relative(ROOT, deployReceiptPath(ROOT, r.tree))} · door ${r.door || '—'} · at ${r.at}`

/** deployed(tree, deploy) → the tree's green local deploy receipt, or null; with `deploy`, a missing one is earned now */
function deployed(tree: string, deploy: boolean): DeployReceipt | null {
  const at = tree.slice(0, 12)
  const held = readDeployReceipt(ROOT, tree)
  if (held) { console.log(`chain · deployed — tree ${at} holds a green local deploy receipt (${receiptLine(held)})`); return held }
  if (!deploy) { console.error(`✗ chain · deployed — tree ${at} holds no green local deploy receipt; a push comes after deploy`); return null }
  if (!deploysLocally()) {
    console.error('✗ chain · deployed — dist/scripts/deploy-run.js has no --local mode, so there is no local deploy to run; nothing is deployed, committed or pushed')
    return null
  }
  console.log(`chain · deployed — tree ${at} holds no receipt; deploying it locally now (deploy-run --local) …`)
  const r = spawnSync(process.execPath, [DEPLOY_RUN, '--local', '--tree', tree], { cwd: ROOT, stdio: 'inherit' })
  const earned = r.status === 0 ? readDeployReceipt(ROOT, tree) : null
  if (earned) { console.log(`chain · deployed — tree ${at} deployed green (${receiptLine(earned)})`); return earned }
  console.error(`✗ chain · deployed — the local deploy of tree ${at} is not green; nothing is committed or pushed over it`)
  return null
}

// ── ONE CHAIN AT A TIME (src/scripts/lane.ts: a pid file, read by liveness) ──────────────────────────────────────
const holder = (): number | null => laneHolder(CHAIN_LANE)
const takeLock = (): boolean => takeLane(CHAIN_LANE)

/** detach(sha, resume, readiness) → the chain runs on without the shell that started it; its output goes to <sha>.log,
 *  and a readiness receipt handed by next rides as an argument into the record, never as an ambient variable */
function detach(sha: string, resume: boolean, readiness = ''): number | undefined {
  mkdirSync(CHAIN_DIR, { recursive: true })
  const out = openSync(logPath(sha), 'a')
  const args = [SCRIPT, 'run', ...(resume ? ['--resume', sha] : []), ...(readiness ? [readiness.trim()] : [])]
  const child = spawn(process.execPath, args, { cwd: ROOT, detached: true, stdio: ['ignore', out, out], env: chainEnv(process.env) })
  child.unref()
  return child.pid
}

/** start() → post-commit (and the push applet): record HEAD and detach the chain for it. Land's own commits (its
 *  drain and its receipt) start nothing: land holds the one-writer lock and is an ancestor of this hook. */
function start(args: readonly string[]): void {
  const sha = git('rev-parse', 'HEAD')
  if (underWriter('land')) { console.log(`post-commit: ${sha.slice(0, 8)} is land's own commit; the landing that made it carries it`); return }
  const running = holder()
  if (running !== null) { console.log(`post-commit: a chain is running (pid ${running}); it lands HEAD ${sha.slice(0, 8)} before it ends`); return }
  const plan = chainPlan(git('rev-parse', '--abbrev-ref', 'HEAD'))
  const readiness = readinessArg(args).trim().slice('--readiness='.length)
  // the run is for a commit start recorded: the record, not a variable, is what lets `chain run` begin
  if (!readRecord(sha)) writeRecord({ sha, branch: git('rev-parse', '--abbrev-ref', 'HEAD'), plan, exits: [], log: relative(ROOT, logPath(sha)), ...(readiness ? { readiness } : {}) })
  const pid = detach(sha, false, readinessArg(args))
  console.log(`post-commit: the chain started for ${sha.slice(0, 8)} (pid ${pid}): ${plan.join(' → ') || 'nothing (detached HEAD)'}`)
  console.log(`  log ${relative(ROOT, logPath(sha))} · record ${relative(ROOT, recordPath(sha))} (every exit writes the next command there)`)
}

/** resume(sha) → the chain again from the first step of <sha>'s record that is not green, with what the green ones
 *  established; the next command a red exit names */
function resume(sha: string): void {
  const rec = readRecord(sha)
  if (!rec) { console.error(`✗ chain resume — no chain record for ${sha} at ${relative(ROOT, recordPath(sha))}\n  next: node dist/scripts/chain.js start   # the chain for HEAD, as post-commit starts it`); process.exit(1) }
  const running = holder()
  if (running !== null) { console.log(`chain resume — a chain is running (pid ${running}); resume ${sha.slice(0, 8)} once it ends`); process.exit(1) }
  const pending = pendingSteps(rec.plan, rec.exits)
  if (pending.length === 0) { console.log(`chain resume — every step of ${sha.slice(0, 8)} is green; next: ${nextCommand(rec)}`); return }
  const pid = detach(sha, true)
  console.log(`chain resume — ${sha.slice(0, 8)} again from ${pending[0]} (pid ${pid}): ${pending.join(' → ')} — log ${relative(ROOT, logPath(sha))}`)
}

// ── THE STEPS, EACH RETURNING WHAT IT ESTABLISHED ────────────────────────────────────────────────────────────────
function deployStep(sha: string): StepExit {
  const tree = git('rev-parse', `${sha}^{tree}`)
  const r = deployed(tree, true)
  return r
    ? { step: 'deploy-local', ok: true, at: now(), tree, receipt: relative(ROOT, deployReceiptPath(ROOT, tree)), door: r.door }
    : { step: 'deploy-local', ok: false, at: now(), tree, why: `tree ${tree.slice(0, 12)} of ${sha.slice(0, 8)} holds no green local deploy` }
}

/** landStep(sha, input) → land, handed the tree and receipt the deploy proved, read back by the record it leaves at
 *  every exit (UUIDNA_EXIT_OUT, src/exit-record.ts) */
function landStep(sha: string, input: ReturnType<typeof carried>): StepExit {
  const out = join(CHAIN_DIR, `${sha}.land.json`)
  rmSync(out, { force: true })
  const env: NodeJS.ProcessEnv = { ...process.env, [EXIT_OUT]: out }
  // land reads the tree and receipt the deploy proved from this commit's record, named as an argument
  if (!chainShaArg(['--chain', sha])) return { step: 'land', ok: false, at: now(), why: `${sha} is not a commit id` }
  if (!input.tree) return { step: 'land', ok: false, at: now(), why: 'the deploy handed on no tree, so land has nothing proven to push' }
  const status = npm(`land -- --chain ${sha}`, ROOT, env)
  const le = existsSync(out) ? landExitOf(readFileSync(out, 'utf8')) : null
  if (!le) return { step: 'land', ok: false, at: now(), why: `land left no exit record at ${relative(ROOT, out)} (exit ${status})` }
  if (status !== 0 || !le.ok) return { step: 'land', ok: false, at: now(), ...(le.tree ? { tree: le.tree } : {}), why: `land stopped at ${le.stage} (exit ${status})` }
  return { step: 'land', ok: true, at: now(), tree: le.tree!, pushed: le.pushed! }
}

/** the forge CLI's environment: on a host whose route to the forge needs a proxy, UUIDNA_GH_PROXY names it, and it is
 *  handed to gh alone — set for the whole chain, HTTPS_PROXY would also carry land's mint and its deposits, which go
 *  elsewhere. git reaches the forge through its own per-host config (http.<url>.proxy), which the chain inherits. */
const ghEnv = (): NodeJS.ProcessEnv => (process.env.UUIDNA_GH_PROXY ? { ...process.env, HTTPS_PROXY: process.env.UUIDNA_GH_PROXY } : process.env)

/** openPrStep(branch, sha, input) → the branch's pull request: the open one, or one opened now, titled by the
 *  commit that started this chain */
function openPrStep(branch: string, sha: string, input: ReturnType<typeof carried>): StepExit {
  if (!input.pushed) return { step: 'open-pr', ok: false, at: now(), why: 'land handed on no pushed commit, so there is nothing to open a pull request for' }
  const open = spawnSync('gh', ['pr', 'view', branch, '--json', 'url,state', '--jq', 'select(.state == "OPEN") | .url'], { cwd: ROOT, encoding: 'utf8', env: ghEnv() })
  const url = (open.stdout ?? '').trim()
  if (open.status === 0 && url.startsWith('http')) {
    console.log(`chain · open-pr — ${branch} already has its pull request: ${url} (now at ${input.pushed.slice(0, 8)})`)
    return { step: 'open-pr', ok: true, at: now(), pr: url }
  }
  // stacked on the branch it was cut from (src/pr-base.ts): its pull request carries its own commits and no others
  const base = prBaseOf(spawnSync('git', ['config', '--get', `branch.${branch}.merge`], { cwd: ROOT, encoding: 'utf8' }).stdout ?? '', branch)
  const message = execFileSync('git', ['log', '-1', '--format=%B', sha], { cwd: ROOT, encoding: 'utf8' })
  const made = spawnSync('gh', prCreateArgs(branch, base, message), { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], env: ghEnv() })
  process.stdout.write(made.stdout ?? '')
  const pr = (made.stdout ?? '').split('\n').map((l) => l.trim()).filter((l) => l.startsWith('http')).at(-1)
  return made.status === 0 && pr
    ? { step: 'open-pr', ok: true, at: now(), pr }
    : { step: 'open-pr', ok: false, at: now(), why: `gh pr create did not open a pull request for ${branch} (exit ${made.status})` }
}

// the ship's own refusals that a site build answers; any other refusal is the ship's verdict and is not retried
const NEEDS_SITE = /no built site at docs\/\.vitepress\/dist|does not serve the ledger manifest/

/** ship(sha) → the production deploy of exactly the pushed commit, from a clean detached worktree of it: the
 *  directory may hold another session's edits, and a deploy built from a directory ships whatever it holds. */
function ship(sha: string): boolean {
  const wt = mkdtempSync(join(tmpdir(), 'uuidna-ship-'))
  try {
    execFileSync('git', ['worktree', 'add', '--detach', wt, sha], { cwd: ROOT, stdio: 'inherit' })
    symlinkSync(join(ROOT, 'node_modules'), join(wt, 'node_modules'))
    const site = join(ROOT, 'docs', '.vitepress', 'dist')
    if (existsSync(site)) symlinkSync(site, join(wt, 'docs', '.vitepress', 'dist'))
    let r = npmOut('ship', wt)
    if (r.status !== 0 && NEEDS_SITE.test(r.out)) {
      console.log('chain · ship — the site does not serve this ledger; building it for this commit, then shipping again')
      rmSync(join(wt, 'docs', '.vitepress', 'dist'), { recursive: true, force: true })
      if (npm('docs:build', wt) !== 0) return false
      r = npmOut('ship', wt)
    }
    return r.status === 0
  } finally {
    rmSync(wt, { recursive: true, force: true })
    spawnSync('git', ['worktree', 'prune'], { cwd: ROOT })
  }
}

function shipStep(input: ReturnType<typeof carried>): StepExit {
  if (!input.pushed) return { step: 'ship', ok: false, at: now(), why: 'land handed on no pushed commit, so there is nothing to ship' }
  return ship(input.pushed)
    ? { step: 'ship', ok: true, at: now() }
    : { step: 'ship', ok: false, at: now(), why: `the production ship of ${input.pushed.slice(0, 8)} is not green` }
}

function step(s: ChainStep, rec: Omit<ChainRecord, 'next'>): StepExit {
  console.log(`\nchain · ${s} — ${rec.branch} @ ${rec.sha.slice(0, 8)}`)
  const input = carried(rec.exits)
  if (s === 'deploy-local') return deployStep(rec.sha)
  if (s === 'land') return landStep(rec.sha, input)
  if (s === 'open-pr') return openPrStep(rec.branch, rec.sha, input)
  return shipStep(input)
}

/** run(resumeSha) → the chain: every pending step of the plan, in order, each handed what the steps before it
 *  established; again for HEAD if HEAD moved past what the round landed */
function run(resumeSha?: string, readiness?: string): void {
  const first = resumeSha ?? git('rev-parse', 'HEAD')
  if (!readRecord(first)) {
    console.error(`✗ chain run — no chain record for ${first.slice(0, 8)}: the chain runs for a commit \`chain start\` recorded\n  next: node dist/scripts/chain.js start`)
    process.exit(1)
  }
  if (!takeLock()) { console.log(`chain — another chain holds the lane (pid ${holder()}); it lands HEAD before it ends`); return }
  let ok = true
  try {
    let rec: Omit<ChainRecord, 'next'> | null = readRecord(first)
    if (!rec) { console.error(`✗ chain — no chain record for ${first} to run`); ok = false }
    for (let round = 1; ok && round <= ROUNDS; round++) {
      if (!rec) {
        const sha = git('rev-parse', 'HEAD')
        const branch = git('rev-parse', '--abbrev-ref', 'HEAD')
        rec = { sha, branch, plan: chainPlan(branch), exits: [], log: relative(ROOT, logPath(sha)) }
        if (readiness && round === 1) rec.readiness = readiness   // next's fused readiness receipt, as data in the record
      }
      if (rec.plan.length === 0) {
        console.error(`✗ chain — HEAD is detached; there is no branch to push. next: ${writeRecord(rec).next}`)
        ok = false
        break
      }
      const pending = pendingSteps(rec.plan, rec.exits)
      console.log(`chain — round ${round}/${ROUNDS}: ${pending.join(' → ')} for ${rec.branch} @ ${rec.sha.slice(0, 8)}`)
      for (const s of pending) {
        const exit = step(s, rec)
        rec.exits.push(exit)
        const written = writeRecord(rec)
        if (!exit.ok) {
          console.error(`✗ chain · ${s} — ${exit.why ?? 'not green'}; the commit stays where it is and nothing further runs.`)
          console.error(`  record ${relative(ROOT, recordPath(rec.sha))} · next: ${written.next}`)
          ok = false
          break
        }
      }
      if (!ok) break
      const done = writeRecord(rec)
      const pushed = carried(rec.exits).pushed
      if (git('rev-parse', 'HEAD') === pushed) { console.log(`✓ chain — ${rec.branch} is landed at ${pushed.slice(0, 8)}; next: ${done.next}`); break }
      console.log(`chain — HEAD moved past ${pushed?.slice(0, 8) ?? 'what this round landed'}; landing it too`)
      rec = null
    }
  } finally {
    freeLane(CHAIN_LANE)
  }
  process.exit(ok ? 0 : 1)
}

/** courtHeld(tree, mode) → the court of that mode left a green receipt for exactly that tree (src/court-receipt.ts) */
function courtHeld(tree: string, mode: CourtMode): boolean {
  const path = courtReceiptPath(ROOT, tree)
  const r = existsSync(path) ? courtReceiptOf(readFileSync(path, 'utf8'), tree, mode) : null
  if (r) console.log(`chain · courted — the ${mode} court's receipt ${r.receipt.slice(0, 8)}… covers tree ${tree.slice(0, 12)} (${relative(ROOT, path)})`)
  return r !== null
}

const [cmd, ...rest] = process.argv.slice(2)
if (cmd === 'start') start(rest)
else if (cmd === 'admits') {
  // git hands pre-push the refs it sends; read them so the pipe closes, and name them in a refusal
  const shas = pushedShas(readFileSync(0, 'utf8'))
  if (underWriter('land')) process.exit(0)
  console.error(`✗ pre-push: ${shas.length} commit(s) pushed from outside the chain: no live land holds the one-writer lock above this push.`)
  console.error('  A push comes from the hook chain after a green deploy, never by hand (the captain, 2026-12-08: "push comes after deploy via hook and not manually").')
  console.error('  next: node dist/scripts/chain.js start   # what post-commit runs: deploy → land → pull request')
  process.exit(1)
} else if (cmd === 'courted') {
  if (rest[0] === '--index') process.exit(courtHeld(git('write-tree'), 'daily') ? 0 : 1)
  if (rest[0] === '--pushed') {
    const trees = pushedShas(readFileSync(0, 'utf8')).map((sha) => git('rev-parse', `${sha}^{tree}`))
    process.exit(trees.length > 0 && trees.every((t) => courtHeld(t, 'publish')) ? 0 : 1)
  }
  console.error('chain courted --index | --pushed')
  process.exit(2)
}
else if (cmd === 'resume') resume(rest[0] ?? '')
else if (cmd === 'run') run(rest[0] === '--resume' ? rest[1] : undefined, readinessArg(rest).trim().slice('--readiness='.length) || undefined)
else if (cmd === 'deployed') {
  const mode = rest[0]
  const red = (tree: string): never => {
    console.error(deploysLocally()
      ? `  next: node dist/scripts/chain.js deployed --tree ${tree}   # deploys exactly that tree; its output names why it is red`
      : '  next: npm run build   # once deploy-run carries --local (issue #22); until then nothing deploys locally, so nothing commits or pushes')
    process.exit(1)
  }
  if (mode === '--index') { const tree = git('write-tree'); if (!deployed(tree, true)) red(tree); process.exit(0) }
  if (mode === '--tree' && isTreeId(rest[1] ?? '')) { if (!deployed(rest[1]!, true)) red(rest[1]!); process.exit(0) }
  if (mode === '--pushed') {
    const trees = pushedShas(readFileSync(0, 'utf8')).map((sha) => git('rev-parse', `${sha}^{tree}`))
    const missing = trees.find((t) => !deployed(t, false))
    if (missing) red(missing)
    process.exit(0)
  }
  console.error('chain deployed --index | --tree <tree id> | --pushed')
  process.exit(2)
} else {
  console.error('chain start | resume <sha> | run [--resume <sha>] | admits | courted --index | --pushed | deployed --index | --tree <tree id> | --pushed')
  process.exit(2)
}
