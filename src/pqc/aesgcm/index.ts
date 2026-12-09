// pqc/aesgcm — AES-256-GCM (FIPS 197, NIST SP 800-38D) in pure TypeScript: CNSA 2.0's symmetric cipher, for a Worker, a
// browser and a test alike, with no host crypto. Only the CNSA parameters are served: a 256-bit key, a 96-bit nonce and a
// 128-bit tag. The S-box is computed from its definition (the multiplicative inverse in GF(2^8) followed by the affine
// map), never typed, so the table cannot drift from the standard. Table lookups are not constant-time on every engine;
// this is the cipher of a sealed record, and the tests hold it to the runtime's OpenSSL byte for byte.

export const AES_256_KEY_BYTES = 32
export const GCM_NONCE_BYTES = 12
export const GCM_TAG_BYTES = 16
const ROUNDS = 14

// ── THE S-BOX, FROM ITS DEFINITION ───────────────────────────────────────────────────────────────────────────────────
// p walks GF(2^8)* by multiplying by 3 and q by dividing by 3, so q is p's inverse at every step; the affine map of
// FIPS 197 §5.1.1 is applied to q. 0 has no inverse and maps to 0x63.
const SBOX = new Uint8Array(256)
{
  let p = 1, q = 1
  do {
    p = (p ^ ((p << 1) & 0xff) ^ (p & 0x80 ? 0x1b : 0)) & 0xff
    q ^= q << 1; q ^= q << 2; q ^= q << 4; q &= 0xff
    if (q & 0x80) q ^= 0x09
    const rot = (x: number, s: number): number => ((x << s) | (x >> (8 - s))) & 0xff
    SBOX[p] = (q ^ rot(q, 1) ^ rot(q, 2) ^ rot(q, 3) ^ rot(q, 4) ^ 0x63) & 0xff
  } while (p !== 1)
  SBOX[0] = 0x63
}
const xtime = (b: number): number => ((b << 1) ^ (b & 0x80 ? 0x1b : 0)) & 0xff

// ── THE KEY SCHEDULE (FIPS 197 §5.2, Nk = 8) ─────────────────────────────────────────────────────────────────────────
function expandKey(key: Uint8Array): Uint8Array {
  const w = new Uint8Array(16 * (ROUNDS + 1))
  w.set(key)
  let rcon = 1
  for (let i = 32; i < w.length; i += 4) {
    let t0 = w[i - 4]!, t1 = w[i - 3]!, t2 = w[i - 2]!, t3 = w[i - 1]!
    if (i % 32 === 0) {
      const r = t0
      t0 = SBOX[t1]! ^ rcon; t1 = SBOX[t2]!; t2 = SBOX[t3]!; t3 = SBOX[r]!
      rcon = xtime(rcon)
    } else if (i % 32 === 16) {
      t0 = SBOX[t0]!; t1 = SBOX[t1]!; t2 = SBOX[t2]!; t3 = SBOX[t3]!
    }
    w[i] = w[i - 32]! ^ t0; w[i + 1] = w[i - 31]! ^ t1; w[i + 2] = w[i - 30]! ^ t2; w[i + 3] = w[i - 29]! ^ t3
  }
  return w
}

// ── ONE BLOCK (FIPS 197 §5.1) ────────────────────────────────────────────────────────────────────────────────────────
function encryptBlock(w: Uint8Array, input: Uint8Array): Uint8Array {
  const s = new Uint8Array(16)
  for (let i = 0; i < 16; i++) s[i] = input[i]! ^ w[i]!
  const t = new Uint8Array(16)
  for (let round = 1; round <= ROUNDS; round++) {
    // SubBytes and ShiftRows together: column c of the result takes row r from column c + r
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) t[4 * c + r] = SBOX[s[4 * ((c + r) % 4) + r]!]!
    if (round < ROUNDS) {
      for (let c = 0; c < 4; c++) {
        const a0 = t[4 * c]!, a1 = t[4 * c + 1]!, a2 = t[4 * c + 2]!, a3 = t[4 * c + 3]!, all = a0 ^ a1 ^ a2 ^ a3
        s[4 * c] = a0 ^ all ^ xtime(a0 ^ a1)
        s[4 * c + 1] = a1 ^ all ^ xtime(a1 ^ a2)
        s[4 * c + 2] = a2 ^ all ^ xtime(a2 ^ a3)
        s[4 * c + 3] = a3 ^ all ^ xtime(a3 ^ a0)
      }
    } else s.set(t)
    for (let i = 0; i < 16; i++) s[i] ^= w[16 * round + i]!
  }
  return s
}

// ── GHASH (SP 800-38D §6.4): multiplication in GF(2^128), the block read most significant bit first ─────────────────
const words = (b: Uint8Array, o = 0): number[] =>
  [0, 4, 8, 12].map((k) => ((b[o + k]! << 24) | (b[o + k + 1]! << 16) | (b[o + k + 2]! << 8) | b[o + k + 3]!) >>> 0)

function gfMul(x: number[], y: number[]): number[] {
  let z0 = 0, z1 = 0, z2 = 0, z3 = 0
  let v0 = y[0]!, v1 = y[1]!, v2 = y[2]!, v3 = y[3]!
  for (let i = 0; i < 128; i++) {
    if ((x[i >>> 5]! >>> (31 - (i & 31))) & 1) { z0 ^= v0; z1 ^= v1; z2 ^= v2; z3 ^= v3 }
    const lsb = v3 & 1
    v3 = ((v3 >>> 1) | (v2 << 31)) >>> 0
    v2 = ((v2 >>> 1) | (v1 << 31)) >>> 0
    v1 = ((v1 >>> 1) | (v0 << 31)) >>> 0
    v0 = (v0 >>> 1) ^ (lsb ? 0xe1000000 : 0)
  }
  return [z0 >>> 0, z1 >>> 0, z2 >>> 0, z3 >>> 0]
}

function ghash(h: number[], aad: Uint8Array, ct: Uint8Array): number[] {
  let y = [0, 0, 0, 0]
  const absorb = (data: Uint8Array): void => {
    for (let o = 0; o < data.length; o += 16) {
      const block = new Uint8Array(16)
      block.set(data.subarray(o, o + 16))
      const x = words(block)
      y = gfMul([y[0]! ^ x[0]!, y[1]! ^ x[1]!, y[2]! ^ x[2]!, y[3]! ^ x[3]!], h)
    }
  }
  absorb(aad)
  absorb(ct)
  // the lengths block: len(A) and len(C) in bits, 64 bits each
  const bits = (n: number): [number, number] => [(n / 0x20000000) >>> 0, (n << 3) >>> 0]
  const [ah, al] = bits(aad.length), [ch, cl] = bits(ct.length)
  return gfMul([y[0]! ^ ah, y[1]! ^ al, y[2]! ^ ch, y[3]! ^ cl], h)
}

// ── GCM (SP 800-38D §7) ──────────────────────────────────────────────────────────────────────────────────────────────
function check(key: Uint8Array, nonce: Uint8Array): void {
  if (key.length !== AES_256_KEY_BYTES) throw new Error(`aes-256-gcm: the key is ${key.length} bytes; CNSA 2.0's AES-256 takes 32`)
  if (nonce.length !== GCM_NONCE_BYTES) throw new Error(`aes-256-gcm: the nonce is ${nonce.length} bytes; this cipher takes 12 (96 bits)`)
}

/** gctr(w, j0, data) → data XOR the keystream from inc32(J0) on (SP 800-38D §6.5) */
function gctr(w: Uint8Array, j0: Uint8Array, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(data.length)
  const counter = j0.slice()
  for (let o = 0; o < data.length; o += 16) {
    for (let i = 15; i >= 12; i--) { counter[i] = (counter[i]! + 1) & 0xff; if (counter[i] !== 0) break }
    const ks = encryptBlock(w, counter)
    const end = o + 16 < data.length ? o + 16 : data.length
    for (let i = o; i < end; i++) out[i] = data[i]! ^ ks[i - o]!
  }
  return out
}

function tagOf(w: Uint8Array, j0: Uint8Array, aad: Uint8Array, ct: Uint8Array): Uint8Array {
  const h = words(encryptBlock(w, new Uint8Array(16)))
  const s = ghash(h, aad, ct)
  const e = encryptBlock(w, j0)
  const tag = new Uint8Array(16)
  for (let k = 0; k < 4; k++) for (let b = 0; b < 4; b++) tag[4 * k + b] = e[4 * k + b]! ^ ((s[k]! >>> (24 - 8 * b)) & 0xff)
  return tag
}

const j0Of = (nonce: Uint8Array): Uint8Array => { const j = new Uint8Array(16); j.set(nonce); j[15] = 1; return j }

/** aes256GcmEncrypt(key, nonce, plaintext, aad?) → the ciphertext and its 16-byte tag (SP 800-38D GCM-AE) */
export function aes256GcmEncrypt(key: Uint8Array, nonce: Uint8Array, plaintext: Uint8Array, aad: Uint8Array = new Uint8Array(0)): { ct: Uint8Array; tag: Uint8Array } {
  check(key, nonce)
  const w = expandKey(key), j0 = j0Of(nonce)
  const ct = gctr(w, j0, plaintext)
  return { ct, tag: tagOf(w, j0, aad, ct) }
}

/** aes256GcmDecrypt(key, nonce, ct, tag, aad?) → the plaintext, or a throw when the tag does not authenticate (GCM-AD) */
export function aes256GcmDecrypt(key: Uint8Array, nonce: Uint8Array, ct: Uint8Array, tag: Uint8Array, aad: Uint8Array = new Uint8Array(0)): Uint8Array {
  check(key, nonce)
  if (tag.length !== GCM_TAG_BYTES) throw new Error(`aes-256-gcm: the tag is ${tag.length} bytes; this cipher takes 16`)
  const w = expandKey(key), j0 = j0Of(nonce)
  const expect = tagOf(w, j0, aad, ct)
  let diff = 0
  for (let i = 0; i < 16; i++) diff |= expect[i]! ^ tag[i]!
  if (diff !== 0) throw new Error('aes-256-gcm: the tag does not authenticate the ciphertext, nonce and AAD')
  return gctr(w, j0, ct)
}
