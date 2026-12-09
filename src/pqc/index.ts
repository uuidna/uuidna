// pqc — post-quantum stack in pure TS (nobles): ML-KEM, X25519, ML-DSA, SLH-DSA, hybrid KEM presets, and the CNSA 2.0
// v5 envelope (ML-KEM-1024, AES-256-GCM, HKDF-SHA384, ML-DSA-87).
import { toUuid } from '../address.js'
import { merkleGravity } from '../gravity/index.js'
import { GROVER_FLOOR_BITS, KEY_BITS, ITER } from '../crypt.js'
import {
  cryptSuites, missingAsymmetricSlots, SYMMETRIC_SUITE_ID, HYBRID_SUITE_ID,
  type CryptoSuite,
} from '../crypt-suites.js'

export {
  cryptSuites, suiteById, suitePolicy, missingAsymmetricSlots,
  SYMMETRIC_SUITE_ID, HYBRID_SUITE_ID, CNSA_SUITE_ID,
  type CryptoSuite, type AsymmetricSlot,
} from '../crypt-suites.js'
export { hkdfExtract, hkdfExpand, hkdfSha256, hmacSha384, hkdfSha384 } from '../hkdf.js'
export {
  aes256GcmEncrypt, aes256GcmDecrypt, AES_256_KEY_BYTES, GCM_NONCE_BYTES, GCM_TAG_BYTES,
} from './aesgcm/index.js'
export {
  cnsaDerive, sealCnsa, sealCnsaAuto, openCnsa, openCnsaAuto,
  type CnsaEnvelope, type CnsaContext, type CnsaKemFields, type CnsaSignature, type CnsaSigner,
  type CnsaSealInput, type CnsaSealAutoInput, type CnsaOpenOptions, type CnsaRecipientKeys, type CnsaSubkeys,
} from './cnsa/index.js'
export {
  hybridDerive, hybridDeriveReceipt, canonicalHybridContext,
  type HybridSecrets, type HybridContext, type HybridSubkeys,
} from './hybrid/index.js'
export {
  sealHybrid, openHybrid, sealHybridAuto, openHybridAuto,
  type HybridEnvelope, type HybridSealInput, type HybridSealAutoInput, type HybridRecipientKeys,
  HYBRID_TAG_BYTES,
} from './envelope/index.js'
export {
  ml_kem768, kem768Keygen, kem768Encapsulate, kem768Decapsulate,
  ml_kem1024, kem1024Keygen, kem1024Encapsulate, kem1024Decapsulate,
  type Kem768KeyPair, type Kem768Encap, type Kem1024KeyPair, type Kem1024Encap,
} from './mlkem/index.js'
export {
  ml_dsa65, dsa65Keygen, dsa65Sign, dsa65Verify,
  ml_dsa87, dsa87Keygen, dsa87Sign, dsa87Verify,
  type Dsa65KeyPair, type Dsa87KeyPair,
} from './mldsa/index.js'
export {
  x25519, x25519Keygen, x25519PublicKey, x25519SharedSecret,
  type X25519KeyPair,
} from './montgomery/index.js'
export {
  hybridKem768X25519, kitchenSinkMlKem768X25519,
  qsfMlKem768P256, hybridKem768P256, hybridKem1024P384,
  combineKEMS, combineSigners, expandSeedXof, _ecdhKem, ecSigner, ed25519Signer,
  type Combiner, type ExpandSeed,
} from './hybridkem/index.js'
export {
  slh_dsa_sha2_128s, slhDsa128sKeygen, slhDsa128sSign, slhDsa128sVerify,
} from './slhdsa/index.js'

export interface PqcPosture {
  label: 'PQC-adjacent'
  symmetricPresent: boolean
  hybridProfileRegistered: boolean
  hybridDeployable: boolean
  missing: string[]
  widths: { keyBits: number; groverFloorBits: number; pbkdf2Iter: number }
  suites: CryptoSuite[]
  receipt: string
}

/** pqcPosture() → what the stack provides today vs what the hybrid profile still awaits. */
export function pqcPosture(): PqcPosture {
  const { suites, receipt: suiteReceipt } = cryptSuites()
  const missing = missingAsymmetricSlots()
  const hybrid = suites.find((s) => s.id === HYBRID_SUITE_ID)
  return {
    label: 'PQC-adjacent',
    symmetricPresent: true,
    hybridProfileRegistered: !!hybrid,
    hybridDeployable: missing.length === 0,
    missing,
    widths: { keyBits: KEY_BITS, groverFloorBits: GROVER_FLOOR_BITS, pbkdf2Iter: ITER },
    suites,
    receipt: merkleGravity([suiteReceipt, toUuid('pqc-posture|' + missing.join(','))]),
  }
}
