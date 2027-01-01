// vector-lean — EVERY VECTOR BY THE KERNEL, THE LARGE ONES IN STEPS (uuidna/uuidna#26; the owner, 2026-12-09: "kernel
// only, port all native vectors to kernel steps").
//
// These tests read the real catalog and the real ports; none reaches the network. What Lean decides about a step is
// qpu's to say (src/scripts/vector-receipts.ts); what is checked here is that the generator asks it the right thing:
// every vector kernel-sized or chained, each chain running from its start to its published output with no gap, and
// each step a statement about the same definitions the vector's own theorem names.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { type CatalogFile, type Variant } from './vector-catalog.js'
import { catalogProduct, readCatalog } from './scripts/vector-host.js'
import { CHAIN_BUDGET, KERNEL_BUDGET, PB_UNITS, PORTS, STEP_SECONDS, overBudgetOf, partsOf, proofOf, pruneDefs, sourceOf, stepFileOf, stepPartsOf,
  stepsOf } from './vector-lean.js'
import { SEAL_REQUEST_LIMIT, sealBytes } from './claims-door.js'
import { VECTOR_JOB } from './vector-job.js'
import { pbkdf2Sha256 } from './sha256.js'

const variant = (c: CatalogFile, cased: string): Variant => c.variants.find((v) => v.options.case === cased)!
/** the catalog's PBKDF2 file and two variants over the kernel budget, built here: since uuidna/uuidna#35 the catalog
 *  holds only RFC 7914 §11's c=1, and §11's c=80000 is owed to Lean, not entered. So the chain is checked on
 *  c=4096 over ('password', 'salt') and on a two-block twin, their outputs computed by ./sha256, not published. */
const pbOver = (): CatalogFile => {
  const c = catalogProduct('pbkdf2-hmac-sha256')
  const hexOf = (b: Uint8Array): string => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')
  const over = (cased: string, p: string, s: string, n: number, dk: number): Variant => {
    const [P, S] = [new TextEncoder().encode(p), new TextEncoder().encode(s)]
    return { options: { source: 'computed', case: cased }, input: { password: hexOf(P), salt: hexOf(S), iterations: n.toString(16).padStart(8, '0') },
      output: hexOf(pbkdf2Sha256(P, S, n, dk)) }
  }
  return { ...c, variants: [...c.variants, over('c=4096 dk=32', 'password', 'salt', 4096, 32),
    over('c=4096 dk=40 multi-block', 'passwordPASSWORDpassword', 'saltSALTsaltSALTsaltSALTsaltSALTsalt', 4096, 40)] }
}
const stepSource = (c: CatalogFile, v: Variant, i: number): string => sourceOf(c, { file: stepFileOf(c, v, i), variants: [v], step: stepsOf(c, v)[i]! }, 'genesis')

test('kernel only: every published vector is kernel-sized or split into kernel-sized steps', () => {
  const left: string[] = []
  for (const c of readCatalog()) {
    const port = PORTS[c.product.lean]!
    for (const v of c.variants) if (proofOf(port, v) === 'native' && !port.chain?.(v)) left.push(`${c.product.slug}: ${v.options.case}`)
  }
  assert.deepEqual(left, [], 'each of these would need native_decide, which does not count')
  for (const c of readCatalog()) for (const p of partsOf(c)) assert.doesNotMatch(sourceOf(c, p, 'genesis'), /native_decide/, `${p.file} compiles a decision`)
})

test('a chained variant\'s steps run from its start to its published output, each from where the one before ended', () => {
  let chained = 0
  for (const c of readCatalog()) {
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
      assert.equal(chain.end.replace(/^\[|\]$/g, ''), `0x${v.output}`, 'the last step reaches the published output itself (a staged state holds it in a list)')
      steps.forEach((s, i) => {
        assert.equal(s.index, i)
        assert.equal(s.of, chain.steps)
        if (i) assert.equal(s.from, steps[i - 1]!.to)
      })
      assert.ok(port.stepSeconds!(v) <= STEP_SECONDS, `${c.product.slug}: ${v.options.case}: a step must keep a step's margin`)
    }
  }
  // the chained variants: SHA-512 of a million "a", the three SHA-384 Monte Carlo checkpoints (1000 hashes each) and the
  // ML-DSA-87 signatures (a signing attempt is cut into stages); RFC 7914 §11's c=80000 is owed to Lean, not entered (#35)
  assert.equal(chained, 1 + catalogProduct('sha-384-mct').variants.length + catalogProduct('ml-dsa-87').variants.filter((v) => v.options['part'] === 'signature' || v.options['part'] === 'verification').length)
})

test('a vector its job cannot prove in one run is owed to Lean, never entered: no source, no step (#35)', () => {
  // the budget is the limit the kernel chain's job runs under, read from that job's one declaration
  assert.equal(CHAIN_BUDGET, VECTOR_JOB.minutes * 60)
  const c = catalogProduct('pbkdf2-hmac-sha256'), port = PORTS.Pbkdf2HmacSha256!
  // RFC 7914 §11's c=80000 dkLen=64 shape. Its output is no literal here: the vector is owed, not entered (the PSG
  // conductor, 2026-12-13: "a vector the kernel has not decided is never counted as verified")
  const over: Variant = { options: { source: 'RFC 7914 §11', case: 'c=80000 dk=64' },
    input: { password: '50617373776f7264', salt: '4e61436c', iterations: (80000).toString(16).padStart(8, '0') }, output: '00'.repeat(64) }
  assert.ok(port.cost(over) > CHAIN_BUDGET, 'c=80000 costs more kernel time than its job has')
  assert.equal(overBudgetOf(port, over), true)
  const owed = { ...c, variants: [...c.variants, over] }
  assert.deepEqual(stepsOf(owed, over), [], 'no step of it is asked of Lean')
  assert.ok(partsOf(owed).every((p) => !p.variants.includes(over)) && stepPartsOf(owed).every((p) => !p.variants.includes(over)), 'nor any source')
  // a chain that fits its job stays a chain, and a vector that fits one theorem stays one
  assert.equal(overBudgetOf(port, variant(pbOver(), 'c=4096 dk=32')), false)
  assert.equal(overBudgetOf(port, variant(c, 'c=1 dk=64')), false)
  // and the catalog holds none: a cost change that moved a vector out of the kernel's reach fails here, never silently
  const owedInCatalog = readCatalog().flatMap((f) => f.variants.filter((x) => overBudgetOf(PORTS[f.product.lean]!, x)).map((x) => `${f.product.slug} ${x.options.case}`))
  assert.deepEqual(owedInCatalog, [])
})

test('PBKDF2 c=4096 is chained by iterations from U1, each step by the kernel, the last cut to dk bytes', () => {
  const c = pbOver()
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
  assert.equal(PORTS.Pbkdf2HmacSha256!.chain!(variant(c, 'c=1 dk=64')), null, 'the small cases stay one theorem each')
  // two blocks: T1 is carried into the second block's steps
  const dk40 = variant(c, 'c=4096 dk=40 multi-block')
  assert.ok(stepsOf(c, dk40).some((s) => s.from.startsWith('([0x') && s.from.includes(', 2, ')), 'a step of block 2 starts with T1 done')
})

test('SHA-512 of "a" x 1,000,000 is chained over its 7,812 full blocks, all the first block, and the last step pads the 64-byte tail', () => {
  const c = catalogProduct('sha-512')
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
  const c = pbOver()
  const [a, b] = [variant(c, 'c=4096 dk=32'), variant(c, 'c=4096 dk=40 multi-block')]
  const parts = stepPartsOf(c)
  assert.equal(parts.length, stepsOf(c, a).length + stepsOf(c, b).length)
  assert.deepEqual(parts[0], { file: stepFileOf(c, a, 0), variants: [a], step: stepsOf(c, a)[0] })
  assert.deepEqual(parts.at(-1), { file: stepFileOf(c, b, stepsOf(c, b).length - 1), variants: [b], step: stepsOf(c, b).at(-1) })
  assert.ok(partsOf(c).every((p) => p.variants.every((v) => v !== a && v !== b)), 'a chained variant is never in a single-check source')
})

// THE DOOR'S EDGE REFUSES A REQUEST BODY PAST 64 KiB as mcp_access_denied (measured 2026-12-21: ML-DSA-87 signing steps of 70 to 169 KB
// were refused, deterministically, on every retry). A step source therefore carries only the slots its stage reads and the
// definitions its statement reaches, and every one of them fits the door.
test('every ML-DSA-87 step source fits the door\'s request body', () => {
  const c = catalogProduct('ml-dsa-87')
  const parts = stepPartsOf(c)
  assert.ok(parts.length >= 60, 'the signing and verification chains are steps')
  for (const p of parts) {
    const size = sealBytes(sourceOf(c, p, 'x'.repeat(36)))
    assert.ok(size <= SEAL_REQUEST_LIMIT, `${p.file} is ${size} bytes, past the ${SEAL_REQUEST_LIMIT} the door answers`)
  }
})
test('a step source holds the definitions its statement reaches and not the rest of the port', () => {
  const defs = 'def a : Nat := 1\n/-- b doc -/\ndef b : Nat := a + 1\ndef c : Nat := 3\nopen Nat\ndef d (x : Nat) : Nat := c + x'
  const kept = pruneDefs(defs, 'theorem t : b = 2')
  assert.ok(kept.includes('def a') && kept.includes('def b') && kept.includes('b doc'), 'b and what b names stay')
  assert.ok(!kept.includes('def c') && !kept.includes('def d'), 'what nothing reaches goes')
  assert.ok(kept.includes('open Nat'), 'a line that declares nothing stays')
  assert.ok(pruneDefs(defs, 'theorem t : d 1 = 4').includes('def c'), 'what d names comes with it')
})
