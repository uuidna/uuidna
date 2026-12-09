// deploy-receipt — the proof that a tree was deployed green on this machine before it is committed or pushed.
// The captain, 2026-12-08: "push comes after deploy via hook and not manually", beside the standing "always deploy
// green before commit and push". `ship --local` writes one receipt per git tree it served green. pre-commit reads the
// receipt of the staged tree; pre-push reads the receipt of each pushed commit's tree. A tree id is git's own
// address of the bytes (`git write-tree`, `<commit>^{tree}`), so a receipt names exactly what was deployed: never a
// branch, never a date, never a working tree that other sessions are still editing.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

/** where the receipts live, under the repository root; `.uuidna/` is ignored by git */
export const DEPLOY_RECEIPTS = join('.uuidna', 'deploy')

/** one green local deploy: the tree served, the newest sealed key the local edge answered, and the address it
 *  answered with (equal to the ledger's: the double proof, against localhost) */
export interface DeployReceipt {
  tree: string
  green: true
  key: string
  address: string
  door: string
  at: string
}

/** a git object id: sha1 (40 hex) or sha256 (64 hex) */
const TREE = /^[0-9a-f]{40}(?:[0-9a-f]{24})?$/

export const isTreeId = (tree: string): boolean => TREE.test(tree)

/** deployReceiptPath(root, tree) → the receipt file for that tree; refuses anything that is not a tree id */
export function deployReceiptPath(root: string, tree: string): string {
  if (!isTreeId(tree)) throw new Error(`deploy-receipt — not a git tree id: ${JSON.stringify(tree)}`)
  return join(root, DEPLOY_RECEIPTS, `${tree}.json`)
}

/** readDeployReceipt(root, tree) → the green receipt for exactly this tree, or null. A receipt whose tree field
 *  differs from its file name, or that is not green, is no receipt. */
export function readDeployReceipt(root: string, tree: string): DeployReceipt | null {
  const file = deployReceiptPath(root, tree)
  if (!existsSync(file)) return null
  let r: Partial<DeployReceipt>
  try { r = JSON.parse(readFileSync(file, 'utf8')) as Partial<DeployReceipt> } catch { return null }
  const ok = r.tree === tree && r.green === true && typeof r.key === 'string' && r.key.length > 0 &&
    typeof r.address === 'string' && r.address.length > 0 && typeof r.door === 'string' && typeof r.at === 'string'
  return ok ? (r as DeployReceipt) : null
}

/** writeDeployReceipt(root, receipt) → the file written. Only a green deploy writes; a red one writes nothing. */
export function writeDeployReceipt(root: string, r: DeployReceipt): string {
  const file = deployReceiptPath(root, r.tree)
  if (r.green !== true || !r.key || !r.address) throw new Error('deploy-receipt — only a green deploy with its proof writes a receipt')
  mkdirSync(join(root, DEPLOY_RECEIPTS), { recursive: true })
  writeFileSync(file, JSON.stringify(r, null, 2) + '\n')
  return file
}
