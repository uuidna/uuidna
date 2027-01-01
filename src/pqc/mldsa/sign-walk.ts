// ML-DSA-87 signing, one stage at a time (FIPS 204 Algorithms 7, 29, 30, 35, 41, 42): the SAME computation as the
// Lean definitions in src/vector-lean.ts (MLDSA87_DEFS), written out in JS so the chained proof can name the state
// between its steps. The walk it yields is a PROPOSAL: each Lean step recomputes its stage from the state before it
// and compares with the state after, so a mistake here is a rejected step and never a wrong signature. The final
// signature is checked against the published output by the caller.
import { createHash } from 'node:crypto'

export const Q = 8380417
const ZETA = 1753
const INV256 = 8347681

type Poly = number[]
type Vec = Poly[]

const shake = (alg: 'shake128' | 'shake256', data: readonly number[], n: number): number[] =>
  [...createHash(alg, { outputLength: n }).update(Buffer.from(data)).digest()]

const brv8 = (i: number): number => { let r = 0; for (let j = 0; j < 8; j++) r = r * 2 + ((i >> j) & 1); return r }
const powMod = (b: number, e: number): number => { let r = 1n; const m = BigInt(Q); let x = BigInt(b); let k = e; while (k > 0) { if (k & 1) r = (r * x) % m; x = (x * x) % m; k >>= 1 } return Number(r) }
const ZD: number[] = Array.from({ length: 256 }, (_, i) => powMod(ZETA, brv8(i)))

export const zeroPoly = (): Poly => new Array<number>(256).fill(0)
export const addP = (a: Poly, b: Poly): Poly => a.map((x, i) => (x + b[i]!) % Q)
export const subP = (a: Poly, b: Poly): Poly => a.map((x, i) => (x + Q - b[i]!) % Q)
export const mulP = (a: Poly, b: Poly): Poly => a.map((x, i) => Number((BigInt(x) * BigInt(b[i]!)) % BigInt(Q)))
const mulMod = (x: number, y: number): number => Number((BigInt(x) * BigInt(y)) % BigInt(Q))

export function ntt(f0: Poly): Poly {
  const f = [...f0]
  for (let len = 128; len >= 1; len >>= 1) {
    const zs = ZD.slice(128 / len, 2 * (128 / len))
    zs.forEach((z, blk) => {
      const base = 2 * len * blk
      for (let j = 0; j < len; j++) {
        const t = mulMod(z, f[base + len + j]!)
        const a = f[base + j]!
        f[base + j] = (a + t) % Q
        f[base + len + j] = (a + Q - t) % Q
      }
    })
  }
  return f
}

export function invNtt(f0: Poly): Poly {
  const f = [...f0]
  for (let len = 1; len <= 128; len <<= 1) {
    const zs = ZD.slice(128 / len, 2 * (128 / len)).reverse()
    zs.forEach((z, blk) => {
      const base = 2 * len * blk
      for (let j = 0; j < len; j++) {
        const a = f[base + j]!
        const b = f[base + len + j]!
        f[base + j] = (a + b) % Q
        f[base + len + j] = mulMod(z, (b + Q - a) % Q)
      }
    })
  }
  return f.map((x) => mulMod(x, INV256))
}

/** Algorithm 30, RejNTTPoly: SHAKE128 of rho || s || r, three bytes at a time, 23 bits below q */
export function rejNtt(seed: readonly number[]): Poly {
  const s = shake('shake128', seed, 168 * 8)
  const out: number[] = []
  for (let i = 0; i + 2 < s.length && out.length < 256; i += 3) {
    const z = s[i]! + 256 * s[i + 1]! + 65536 * (s[i + 2]! % 128)
    if (z < Q) out.push(z)
  }
  return out
}

/** BitUnpack / SimpleBitUnpack: the d-bit little-endian coefficients of a polynomial */
export function decB(d: number, b: readonly number[]): Poly {
  let n = 0n
  for (let i = b.length - 1; i >= 0; i--) n = (n << 8n) | BigInt(b[i]!)
  const mask = (1n << BigInt(d)) - 1n
  return Array.from({ length: 256 }, (_, i) => Number((n >> BigInt(d * i)) & mask))
}

/** SimpleBitPack and BitPack: the d-bit little-endian coefficients of a polynomial, 32 * d bytes */
export function encP(d: number, f: Poly): number[] {
  let n = 0n
  for (let i = f.length - 1; i >= 0; i--) n = (n << BigInt(d)) | BigInt(f[i]!)
  return Array.from({ length: 32 * d }, (_, i) => Number((n >> BigInt(8 * i)) & 0xffn))
}
export const encV = (d: number, v: Vec): number[] => v.flatMap((p) => encP(d, p))

const hiRaw = (r: number): number => (r % 523776 > 261888 ? Math.trunc(r / 523776) + 1 : Math.trunc(r / 523776))
export const high = (r: number): number => { const h = hiRaw(r); return h === 16 ? 0 : h }
export const lowAbs = (r: number): number => {
  const m = r % 523776
  return hiRaw(r) === 16 ? Q - r : m > 261888 ? 523776 - m : m
}
export const normOk = (bound: number, p: Poly): boolean => p.every((c) => Math.min(c, Q - c) < bound)

/** Algorithm 29, SampleInBall, tau = 60 */
export function sampleInBall(rho: readonly number[]): Poly {
  const s = shake('shake256', rho, 408)
  let signs = 0n
  for (let i = 7; i >= 0; i--) signs = (signs << 8n) | BigInt(s[i]!)
  const rest = s.slice(8)
  const c = zeroPoly()
  let pos = 0
  for (let k = 0; k < 60; k++) {
    const i = 196 + k
    while ((rest[pos] ?? 255) > i) pos++
    const j = rest[pos]!
    c[i] = c[j]!
    c[j] = (signs >> BigInt(k)) & 1n ? Q - 1 : 1
    pos++
  }
  return c
}

/** Algorithm 20, HintBitPack */
export function hintPack(h: Vec): number[] {
  const idxs = h.map((row) => row.flatMap((x, j) => (x === 1 ? [j] : [])))
  const flat = idxs.flat()
  const counts = idxs.map((_, i) => idxs.slice(0, i + 1).reduce((a, l) => a + l.length, 0))
  return [...flat, ...new Array<number>(75 - flat.length).fill(0), ...counts]
}

/** the secret key's three NTT-domain vectors (s1, s2, t0), decoded as the Lean signer decodes them */
export function secretVectors(sk: readonly number[]): { s1h: Vec; s2h: Vec; t0h: Vec } {
  const s1h = Array.from({ length: 7 }, (_, i) => ntt(decB(3, sk.slice(128 + 96 * i, 128 + 96 * i + 96)).map((x) => (Q + 2 - x) % Q)))
  const s2h = Array.from({ length: 8 }, (_, i) => ntt(decB(3, sk.slice(800 + 96 * i, 800 + 96 * i + 96)).map((x) => (Q + 2 - x) % Q)))
  const t0h = Array.from({ length: 8 }, (_, i) => ntt(decB(13, sk.slice(1568 + 416 * i, 1568 + 416 * i + 416)).map((x) => (Q + 4096 - x) % Q)))
  return { s1h, s2h, t0h }
}

/** mu and rho'' of Algorithm 7 for the key, the message M' = 0 || |ctx| || ctx || M and the 32 bytes rnd */
export function signSeeds(sk: readonly number[], msg: readonly number[], ctx: readonly number[], rnd: readonly number[]): { rho: number[]; mu: number[]; rpp: number[] } {
  const mu = shake('shake256', [...sk.slice(64, 128), 0, ctx.length, ...ctx, ...msg], 64)
  return { rho: sk.slice(0, 32), mu, rpp: shake('shake256', [...sk.slice(32, 64), ...rnd, ...mu], 64) }
}

/** ExpandMask's y (the masking vector) and its NTT, for the attempt at kappa */
export function maskVector(rpp: readonly number[], kappa: number): { y: Vec; yh: Vec } {
  const y = Array.from({ length: 7 }, (_, r) => decB(20, shake('shake256', [...rpp, (kappa + r) % 256, Math.trunc((kappa + r) / 256)], 640)).map((x) => (524288 + Q - x) % Q))
  return { y, yh: y.map(ntt) }
}

/** row r of w = NTT^-1(A * yh), A[r][s] = RejNTTPoly(rho || s || r) */
export function wRow(rho: readonly number[], yh: Vec, r: number): Poly {
  let acc = zeroPoly()
  for (let s = 0; s < 7; s++) acc = addP(acc, mulP(rejNtt([...rho, s, r]), yh[s]!))
  return invNtt(acc)
}

/** the challenge hash c-tilde of the attempt, from mu and w */
export const challengeHash = (mu: readonly number[], w: Vec): number[] => shake('shake256', [...mu, ...encV(4, w.map((p) => p.map(high)))], 64)

/** what one attempt's checks decide: the signature body, or null when any check rejects the attempt */
export function finishAttempt(ct: readonly number[], y: Vec, w: Vec, cs1: Vec, cs2: Vec, ct0: Vec): number[] | null {
  return packAttempt(ct, y, cs1, hintsOf(w, cs2, ct0))
}

/** the hint stage of an attempt (Lean's stH): the packed hint bytes when w - c*s2 is in range, c*t0 is small and at most 75
 *  bits are set, or null when any of those rejects the attempt */
export function hintsOf(w: Vec, cs2: Vec, ct0: Vec): number[] | null {
  const r = w.map((q, i) => subP(q, cs2[i]!))
  const hh: number[][] = r.map((p, i) => p.map((x, j) => (high((x + ct0[i]![j]!) % Q) !== high(x) ? 1 : 0)))
  const hints = hh.flat().reduce<number>((a, b) => a + b, 0)
  if (!r.every((p) => p.every((c) => lowAbs(c) < 261768)) || !ct0.every((p) => normOk(261888, p)) || hints > 75) return null
  return hintPack(hh)
}

/** the last stage of an attempt (Lean's stF): the signature body from c-tilde, z = y + c*s1 and the packed hint, or null when z is too large or the hint stage rejected */
export function packAttempt(ct: readonly number[], y: Vec, cs1: Vec, hint: readonly number[] | null): number[] | null {
  const z = y.map((q, i) => addP(q, cs1[i]!))
  if (!z.every((p) => normOk(524168, p)) || hint === null) return null
  return [...ct, ...encV(20, z.map((p) => p.map((c) => (524288 + Q - c) % Q))), ...hint]
}

/** c * s for each polynomial s of a vector held in the NTT domain, back in the coefficient domain */
export const timesChallenge = (ch: Poly, v: Vec): Vec => v.map((s) => invNtt(mulP(ch, s)))

export interface SignTrace { attempts: number; signature: number[] }
/** the whole of Algorithm 7 on (sk, msg, ctx, rnd): the signature and how many attempts it took, the last one included */
export function signTrace(sk: readonly number[], msg: readonly number[], ctx: readonly number[], rnd: readonly number[]): SignTrace {
  const { rho, mu, rpp } = signSeeds(sk, msg, ctx, rnd)
  const { s1h, s2h, t0h } = secretVectors(sk)
  for (let n = 0, kappa = 0; n < 64; n++, kappa += 7) {
    const { y, yh } = maskVector(rpp, kappa)
    const w = Array.from({ length: 8 }, (_, r) => wRow(rho, yh, r))
    const ct = challengeHash(mu, w)
    const ch = ntt(sampleInBall(ct))
    const sig = finishAttempt(ct, y, w, timesChallenge(ch, s1h), timesChallenge(ch, s2h), timesChallenge(ch, t0h))
    if (sig) return { attempts: n + 1, signature: sig }
  }
  throw new Error('ML-DSA-87 signing: no attempt within 64 was accepted')
}

// ── THE STATES BETWEEN THE LEAN STEPS ──
// A state is a Lean list of numbers. A polynomial vector is ONE number: each coefficient in three bytes, most
// significant first, the polynomials one after the other (Lean's pv / uv). mu, rho'' and c-tilde are their bytes read
// as a number (Lean's word / bytesOf). Entries: 0 mu, 1 rho'', 2 s1, 3 s2, 4 t0 (NTT domain), 5 kappa, then the
// attempt's own: 6 y, 7 NTT(y), 8..11 w in four pairs of rows, 12 c-tilde, 13 NTT(c), 14 c*s1, 15 c*s2, 16 c*t0, 17 the packed hint plus one (0 when the hint stage rejected).
const hexOf = (b: readonly number[]): string => '0x' + b.map((x) => x.toString(16).padStart(2, '0')).join('')
const packV = (v: Vec): string => hexOf(v.flatMap((p) => p.flatMap((c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255])))
const listOf = (xs: readonly string[]): string => `[${xs.join(', ')}]`

export const STAGES_PER_ATTEMPT = 10
export const PREP_STEPS = 3

/** the states of the whole signature, from `[]` to the signature as one number, and the signature's bytes */
export function signStates(sk: readonly number[], msg: readonly number[], ctx: readonly number[], rnd: readonly number[]): { states: string[]; signature: number[]; attempts: number } {
  const { rho, mu, rpp } = signSeeds(sk, msg, ctx, rnd)
  const { s1h, s2h, t0h } = secretVectors(sk)
  const s1p = packV(s1h)
  const states: string[] = ['[]']
  states.push(listOf([hexOf(mu), hexOf(rpp), s1p]))
  states.push(listOf([hexOf(mu), hexOf(rpp), s1p, packV(s2h)]))
  const fixed = [hexOf(mu), hexOf(rpp), s1p, packV(s2h), packV(t0h)]
  states.push(listOf([...fixed, '0']))
  for (let n = 0, kappa = 0; n < 64; n++, kappa += 7) {
    const base = [...fixed, String(kappa)]
    const { y, yh } = maskVector(rpp, kappa)
    let cur = [...base, packV(y), packV(yh)]
    states.push(listOf(cur))
    const w: Vec = []
    for (let g = 0; g < 4; g++) {
      const rows = [wRow(rho, yh, 2 * g), wRow(rho, yh, 2 * g + 1)]
      w.push(...rows)
      cur = [...cur, packV(rows)]
      states.push(listOf(cur))
    }
    const ct = challengeHash(mu, w)
    const ch = ntt(sampleInBall(ct))
    const cs1 = timesChallenge(ch, s1h)
    cur = [...cur, hexOf(ct), packV([ch]), packV(cs1)]
    states.push(listOf(cur))
    const cs2 = timesChallenge(ch, s2h)
    cur = [...cur, packV(cs2)]
    states.push(listOf(cur))
    const ct0 = timesChallenge(ch, t0h)
    cur = [...cur, packV(ct0)]
    states.push(listOf(cur))
    const hint = hintsOf(w, cs2, ct0)
    cur = [...cur, hint ? '0x' + (BigInt(hexOf(hint)) + 1n).toString(16) : '0']
    states.push(listOf(cur))
    const sig = packAttempt(ct, y, cs1, hint)
    if (sig) {
      states.push(listOf([hexOf(sig)]))
      return { states, signature: sig, attempts: n + 1 }
    }
    states.push(listOf([...base.slice(0, 5), String(kappa + 7)]))
  }
  throw new Error('ML-DSA-87 signing: no attempt within 64 was accepted')
}

// ── VERIFICATION, THE SAME WAY (Algorithm 8): a verdict is [1] or [0]; the states before it are 0 t1 (NTT domain, times 2^13),
// 1 z (NTT domain), 2 NTT(c), then 3..6 the rows of w' in four pairs ──
const useHint = (h: number, r: number): number => {
  const m = r % 523776
  const lowPos = hiRaw(r) !== 16 && m > 0 && m <= 261888
  return h === 1 ? (lowPos ? (high(r) + 1) % 16 : (high(r) + 15) % 16) : high(r)
}
/** Algorithm 21, HintBitUnpack: the eight rows, or null for a malformed hint */
function hintRows(y: readonly number[]): Vec | null {
  const rows: Vec = []
  let idx = 0
  for (let i = 0; i < 8; i++) {
    const lim = y[75 + i]!
    if (lim < idx || lim > 75) return null
    const idxs = y.slice(idx, lim)
    if (!idxs.every((a, k) => k === 0 || idxs[k - 1]! < a)) return null
    rows.push(Array.from({ length: 256 }, (_, j) => (idxs.includes(j) ? 1 : 0)))
    idx = lim
  }
  return y.slice(0, 75).slice(idx).every((b) => b === 0) ? rows : null
}

export const VERIFY_PREP_STEPS = 2
export const VERIFY_ROW_STEPS = 4
export const VERIFY_STEPS = VERIFY_PREP_STEPS + VERIFY_ROW_STEPS + 1

/** the states of one verification, from `[]` to the verdict */
export function verifyStates(pk: readonly number[], msg: readonly number[], ctx: readonly number[], sig: readonly number[]): { states: string[]; verdict: boolean } {
  const rho = pk.slice(0, 32)
  const t1h = Array.from({ length: 8 }, (_, i) => ntt(decB(10, pk.slice(32 + 320 * i, 32 + 320 * i + 320)).map((x) => (x * 8192) % Q)))
  const ct = sig.slice(0, 64)
  const z = Array.from({ length: 7 }, (_, i) => decB(20, sig.slice(64 + 640 * i, 64 + 640 * i + 640)).map((x) => (524288 + Q - x) % Q))
  const zh = z.map(ntt)
  const ch = ntt(sampleInBall(ct))
  const states: string[] = ['[]']
  let cur = [packV(t1h)]
  states.push(listOf(cur))
  cur = [...cur, packV(zh), packV([ch])]
  states.push(listOf(cur))
  const wr: Vec = []
  for (let g = 0; g < VERIFY_ROW_STEPS; g++) {
    const rows = [2 * g, 2 * g + 1].map((r) => {
      let acc = zeroPoly()
      for (let s = 0; s < 7; s++) acc = addP(acc, mulP(rejNtt([...rho, s, r]), zh[s]!))
      return invNtt(subP(acc, mulP(ch, t1h[r]!)))
    })
    wr.push(...rows)
    cur = [...cur, packV(rows)]
    states.push(listOf(cur))
  }
  const h = hintRows(sig.slice(4544))
  let verdict = false
  if (h) {
    const w1 = wr.map((p, i) => p.map((x, j) => useHint(h[i]![j]!, x)))
    const mu = shake('shake256', [...shake('shake256', pk, 64), 0, ctx.length, ...ctx, ...msg], 64)
    verdict = z.every((p) => normOk(524168, p)) && ct.every((b, k) => b === shake('shake256', [...mu, ...encV(4, w1)], 64)[k])
  }
  states.push(listOf([verdict ? '0x01' : '0x00']))
  return { states, verdict }
}
