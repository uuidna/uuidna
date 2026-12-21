// @non-harmonic: reads lean/*.lean and lean/claims/receipts.json from disk, and speaks to qpu's door over the network.
//
// claim-host — the host half both claim scripts share (uuidna/uuidna#25): the wings as the door cuts them, the receipt
// store, and qpu's `seal` over every stored receipt's content, sent in pieces so no single call carries the whole tree.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from '../boundary.js'
import { CLAIMS_STORE, SEAL_REQUEST_LIMIT, contentsOf, sealBytes, wingOf, type ClaimStore, type DeniedSeal, type Wing } from '../claims-door.js'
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
export async function sealAll(texts: readonly (string | null)[]): Promise<(SealItem | DeniedSeal | null)[] | null> {
  const out: (SealItem | DeniedSeal | null)[] = texts.map(() => null)
  let piece: number[] = [], size = 0
  const denial = (e: unknown): boolean => /mcp_access_denied/.test((e as Error).message)
  const flush = async (): Promise<void> => {
    if (!piece.length) return
    const idx = piece
    piece = []; size = 0
    try {
      const items = await sealBrief(idx.map((i) => texts[i]!))
      idx.forEach((i, k) => { out[i] = items[k]! })
    } catch (e) {
      // THE EDGE REFUSES SOME CONTENT ALONE, whatever its size (measured 2026-12-21: one receipt of 18,203 characters, a
      // 301-digit theorem, is answered HTTP 403 mcp_access_denied whole and 200 with more digits after it). A refused piece
      // is asked again one text at a time, so the refusal lands on the text that earned it and every other text keeps its
      // seal. Anything but that refusal — a network that did not answer — is still "qpu was not reached", rethrown.
      if (!denial(e)) throw e
      for (const i of idx) {
        try { out[i] = (await sealBrief([texts[i]!]))[0]! } catch (one) {
          if (!denial(one)) throw one
          out[i] = { denied: `the door's edge refuses this text alone (HTTP 403 mcp_access_denied, ${sealBytes(texts[i]!)} bytes): the content, not its size — qpu#2451` }
        }
      }
    }
  }
  try {
    for (let i = 0; i < texts.length; i++) {
      const t = texts[i]
      if (t === null || t === undefined) continue
      // a text past the door's request limit is never sent: it would be refused alone and its 403 would abort the seal of
      // every other text. It stays null, and judgeClaims names it `unsealable` with its size.
      if (sealBytes(t) > SEAL_REQUEST_LIMIT) continue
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
export const sealStore = (wings: ReadonlyMap<string, Wing>, store: ClaimStore): Promise<(SealItem | DeniedSeal | null)[] | null> =>
  sealAll(contentsOf(wings, store))
