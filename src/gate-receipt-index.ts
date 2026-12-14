// gate-receipt-index — FILE-LEVEL FINGERPRINTS for verify-don't-recompute (verify_beats_recompute_by_magnitudes).
// Coarse src/lean digests gate deploy; per-file manifest lets green run only the tests whose inputs moved.
import { createHash } from 'node:crypto'
import { readFileSync, existsSync, readdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { ROOT } from './scripts/api.js'
import { deltaTestFiles, isTestSource } from './test-paths.js'
import { graphPlanOf, testGraphOf } from './test-graph.js'

export { deltaTestFiles } from './test-paths.js'

export const COVERED = ['src', 'lean'] as const
export const EXCLUDED = /^src\/(seeds|chunks)\//

/** Paths whose change forces the full suite — ledger, served surface, or fold invariants. */
const FULL_SUITE_PREFIXES = [
  'lean/',
  'src/theorems/',
  'src/mcp.ts',
  'src/mcp-http.ts',
  'src/guard',
  'src/index.ts',
  'src/gate.ts',
  'src/hexbit/',
  'src/crypt.ts',
  'src/wave-deposit.ts',
] as const

// A DIRECTORY WITH NO .git HAS NO INDEX TO ASK. In a git checkout the covered set is `git ls-files` (tracked files); in
// a bare copy of a tree (an extracted archive, a mint's root) the same set is simply every file present, so the walk
// below answers there. Both give one answer for one tree; gate-receipt-committed.test holds them equal.
const walk = (root: string, dir: string): string[] => {
  if (EXCLUDED.test(dir + '/')) return []
  const abs = join(root, dir)
  if (!existsSync(abs)) return []
  return readdirSync(abs, { withFileTypes: true }).flatMap((e) => {
    const rel = dir + '/' + e.name
    if (e.isDirectory()) return EXCLUDED.test(rel + '/') ? [] : walk(root, rel)
    return [rel]
  })
}
/** git ls-files of one covered dir, payloads already excluded so the buffer cannot grow with handle chunks. */
const gitTracked = (root: string, dir: string): string[] => {
  const args = ['ls-files', '-z', '--', dir]
  if (dir === 'src') args.push(':!:src/chunks', ':!:src/seeds')
  const out = execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 })
  return out.split('\0').filter(Boolean)
}
export const listCoveredFiles = (root: string = ROOT): string[] =>
  COVERED.flatMap((dir) =>
    (existsSync(join(root, '.git')) ? gitTracked(root, dir) : walk(root, dir))
      .filter((f) => !EXCLUDED.test(f)),
  ).sort()

const digestOf = (rel: string, bytes: Uint8Array): string => createHash('sha256').update(rel).update(bytes).digest('hex').slice(0, 16)
const digestFile = (root: string, rel: string): string =>
  digestOf(rel, existsSync(join(root, rel)) ? readFileSync(join(root, rel)) : Buffer.alloc(0))

// ── THE COMMITTED TREE (lead 235). A working directory is a private tree that answers like a public one: twice in
// one day a green was true of a directory (an open peer edit made it compile) and false of committed HEAD. The
// receipt must attest what a push SENDS, so its covers are computed over the commit's own src/ and lean/,
// excluding generated payloads — the exact committed bytes the tests and the guard read, nothing open in this
// directory and nothing the suite never opens.
//
// READ FROM THE OBJECT STORE, NOT WRITTEN TO DISK. This was `git archive <ref> src lean | tar -x` into a temporary
// directory, then a walk and a read of every file: 77,828 files and about two minutes per call here (measured
// 2026-12-13), and a push made three such calls (land's seal check, its re-check after the mint, the pre-push
// court). git already holds those bytes: `ls-tree` lists them with their object ids (0.3 s) and one `cat-file --batch`
// streams every blob by id (1.2 s for 132 MB). A blob is what a checkout writes here — `* text=auto eol=lf` normalises line endings on the
// way IN and converts nothing on the way out, and the one filtered path (src/seeds, LFS) is excluded — and
// gate-receipt-committed.test holds this instrument equal to the archive it replaces. Were an attribute ever to
// convert a covered file on checkout, the receipt minted over a checkout and this manifest would part on that file
// and --verify would name it as moved: the check fails closed, never open. (`--filters` would apply the conversion,
// but git 2.54 refuses it in batch mode: "missing path", for every spelling of <rev>:<path>.)
const _committed = new Map<string, Record<string, string>>()
/** committedManifest(ref) → every covered path the commit holds → its content digest, exactly as fileManifest digests a checkout */
export function committedManifest(ref: string = 'HEAD', root: string = ROOT): Record<string, string> {
  const commit = execFileSync('git', ['rev-parse', '--verify', '--quiet', `${ref}^{commit}`], { cwd: root, encoding: 'utf8' }).trim()
  const key = `${root}@${commit}`
  const hit = _committed.get(key)
  if (hit) return hit
  const listed = execFileSync('git', ['ls-tree', '-r', '-z', '--full-tree', commit, '--', ...COVERED], { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
  const blobs: { path: string; oid: string }[] = []
  for (const entry of listed.split('\0').filter(Boolean)) {
    const tab = entry.indexOf('\t')
    const [mode, type, oid] = entry.slice(0, tab).split(' ')
    const path = entry.slice(tab + 1)
    if (EXCLUDED.test(path)) continue
    // a checkout writes a link or a submodule as something other than its object's bytes: refuse rather than differ
    if (type !== 'blob' || mode === '120000') throw new Error(`committedManifest — ${path} is a ${mode === '120000' ? 'symbolic link' : type}; its committed object is not the bytes a checkout holds`)
    blobs.push({ path, oid: oid! })
  }
  blobs.sort((x, y) => (x.path < y.path ? -1 : x.path > y.path ? 1 : 0))
  const out: Record<string, string> = {}
  if (blobs.length) {
    // ASKED BY OBJECT ID, which ls-tree already printed: asked as <commit>:<path>, git walks the trees once per file,
    // 14.5 s for this repository's 77,828 against 1.2 s by id (measured 2026-12-13).
    const bytes = execFileSync('git', ['cat-file', '--batch'], { cwd: root, input: blobs.map((b) => b.oid).join('\n') + '\n', maxBuffer: 1024 * 1024 * 1024 })
    let at = 0
    for (const { path, oid } of blobs) {
      const eol = bytes.indexOf(10, at)
      const header = bytes.subarray(at, eol).toString('utf8')
      const [got, , size] = header.split(' ')
      if (got !== oid || !Number.isInteger(Number(size))) throw new Error(`committedManifest — git answered "${header}" for ${path} (${oid})`)
      out[path] = digestOf(path, bytes.subarray(eol + 1, eol + 1 + Number(size)))
      at = eol + 1 + Number(size) + 1
    }
  }
  _committed.set(key, out)
  return out
}

/** fileManifest() → every covered path → content digest (order-invariant map). */
export function fileManifest(root: string = ROOT): Record<string, string> {
  const out: Record<string, string> = {}
  for (const f of listCoveredFiles(root)) out[f] = digestFile(root, f)
  return out
}

/** coversOf(manifest) → the coarse src/ and lean/ digests (deploy gate) folded from a per-file manifest */
export function coversOf(manifest: Readonly<Record<string, string>>): Record<string, string> {
  const files = Object.keys(manifest).sort()
  const out: Record<string, string> = {}
  for (const dir of COVERED) {
    const h = createHash('sha256')
    for (const f of files.filter((p) => p.startsWith(dir + '/'))) {
      h.update(f)
      h.update(manifest[f]!)
    }
    out[dir] = h.digest('hex').slice(0, 32)
  }
  return out
}

/** treeCovers() → coarse src/ and lean/ digests of a directory (deploy gate). */
export function treeCovers(root: string = ROOT): Record<string, string> {
  return coversOf(fileManifest(root))
}

/** changedFiles(want, have) → paths that moved between two manifests. */
export function changedFiles(want: Record<string, string>, have: Record<string, string>): string[] {
  const keys = new Set([...Object.keys(want), ...Object.keys(have)])
  return [...keys].filter((k) => want[k] !== have[k]).sort()
}

export function needsFullSuite(changed: readonly string[]): boolean {
  return changed.some((f) => FULL_SUITE_PREFIXES.some((p) => f.startsWith(p)))
}

export type TestRunPlan =
  | { mode: 'skip'; why: string }
  | { mode: 'full'; why: string }
  | { mode: 'delta'; files: string[]; why: string }

const RECEIPT = join(ROOT, 'gate-receipt.json')

/** planTestRun() → skip (O(1)), delta (subset), or full suite. Pure over disk + gate-receipt.json. */
export function planTestRun(root: string = ROOT): TestRunPlan {
  if (!existsSync(RECEIPT)) {
    return { mode: 'full', why: 'gate-receipt absent — no push-time proof to verify' }
  }
  const want = JSON.parse(readFileSync(RECEIPT, 'utf8')) as {
    covers?: Record<string, string>
    files?: Record<string, string>
    verified?: string[]
  }
  const haveCovers = treeCovers(root)
  // THE RECEIPT MUST HAVE VERIFIED THE THING IT IS EXCUSING. This compared the tree digests and skipped, without
  // ever reading `verified` — the field was not even in the cast, so it was structurally invisible here. A receipt
  // minted `--verified guard,build` therefore skipped the ENTIRE suite as long as the digests matched, and so did a
  // receipt verifying nothing at all. Measured by perturbation 2026-09-26: with verified stripped to [], and again
  // set to ["nothing-at-all"], planTestRun still answered skip.
  //
  // That is the false green this repository refuses everywhere else, in the one place it costs the most: the
  // certification's own decision about whether to certify. `covers` answers "is this the tree the receipt is about",
  // which is necessary and not sufficient — the sufficient half is "and did that receipt prove the tests". A digest
  // match on a receipt that proved only guard is a statement about identity, not about correctness.
  const verified = new Set(want.verified ?? [])
  // AND THE REQUIREMENT GATES EVERY SKIP ROAD, NOT THE FIRST ONE. My own control caught this a commit later: the fix
  // below guarded the `covers` branch, and a receipt with no `verified` field at all still skipped through the per-file
  // manifest road ("coarse digest drift without file drift") and through the graph road ("no test imports or reads what
  // moved"). Both of those reason about WHAT MOVED, which is a different question from whether the tests were ever
  // proved for this receipt — and only the second question can excuse running them. So every skip is funnelled through
  // one predicate — BY CONSTRUCTION, because `skip` is now returned from exactly one place and that place asks
  // `provedTests` first, so a receipt which never verified tests has no road to skipping them rather than merely
  // no road anyone has found. That is the difference between a structural limit and an audited one, and the whole
  // reason this needed fixing twice: the first version left two roads open while reading as though it had closed them.
  const provedTests = verified.has('tests')
  const skipIfProved = (why: string): TestRunPlan => provedTests
    ? { mode: 'skip', why }
    : { mode: 'full', why: `${why} — but the receipt verified ${verified.size ? [...verified].join(', ') : 'nothing'}, never tests, so the suite runs` }
  if (want.covers?.src === haveCovers.src && want.covers?.lean === haveCovers.lean) {
    if (provedTests) {
      return { mode: 'skip', why: 'gate-receipt covers this tree AND verified tests — verified O(1), suite not recomputed' }
    }
    // the tree is the receipt's own, so nothing has changed to compute a delta FROM: the honest plan is the full suite
    return {
      mode: 'full',
      why: `gate-receipt covers this tree but verified ${verified.size ? [...verified].join(', ') : 'nothing'} — tests were never proved for it, so the suite runs`,
    }
  }
  const haveFiles = fileManifest(root)
  const prior = want.files ?? {}
  if (!Object.keys(prior).length) {
    return { mode: 'full', why: 'gate-receipt has no per-file manifest — re-prove once to enable delta runs' }
  }
  const moved = changedFiles(prior, haveFiles)
  if (!moved.length) {
    return skipIfProved('per-file manifest matches — coarse digest drift without file drift')
  }
  // THE GRAPH, NOT THE PREFIX LIST (2026-09-11). needsFullSuite stays as the answer when there is no built tree to
  // read; with dist present, the import-and-reads graph names the tests that can observe the move, and a dependency
  // it cannot see is a full suite by construction (test-graph.ts). This is what makes a landing a delta.
  if (!existsSync(join(root, 'dist'))) {
    if (needsFullSuite(moved)) {
      return { mode: 'full', why: `no built tree to read and ledger or served surface moved (${moved.slice(0, 4).join(', ')}${moved.length > 4 ? '…' : ''})` }
    }
    const onlyTests = moved.every((f) => isTestSource(f))
    if (!onlyTests) return { mode: 'full', why: `no built tree to read and non-test src moved (${moved.slice(0, 4).join(', ')}${moved.length > 4 ? '…' : ''})` }
    const files = deltaTestFiles(moved)
    return files.length ? { mode: 'delta', files, why: `${files.length} test file(s) for ${moved.length} changed path(s)` } : { mode: 'full', why: 'test sources moved but no dist test files resolved' }
  }
  const graph = graphPlanOf(moved, testGraphOf(root))
  if (graph.mode === 'full') return graph
  const files = [...new Set([...graph.files, ...deltaTestFiles(moved.filter((f) => isTestSource(f)))])].sort()
  if (!files.length) {
    return skipIfProved(`no test imports or reads what moved (${moved.length} path(s), ${graph.unreached.length} unreached) — verified by graph`)
  }
  return { mode: 'delta', files, why: `${graph.why}; ${moved.length} moved path(s)` }
}
