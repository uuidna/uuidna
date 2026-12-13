// pqc-hybrid — hybrid derivation, v4 envelope, auto-KEM, noble hybrid presets.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from './boundary.js'
import { catalogFileOf } from './vector-catalog.js'
import { hex } from './test-api.js'
import {
  hybridDerive, sealHybrid, openHybrid, sealHybridAuto, openHybridAuto,
  pqcPosture, suitePolicy, missingAsymmetricSlots,
  kem768Keygen, x25519Keygen,
  hybridKem768X25519, kitchenSinkMlKem768X25519,
  HYBRID_SUITE_ID, SYMMETRIC_SUITE_ID,
} from './index.js'

// the X-Wing (ML-KEM-768 + X25519) vectors live in the catalog, the single source the Lean theorems are generated from
// (uuidna/uuidna#26); this test reads them from there, never a copy
const XWING = catalogFileOf('src/tests/vectors/x-wing.json', readFileSync(join(ROOT, 'src/tests/vectors/x-wing.json'), 'utf8'))

const secrets = {
  classical: new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32]),
  pqc: new Uint8Array([32, 31, 30, 29, 28, 27, 26, 25, 24, 23, 22, 21, 20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1]),
}

const ctx = {
  suiteId: HYBRID_SUITE_ID,
  senderKeyId: 'sender-1',
  recipientKeyId: 'recipient-1',
  sequence: 1,
  createdAt: '2026-08-30T00:00:00Z',
}

test('pqcPosture reports hybrid deployable with all required slots', () => {
  const p = pqcPosture()
  assert.equal(p.label, 'PQC-adjacent')
  assert.equal(p.symmetricPresent, true)
  assert.equal(p.hybridDeployable, true)
  assert.equal(p.missing.length, 0)
})

test('suitePolicy refuses hybrid → symmetric downgrade', () => {
  const r = suitePolicy(HYBRID_SUITE_ID, SYMMETRIC_SUITE_ID)
  assert.equal(r.allowed, false)
  assert.match(r.reason, /downgrade/)
})

test('hybridDerive is deterministic and separates subkeys', () => {
  const a = hybridDerive(secrets, ctx)
  const b = hybridDerive(secrets, ctx)
  assert.deepEqual([...a.encryption], [...b.encryption])
  assert.notDeepEqual([...a.encryption], [...a.chain])
  assert.notDeepEqual([...a.chain], [...a.receipt])
})

test('sealHybrid round-trips through openHybrid', () => {
  const env = sealHybrid({
    plaintext: 'school-at-pqc',
    secrets,
    context: ctx,
    kemCiphertext: new Uint8Array([9, 8, 7, 6]),
    classicalEphemeralPublic: new Uint8Array([1, 2, 3, 4]),
    senderKeyId: ctx.senderKeyId,
    recipientKeyId: ctx.recipientKeyId,
  })
  assert.equal(env.v, 4)
  assert.equal(env.suite, HYBRID_SUITE_ID)
  assert.equal(openHybrid(env, secrets), 'school-at-pqc')
})

test('sealHybridAuto round-trips through openHybridAuto', () => {
  const kem = kem768Keygen()
  const x = x25519Keygen()
  const env = sealHybridAuto({
    plaintext: 'auto-kem-desk',
    recipientKemPublicKey: kem.publicKey,
    recipientX25519PublicKey: x.publicKey,
    context: ctx,
    senderKeyId: ctx.senderKeyId,
    recipientKeyId: ctx.recipientKeyId,
  })
  assert.equal(openHybridAuto(env, { kemSecretKey: kem.secretKey, x25519SecretKey: x.secretKey }), 'auto-kem-desk')
})

test('openHybrid refuses wrong suite address tamper', () => {
  const env = sealHybrid({
    plaintext: 'tamper',
    secrets,
    context: ctx,
    kemCiphertext: new Uint8Array([1]),
    classicalEphemeralPublic: new Uint8Array([2]),
    senderKeyId: ctx.senderKeyId,
    recipientKeyId: ctx.recipientKeyId,
  })
  const bad = { ...env, ct: env.ct.slice(0, -1) + (env.ct.endsWith('A') ? 'B' : 'A') }
  assert.throws(() => openHybrid(bad, secrets), /address does not recompute/)
})

test('missingAsymmetricSlots is empty when hybrid instruments are wired', () => {
  assert.equal(missingAsymmetricSlots().length, 0)
})

test('hybridKem768X25519 matches every X-Wing vector in the catalog, part by part, and decapsulates each', () => {
  const kem = hybridKem768X25519
  const hexBytes = (s: string) => Uint8Array.from(s.match(/.{2}/g)!.map((b) => parseInt(b, 16)))
  assert.equal(XWING.variants.length, 40)
  for (const v of XWING.variants) {
    const keys = kem.keygen(hexBytes(v.input.seed!))
    const part = v.options.part
    if (part === 'public-key') assert.equal(hex(keys.publicKey), v.output, v.options.case)
    else if (part === 'secret-key') assert.equal(hex(keys.secretKey), v.output, v.options.case)
    else {
      const { cipherText, sharedSecret } = kem.encapsulate(keys.publicKey, hexBytes(v.input.randomness!))
      assert.equal(hex(part === 'ciphertext' ? cipherText : sharedSecret), v.output, v.options.case)
      assert.deepEqual([...kem.decapsulate(cipherText, keys.secretKey)], [...sharedSecret], `${v.options.case}: decapsulation opens the same secret`)
    }
  }
})

test('kitchenSinkMlKem768X25519 encaps/decaps round-trip', () => {
  const kem = kitchenSinkMlKem768X25519
  const { publicKey, secretKey } = kem.keygen()
  const { cipherText, sharedSecret } = kem.encapsulate(publicKey)
  const opened = kem.decapsulate(cipherText, secretKey)
  assert.deepEqual([...opened], [...sharedSecret])
})
