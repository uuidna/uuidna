// pqc-cnsa-acvp — uuidna's CNSA 2.0 members against NIST's own vectors: AES-256-GCM (CAVP, SP 800-38D), SHA-384
// (ACVP, FIPS 180-4), ML-KEM-1024 (ACVP, FIPS 203) and ML-DSA-87 (ACVP, FIPS 204). The cases are pinned in
// src/tests/vectors-cnsa-acvp.json by src/scripts/pin-cnsa-acvp.ts, which copies them from byte-identical NIST files
// after checking each file's SHA-256; pqc-cnsa.test.ts holds the same code to the runtime's OpenSSL.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { hex } from './test-api.js'
import {
  aes256GcmEncrypt, aes256GcmDecrypt,
  kem1024Keygen, kem1024Encapsulate, kem1024Decapsulate, dsa87Keygen, dsa87Sign, dsa87Verify,
} from './index.js'
import { sha384 } from './sha512.js'
import { catalogProduct } from './scripts/vector-host.js'

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..')
type Case = Record<string, string | number | boolean | null | undefined>
interface Fixture {
  sources: Record<string, { source: string; sha256: string }>
}
const V = JSON.parse(readFileSync(join(ROOT, 'src', 'pqc', 'cnsa-acvp-sources.json'), 'utf8')) as Fixture
const un = (h: unknown): Uint8Array => new Uint8Array(Buffer.from(String(h ?? ''), 'hex'))
const lo = (h: unknown): string => String(h ?? '').toLowerCase()
const id = (c: Case): string => `tcId ${c['tcId'] ?? `${c['file']} Count ${c['count']}`}`

test('the pinned vectors name their NIST sources', () => {
  for (const name of ['gcmtestvectors', 'SHA2-384-1.0', 'ML-KEM-keyGen-FIPS203', 'ML-KEM-encapDecap-FIPS203', 'ML-DSA-keyGen-FIPS204', 'ML-DSA-sigGen-FIPS204', 'ML-DSA-sigVer-FIPS204']) {
    const s = V.sources[name]
    assert.ok(s, name)
    assert.match(s.source, /^https:\/\/(raw\.githubusercontent\.com\/usnistgov\/|csrc\.nist\.gov\/)/, name)
    assert.match(s.sha256, /^[0-9a-f]{64}$/, name)
  }
})

test('AES-256-GCM reproduces every NIST CAVP encryption case the catalog holds, ciphertext and tag', () => {
  // the cases are the catalog's (src/tests/vectors/aes-256-gcm.json): the Lean product proves the same bytes
  const held = catalogProduct('aes-256-gcm').variants.filter((v) => v.options['source']!.startsWith('NIST CAVP gcmEncryptExtIV256'))
  assert.ok(held.length >= 25)
  for (const v of held) {
    const i = v.input
    const out = aes256GcmEncrypt(un(i['key']), un(i['nonce']), un(i['plaintext']), un(i['aad']))
    assert.equal(hex(v.options['part'] === 'tag' ? out.tag : out.ct), v.output, `${v.options['source']} ${v.options['part']}`)
  }
})

test('AES-256-GCM opens every NIST CAVP decryption case the catalog holds and refuses every forged one', () => {
  // the cases are the catalog's: an authentic case is its ciphertext and tag part, a forged one its own part
  const held = catalogProduct('aes-256-gcm').variants.filter((v) => v.options['source']!.startsWith('NIST CAVP gcmDecrypt256'))
  const bySource = new Map<string, typeof held>()
  // one case is its source and its shape (the CAVP Count repeats across the file's lengths)
  const caseOf = (v: (typeof held)[number]): string => `${v.options['source']} ${v.options['case']!.replace(/ (ciphertext|tag|forged)$/, '')}`
  for (const v of held) bySource.set(caseOf(v), [...(bySource.get(caseOf(v)) ?? []), v])
  let forged = 0, opened = 0
  for (const [source, vs] of bySource) {
    const forgedV = vs.find((v) => v.options['part'] === 'forged')
    if (forgedV) {
      const i = forgedV.input
      assert.throws(() => aes256GcmDecrypt(un(i['key']), un(i['nonce']), un(i['ciphertext']), un(forgedV.output), un(i['aad'])), /does not authenticate/, source)
      forged++
      continue
    }
    const tagV = vs.find((v) => v.options['part'] === 'tag')!
    const ctV = vs.find((v) => v.options['part'] === 'ciphertext')
    const i = tagV.input
    assert.equal(hex(aes256GcmDecrypt(un(i['key']), un(i['nonce']), ctV ? un(ctV.output) : new Uint8Array(0), un(tagV.output), un(i['aad']))), i['plaintext'], source)
    opened++
  }
  assert.ok(forged > 0 && opened > 0, 'the catalog holds forged and authentic decryption cases')
})

test('SHA-384 gives every ACVP digest the catalog holds, every pinned one and the first Monte Carlo checkpoints', () => {
  const held = catalogProduct('sha-384').variants.filter((v) => v.options['source']!.startsWith('ACVP SHA2-384-1.0 tcId'))
  assert.ok(held.length > 0)
  for (const v of held) assert.equal(hex(sha384(un(v.input['message']))), v.output, v.options['source'])
  // the SHAVS standard Monte Carlo test: MD0 = MD1 = MD2 = seed, MDi = SHA(MDi-3 ‖ MDi-2 ‖ MDi-1), 1000 times a checkpoint;
  // the checkpoints are the catalog's (src/tests/vectors/sha-384-mct.json), each from the seed the one before ended at
  const mct = catalogProduct('sha-384-mct').variants
  assert.ok(mct.length >= 3)
  for (const v of mct) {
    const seed = un(v.input['seed'])
    let [a, b, c] = [seed, seed, seed]
    for (let i = 0; i < 1000; i++) {
      const m = new Uint8Array(a.length * 3); m.set(a); m.set(b, a.length); m.set(c, 2 * a.length)
      ;[a, b, c] = [b, c, sha384(m)]
    }
    assert.equal(hex(c), v.output, v.options['case'])
  }
})

// the ML-KEM-1024 cases are the catalog's (src/tests/vectors/ml-kem-1024.json): the Lean product proves the same bytes
const kemParts = (part: string): ReturnType<typeof catalogProduct>['variants'] => catalogProduct('ml-kem-1024').variants.filter((v) => v.options['part'] === part)
const kemOut = (part: string, src: Record<string, string>): string | undefined => kemParts(part).find((v) => Object.entries(src).every(([k, x]) => v.input[k] === x))?.output

test('ML-KEM-1024 keyGen from d ‖ z gives every ACVP key pair the catalog holds', () => {
  const eks = kemParts('encapsulation-key')
  assert.ok(eks.length > 0)
  for (const v of eks) {
    const kp = kem1024Keygen(new Uint8Array([...un(v.input['d']), ...un(v.input['z'])]))
    assert.equal(hex(kp.publicKey), v.output, v.options['source'])
    assert.equal(hex(kp.secretKey), kemOut('decapsulation-key', v.input), v.options['source'])
  }
})

test('ML-KEM-1024 encapsulation with the catalog m gives every ACVP ciphertext and key, and decapsulation recovers each key', () => {
  const cts = kemParts('ciphertext')
  assert.ok(cts.length > 0)
  for (const v of cts) {
    const out = kem1024Encapsulate(un(v.input['ek']), un(v.input['m']))
    assert.equal(hex(out.cipherText), v.output, v.options['source'])
    assert.equal(hex(out.sharedSecret), kemOut('shared-secret', v.input), v.options['source'])
  }
  const decs = kemParts('decapsulation')
  assert.ok(decs.length > 0)
  for (const v of decs) assert.equal(hex(kem1024Decapsulate(un(v.input['c']), un(v.input['dk']))), v.output, v.options['source'])
})

test('ML-KEM-1024 refuses every encapsulation and decapsulation key ACVP marks invalid, and takes every valid one', () => {
  for (const v of kemParts('encapsulation-key-check')) {
    const run = (): unknown => kem1024Encapsulate(un(v.input['ek']), new Uint8Array(32))
    if (v.output === '01') assert.doesNotThrow(run, v.options['source']); else assert.throws(run, v.options['source'])
  }
  for (const v of kemParts('decapsulation-key-check')) {
    const run = (): unknown => kem1024Decapsulate(new Uint8Array(1568), un(v.input['dk']))
    if (v.output === '01') assert.doesNotThrow(run, v.options['source']); else assert.throws(run, v.options['source'])
  }
})

// the ML-DSA-87 cases are the catalog's (src/tests/vectors/ml-dsa-87.json): the Lean product proves the same bytes
const dsaParts = (part: string): ReturnType<typeof catalogProduct>['variants'] => catalogProduct('ml-dsa-87').variants.filter((v) => v.options['part'] === part)

test('ML-DSA-87 keyGen from the seed gives every ACVP key pair the catalog holds', () => {
  const pks = dsaParts('public-key')
  assert.ok(pks.length > 0)
  for (const v of pks) {
    const kp = dsa87Keygen(un(v.input['seed']))
    assert.equal(hex(kp.publicKey), v.output, v.options['source'])
    assert.equal(hex(kp.secretKey), dsaParts('secret-key').find((w) => w.input['seed'] === v.input['seed'])?.output, v.options['source'])
  }
})

test('ML-DSA-87 signs every ACVP case the catalog holds byte for byte, deterministic and hedged, through the pure external interface', () => {
  const sigs = dsaParts('signature')
  assert.ok(sigs.length > 0)
  for (const v of sigs) {
    const deterministic = /^0+$/.test(v.input['rnd']!)
    const sig = dsa87Sign(un(v.input['message']), un(v.input['sk']), { context: un(v.input['context']), extraEntropy: deterministic ? false : un(v.input['rnd']) })
    assert.equal(hex(sig), v.output, v.options['source'])
  }
})

test('ML-DSA-87 accepts every signature ACVP marks valid and refuses every one it marks invalid', () => {
  let refused = 0
  const vers = dsaParts('verification')
  for (const v of vers) {
    const ok = dsa87Verify(un(v.input['signature']), un(v.input['message']), un(v.input['pk']), { context: un(v.input['context']) })
    assert.equal(ok, v.output === '01', v.options['source'])
    if (!ok) refused++
  }
  assert.ok(refused > 0 && refused < vers.length, 'the catalog cases hold both verdicts')
})
