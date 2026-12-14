import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from '../boundary.js'
import { CATALOG_DIR, OPENER } from '../vector-catalog.js'
import { catalogProduct, readCatalog } from './vector-host.js'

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
