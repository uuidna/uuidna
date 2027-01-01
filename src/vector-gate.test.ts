// vector-gate — NOT ONE VECTOR UNVERIFIED BY LEAN (the captain, 2026-12-08: "address with
// https://lean-lang.org/doc/api/tactics.html each claim and vector and fail commit and push if even a single vector is
// unverivied via lean"; the owner's answer on uuidna/uuidna#26: "hybrid approach to find all fast and port natively all
// the tools as products to be tested via variants"; the template: payloadcms/payload templates/ecommerce, its product
// catalog — a product per tool, a variant per vector).
//
// Every test here feeds judgeVectors a hand-built world and reads its verdict; the qpu seal answer is injected, so no
// test reaches the network. The positive controls come first: a gate that refuses nothing proves nothing.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from './boundary.js'
import { variantTypesOf, inlineVectorsOf, theoremOf, catalogFileOf, katMissingOf, OPENER, KAT_ANCHORS, unsourcedAnchorsOf,
  type CatalogFile, type Variant } from './vector-catalog.js'
import { CHAIN_BUDGET, KERNEL_BUDGET, sourceOf, partsOf, proofOf, stepFileOf, stepPartsOf, stepTheoremOf, PORTS, type Port, type Step } from './vector-lean.js'
import { NEXT, judgeVectors, receiptContentOf, type ReceiptStore, type SealItem } from './vector-gate.js'
import { sha256Hex } from './core/crypt/index.js'
import { catalogProduct, readCatalog } from './scripts/vector-host.js'

const SHA: CatalogFile = {
  file: 'src/tests/vectors/sha-256.json',
  category: { slug: 'hash', title: 'Hash function' },
  product: { slug: 'sha-256', title: 'SHA-256', enableVariants: true, variantTypes: ['source', 'case'], lean: 'Sha256' },
  variants: [
    { options: { source: 'FIPS 180-4', case: '"abc"' }, input: { message: '616263' }, output: 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad' },
    { options: { source: 'FIPS 180-4', case: '448-bit multi-block' }, input: { message: '6162636462636465636465666465666765666768666768696768696a68696a6b696a6b6c6a6b6c6d6b6c6d6e6c6d6e6f6d6e6f706e6f7071' }, output: '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1' },
  ],
}
const TOOLCHAIN = 'leanprover/lean4:v4.33.0'
/** the SHA-256 qpu records for a receipt: of the content it seals, which the gate recomputes */
const shaOf = (source: string): string => sha256Hex(receiptContentOf({ messages: [], ok: true, source, toolchain: TOOLCHAIN }))

/** a world in which every variant is verified: sources generated, receipts chained, the seal answering truly */
function verifiedWorld() {
  const parts = partsOf(SHA)
  const files = new Map<string, string>()
  const entries: ReceiptStore['entries'] = []
  const seal: SealItem[] = []
  let after = 'genesis'
  for (const part of parts) {
    const source = sourceOf(SHA, part, after)
    files.set(part.file, source)
    const body = { messages: [], ok: true, source, toolchain: TOOLCHAIN }
    const receipt = `rcpt-${entries.length}`, sha256 = shaOf(source)
    entries.push({ file: part.file, product: SHA.product.slug, cases: part.variants.map((v) => theoremOf(v)), after, ok: true, messages: [], toolchain: TOOLCHAIN, receipt, sha256 })
    seal.push({ address: receipt, sha256, text: receiptContentOf(body) })
    after = receipt
  }
  return { catalog: [SHA], inline: [], store: { entries } as ReceiptStore, files, seal }
}

test('positive control: a world whose every variant has a sealed Lean receipt is green', () => {
  const w = verifiedWorld()
  const v = judgeVectors(w.catalog, w.inline, w.store, w.files, w.seal)
  assert.deepEqual(v.refusals, [])
  assert.equal(v.ok, true)
  assert.equal(v.verified, 2)
})

test('a vector over its job\'s budget refuses as owed to Lean, and is never counted as verified (#35)', () => {
  const w = verifiedWorld()
  const over = { options: { source: 'RFC 7914 §11', case: 'over the job' }, input: { message: '61' }, output: sha256Hex('a') }
  const ports = { ...PORTS, Sha256: { ...PORTS.Sha256!, cost: (v: Variant) => (v === over ? CHAIN_BUDGET + 1 : PORTS.Sha256!.cost(v)) } }
  const v = judgeVectors([{ ...SHA, variants: [...SHA.variants, over] }], w.inline, w.store, w.files, w.seal, ports)
  assert.equal(v.ok, false)
  assert.equal(v.verified, 2)
  assert.equal(v.census, 3)
  assert.deepEqual(v.refusals.map((r) => [r.kind, r.subject]), [['over-budget', `${SHA.product.slug}/${theoremOf(over)}`]])
  assert.match(v.refusals[0]!.detail, new RegExp(`exceeds the ${CHAIN_BUDGET} s`))
  assert.equal(v.next, NEXT['over-budget'])
})

test('a variant with no receipt refuses — one unverified vector is enough', () => {
  const w = verifiedWorld()
  const extra = { options: { source: 'FIPS 180-4', case: '"a"' }, input: { message: '61' }, output: sha256Hex('a') }
  const catalog = [{ ...SHA, variants: [...SHA.variants, extra] }]
  const v = judgeVectors(catalog, w.inline, w.store, w.files, w.seal)
  assert.equal(v.ok, false)
  assert.ok(v.refusals.some((r) => r.kind === 'unverified' && r.subject.endsWith(theoremOf(extra))), JSON.stringify(v.refusals))
})

test('a Lean source no receipt names refuses as stray: a vector that leaves the catalog leaves no Lean behind (#35)', () => {
  const w = verifiedWorld()
  const stray = 'lean/vectors/Sha256/v_gone/step-1.lean'
  w.files.set(stray, '-- after genesis\n')
  const v = judgeVectors(w.catalog, w.inline, w.store, w.files, w.seal)
  assert.equal(v.ok, false)
  assert.deepEqual(v.refusals.map((r) => [r.kind, r.subject]), [['stray', stray]])
  assert.match(v.next, /vector-receipts/)
})

test('a Lean source edited after its receipt refuses as drift', () => {
  const w = verifiedWorld()
  const [file, text] = [...w.files][0]!
  w.files.set(file, text.replace('0xba7816bf', '0xba7816be'))
  const v = judgeVectors(w.catalog, w.inline, w.store, w.files, w.seal)
  assert.equal(v.ok, false)
  assert.ok(v.refusals.some((r) => r.kind === 'drift'), JSON.stringify(v.refusals))
})

test('a receipt qpu does not seal to the same address or SHA-256 refuses as tampered', () => {
  const w = verifiedWorld()
  w.seal[0] = { ...w.seal[0]!, sha256: 'something else' }
  const v = judgeVectors(w.catalog, w.inline, w.store, w.files, w.seal)
  assert.equal(v.ok, false)
  assert.ok(v.refusals.some((r) => r.kind === 'tampered'), JSON.stringify(v.refusals))
})

test('products chain on their own — the first receipt of each is after genesis, not after another product', () => {
  const w = verifiedWorld()
  const two = { ...SHA, product: { ...SHA.product, slug: 'sha-256-b', lean: 'Sha256B' } }
  const e0 = w.store.entries[0]!
  const first: ReceiptStore = { entries: [...w.store.entries, { ...e0, product: 'sha-256-b', file: 'lean/vectors/Sha256B.lean', after: 'genesis' }] }
  const v = judgeVectors([SHA, two], w.inline, first, w.files, w.seal)
  assert.ok(!v.refusals.some((r) => r.kind === 'chain'), JSON.stringify(v.refusals))
})

test('a broken chain — a receipt not after the one before it in its product — refuses', () => {
  const w = verifiedWorld()
  const two = { ...SHA, product: { ...SHA.product, slug: 'sha-256-b', lean: 'Sha256B' } }
  const v0 = verifiedWorld()
  const store: ReceiptStore = { entries: [...v0.store.entries, { ...v0.store.entries[0]!, product: 'sha-256-b', file: 'lean/vectors/Sha256B.lean', after: v0.store.entries[0]!.receipt }] }
  const v = judgeVectors([SHA, two], w.inline, store, w.files, w.seal)
  assert.equal(v.ok, false)
  assert.ok(v.refusals.some((r) => r.kind === 'chain'), JSON.stringify(v.refusals))
})

test('no seal answer (qpu unreachable) is UNMEASURED, never green', () => {
  const w = verifiedWorld()
  const v = judgeVectors(w.catalog, w.inline, w.store, w.files, null)
  assert.equal(v.ok, false)
  assert.ok(v.refusals.some((r) => r.kind === 'unmeasured'), JSON.stringify(v.refusals))
})

test('a product with no Lean port refuses as unported', () => {
  const w = verifiedWorld()
  const odd: CatalogFile = { ...SHA, file: 'src/tests/vectors/odd.json', product: { ...SHA.product, slug: 'odd', lean: 'NoSuchPort' } }
  const v = judgeVectors([...w.catalog, odd], w.inline, w.store, w.files, w.seal)
  assert.ok(v.refusals.some((r) => r.kind === 'unported' && r.subject === 'odd'), JSON.stringify(v.refusals))
})

test('an inline vector left in a test refuses until it moves into the catalog', () => {
  const w = verifiedWorld()
  const hits = [{ file: 'src/x.test.ts', line: 3, literal: sha256Hex('a') }]
  const v = judgeVectors(w.catalog, hits, w.store, w.files, w.seal)
  assert.ok(v.refusals.some((r) => r.kind === 'inline'), JSON.stringify(v.refusals))
})

test('the finder flags a published vector inline in a test (positive control) and passes one the catalog holds', () => {
  const text = [
    "test('SHA-256 conforms to FIPS 180-4', () => {",
    "  assert.equal(h('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')",
    "  assert.equal(h('abcdbc'), '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1')",
    '})',
  ].join('\n')
  const hits = inlineVectorsOf('src/x.test.ts', text, new Set(['ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad']))
  assert.deepEqual(hits.map((h) => [h.line, h.literal.slice(0, 8)]), [[3, '248d6a61']])
  // a file that cites no standard pins values, not published vectors
  const pinned = ["test('a pinned address', () => {", `  assert.equal(addr, '${'0123456789abcdef'.repeat(2)}')`, '})'].join('\n')
  assert.deepEqual(inlineVectorsOf('src/y.test.ts', pinned, new Set()), [])
})

test('every KAT anchor cites the source of the catalog vector that holds it (uuidna/uuidna#35)', () => {
  const real = readCatalog()
  assert.deepEqual(unsourcedAnchorsOf(KAT_ANCHORS, real), [])
  // negative controls: a label citing another document, and a vector no catalog file holds
  assert.deepEqual(unsourcedAnchorsOf([['FIPS 180-4 SHA-256 "abc"', SHA.variants[0]!.output]], [{ ...SHA, variants: [{ ...SHA.variants[0]!, options: { source: 'RFC 6234 §8.5', case: '"abc"' } }] }]),
    ['FIPS 180-4 SHA-256 "abc"'])
  assert.deepEqual(unsourcedAnchorsOf([['RFC 6234 §8.5 SHA-256 "abc"', '00'.repeat(32)]], real), ['RFC 6234 §8.5 SHA-256 "abc"'])
})

test('a standard anchor is asserted when a test types it or opens the catalog file holding it, and missing otherwise', () => {
  const abc = SHA.variants[0]!.output
  const label = 'FIPS 180-4 SHA-256 "abc"'
  const anchors: [string, string][] = [[label, abc]]
  // typed in a test: the route before uuidna/uuidna#26 moved the vectors into the catalog
  assert.deepEqual(katMissingOf(anchors, [`assert.equal(h('abc'), '${abc}')`], []), [])
  // held by a catalog file a test opens through the one opener (uuidna/uuidna#34), in any quote
  for (const q of ["'", '"', '`']) assert.deepEqual(katMissingOf(anchors, [`const SHA256 = ${OPENER}(${q}sha-256${q})`], [SHA]), [])
  // negative controls: a catalog file no test opens asserts nothing, an opener a test defines for itself opens
  // nothing, a comment naming its path does not open it, and an anchor held nowhere is missing
  assert.deepEqual(katMissingOf(anchors, [`const other = ${OPENER}('sha-512')`], [SHA]), [label])
  assert.deepEqual(katMissingOf(anchors, ["const SHA256 = product('sha-256')"], [SHA]), [label])
  assert.deepEqual(katMissingOf(anchors, ["catalogFileOf('src/tests/vectors/sha-256.json', text)"], [SHA]), [label])
  assert.deepEqual(katMissingOf(anchors, ['// the vectors: src/tests/vectors/sha-256.json'], [SHA]), [label])
  assert.deepEqual(katMissingOf(anchors, [], []), [label])
})

test('the finder reads a citation anywhere in the file, a table outside any test, and a run of RFC vectors that are not hex', () => {
  // the three shapes the first finder missed in this repository (2026-12-08): sha512.test and hkdf.test cite their
  // standard in the header only; crypto-kdf-parity keeps its vectors in a top-level table; the codec test's RFC 4648
  // §10 vectors are base64 strings asserted after a comment that names them
  const header = [
    '// hkdf — RFC 5869 HKDF-SHA256',
    "const TABLE = [['passwd', 'salt', 1, 64, '55ac046e56e3089fec1691c22544b605f94185216dde0465e68b9d57c20dacbc49ca9cccf179b645991664b39d77ef317c71b845b1e30bd509112041d3a19783']]",
    "test('derives', () => {",
    "  assert.equal(okm, '3cb25f25faacd57a90434f64d0362f2a2d2d0a90cf1a5a4c5db02d56ecc4c5bf')",
    '})',
  ].join('\n')
  assert.deepEqual(inlineVectorsOf('a.test.ts', header, new Set()).map((h) => h.line), [2, 4])
  // crypto-kdf-parity names no RFC: its table is introduced as "PUBLISHED PBKDF2-HMAC-SHA256 test vectors"
  const published = ['// PUBLISHED PBKDF2-HMAC-SHA256 test vectors — ground truth this repository did not write.',
    "const VECTORS = [['passwd', 'salt', 1, 64, '55ac046e56e3089fec1691c22544b605f94185216dde0465e68b9d57c20dacbc49ca9cccf179b645991664b39d77ef317c71b845b1e30bd509112041d3a19783']]"].join('\n')
  assert.deepEqual(inlineVectorsOf('c.test.ts', published, new Set()).map((h) => h.line), [2])
  const codec = [
    "test('base64', () => {",
    '  // RFC 4648 §10 vectors — the standard\'s answers',
    "  assert.equal(bytesToBase64(enc('f')), 'Zg==')",
    "  assert.equal(bytesToBase64(enc('foobar')), 'Zm9vYmFy')",
    "  assert.equal(base64ToBytes('not base64 !!'), null, 'a character outside the alphabet is null')",
    '})',
  ].join('\n')
  const hits = inlineVectorsOf('b.test.ts', codec, new Set(['5a673d3d']))
  assert.deepEqual(hits.map((h) => [h.line, h.literal]), [[4, '5a6d3976596d4679']], 'Zg== is held as the hex of its bytes; Zm9vYmFy is not; null is no vector')
})

test('the finder takes a test titled after its vector as a citation, even when it names no standard', () => {
  // the shape the finder missed (2026-12-08): pqc-hybrid.test typed noble's X-Wing vector 0 inline as MLKEM768X25519_V0
  // and checked it in a test titled "… matches noble MLKEM768X25519 vector 0", naming no FIPS, RFC or NIST
  const text = [
    "const V0 = { ss: 'e5ba94031ea6efd69c09c254f6d9783136ba6037e2d4c43bcccf19d6f3f4343a' }",
    "test('kem matches noble MLKEM768X25519 vector 0', () => {",
    '  assert.equal(hex(ss), V0.ss)',
    '})',
  ].join('\n')
  assert.deepEqual(inlineVectorsOf('p.test.ts', text, new Set()).map((h) => h.line), [1])
  assert.deepEqual(inlineVectorsOf('p.test.ts', text.replace('vector 0', 'known-answer test'), new Set()).map((h) => h.line), [1])
  // a test whose title names no vector, in a file citing nothing, pins values, not vectors
  assert.deepEqual(inlineVectorsOf('p.test.ts', text.replace('vector 0', 'round-trip'), new Set()), [])
})

test('a catalog file whose two variants would be one theorem is refused', () => {
  const twin = { ...SHA, variants: [SHA.variants[0]!, { ...SHA.variants[0]!, options: { source: 'x', case: 'abc.' } }] }
  assert.throws(() => catalogFileOf(SHA.file, JSON.stringify(twin)), /both v_abc/)
})

test('variant types and options are derived from the variants, in the template shape', () => {
  const t = variantTypesOf([SHA])
  assert.deepEqual(t.map((x) => x.name), ['case', 'source'])
  assert.deepEqual(t.find((x) => x.name === 'source')!.options.map((o) => o.value), ['FIPS 180-4'])
})

test('X-Wing is a product: every vector\'s public key, secret key, ciphertext and shared secret is a theorem of one port', () => {
  // the last vector file the gate named (2026-12-08): src/tests/vectors-mlkem768-x25519.json, ten vectors of noble's
  // ml_kem768_x25519 (X-Wing: ML-KEM-768 + X25519), outside the catalog shape and typed again inline in pqc-hybrid.test
  const xw = catalogProduct('x-wing')
  assert.ok(PORTS[xw.product.lean], `no Lean port named ${xw.product.lean}`)
  assert.deepEqual([...new Set(xw.variants.map((v) => v.options.part))].sort(), ['ciphertext', 'public-key', 'secret-key', 'shared-secret'])
  assert.equal(xw.variants.length, 40, 'ten vectors, four parts each')
  for (const part of partsOf(xw)) {
    const s = sourceOf(xw, part, 'genesis')
    assert.ok(s.length <= 65536, `${part.file} is ${s.length} chars`)
    for (const v of part.variants) assert.match(s, new RegExp(`theorem ${theoremOf(v)} `))
  }
  // every part by the kernel (kernel only, 2026-12-09), and the axioms pinned are Lean's own answer (qpu, 2026-12-09,
  // vector 0, decide +kernel): the secret key needs none, key generation propext, encapsulation the three standard ones
  const all = partsOf(xw).map((p) => sourceOf(xw, p, 'genesis')).join('\n')
  assert.doesNotMatch(all, /native_decide/)
  assert.match(all, /'Vectors\.XWing\.v_vector_0_secret_key' does not depend on any axioms -\//)
  assert.match(all, /'Vectors\.XWing\.v_vector_0_public_key' depends on axioms: \[propext\] -\//)
  assert.match(all, /'Vectors\.XWing\.v_vector_0_ciphertext' depends on axioms: \[propext, Classical\.choice, Quot\.sound\] -\//)
})

test('every port the generator names emits a source that opens with the chain line and fits the prover', () => {
  assert.ok(PORTS.Sha256, 'SHA-256 is the first product')
  for (const part of partsOf(SHA)) {
    const s = sourceOf(SHA, part, 'genesis')
    assert.ok(s.startsWith('-- after genesis\n'), s.slice(0, 40))
    assert.ok(s.length <= 65536, `${part.file} is ${s.length} chars`)
    for (const v of part.variants) assert.match(s, new RegExp(`theorem ${theoremOf(v)} `))
  }
})

// ── CHAINED VARIANTS (the owner on uuidna/uuidna#26, 2026-12-08: "Split, chain receipts"). A check over the prover's
// limits is split into steps, each its own source: the SLH-DSA FORS step and one step per hypertree layer, or the
// segments of an ACVP SHA-2 large-data hash. "The variant (`tcId`) counts as verified only when every step in its chain
// has an accepted receipt and the last root equals the public key's root. A missing or failed step leaves the variant
// unverified." The port below is synthetic, Lean is not run, and only the gate's counting is under test.
const STEPPED: Port = {
  defs: 'def next (x : Nat) : Nat := x + 1',
  statement: (v) => `next 0 = ${v.output}`,
  cost: () => 1,
  chain: (v) => ({ steps: 3, start: v.input.start!, end: v.output }),
  step: (_v, s) => `next ${s.from} = ${s.to}`,
}
const PORTS_T: Readonly<Record<string, Port>> = { ...PORTS, Stepped: STEPPED }
const CH: CatalogFile = {
  file: 'src/tests/vectors/stepped.json',
  category: { slug: 'synthetic', title: 'Synthetic' },
  product: { slug: 'stepped', title: 'Stepped', enableVariants: true, variantTypes: ['source', 'case'], lean: 'Stepped' },
  variants: [{ options: { source: 'synthetic', case: 'three steps' }, input: { start: '0' }, output: '3' }],
}

test('a recorded SHA-256 that is not the SHA-256 of its content refuses as tampered, even when qpu seals it as recorded', () => {
  // a receipt is checked, never trusted: the hash is recomputed here over the sealed content, so a seal answer that
  // only echoes the store cannot pass a store whose hash was written by hand: the recomputed hash differs from the written one (the owner's word relayed 2026-12-11)
  const w = verifiedWorld()
  const forged = 'f'.repeat(64)
  w.store.entries[0] = { ...w.store.entries[0]!, sha256: forged }
  w.seal[0] = { ...w.seal[0]!, sha256: forged }
  const v = judgeVectors(w.catalog, w.inline, w.store, w.files, w.seal)
  assert.equal(v.ok, false)
  assert.ok(v.refusals.some((r) => r.kind === 'tampered' && /hashes here to/.test(r.detail)), JSON.stringify(v.refusals))
})

/** a world in which the one chained variant's steps take these [from, to] pairs, each sealed and accepted */
function chainedWorld(links: [string, string][] = [['0', '1'], ['1', '2'], ['2', '3']]) {
  const v = CH.variants[0]!
  const files = new Map<string, string>()
  const entries: ReceiptStore['entries'] = []
  const seal: SealItem[] = []
  let after = 'genesis'
  links.forEach(([from, to], index) => {
    const step: Step = { index, of: links.length, from, to }
    const file = stepFileOf(CH, v, index)
    files.set(file, sourceOf(CH, { file, variants: [v], step }, after, PORTS_T))
    const receipt = `rcpt-${index}`, sha256 = shaOf(files.get(file)!)
    entries.push({ file, product: CH.product.slug, cases: [stepTheoremOf(v, step)], step, after, ok: true, messages: [], toolchain: TOOLCHAIN, receipt, sha256 })
    seal.push({ address: receipt, sha256 })
    after = receipt
  })
  return { store: { entries } as ReceiptStore, files, seal }
}
const judgeChained = (w: ReturnType<typeof chainedWorld>) => judgeVectors([CH], [], w.store, w.files, w.seal, PORTS_T)

test('chained: a variant whose every step is sealed, accepted and linked, ending at its end, is verified', () => {
  const v = judgeChained(chainedWorld())
  assert.deepEqual(v.refusals, [])
  assert.equal(v.verified, 1)
  // each step is a source of its own, proving that one step and nothing else
  const s = sourceOf(CH, { file: stepFileOf(CH, CH.variants[0]!, 1), variants: [CH.variants[0]!], step: { index: 1, of: 3, from: '1', to: '2' } }, 'genesis', PORTS_T)
  assert.match(s, /theorem v_three_steps_step_2 : next 1 = 2 := by decide \+kernel/, 'a step is sized for the kernel, and only the kernel counts')
  assert.deepEqual(partsOf(CH, PORTS_T), [], 'a chained variant is never batched into a single-check source')
})

test('chained: a missing step leaves the variant unverified, naming the step', () => {
  const w = chainedWorld()
  w.store.entries.pop()
  w.seal.pop()
  const v = judgeChained(w)
  assert.equal(v.ok, false)
  assert.equal(v.verified, 0)
  assert.ok(v.refusals.some((r) => r.kind === 'unverified' && /step 3 of 3/.test(r.detail)), JSON.stringify(v.refusals))
})

test('chained: a step Lean rejected leaves the variant unverified', () => {
  const w = chainedWorld()
  w.store.entries[1] = { ...w.store.entries[1]!, ok: false, messages: [{ severity: 'error' }] }
  const v = judgeChained(w)
  assert.equal(v.verified, 0)
  assert.ok(v.refusals.some((r) => r.kind === 'rejected'), JSON.stringify(v.refusals))
  assert.ok(v.refusals.some((r) => r.kind === 'unverified'), JSON.stringify(v.refusals))
})

test('chained: a step that does not start where the step before it ended refuses as a broken link', () => {
  const v = judgeChained(chainedWorld([['0', '1'], ['5', '2'], ['2', '3']]))
  assert.equal(v.verified, 0)
  assert.ok(v.refusals.some((r) => r.kind === 'link' && /step 2 of 3/.test(r.detail)), JSON.stringify(v.refusals))
})

test('chained: a first step that does not start at the variant\'s start refuses as a broken link', () => {
  const v = judgeChained(chainedWorld([['9', '1'], ['1', '2'], ['2', '3']]))
  assert.equal(v.verified, 0)
  assert.ok(v.refusals.some((r) => r.kind === 'link' && /step 1 of 3/.test(r.detail)), JSON.stringify(v.refusals))
})

test('chained: a last step that does not reach the variant\'s end (the public key\'s root) leaves it unverified', () => {
  const v = judgeChained(chainedWorld([['0', '1'], ['1', '2'], ['2', '4']]))
  assert.equal(v.verified, 0)
  assert.ok(v.refusals.some((r) => r.kind === 'link' && /reaches 4/.test(r.detail) && /ends at 3/.test(r.detail)), JSON.stringify(v.refusals))
})

test('chained: steps out of order refuse — a step\'s input comes through the receipt of the step before it', () => {
  const w = chainedWorld()
  const [a, b, c] = w.store.entries
  w.store.entries.splice(0, 3, a!, c!, b!)
  // re-chain the swapped entries so only the order is wrong, not the `after` links
  let after = 'genesis'
  // and record each re-chained source's own hash, as a re-check would, so only the order is wrong, not a hash either
  for (const e of w.store.entries) { e.after = after; w.files.set(e.file, sourceOf(CH, { file: e.file, variants: [CH.variants[0]!], step: e.step! }, after, PORTS_T)); e.sha256 = shaOf(w.files.get(e.file)!); after = e.receipt }
  w.seal.splice(0, 3, ...w.store.entries.map((e) => ({ address: e.receipt, sha256: e.sha256 })))
  const v = judgeChained(w)
  assert.equal(v.verified, 0)
  assert.ok(v.refusals.some((r) => r.kind === 'link'), JSON.stringify(v.refusals))
})

test('chained: a step whose recorded SHA-256 is not the SHA-256 of its content refuses as tampered', () => {
  const w = chainedWorld()
  const forged = '0'.repeat(64)
  w.store.entries[1] = { ...w.store.entries[1]!, sha256: forged }
  w.seal[1] = { ...w.seal[1]!, sha256: forged }
  const v = judgeChained(w)
  assert.equal(v.ok, false)
  assert.ok(v.refusals.some((r) => r.kind === 'tampered' && /hashes here to/.test(r.detail)), JSON.stringify(v.refusals))
})

test('chained: a step source edited after its receipt refuses as drift', () => {
  const w = chainedWorld()
  const file = w.store.entries[2]!.file
  w.files.set(file, w.files.get(file)!.replace('next 2 = 3', 'next 2 = 4'))
  const v = judgeChained(w)
  assert.equal(v.verified, 0)
  assert.ok(v.refusals.some((r) => r.kind === 'drift' && r.subject === file), JSON.stringify(v.refusals))
})

test('both hooks run vector-gate and claim-gate, refusing on red, before the deploy check and before the fuse', () => {
  // the captain, 2026-12-08: "address … each claim and vector and fail commit and push if even a single vector is
  // unverivied via lean". The vectors are #26 (vector-gate); every theorem through qpu's lean is #25 (claim-gate). A check
  // after the fuse never runs, because a fused court exits 0 there (issue #22).
  for (const [hook, deploy] of [['hooks/pre-commit', 'chain.js deployed --index'], ['hooks/pre-push', 'chain.js deployed --pushed']] as const) {
    const code = readFileSync(join(ROOT, hook), 'utf8').split('\n').filter((l) => !l.trimStart().startsWith('#')).join('\n')
    const at = (s: string): number => code.indexOf(s)
    for (const gate of ['node dist/scripts/vector-gate.js ||', 'node dist/scripts/claim-gate.js ||']) {
      assert.ok(at(gate) >= 0, `${hook} does not run ${gate}`)
      assert.ok(at(gate) < at(deploy), `${hook} runs ${gate} after the deploy check`)
      assert.ok(at(gate) < at('fused —'), `${hook} runs ${gate} after the fuse`)
    }
  }
})

/** nonAscii(source) → each character above U+007F, with its line. qpu's prover decoded the request per network chunk
 *  (the #25 session, 2026-12-08: qpu alpine/prover-server.ts, `text += c` per Buffer), so a multi-byte character split
 *  across chunks reached Lean as U+FFFD. Misread in a string or a guard's text, an accepted receipt would not prove Lean
 *  read the source it names; misread in code, it is a rejection, and a serial receipts run stops on it. MEASURED
 *  2026-12-09: the SHA-224 source, sent eight times unchanged, was misread four times at its first anonymous-constructor
 *  bracket (line 41, byte 2,275); written in ASCII it was accepted eight times of eight. So no source holds one at all */
const nonAscii = (source: string): string[] => source.split('\n').flatMap((l, i) => [...l].filter((ch) => ch.charCodeAt(0) > 127).map((ch) => `${i + 1}: ${ch}`))

test('every vector source, single or step, is ASCII: the prover misreads a multi-byte character split across chunks', () => {
  assert.deepEqual(nonAscii('-- fine\ndef f : Nat -> Nat := fun x => x\n/-- a \u00b7 b -/'), ['3: \u00b7'], 'CONTROL: the finder fires')
  for (const c of readCatalog()) {
    if (!PORTS[c.product.lean]) continue
    for (const part of [...partsOf(c), ...stepPartsOf(c)]) assert.deepEqual(nonAscii(sourceOf(c, part, 'genesis')).slice(0, 5), [], part.file)
  }
})

test('a vector proved by native_decide is not verified: kernel only (the owner, 2026-12-09)', () => {
  // the owner's answer, relayed by the FIPS session on 2026-12-09, to whether native_decide receipts count: "No, kernel
  // only". native_decide trusts Lean's compiler, which Lean records as an axiom of its own (<thm>._native.native_decide.ax_1_1);
  // only decide / decide +kernel has the kernel check the statement itself
  // a port whose one variant costs a second over KERNEL_BUDGET and has no chain: the generator compiles it. No real
  // product is left so (vector-lean.test: kernel only), so the cost is set here and only the gate's counting is under test
  const long = { options: { source: 'synthetic', case: 'over budget' }, input: { message: '61' }, output: '00' }
  const sha = { ...SHA, variants: [...SHA.variants, long] }
  const sha256 = PORTS.Sha256!
  const ports = { ...PORTS, Sha256: { ...sha256, cost: (x: Variant) => (x === long ? KERNEL_BUDGET + 1 : sha256.cost(x)) } }
  assert.equal(proofOf(ports.Sha256, long), 'native', 'over KERNEL_BUDGET with no chain, so the generator compiles it')
  const files = new Map<string, string>()
  const entries: ReceiptStore['entries'] = []
  const seal: SealItem[] = []
  let after = 'genesis'
  for (const part of partsOf(sha, ports)) {
    const source = sourceOf(sha, part, after, ports)
    files.set(part.file, source)
    const receipt = `rcpt-${entries.length}`, sha256 = shaOf(source)
    entries.push({ file: part.file, product: sha.product.slug, cases: part.variants.map((v) => theoremOf(v)), after, ok: true, messages: [], toolchain: TOOLCHAIN, receipt, sha256 })
    seal.push({ address: receipt, sha256 })
    after = receipt
  }
  assert.match([...files.values()].join('\n'), /v_over_budget\._native\.native_decide\.ax_1_1/, 'Lean pins the native axiom in the source')
  const v = judgeVectors([sha], [], { entries }, files, seal, ports)
  assert.equal(v.ok, false)
  assert.equal(v.verified, 2, 'the two kernel-proved vectors still count')
  assert.ok(v.refusals.some((r) => r.kind === 'native' && r.subject.endsWith('v_over_budget')), JSON.stringify(v.refusals))
  assert.ok(!v.refusals.some((r) => r.kind === 'unverified' && r.subject.endsWith('v_over_budget')), 'named once, as native')
})
