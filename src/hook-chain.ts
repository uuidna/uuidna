// hook-chain — a push comes after a green deploy, through the hook chain, never by hand. The captain, 2026-12-08:
// "push comes after deploy via hook and not manually", beside the standing "always deploy green before commit and
// push". The chain is six tracked pieces, and this finder names each one that is missing:
//   · `prepare` runs hooks/install.mjs, which makes hooks/ git's hook path, so a clone runs the courts at all;
//   · pre-commit proves the staged tree deployed green (a receipt, or a local deploy right there) before the court;
//   · post-commit starts the chain, which lands the commit; land's own commits start nothing (chain.js start reads
//     the live one-writer holder: land, an ancestor of the hook);
//   · pre-push refuses a push land did not make (chain.js admits: the same live holder), and a pushed tree with no
//     green deploy;
//   · the quantum OS's `push` applet (what `next --push` runs) hands HEAD to the chain instead of pushing.
// The two deploy checks must come before the fuse: a fused court exits 0, and a check after that exit never runs.
// NO HOOK DECIDES BY A VARIABLE A HAND CAN SET (the owner: "no boolean should be manually set"; ruled by the PSG
// conductor 2026-12-13). The chain is known by the live holder of a lock and by its record, and the fuse by the
// court's own receipt for the tree (src/court-receipt.ts); a hook that reads $UUIDNA_<anything> is named.
// Pure: no filesystem, so the law recomputes it anywhere; the host's reading of the real tree is the guard finder's,
// which passes a reader in.
import type { Gap } from './scripts/landing-gaps.js'
import { exitRecordOf } from './exit-record.js'

/** the scripts that pushed by hand before the chain (reconcile, sentry, one-receipt) or named a push as the next command
 *  (state); each now hands HEAD to the chain, and none may run or prescribe a push again */
export const HANDS_TO_CHAIN = ['src/scripts/reconcile.ts', 'src/scripts/sentry.ts', 'src/scripts/one-receipt.ts', 'src/scripts/state.ts'] as const

/** the files the chain consists of, each read by the guard finder */
export const HOOK_CHAIN_FILES = ['package.json', 'hooks/install.mjs', 'hooks/pre-commit', 'hooks/post-commit', 'hooks/pre-push', 'src/quantum/os/exec/index.ts', ...HANDS_TO_CHAIN] as const

/** a lock's holder as its file records it: the one-writer lock (purpose land, audit, …) or a pid lane (chain, prove-all) */
export interface Holder { pid: number; purpose: string }

/** heldFor(holder, purpose, ancestors) → this process runs under a live holder of that purpose: the holder (null when
 *  none is live — the reader decides liveness) holds for `purpose` and is this process or one of its ancestors. A
 *  push typed in another shell is no descendant of land, whatever it exports. Pure. */
export function heldFor(holder: Holder | null, purpose: string, ancestors: readonly number[]): boolean {
  return holder !== null && holder.purpose === purpose && ancestors.includes(holder.pid)
}

/** chainShaArg(args) → the commit a caller names with `--chain <sha>` (the chain hands land the record it lands), or
 *  '' — only a git object id is read. Pure. */
export function chainShaArg(args: readonly string[]): string {
  const i = args.indexOf('--chain')
  const sha = i >= 0 ? args[i + 1] ?? '' : ''
  return /^[0-9a-f]{40}(?:[0-9a-f]{24})?$/.test(sha) ? sha : ''
}

/** what the chain runs after a commit, in order. The deploy is proven before anything leaves the machine; main is
 *  shipped to production once origin holds it, and a branch gets its pull request. */
export type ChainStep = 'deploy-local' | 'land' | 'open-pr' | 'ship'

/** chainPlan(branch) → the chain's steps for a commit on that branch; [] for a detached HEAD, which names no branch */
export function chainPlan(branch: string): ChainStep[] {
  if (!branch || branch === 'HEAD') return []
  return ['deploy-local', 'land', branch === 'main' ? 'ship' : 'open-pr']
}

/** the variables git hands a hook that name ITS index and directories. A pathspec commit's index is a temporary
 *  file that is gone by the time a detached child reads it, so the chain is started without them. */
const HOOK_GIT_VARS = ['GIT_INDEX_FILE', 'GIT_DIR', 'GIT_WORK_TREE', 'GIT_PREFIX'] as const

/** chainEnv(env) → the environment the detached chain runs in: the hook's own git variables removed and `-c` config
 *  (GIT_CONFIG_PARAMETERS) kept. It marks nothing: the chain is known by its lane and its record. Pure. */
export function chainEnv(env: Readonly<Record<string, string | undefined>>): Record<string, string | undefined> {
  const out: Record<string, string | undefined> = { ...env }
  for (const v of HOOK_GIT_VARS) delete out[v]
  return out
}

/** pushedShas(stdin) → the commits a push sends, read from the lines git gives pre-push
 *  (`<local ref> <local sha> <remote ref> <remote sha>`); a deleted ref sends no commit. Pure. */
export function pushedShas(stdin: string): string[] {
  const out: string[] = []
  for (const line of stdin.split('\n')) {
    const sha = line.trim().split(/\s+/)[1] ?? ''
    if (/^[0-9a-f]{40}(?:[0-9a-f]{24})?$/.test(sha) && !/^0+$/.test(sha)) out.push(sha)
  }
  return out
}

// ── EVERY EXIT PASSES ITS METADATA TO THE NEXT COMMAND ─────────────────────────────────────────────────────────────
// A step that ends writes what it established; the next step reads that instead of asking git again, and every
// exit, green or red, names the exact next command. The case that made this a law: ship read HEAD after land
// returned, and HEAD may have moved past the commit land proved and pushed. Now open-pr and ship act on `pushed`,
// the commit land's own exit names, and on nothing else.
const COMMIT = /^[0-9a-f]{40}(?:[0-9a-f]{24})?$/

/** what one step of the chain established, written at its exit and handed to the steps after it */
export interface StepExit {
  step: ChainStep
  ok: boolean
  at: string
  /** the tree the local deploy proved (deploy-local), or the tree land pushed (land) */
  tree?: string
  /** the deploy receipt's path, .uuidna/deploy/<tree>.json */
  receipt?: string
  /** the local door the deploy proved */
  door?: string
  /** the commit land pushed: the only commit open-pr and ship act on */
  pushed?: string
  /** the pull request's address */
  pr?: string
  /** a red exit's reason in one line; the chain's log holds the rest */
  why?: string
}

/** the chain's record for one commit, rewritten at every exit: .uuidna/chain/<sha>.json */
export interface ChainRecord { sha: string; branch: string; plan: ChainStep[]; exits: StepExit[]; log: string; next: string; readiness?: string }

const lastExit = (exits: readonly StepExit[], step: ChainStep): StepExit | undefined => exits.filter((e) => e.step === step).at(-1)

/** pendingSteps(plan, exits) → the steps still to run: from the first step whose last exit is not green. Pure. */
export function pendingSteps(plan: readonly ChainStep[], exits: readonly StepExit[]): ChainStep[] {
  const i = plan.findIndex((s) => !lastExit(exits, s)?.ok)
  return i < 0 ? [] : plan.slice(i)
}

/** carried(exits) → what the green exits established, the latest winning: the next step's input. Pure. */
export function carried(exits: readonly StepExit[]): Pick<StepExit, 'tree' | 'receipt' | 'door' | 'pushed' | 'pr'> {
  const out: Pick<StepExit, 'tree' | 'receipt' | 'door' | 'pushed' | 'pr'> = {}
  for (const e of exits) {
    if (!e.ok) continue
    for (const k of ['tree', 'receipt', 'door', 'pushed', 'pr'] as const) if (e[k]) out[k] = e[k]
  }
  return out
}

/** prCreateArgs(branch, base, message) → the gh arguments that open the branch's pull request against base, titled and
 *  described by the message of the commit that started the chain: its subject, then the rest. Never --fill-first,
 *  which takes the oldest commit the branch holds outside main's history, and a squash merge leaves every commit of
 *  a long-lived branch there. Pure. */
export function prCreateArgs(branch: string, base: string, message: string): string[] {
  const [subject = '', ...rest] = message.trim().split('\n')
  return ['pr', 'create', '--base', base, '--head', branch, '--title', subject, '--body', rest.join('\n').trim()]
}

/** nextCommand(record) → the exact command that comes next: resume the chain where it stopped, open its pull
 *  request, or read the house's state once main is shipped. Pure. */
export function nextCommand(r: Pick<ChainRecord, 'sha' | 'branch' | 'plan' | 'exits'>): string {
  if (r.plan.length === 0) return 'git switch -c <branch>   # HEAD is detached: a commit on a branch starts the chain'
  if (pendingSteps(r.plan, r.exits).length > 0) return `node dist/scripts/chain.js resume ${r.sha}`
  if (r.branch === 'main') return 'npm run state'
  return `gh pr view ${carried(r.exits).pr ?? r.branch}`
}

/** the record land writes at every exit (src/exit-record.ts, kind 'land'), to the path the chain hands it */
export interface LandExit { ok: boolean; stage: string; branch: string; pushed?: string; tree?: string }

/** landExitOf(text) → land's exit record, or null when it is not one: a green land names the commit and the tree it
 *  pushed, and every id is a git object id. Pure. */
export function landExitOf(text: string): LandExit | null {
  const o = exitRecordOf(text, 'land')
  if (!o || typeof o.stage !== 'string' || typeof o.branch !== 'string') return null
  for (const k of ['pushed', 'tree'] as const) if (o[k] !== undefined && (typeof o[k] !== 'string' || !COMMIT.test(o[k] as string))) return null
  if (o.ok && (o.pushed === undefined || o.tree === undefined)) return null
  const out: LandExit = { ok: o.ok, stage: o.stage, branch: o.branch }
  if (o.pushed !== undefined) out.pushed = o.pushed as string
  if (o.tree !== undefined) out.tree = o.tree as string
  return out
}

/** readinessArg(args) → the one `--readiness=<receipt>` a caller may hand the chain (next's fused readiness receipt,
 *  a content address), or '' — nothing else read from a command line reaches a shell. Pure. */
export function readinessArg(args: readonly string[]): string {
  const a = args.find((x) => /^--readiness=[0-9a-f][0-9a-f-]{7,63}$/i.test(x))
  return a ? ` ${a}` : ''
}

/** before(text, check, fuse) → the check appears and comes before the fuse's exit, or there is no fuse */
const before = (text: string, check: string, fuse: string): boolean => {
  const c = text.indexOf(check)
  const f = text.indexOf(fuse)
  return c >= 0 && (f < 0 || c < f)
}

/** tsCode(source) → TypeScript without its comment lines (//, /* and the * lines of a doc comment) */
const tsCode = (source: string): string =>
  source.split('\n').filter((l) => !/^\s*(\/\/|\/\*|\*)/.test(l)).join('\n')

/** code(script, mark) → a script without its comment lines: a comment that names a check is not the check */
const code = (script: string | undefined, mark = '#'): string =>
  (script ?? '').split('\n').filter((l) => !l.trim().startsWith(mark)).join('\n')

// the checks, spelled as the shell runs them
const REFUSE_BY_HAND = 'node dist/scripts/chain.js admits'
const SWITCH = /\$\{?(UUIDNA_[A-Z0-9_]+)/
const HOOKS = ['hooks/pre-commit', 'hooks/post-commit', 'hooks/pre-push'] as const
const DEPLOYED_INDEX = 'node dist/scripts/chain.js deployed --index'
const DEPLOYED_PUSHED = 'node dist/scripts/chain.js deployed --pushed'
const START = 'node dist/scripts/chain.js start'
const FUSE = 'fused —'
const APPLET = `push: '${START}'`
const BY_HAND = ['git', 'push'].join(' ')   // assembled: this file names the command, it never runs it

/** hookChainGaps(files) → one line per missing piece of the chain; [] when it is whole. Pure. */
export function hookChainGaps(files: ReadonlyMap<string, string>): string[] {
  const gaps: string[] = []
  let prepare = ''
  try { prepare = String((JSON.parse(files.get('package.json') ?? '{}') as { scripts?: Record<string, unknown> }).scripts?.prepare ?? '') }
  catch { prepare = '' }
  if (!prepare.includes('hooks/install.mjs')) gaps.push('package.json has no prepare script running hooks/install.mjs — the chain is never installed in a clone')
  const install = files.get('hooks/install.mjs')
  if (install === undefined || !/core\.hooksPath['"],\s*['"]hooks['"]/.test(install))
    gaps.push('hooks/install.mjs does not set core.hooksPath to hooks — git keeps running only its default hooks')
  const commit = code(files.get('hooks/pre-commit'))
  if (!before(commit, DEPLOYED_INDEX, FUSE))
    gaps.push(`hooks/pre-commit does not prove the staged tree deployed green before the fuse (${DEPLOYED_INDEX})`)
  const post = code(files.get('hooks/post-commit'))
  if (!post.includes(START))
    gaps.push(`hooks/post-commit does not start the chain (${START}); land's own commits are skipped there, by the live lock`)
  const push = code(files.get('hooks/pre-push'))
  if (!before(push, REFUSE_BY_HAND, FUSE))
    gaps.push(`hooks/pre-push does not refuse, before the fuse, a push the chain did not start (${REFUSE_BY_HAND})`)
  if (!before(push, DEPLOYED_PUSHED, FUSE))
    gaps.push(`hooks/pre-push does not refuse, before the fuse, a pushed tree with no green deploy (${DEPLOYED_PUSHED})`)
  const exec = code(files.get('src/quantum/os/exec/index.ts'), '//')
  if (!exec.includes(APPLET) || exec.includes(BY_HAND))
    gaps.push(`src/quantum/os/exec/index.ts: the push applet does not hand HEAD to the chain (${APPLET}), or still runs ${BY_HAND} itself — next --push would go around the chain`)
  for (const h of HOOKS) {
    const read = code(files.get(h)).match(SWITCH)
    if (read) gaps.push(`${h} decides by $${read[1]}, a variable a hand can set: read the live lock, the chain record or the court's receipt instead`)
  }
  for (const f of HANDS_TO_CHAIN) {
    const text = files.get(f)
    if (text !== undefined && tsCode(text).includes(BY_HAND))
      gaps.push(`${f} still runs or prescribes ${BY_HAND} — pre-push refuses it; hand HEAD to the chain instead (${START})`)
  }
  return gaps
}

/** hookChainGuardGaps(read) → the guard finder's gaps over a tree; `read` returns undefined for an absent file, and
 *  an absent file is simply not put in the map. Pure given its reader. */
export function hookChainGuardGaps(read: (path: string) => string | undefined): Gap[] {
  const files = new Map<string, string>()
  for (const p of HOOK_CHAIN_FILES) {
    const text = read(p)
    if (text !== undefined) files.set(p, text)
  }
  return hookChainGaps(files).map((what) => ({ what, fix: 'restore the piece from issue #22: a push comes after a green deploy, through the hook chain, never by hand' }))
}
