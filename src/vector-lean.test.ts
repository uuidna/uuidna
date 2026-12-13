// vector-lean — EVERY VECTOR BY THE KERNEL, THE LARGE ONES IN STEPS (uuidna/uuidna#26; the owner, 2026-12-09: "kernel
// only, port all native vectors to kernel steps").
//
// These tests read the real catalog and the real ports; none reaches the network. What Lean decides about a step is
// qpu's to say (src/scripts/vector-receipts.ts); what is checked here is that the generator asks it the right thing:
// every vector kernel-sized or chained, each chain running from its start to its published output with no gap, and
// each step a statement about the same definitions the vector's own theorem names.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from './boundary.js'
import { CATALOG_DIR, catalogFileOf, type CatalogFile, type Variant } from './vector-catalog.js'
import { KERNEL_BUDGET, PB_UNITS, PORTS, STEP_SECONDS, partsOf, proofOf, sourceOf, stepFileOf, stepPartsOf, stepsOf } from './vector-lean.js'

const catalog = (): CatalogFile[] => readdirSync(join(ROOT, CATALOG_DIR)).filter((f) => f.endsWith('.json')).sort()
  .map((f) => catalogFileOf(`${CATALOG_DIR}/${f}`, readFileSync(join(ROOT, CATALOG_DIR, f), 'utf8')))
const product = (slug: string): CatalogFile => catalog().find((c) => c.product.slug === slug)!
const variant = (c: CatalogFile, cased: string): Variant => c.variants.find((v) => v.options.case === cased)!
const stepSource = (c: CatalogFile, v: Variant, i: number): string => sourceOf(c, { file: stepFileOf(c, v, i), variants: [v], step: stepsOf(c, v)[i]! }, 'genesis')

test('kernel only: every published vector is kernel-sized or split into kernel-sized steps', () => {
  const left: string[] = []
  for (const c of catalog()) {
    const port = PORTS[c.product.lean]!
    for (const v of c.variants) if (proofOf(port, v) === 'native' && !port.chain?.(v)) left.push(`${c.product.slug}: ${v.options.case}`)
  }
  assert.deepEqual(left, [], 'each of these would need native_decide, which does not count')
  for (const c of catalog()) for (const p of partsOf(c)) assert.doesNotMatch(sourceOf(c, p, 'genesis'), /native_decide/, `${p.file} compiles a decision`)
})

test('a chained variant\'s steps run from its start to its published output, each from where the one before ended', () => {
  let chained = 0
  for (const c of catalog()) {
    const port = PORTS[c.product.lean]!
    for (const v of c.variants) {
      const chain = port.chain?.(v)
      if (!chain) continue
      chained++
      assert.ok(port.cost(v) > KERNEL_BUDGET, `${c.product.slug}: ${v.options.case} fits one theorem; it needs no chain`)
      const steps = stepsOf(c, v)
      assert.equal(steps.length, chain.steps)
      assert.equal(steps[0]!.from, chain.start)
      assert.equal(steps.at(-1)!.to, chain.end)
      assert.equal(chain.end, `0x${v.output}`, 'the last step reaches the published output itself')
      steps.forEach((s, i) => {
        assert.equal(s.index, i)
        assert.equal(s.of, chain.steps)
        if (i) assert.equal(s.from, steps[i - 1]!.to)
      })
      assert.ok(port.stepSeconds!(v) <= STEP_SECONDS, `${c.product.slug}: ${v.options.case}: a step must keep a step's margin`)
    }
  }
  assert.equal(chained, 3, 'PBKDF2 c=4096 (two vectors) and SHA-512 of a million "a"')
})

test('PBKDF2 c=4096 is chained by iterations from U1, each step by the kernel, the last cut to dk bytes', () => {
  const c = product('pbkdf2-hmac-sha256')
  const v = variant(c, 'c=4096 dk=32')
  const P = '(bytesOf 8 0x70617373776f7264)', S = '(bytesOf 4 0x73616c74)'
  const chain = PORTS.Pbkdf2HmacSha256!.chain!(v)!
  assert.equal(chain.start, `pbIni ${P} ${S} 4096`)
  const first = stepSource(c, v, 0)
  // PB_UNITS units from U1: block 1's iterations left fall from c - 1 = 4095 by as many
  assert.ok(first.includes(`theorem v_c_4096_dk_32_step_1 : pbGo ${P} ${S} 4096 ${PB_UNITS} (pbIni ${P} ${S} 4096) = ([], 1, ${4095 - PB_UNITS}, [0x`), first.slice(-900))
  assert.match(first, /:= by decide \+kernel\n/)
  const steps = stepsOf(c, v)
  const last = stepSource(c, v, steps.length - 1)
  const m = last.match(new RegExp(`: pbFin 32 \\(pbGo ${P.replace(/[()]/g, '\\$&')} ${S.replace(/[()]/g, '\\$&')} 4096 (\\d+) \\(\\[\\], 1, (\\d+), \\[0x[^\\n]* = 0x${v.output} := by decide \\+kernel`))
  assert.ok(m, last.slice(-600))
  // the last step's units are what is left of the one block: its iterations, then the unit that closes T1
  assert.equal(Number(m[1]), Number(m[2]) + 1)
  assert.equal(PORTS.Pbkdf2HmacSha256!.chain!(variant(c, 'c=2 dk=32')), null, 'the small cases stay one theorem each')
  // two blocks: T1 is carried into the second block's steps
  const dk40 = variant(c, 'c=4096 dk=40 multi-block')
  assert.ok(stepsOf(c, dk40).some((s) => s.from.startsWith('([0x') && s.from.includes(', 2, ')), 'a step of block 2 starts with T1 done')
})

test('SHA-512 of "a" x 1,000,000 is chained over its 7,812 full blocks, all the first block, and the last step pads the 64-byte tail', () => {
  const c = product('sha-512')
  const v = c.variants.find((x) => x.input.repeat)!
  const chain = PORTS.Sha512!.chain!(v)!
  assert.equal(chain.start, '(0, H512)')
  // one byte repeated: every full block is block 0, so each step compresses that one block term
  assert.match(stepSource(c, v, 0), /: goC512 \(blockAt 1 0x61 0\) \d+ \(0, H512\) = \(\d+, \[0x[0-9a-f, x]+\]\) := by decide \+kernel\n/)
  const steps = stepsOf(c, v)
  const last = stepSource(c, v, steps.length - 1)
  const m = last.match(new RegExp(`: fin512 1 0x61 1000000 16 \\(goC512 \\(blockAt 1 0x61 0\\) (\\d+) \\((\\d+), \\[[^\\n]* = 0x${v.output} := by decide \\+kernel`))
  assert.ok(m, last.slice(-400))
  assert.equal(Number(m[1]) + Number(m[2]), 7812, 'every full block is compressed once, in order')
  assert.equal(PORTS.Sha512!.chain!(variant(c, '"abc"')), null)
})

test('the receipts script checks a chained variant step by step, each step a source of its own, in step order', () => {
  const c = product('pbkdf2-hmac-sha256')
  const [a, b] = [variant(c, 'c=4096 dk=32'), variant(c, 'c=4096 dk=40 multi-block')]
  const parts = stepPartsOf(c)
  assert.equal(parts.length, stepsOf(c, a).length + stepsOf(c, b).length)
  assert.deepEqual(parts[0], { file: stepFileOf(c, a, 0), variants: [a], step: stepsOf(c, a)[0] })
  assert.deepEqual(parts.at(-1), { file: stepFileOf(c, b, stepsOf(c, b).length - 1), variants: [b], step: stepsOf(c, b).at(-1) })
  assert.ok(partsOf(c).every((p) => p.variants.every((v) => v !== a && v !== b)), 'a chained variant is never in a single-check source')
})
