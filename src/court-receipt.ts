// court-receipt — WHAT A GREEN COURT LEAVES, so a hook can read it instead of an ambient variable. The fuse was
// `UUIDNA_OS_MCP`: any shell that exported it skipped the pre-commit court, and the pre-push publish court with spin
// and the derived-layer diff behind it. The browser court printed the export for a human to paste, from a court that
// sat on the hosted tree, not this one. Now the CLI files a receipt per tree it judged, and a hook fuses only on a
// receipt for the tree it is asked about, from the court of the mode it would run: the daily court (QA playbook) for
// pre-commit's staged tree, the publish court with the gate-receipt arm (--court --proven) for every pushed tree.
// Pure, and free of node builtins: the CLI that files it is in the worker's import graph. The host reads and writes
// the file; this decides what it means.

/** daily: hex + court + QA playbook (pre-commit). publish: hex + court + the gate-receipt arm (pre-push's --court --proven) */
export type CourtMode = 'daily' | 'publish'

export interface CourtReceipt { tree: string; mode: CourtMode; receipt: string; at: string }

const TREE = /^[0-9a-f]{40}(?:[0-9a-f]{24})?$/

/** courtReceiptPath(root, tree) → .uuidna/court/<tree>.json, the receipt of the court that judged that tree */
export const courtReceiptPath = (root: string, tree: string): string => `${root}/.uuidna/court/${tree}.json`

/** what the host read of its directory when a court went green */
export interface CourtGround { index: string; head: string; worktreeIsIndex: boolean; indexIsHead: boolean }

/** courtTreeOf(mode, ground) → the tree a green court's receipt may be filed under, or '' when the directory it judged
 *  held other bytes. The court judges this directory, so its verdict is a tree's only when the directory is that tree:
 *  the staged tree for the daily court (what pre-commit commits), HEAD's tree for the publish court (what a push sends). */
export function courtTreeOf(mode: CourtMode, g: CourtGround): string {
  if (!g.worktreeIsIndex) return ''
  if (mode === 'daily') return TREE.test(g.index) ? g.index : ''
  return g.indexIsHead && TREE.test(g.head) ? g.head : ''
}

/** courtReceiptOf(text, tree, mode) → the receipt when it is a green court of that mode over exactly that tree, else null */
export function courtReceiptOf(text: string, tree: string, mode: CourtMode): CourtReceipt | null {
  let o: Partial<CourtReceipt>
  try { o = JSON.parse(text) as Partial<CourtReceipt> } catch { return null }
  if (!o || typeof o !== 'object' || !TREE.test(tree) || o.tree !== tree || o.mode !== mode) return null
  if (typeof o.receipt !== 'string' || o.receipt === '') return null
  return { tree, mode, receipt: o.receipt, at: typeof o.at === 'string' ? o.at : '' }
}
