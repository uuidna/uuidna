#!/usr/bin/env node
// @non-harmonic: reads and rewrites the vector catalog files and the pinned ACVP file on disk.
//
// acvp-to-catalog — moves the pinned NIST cases a Lean port already decides out of src/tests/vectors-cnsa-acvp.json
// into their product's catalog file (uuidna/uuidna#26, #35): the AES-256-GCM encrypt cases (the ciphertext and the tag,
// by their CAVP Count) into aes-256-gcm.json, and the whole-byte SHA2-384 AFT cases (by their tcId) into sha-384.json.
// A case enters with the document that publishes it (its source names the file and the case), a case the catalog
// already holds is not entered twice, and what it moves leaves the pinned file, so each vector has one home. What no
// port decides yet stays in the pinned file, owed to Lean: ML-KEM-1024, ML-DSA-87, the SHA-384 Monte Carlo
// checkpoints and the AES-256-GCM decrypt cases. Run it once; run again it moves nothing.
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from '../boundary.js'
import { recordExit } from './exit-out.js'

type Json = Record<string, unknown>
const read = (p: string): Json => JSON.parse(readFileSync(join(ROOT, p), 'utf8')) as Json
const write = (p: string, d: Json): void => writeFileSync(join(ROOT, p), JSON.stringify(d, null, 2) + '\n')
const text = (x: unknown): string => (typeof x === 'string' ? x : String(x ?? ''))

interface Variant { options: Record<string, string>; input: Record<string, string>; output: string }
const keyOf = (v: Variant): string => `${v.options.source}|${v.options.case}|${v.options.part ?? ''}`

const PINNED = 'src/tests/vectors-cnsa-acvp.json'
const pinned = read(PINNED)
const aes = pinned.aesGcm256 as { encrypt: Json[]; decrypt: Json[] }
const sha = pinned.sha384 as { aft: Json[]; mct: Json }

const gcm = read('src/tests/vectors/aes-256-gcm.json')
const gcmHeld = new Set((gcm.variants as Variant[]).map(keyOf))
let gcmAdded = 0
for (const c of aes.encrypt) {
  const source = `NIST CAVP ${text(c.file)} Count ${text(c.count)}`
  const shape = `ptLen ${text(c.ptLen)} aadLen ${text(c.aadLen)}`
  const input = { key: text(c.key), nonce: text(c.iv), aad: text(c.aad), plaintext: text(c.pt) }
  const parts: [string, string][] = text(c.ct) ? [['ciphertext', text(c.ct)], ['tag', text(c.tag)]] : [['tag', text(c.tag)]]
  for (const [part, output] of parts) {
    const v: Variant = { options: { source, case: `${shape} ${part}`, part }, input, output }
    if (gcmHeld.has(keyOf(v))) continue
    ;(gcm.variants as Variant[]).push(v)
    gcmHeld.add(keyOf(v))
    gcmAdded++
  }
}
// the decryption cases: an authentic one is the same statement as its encryption (the plaintext's ciphertext and tag);
// a forged one (no plaintext) is a tag the ciphertext does not authenticate, a statement of its own: part 'forged'
for (const c of aes.decrypt) {
  const source = `NIST CAVP ${text(c.file)} Count ${text(c.count)}`
  const shape = `ptLen ${text(c.ptLen)} aadLen ${text(c.aadLen)}`
  const key = text(c.key), nonce = text(c.iv), aad = text(c.aad)
  const authentic = typeof c.pt === 'string'
  const entries: [string, Record<string, string>, string][] = authentic
    ? [...(text(c.ct) ? [['ciphertext', { key, nonce, aad, plaintext: text(c.pt) }, text(c.ct)] as [string, Record<string, string>, string]] : []), ['tag', { key, nonce, aad, plaintext: text(c.pt) }, text(c.tag)]]
    : [['forged', { key, nonce, aad, ciphertext: text(c.ct) }, text(c.tag)]]
  for (const [part, input, output] of entries) {
    const v: Variant = { options: { source, case: `decrypt count ${text(c.count)} ${shape} ${part}`, part }, input, output }
    if (gcmHeld.has(keyOf(v))) continue
    ;(gcm.variants as Variant[]).push(v)
    gcmHeld.add(keyOf(v))
    gcmAdded++
  }
}
write('src/tests/vectors/aes-256-gcm.json', gcm)

const sha384 = read('src/tests/vectors/sha-384.json')
const shaHeld = new Set((sha384.variants as Variant[]).map((v) => v.options.source))
let shaAdded = 0
for (const c of sha.aft) {
  const source = `ACVP SHA2-384-1.0 tcId ${text(c.tcId)}`
  if (Number(c.len) % 8 !== 0 || shaHeld.has(source)) continue
  ;(sha384.variants as Variant[]).push({ options: { source, case: `len ${text(c.len)} bits` }, input: { message: text(c.msg).toLowerCase() }, output: text(c.md).toLowerCase() })
  shaHeld.add(source)
  shaAdded++
}
write('src/tests/vectors/sha-384.json', sha384)

// the SHA2-384 Monte Carlo checkpoints: each checkpoint is a variant that starts from the seed the one before it ended
// at (the first from the test's seed), so a checkpoint is a published output a port proves from a published input
const mctFile = read('src/tests/vectors/sha-384-mct.json')
const mctHeld = new Set((mctFile.variants as Variant[]).map((v) => v.options.case))
const mct = sha.mct as { tcId?: number; seed?: string; checkpoints?: string[] }
let mctAdded = 0
if (mct.seed && mct.checkpoints) {
  let seed = text(mct.seed).toLowerCase()
  mct.checkpoints.forEach((cp, i) => {
    const caseName = `tcId ${text(mct.tcId)} checkpoint ${i + 1}`
    if (!mctHeld.has(caseName)) {
      ;(mctFile.variants as Variant[]).push({ options: { source: 'ACVP SHA2-384-1.0 Monte Carlo', case: caseName }, input: { seed }, output: text(cp).toLowerCase() })
      mctAdded++
    }
    seed = text(cp).toLowerCase()
  })
}
write('src/tests/vectors/sha-384-mct.json', mctFile)

// ML-KEM-1024 (FIPS 203, ACVP ML-KEM-keyGen/encapDecap-FIPS203): a case is its published inputs and the output of each part
const kemFile = read('src/tests/vectors/ml-kem-1024.json')
const kemHeld = new Set((kemFile.variants as Variant[]).map(keyOf))
const kem = pinned.mlKem1024 as Record<string, Json[]>
let kemAdded = 0
const kemAdd = (tc: Json, kind: string, parts: [string, Record<string, string>, string][]): void => {
  for (const [part, input, output] of parts) {
    const v: Variant = { options: { source: `ACVP ML-KEM-${kind}-FIPS203 tcId ${text(tc.tcId)}`, case: `tcId ${text(tc.tcId)} ${kind} ${part}`, part }, input, output }
    if (kemHeld.has(keyOf(v))) continue
    ;(kemFile.variants as Variant[]).push(v)
    kemHeld.add(keyOf(v))
    kemAdded++
  }
}
const lc = (x: unknown): string => text(x).toLowerCase()
for (const c of kem.keyGen ?? []) kemAdd(c, 'keyGen', [['encapsulation-key', { d: lc(c.d), z: lc(c.z) }, lc(c.ek)], ['decapsulation-key', { d: lc(c.d), z: lc(c.z) }, lc(c.dk)]])
for (const c of kem.encapsulation ?? []) kemAdd(c, 'encapDecap', [['ciphertext', { ek: lc(c.ek), m: lc(c.m) }, lc(c.c)], ['shared-secret', { ek: lc(c.ek), m: lc(c.m) }, lc(c.k)]])
for (const c of kem.decapsulation ?? []) kemAdd(c, 'decapsulation', [['decapsulation', { dk: lc(c.dk), c: lc(c.c) }, lc(c.k)]])
for (const c of kem.encapsulationKeyCheck ?? []) kemAdd(c, 'encapsulationKeyCheck', [['encapsulation-key-check', { ek: lc(c.ek) }, c.testPassed ? '01' : '00']])
for (const c of kem.decapsulationKeyCheck ?? []) kemAdd(c, 'decapsulationKeyCheck', [['decapsulation-key-check', { dk: lc(c.dk) }, c.testPassed ? '01' : '00']])
write('src/tests/vectors/ml-kem-1024.json', kemFile)

// what moved leaves the pinned file: the AES-256-GCM encrypt cases and every SHA2-384 AFT case the catalog now holds
pinned.aesGcm256 = { ...aes, encrypt: [], decrypt: [] }
pinned.mlKem1024 = Object.fromEntries(Object.keys(kem).map((k) => [k, []]))
pinned.sha384 = { ...sha, aft: sha.aft.filter((c) => Number(c.len) % 8 !== 0), mct: {} }
write(PINNED, pinned)
recordExit('acvp-to-catalog', { aesGcmAdded: gcmAdded, sha384Added: shaAdded, sha384MctAdded: mctAdded, mlKem1024Added: kemAdded })
console.log(`acvp-to-catalog: ${gcmAdded} AES-256-GCM and ${shaAdded} SHA-384 and ${mctAdded} SHA-384 Monte Carlo variants entered the catalog, and ${kemAdded} ML-KEM-1024`)
