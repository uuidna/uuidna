// hkdf — RFC 5869 HKDF-SHA256; cross-checked against node:crypto.hkdfSync (same bytes, pure-TS path).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { hkdfSync } from 'node:crypto'
import { hkdfSha256, hkdfExtract, hkdfExpand } from './index.js'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from './boundary.js'
import { catalogFileOf } from './vector-catalog.js'

const hx = (h: string): Uint8Array => new Uint8Array((h.match(/../g) || []).map((x) => parseInt(x, 16)))

// THE VECTORS ARE RFC 5869's (src/tests/vectors/hkdf-sha256.json — A.1, A.2, A.3, read from the RFC text; uuidna/uuidna#26),
// proved by lean/vectors/HkdfSha256.lean. The published OKM is asserted, and node:crypto.hkdfSync is still the
// cross-check on the same inputs. (The two tests this replaces ran "case 1/2 shapes" — RFC-like inputs, not the RFC's
// — against node only, so no published output was ever asserted.)
const HKDF = catalogFileOf('src/tests/vectors/hkdf-sha256.json', readFileSync(join(ROOT, 'src/tests/vectors/hkdf-sha256.json'), 'utf8'))
const hexOf = (u: Uint8Array): string => Buffer.from(u).toString('hex')

test('HKDF-SHA256 conforms to RFC 5869 A.1–A.3 and matches node:crypto.hkdfSync on the same inputs', () => {
  assert.equal(HKDF.variants.length, 3)
  for (const v of HKDF.variants) {
    const ikm = hx(v.input.ikm!), salt = hx(v.input.salt!), info = hx(v.input.info!), l = v.output.length / 2
    assert.equal(hexOf(hkdfSha256(ikm, salt, info, l)), v.output, v.options.case)
    assert.equal(hexOf(new Uint8Array(hkdfSync('sha256', ikm, salt, info, l))), v.output, `${v.options.case} (node:crypto)`)
  }
})

test('extract and expand round-trip matches one-shot', () => {
  const ikm = hx(HKDF.variants[0]!.input.ikm!)
  const salt = hx(HKDF.variants[0]!.input.salt!)
  const info = new TextEncoder().encode('uuidna-test')
  const a = hkdfSha256(ikm, salt, info, 32)
  const prk = hkdfExtract(salt, ikm)
  const b = hkdfExpand(prk, info, 32)
  assert.deepEqual([...a], [...b])
})
