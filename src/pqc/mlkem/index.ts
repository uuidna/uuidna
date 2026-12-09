// pqc/mlkem — ML-KEM-768 and ML-KEM-1024 (FIPS-203) via vendored @noble/post-quantum sources in src/nobles/.
// ML-KEM-1024 is the CNSA 2.0 parameter set; ML-KEM-768 stays for the v4 hybrid envelope.
import { ml_kem768, ml_kem1024 } from '../../nobles/ml-kem.js'

export { ml_kem768, ml_kem1024 }

export interface Kem768KeyPair {
  publicKey: Uint8Array
  secretKey: Uint8Array
}

export interface Kem768Encap {
  cipherText: Uint8Array
  sharedSecret: Uint8Array
}

/** kem768Keygen(seed?) → ML-KEM-768 keypair; 64-byte seed fixes both keys (NIST byte order). */
export function kem768Keygen(seed?: Uint8Array): Kem768KeyPair {
  return ml_kem768.keygen(seed)
}

/** kem768Encapsulate(publicKey, msg?) → ciphertext + 32-byte shared secret. */
export function kem768Encapsulate(publicKey: Uint8Array, msg?: Uint8Array): Kem768Encap {
  return ml_kem768.encapsulate(publicKey, msg)
}

/** kem768Decapsulate(cipherText, secretKey) → 32-byte shared secret (implicit rejection on bad ciphertext). */
export function kem768Decapsulate(cipherText: Uint8Array, secretKey: Uint8Array): Uint8Array {
  return ml_kem768.decapsulate(cipherText, secretKey)
}

export type Kem1024KeyPair = Kem768KeyPair
export type Kem1024Encap = Kem768Encap

/** kem1024Keygen(seed?) → ML-KEM-1024 keypair (1568-byte public key); the 64-byte seed d‖z fixes both keys. */
export function kem1024Keygen(seed?: Uint8Array): Kem1024KeyPair {
  return ml_kem1024.keygen(seed)
}

/** kem1024Encapsulate(publicKey, msg?) → 1568-byte ciphertext + 32-byte shared secret. */
export function kem1024Encapsulate(publicKey: Uint8Array, msg?: Uint8Array): Kem1024Encap {
  return ml_kem1024.encapsulate(publicKey, msg)
}

/** kem1024Decapsulate(cipherText, secretKey) → 32-byte shared secret (implicit rejection on a bad ciphertext). */
export function kem1024Decapsulate(cipherText: Uint8Array, secretKey: Uint8Array): Uint8Array {
  return ml_kem1024.decapsulate(cipherText, secretKey)
}
