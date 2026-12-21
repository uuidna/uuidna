// pqc/mldsa — ML-DSA-65 and ML-DSA-87 (FIPS-204) via vendored @noble/post-quantum sources in src/nobles/.
// ML-DSA-87 is the CNSA 2.0 parameter set; ML-DSA-65 stays for the v4 hybrid envelope.
import { ml_dsa65, ml_dsa87 } from '../../nobles/ml-dsa.js'

export { ml_dsa65, ml_dsa87 }

/** dsa87Keygen(seed?) → ML-DSA-87 keypair (CNSA 2.0 category 5); a 32-byte seed makes it reproducible. */
export function dsa87Keygen(seed?: Uint8Array): Dsa65KeyPair {
  return ml_dsa87.keygen(seed)
}

/** dsa87Sign(message, secretKey, opts?) → signature bytes. `extraEntropy: false` is FIPS 204's deterministic mode:
 *  the same message under the same key gives the same signature, so a verifier may also re-request and compare. */
export function dsa87Sign(
  message: Uint8Array,
  secretKey: Uint8Array,
  opts?: { context?: Uint8Array; extraEntropy?: Uint8Array | false },
): Uint8Array {
  return ml_dsa87.sign(message, secretKey, opts)
}

/** dsa87Verify(signature, message, publicKey, opts?) → true when valid. */
export function dsa87Verify(
  signature: Uint8Array,
  message: Uint8Array,
  publicKey: Uint8Array,
  opts?: { context?: Uint8Array },
): boolean {
  return ml_dsa87.verify(signature, message, publicKey, opts)
}

export interface Dsa65KeyPair {
  publicKey: Uint8Array
  secretKey: Uint8Array
}

/** dsa65Keygen(seed?) → ML-DSA-65 keypair. */
export function dsa65Keygen(seed?: Uint8Array): Dsa65KeyPair {
  return ml_dsa65.keygen(seed)
}

/** dsa65Sign(message, secretKey, opts?) → signature bytes. */
export function dsa65Sign(
  message: Uint8Array,
  secretKey: Uint8Array,
  opts?: { context?: Uint8Array; extraEntropy?: Uint8Array },
): Uint8Array {
  return ml_dsa65.sign(message, secretKey, opts)
}

/** dsa65Verify(signature, message, publicKey, opts?) → true when valid. */
export function dsa65Verify(
  signature: Uint8Array,
  message: Uint8Array,
  publicKey: Uint8Array,
  opts?: { context?: Uint8Array },
): boolean {
  return ml_dsa65.verify(signature, message, publicKey, opts)
}

export type Dsa87KeyPair = Dsa65KeyPair

/** dsa87Keygen(seed?) → ML-DSA-87 keypair (2592-byte public key); the 32-byte seed ξ fixes both keys. */
export function dsa87Keygen(seed?: Uint8Array): Dsa87KeyPair {
  return ml_dsa87.keygen(seed)
}

/**
 * dsa87Sign(message, secretKey, opts?) → 4627-byte signature. extraEntropy false is FIPS 204's deterministic variant
 * (rnd = 0^32); left out, the signature is hedged with fresh randomness.
 */
export function dsa87Sign(
  message: Uint8Array,
  secretKey: Uint8Array,
  opts?: { context?: Uint8Array; extraEntropy?: Uint8Array | false },
): Uint8Array {
  return ml_dsa87.sign(message, secretKey, opts)
}

/** dsa87Verify(signature, message, publicKey, opts?) → true when valid. */
export function dsa87Verify(
  signature: Uint8Array,
  message: Uint8Array,
  publicKey: Uint8Array,
  opts?: { context?: Uint8Array },
): boolean {
  return ml_dsa87.verify(signature, message, publicKey, opts)
}
