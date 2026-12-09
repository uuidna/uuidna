// local-deploy · the pure functions of `deploy-run --local` (uuidna/uuidna#22).
// Terms: TOML v1.0.0 (table, array of tables, basic string) · Wrangler configuration (main, build, assets.directory) ·
// git tree object · ECMA-48 SGR · src/deploy-receipt.ts DeployReceipt.
import { isTreeId, type DeployReceipt } from './deploy-receipt.js'

/** TOML v1.0.0 basic string; its escapes are RFC 8259 §7's */
const tomlString = (s: string): string => JSON.stringify(s)

/** TOML v1.0.0 table header and array-of-tables header, with an optional comment */
const HEADER = /^\s*\[\[?\s*([^\]]+?)\s*\]\]?\s*(?:#.*)?$/

/** Wrangler configuration less its `build` table, with `main` and `assets.directory` absolute; every other line kept */
export function localWranglerConfigOf(toml: string, at: { main: string; assets: string }): string {
  const out: string[] = []
  let table = ''
  let main = false
  let directory = false
  for (const line of toml.split('\n')) {
    const header = HEADER.exec(line)
    if (header) table = header[1]!
    if (table === 'build') continue
    if (table === '' && /^\s*main\s*=/.test(line)) { out.push(`main = ${tomlString(at.main)}`); main = true; continue }
    if (table === 'assets' && /^\s*directory\s*=/.test(line)) { out.push(`directory = ${tomlString(at.assets)}`); directory = true; continue }
    out.push(line)
  }
  if (!main) throw new Error('local-deploy — the wrangler config names no main, so the local edge has no worker to serve')
  if (!directory) throw new Error('local-deploy — the wrangler config names no [assets] directory, so the local edge has no assets to serve')
  return out.join('\n')
}

/** argv `--out <directory>`, else the fallback */
export function siteOutOf(argv: readonly string[], fallback: string): string {
  const i = argv.indexOf('--out')
  if (i < 0) return fallback
  const dir = argv[i + 1]
  if (!dir || dir.startsWith('--')) throw new Error('copy-lean-to-site — --out names no directory')
  return dir
}

/** argv `--tree <git tree object id>`, else null: the index (git write-tree) */
export function deployTreeOf(argv: readonly string[]): string | null {
  const i = argv.indexOf('--tree')
  if (i < 0) return null
  const tree = argv[i + 1] ?? ''
  if (!isTreeId(tree)) throw new Error(`deploy-run --local — --tree names no tree id: ${JSON.stringify(tree)} (git write-tree, or git rev-parse <commit>^{tree})`)
  return tree
}

/** ECMA-48 SGR control sequence */
const ANSI = new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, 'g')

/** miniflare's `Ready on <url>` log line → the url's port; any other line → null */
export function readyPortOf(line: string): number | null {
  const m = /\bReady on https?:\/\/(?:\[[^\]]+\]|[^\s:/]+):(\d+)/.exec(line.replace(ANSI, ''))
  return m ? Number(m[1]) : null
}

/** a ledger row: key, address, name */
export interface Sealed { key: string; address: string; name: string }

/** the last key of lean/wave-queue.json `accepted` that the ledger holds, else null */
export function newestSealedKeyOf(accepted: readonly { key: string }[], byKey: ReadonlyMap<string, { key: string; address: string; name?: unknown }>): Sealed | null {
  for (let i = accepted.length - 1; i >= 0; i--) {
    const t = byKey.get(accepted[i]!.key)
    if (t) return { key: t.key, address: t.address, name: String(t.name ?? '') }
  }
  return null
}

/** an exit's metadata for the next command: tree, verdict, receipt, next */
export interface LocalExit { tree: string | null; green: boolean; receipt: string | null; next: string }

/** green → the receipt and who reads it (for the index, the pathspec commit's pre-commit; for a named tree, the hook
 *  chain step that named it); red → no receipt, and the rerun naming the failure */
export function localExitOf(r: { tree: string | null; named: boolean; receipt: string | null; failed: string | null }): LocalExit {
  if (r.receipt && !r.failed) {
    const next = r.named ? `the hook chain step that named tree ${r.tree} (pre-commit or pre-push) reads ${r.receipt}`
      : `git commit -m "<what changed>" -- <paths>   # pre-commit reads ${r.receipt}, then the hook chain pushes`
    return { tree: r.tree, green: true, receipt: r.receipt, next }
  }
  if (!r.failed) throw new Error('local-deploy — an exit is neither green with a receipt nor red with a failure')
  return { tree: r.tree, green: false, receipt: null, next: `npm run ship:local   # once this is cleared: ${r.failed}` }
}

/** the DeployReceipt iff the local edge's address for the key equals the ledger's, else null */
export function localReceiptOf(p: { tree: string; key: string; ledger: string; edge: string; door: string; at: string }): DeployReceipt | null {
  if (!isTreeId(p.tree) || !p.key || !p.ledger || p.edge !== p.ledger) return null
  return { tree: p.tree, green: true, key: p.key, address: p.ledger, door: p.door, at: p.at }
}
