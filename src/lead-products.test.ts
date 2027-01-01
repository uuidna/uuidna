import { test } from 'node:test'
import assert from 'node:assert/strict'
import { byCombination, productsOf, type ProductRow } from './lead-products.js'
import { leadsPass, type LeadRow } from './lead-cross.js'

const PRODUCTS: ProductRow[] = [
  { slug: 'aes-256-gcm', title: 'AES-256-GCM' },
  { slug: 'sha-384', title: 'SHA-384' },
  { slug: 'ml-kem-1024', title: 'ML-KEM-1024' },
]
const lead = (what: string): LeadRow => ({ source: 'test', what })

test('a lead names a product by the whole of its slug or title, whatever the case and punctuation', () => {
  assert.deepEqual(productsOf(lead('port AES 256 GCM decrypt'), PRODUCTS), ['aes-256-gcm'])
  assert.deepEqual(productsOf(lead('the sha-384 monte carlo'), PRODUCTS), ['sha-384'])
  assert.deepEqual(productsOf(lead('a hash of sha-3845'), PRODUCTS), [], 'a longer number is not the product')
})

test('the products a lead names together are its combination, sorted, and the rest name none', () => {
  const { combinations, rest } = byCombination([
    lead('ML-KEM-1024 key then AES-256-GCM seal'),
    lead('AES-256-GCM seal then ML-KEM-1024 key'),
    lead('SHA-384 only'),
    lead('no door serves a theorem by key'),
  ], PRODUCTS)
  assert.equal(combinations[0]!.key, 'aes-256-gcm + ml-kem-1024')
  assert.equal(combinations[0]!.leads.length, 2)
  assert.deepEqual(rest.map((l) => l.what), ['no door serves a theorem by key'])
})

test('one pass: every lead is in exactly one of the combinations, the clusters or alone, the combinations first', () => {
  const leads = [lead('AES-256-GCM seal'), lead('sha-384 chain'), lead('alpha beta gamma'), lead('delta epsilon zeta')]
  const pass = leadsPass(leads, PRODUCTS)
  const seen = [...pass.combinations.flatMap((c) => c.leads), ...pass.clusters.flatMap((c) => c.leads), ...pass.alone]
  assert.equal(seen.length, leads.length)
  assert.equal(new Set(seen).size, leads.length)
  assert.equal(pass.combinations.reduce((n, c) => n + c.leads.length, 0), 2)
})
