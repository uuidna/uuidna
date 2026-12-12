// @non-harmonic: reads lean/*.lean and lean/claims/receipts.json from disk, and speaks to qpu's door over the network.
//
// claim-host — the host half both claim scripts share (uuidna/uuidna#25): the wings as the door cuts them, the receipt
// store, and qpu's `seal` over every stored receipt's content, sent in pieces so no single call carries the whole tree.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from '../boundary.js'
import { CLAIMS_STORE, contentsOf, wingOf, type ClaimStore, type Wing } from '../claims-door.js'
import type { SealItem } from '../vector-gate.js'
import { sealBrief } from './vector-host.js'

/** the most receipt content one `seal` call carries */
const SEAL_PIECE = 2_000_000

/** readWings(only, cuts) → every top-level wing under lean/ cut for the door (at the store's cut where it has one),
 *  and each wing that cannot be cut with why */
export function readWings(only?: ReadonlySet<string>, cuts: Readonly<Record<string, number>> = {}): { wings: Map<string, Wing>; uncut: Map<string, string> } {
  const wings = new Map<string, Wing>(), uncut = new Map<string, string>()
  const dir = join(ROOT, 'lean')
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.lean')).sort()) {
    const name = f.slice(0, -'.lean'.length)
    if (only && !only.has(name)) continue
    try { wings.set(name, wingOf(name, readFileSync(join(dir, f), 'utf8'), undefined, cuts[name])) } catch (e) { uncut.set(name, (e as Error).message) }
  }
  return { wings, uncut }
}

/** the claim receipt store, empty when none was written */
export function readClaimStore(): ClaimStore {
  const p = join(ROOT, CLAIMS_STORE)
  return existsSync(p) ? (JSON.parse(readFileSync(p, 'utf8')) as ClaimStore) : { entries: [] }
}

/** sealAll(texts) → qpu's seal of each text in order (null where the text is null), or null when qpu could not be asked */
export async function sealAll(texts: readonly (string | null)[]): Promise<(SealItem | null)[] | null> {
  const out: (SealItem | null)[] = texts.map(() => null)
  let piece: number[] = [], size = 0
  const flush = async (): Promise<void> => {
    if (!piece.length) return
    const items = await sealBrief(piece.map((i) => texts[i]!))
    piece.forEach((i, k) => { out[i] = items[k]! })
    piece = []; size = 0
  }
  try {
    for (let i = 0; i < texts.length; i++) {
      const t = texts[i]
      if (t === null || t === undefined) continue
      if (piece.length && size + t.length > SEAL_PIECE) await flush()
      piece.push(i); size += t.length
    }
    await flush()
    return out
  } catch (e) {
    process.stderr.write(`claim-host: qpu seal not reached: ${(e as Error).message}\n`)
    return null
  }
}

/** sealStore(wings, store) → qpu's seal of every stored entry's content as the wings stand today */
export const sealStore = (wings: ReadonlyMap<string, Wing>, store: ClaimStore): Promise<(SealItem | null)[] | null> =>
  sealAll(contentsOf(wings, store))
