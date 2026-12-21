import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from '../boundary.js'
import { CATALOG_DIR, OPENER } from '../vector-catalog.js'
import { SEAL_BODY_BUDGET, batchesOf, catalogProduct, inlineHits, readCatalog } from './vector-host.js'

/**
 * ONE OPENER, AND ITS OWN WITNESS (uuidna/uuidna#34). The tests opened the catalog ten ways of their own, and the
 * security audit described an eleventh, so a copy could drift without anything disagreeing. They all read through
 * catalogProduct now — which means a wrong opener would make every test wrong together. This test is the
 * disagreement: it reads the bytes with JSON.parse and no catalog code, and the opener must hand back exactly them.
 */
test('the one opener hands back each catalog file exactly as its bytes parse', () => {
  const files = readdirSync(join(ROOT, CATALOG_DIR)).filter((f) => f.endsWith('.json')).sort()
  assert.ok(files.length > 0, 'positive control: the catalog has files')
  for (const f of files) {
    const raw = JSON.parse(readFileSync(join(ROOT, CATALOG_DIR, f), 'utf8')) as Record<string, unknown>
    const c = catalogProduct(f.slice(0, -'.json'.length))
    assert.equal(c.file, `${CATALOG_DIR}/${f}`)
    assert.deepEqual({ category: c.category, product: c.product, variants: c.variants },
      { category: raw.category, product: raw.product, variants: raw.variants }, f)
  }
  assert.deepEqual(readCatalog().map((c) => c.file), files.map((f) => `${CATALOG_DIR}/${f}`), 'the whole catalog is the opener over every file')
})

test('a product is opened by its slug under the name the audit looks for, and a slug no file holds is refused', () => {
  assert.equal(catalogProduct.name, OPENER, 'katMissingOf counts a catalog file as opened when a test calls OPENER on it')
  assert.throws(() => catalogProduct('no-such-product'), /ENOENT/)
})

test('no test opens the catalog but through the opener', () => {
  const tests = (readdirSync(join(ROOT, 'src'), { recursive: true }) as string[]).filter((f) => f.endsWith('.test.ts')).sort()
  assert.ok(tests.length > 0, 'positive control: the tests are found')
  const own = tests.filter((f) => /catalogFileOf\([^)]*readFileSync/.test(readFileSync(join(ROOT, 'src', f), 'utf8')))
  assert.deepEqual(own, [], 'a test that reads a catalog file and parses it itself is a second opener')
})

// THE GATE'S INLINE CHECK, ON THE LIVE TREE, IN THE SUITE. A vector that leaves the catalog leaves every test that
// typed it as a literal holding a published vector no catalog file holds, and the pre-commit vector gate refuses the
// commit. #35 took nine SHA-256 vectors and four RFC 8018 ones out, and vector-gate.test's fixtures still typed six of
// them: the suite was green and the gate red. Now the suite asks what the gate asks.
test('no test types a published vector the catalog does not hold', () => {
  assert.deepEqual(inlineHits(readCatalog()).map((h) => `${h.file}:${h.line} ${h.literal.slice(0, 16)}…`), [])
})

/**
 * THE SEAL BATCHES FIT THE DOOR (2026-12-21). qpu's edge answered a `seal` body of 65,000 bytes with 200 and one of
 * 66,000 bytes with HTTP 403 `mcp_access_denied`, and the gate had sent all 53 Lean sources, 765,189 characters, in one
 * call, so every commit was refused as "qpu was not reached". The cure cuts the texts into runs; this test is that cut's
 * witness: nothing dropped, nothing reordered, every run under the budget, and an oversize text alone and whole.
 */
test('batchesOf keeps every text once, in order, each batch within the door budget; an oversize text travels alone', () => {
  const body = (b: string[]) => Buffer.byteLength(JSON.stringify({ texts: b, brief: true }), 'utf8')
  const texts = Array.from({ length: 53 }, (_, i) => String.fromCharCode(97 + (i % 26)).repeat(14_000 + i * 37))
  const batches = batchesOf(texts)
  assert.ok(batches.length > 1, 'positive control: 53 sources of ~15 KB do not fit one call')
  assert.deepEqual(batches.flat(), texts, 'every text, once, in order')
  for (const b of batches) assert.ok(body(b) <= 65_000, `a batch body is ${body(b)} bytes, past what the door answered 200`)
  assert.ok(SEAL_BODY_BUDGET < 65_536, 'the budget sits under the measured 64 KiB limit')
  const big = 'z'.repeat(SEAL_BODY_BUDGET + 500)
  assert.deepEqual(batchesOf(['a', big, 'b']), [['a'], [big], ['b']], 'an oversize text is neither cut nor merged')
  assert.deepEqual(batchesOf([]), [], 'no texts, no calls')
  // CONTROL: the old one-call shape is what the door refused
  assert.ok(body(texts) > 65_536, 'control: all the texts in one body is past the limit that was refused')
})
