// crypt-suites — the registered profiles (pure TS / nobles): the hybrid PQC profile (ML-KEM-768, X25519, ML-DSA-65,
// SLH-DSA) and the CNSA 2.0 profile (ML-KEM-1024, ML-DSA-87, AES-256-GCM, HKDF-SHA384, SHA-384), which takes no
// classical KEM.
import { toUuid } from './address.js'
import { merkleGravity } from './gravity/index.js'
import { KEY_BITS, GROVER_FLOOR_BITS, ITER } from './crypt.js'

export type AsymmetricSlot = 'ML-KEM-768' | 'ML-KEM-1024' | 'X25519' | 'ML-DSA-65' | 'ML-DSA-87' | 'SLH-DSA'

export interface SuiteSymmetric {
  aead: 'ChaCha20-Poly1305' | 'AES-256-GCM'
  kdf: 'PBKDF2-SHA256' | 'HKDF-SHA256' | 'HKDF-SHA384'
  hash: 'SHA-256' | 'SHA-384'
  keyBits: number
  groverFloorBits: number
  pbkdf2Iter?: number
}

export interface SuiteAsymmetric {
  kem: { id: 'ML-KEM-768' | 'ML-KEM-1024'; present: boolean }
  /** the classical half of a hybrid KEM; a pure post-quantum profile (CNSA 2.0) has none */
  classicalKem?: { id: 'X25519'; present: boolean }
  signature: { id: 'ML-DSA-65' | 'ML-DSA-87'; present: boolean }
  optionalSignature?: { id: 'SLH-DSA'; present: boolean }
}

export interface CryptoSuite {
  id: string
  version: number
  present: boolean
  symmetric: SuiteSymmetric
  asymmetric: SuiteAsymmetric | null
}

export const SYMMETRIC_SUITE_ID = 'uuidna-symmetric-v3'
export const HYBRID_SUITE_ID = 'uuidna-hybrid-mlkem768-x25519-v1'
export const CNSA_SUITE_ID = 'uuidna-cnsa2-mlkem1024-aes256gcm-v1'

const SYMMETRIC: CryptoSuite = {
  id: SYMMETRIC_SUITE_ID,
  version: 3,
  present: true,
  symmetric: {
    aead: 'ChaCha20-Poly1305',
    kdf: 'PBKDF2-SHA256',
    hash: 'SHA-256',
    keyBits: KEY_BITS,
    groverFloorBits: GROVER_FLOOR_BITS,
    pbkdf2Iter: ITER,
  },
  asymmetric: null,
}

const HYBRID: CryptoSuite = {
  id: HYBRID_SUITE_ID,
  version: 1,
  present: true,
  symmetric: {
    aead: 'ChaCha20-Poly1305',
    kdf: 'HKDF-SHA256',
    hash: 'SHA-256',
    keyBits: KEY_BITS,
    groverFloorBits: GROVER_FLOOR_BITS,
  },
  asymmetric: {
    kem: { id: 'ML-KEM-768', present: true },
    classicalKem: { id: 'X25519', present: true },
    signature: { id: 'ML-DSA-65', present: true },
    optionalSignature: { id: 'SLH-DSA', present: true },
  },
}

// CNSA 2.0 (the NSA's Commercial National Security Algorithm Suite 2.0): ML-KEM-1024 alone for key establishment,
// ML-DSA-87 for signatures, AES-256 for the cipher, SHA-384 for the hash. Algorithm conformance only, never a
// certification claim.
const CNSA: CryptoSuite = {
  id: CNSA_SUITE_ID,
  version: 1,
  present: true,
  symmetric: {
    aead: 'AES-256-GCM',
    kdf: 'HKDF-SHA384',
    hash: 'SHA-384',
    keyBits: KEY_BITS,
    groverFloorBits: GROVER_FLOOR_BITS,
  },
  asymmetric: {
    kem: { id: 'ML-KEM-1024', present: true },
    signature: { id: 'ML-DSA-87', present: true },
  },
}

const REGISTRY = new Map<string, CryptoSuite>([
  [SYMMETRIC_SUITE_ID, SYMMETRIC],
  [HYBRID_SUITE_ID, HYBRID],
  [CNSA_SUITE_ID, CNSA],
])

const profileOf = (s: CryptoSuite): string =>
  !s.asymmetric ? 'symmetric' : s.asymmetric.classicalKem ? 'hybrid' : 'pqc'

/** cryptSuites() → every registered suite and which asymmetric slots are still absent. */
export function cryptSuites(): { suites: CryptoSuite[]; receipt: string } {
  const suites = [...REGISTRY.values()]
  const receipt = merkleGravity(suites.map((s) => toUuid(s.id + '|' + s.present + '|' + profileOf(s))))
  return { suites, receipt }
}

/** suiteById(id) → one suite or undefined. */
export function suiteById(id: string): CryptoSuite | undefined {
  return REGISTRY.get(id)
}

/** suitePolicy(id) → refuse downgrade to classical-only when hybrid is required, and any move off CNSA 2.0. */
export function suitePolicy(required: string, offered: string): { allowed: boolean; reason: string } {
  if (required === offered) return { allowed: true, reason: 'exact match' }
  if (required === CNSA_SUITE_ID)
    return { allowed: false, reason: `CNSA 2.0 required — ${offered} is outside ML-KEM-1024, ML-DSA-87, AES-256 and SHA-384; downgrade refused` }
  if (required === HYBRID_SUITE_ID && offered === SYMMETRIC_SUITE_ID)
    return { allowed: false, reason: 'hybrid required — classical-only downgrade refused' }
  return { allowed: false, reason: `unknown suite transition ${offered} → ${required}` }
}

/** missingAsymmetricSlots() → slots a registered asymmetric profile names but does not yet implement. */
export function missingAsymmetricSlots(): AsymmetricSlot[] {
  const out: AsymmetricSlot[] = []
  for (const s of REGISTRY.values()) {
    const a = s.asymmetric
    if (!a) continue
    if (!a.kem.present) out.push(a.kem.id)
    if (a.classicalKem && !a.classicalKem.present) out.push(a.classicalKem.id)
    if (!a.signature.present) out.push(a.signature.id)
    if (a.optionalSignature && !a.optionalSignature.present) out.push(a.optionalSignature.id)
  }
  return out
}
