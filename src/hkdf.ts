// hkdf — HKDF-SHA256 and HKDF-SHA384 (RFC 5869) in pure TypeScript. Builds on ./sha256's HMAC and ./sha512's SHA-384;
// no native crypto.
import { hmacSha256 } from './sha256.js'
import { sha384 } from './sha512.js'

const cat = (...a: Uint8Array[]): Uint8Array => {
  const t = new Uint8Array(a.reduce((s, x) => s + x.length, 0))
  let o = 0
  for (const x of a) { t.set(x, o); o += x.length }
  return t
}

/** hkdfExtract(salt, ikm) → PRK. Salt may be empty (RFC 5869 uses HashLen zeros). */
export function hkdfExtract(salt: Uint8Array, ikm: Uint8Array): Uint8Array {
  return hmacSha256(salt.length ? salt : new Uint8Array(32), ikm)
}

/** hkdfExpand(prk, info, len) → OKM of len bytes (max 255 × HashLen). */
export function hkdfExpand(prk: Uint8Array, info: Uint8Array, len: number): Uint8Array {
  const hashLen = 32
  const n = ((len + hashLen - 1) / hashLen) | 0
  if (n > 255) throw new Error(`hkdf: len ${len} exceeds 255 blocks`)
  const out = new Uint8Array(n * hashLen)
  let prev: Uint8Array = new Uint8Array(0)
  for (let i = 1; i <= n; i++) {
    prev = hmacSha256(prk, cat(prev, info, new Uint8Array([i])))
    out.set(prev, (i - 1) * hashLen)
  }
  return out.slice(0, len)
}

/** hkdfSha256(ikm, salt, info, len) → RFC 5869 HKDF one-shot (extract then expand). */
export function hkdfSha256(ikm: Uint8Array, salt: Uint8Array, info: string | Uint8Array, len: number): Uint8Array {
  const inf = typeof info === 'string' ? new TextEncoder().encode(info) : info
  return hkdfExpand(hkdfExtract(salt, ikm), inf, len)
}

// ── THE CNSA 2.0 HASH: HMAC-SHA384 (RFC 2104, FIPS 198-1) and HKDF-SHA384 (RFC 5869) over ./sha512's SHA-384 ──────────
const SHA384_BLOCK = 128
const SHA384_LEN = 48

/** hmacSha384(key, msg) → the 48-byte HMAC-SHA384; a key longer than the 128-byte block is hashed first */
export function hmacSha384(key: Uint8Array, msg: Uint8Array): Uint8Array {
  const k = new Uint8Array(SHA384_BLOCK)
  k.set(key.length > SHA384_BLOCK ? sha384(key) : key)
  const pad = (x: number): Uint8Array => k.map((b) => b ^ x)
  return sha384(cat(pad(0x5c), sha384(cat(pad(0x36), msg))))
}

/** hkdfSha384(ikm, salt, info, len) → RFC 5869 HKDF over HMAC-SHA384 (an empty salt is HashLen zeros; at most 255 × 48 bytes) */
export function hkdfSha384(ikm: Uint8Array, salt: Uint8Array, info: string | Uint8Array, len: number): Uint8Array {
  const inf = typeof info === 'string' ? new TextEncoder().encode(info) : info
  const n = ((len + SHA384_LEN - 1) / SHA384_LEN) | 0
  if (n > 255) throw new Error(`hkdf: len ${len} exceeds 255 blocks`)
  const prk = hmacSha384(salt.length ? salt : new Uint8Array(SHA384_LEN), ikm)
  const out = new Uint8Array(n * SHA384_LEN)
  let prev: Uint8Array = new Uint8Array(0)
  for (let i = 1; i <= n; i++) {
    prev = hmacSha384(prk, cat(prev, inf, new Uint8Array([i])))
    out.set(prev, (i - 1) * SHA384_LEN)
  }
  return out.slice(0, len)
}
