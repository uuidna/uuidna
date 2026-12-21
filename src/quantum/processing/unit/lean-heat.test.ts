/**
 * ONE EVALUATION DOES BOUNDED WORK — the finder for the runaway, folded in.
 *
 * The Lean formulas are exact, so their work has no ceiling of its own. sympProd j multiplies j factors into a
 * natural j(j + 1) bits wide: measured alone 95 ms at j = 1,000, 1.4 s at 2,000, 16 s at 4,000 — and the merkaba
 * flow hands a formula values up to its window, 2^16, where the product is days. One such call stopped the whole
 * suite after the jitter family (2026-12-08; a tick profile named flowOf → stepOf → BUILTIN.sympProd), and three
 * builtins before it (powModAux, chooseOf, periodAux) had each been patched alone after the same kind of stall.
 *
 * So the bound is no longer per formula. Every definition of the source is called here over the whole envelope a
 * caller can address — the params a hex program carries: one 48-bit natural, two 24-bit, three 16-bit — and each
 * call must either answer or be refused with LeanHeat, inside the kill budget.
 *
 * THE SWEEP RUNS IN A KILLABLE CHILD, for the reason redos-bounds gives: by construction a synchronous call holds
 * its thread until it returns, so no timer or handler of its own process gets a turn to stop it or to report it.
 * Without the meter this file's first test is killed at the budget and fails by name, where the suite used to stall
 * without a word.
 */
import { test } from './receipted/index.js'
import assert from 'node:assert/strict'
import { PROBE_TIMEOUT_MS, probeOf } from '../../os/harness/killable.js'
import { LEAN_STEPS, LeanHeat, leanArityOf, leanCallOf, leanLinksOf, leanModelOf } from './leaneval/index.js'
import { leanSource } from './lean/index.js'
import { hexParamMaxOf, latticeNamesOf, mintOf } from './index.js'

const EVAL = new URL('./leaneval/index.js', import.meta.url).href
const SOURCE = new URL('./lean/index.js', import.meta.url).href
const model = leanModelOf(leanSource)
const call = (name: string, ...args: bigint[]): bigint => leanCallOf(model, name, args)
const refused = (name: string, ...args: bigint[]): boolean => {
  try { call(name, ...args) } catch (e) { return e instanceof LeanHeat }
  return false
}
// Whether the sweep in the killable child passed. The calls past the budget are made in this process only after it
// did: without the meter they are the runaway itself, and a test must not be the stall it exists to report.
let swept = false

test('every definition answers or is refused over the whole envelope a caller can address, inside the kill budget', () => {
  // the top of each param section, read from the codec that splits them — not typed here
  const tops = [1, 2, 3].map((count) => String(hexParamMaxOf(count) - 1))
  const out = probeOf(`
    import { leanArityOf, leanCallOf, leanLinksOf, leanModelOf } from ${JSON.stringify(EVAL)}
    import { leanSource } from ${JSON.stringify(SOURCE)}
    const tops = ${JSON.stringify(tops)}.map(BigInt)
    const model = leanModelOf(leanSource)
    const names = leanLinksOf(leanSource).declarations.filter((d) => d.kind === 'def').map((d) => d.name)
    const seen = { definitions: names.length, calls: 0, answered: 0, heat: 0, range: 0, other: 0 }
    const tuplesOf = (values, arity) => arity === 0 ? [[]] : tuplesOf(values, arity - 1).flatMap((t) => values.map((v) => [...t, v]))
    for (const name of names) {
      const arity = leanArityOf(model, name)
      const top = tops[(arity < tops.length ? arity : tops.length) - 1] ?? 0n
      const near = arity <= 2 ? [0n, 1n, 2n, 3n, 16n, 17n, 255n, 65535n, 65536n] : [0n, 1n, 2n, 3n, 17n]
      const values = [...new Set([...near.filter((v) => v <= top), top - 1n, top].filter((v) => v >= 0n))]
      for (const args of tuplesOf(values, arity)) {
        seen.calls++
        try { leanCallOf(model, name, args); seen.answered++ }
        catch (e) { if (e && e.name === 'LeanHeat') seen.heat++; else if (e instanceof RangeError) seen.range++; else seen.other++ }
      }
    }
    console.log(JSON.stringify(seen))
  `)
  assert.notEqual(out, null, `a definition was still working after ${PROBE_TIMEOUT_MS} ms: some formula runs without the meter`)
  const seen = JSON.parse(out!) as { definitions: number; calls: number; answered: number; heat: number; range: number; other: number }
  assert.ok(seen.definitions > 1 && seen.calls > seen.definitions, `the sweep did not sweep: ${out}`)
  assert.ok(seen.answered > 0, 'nothing answered: the meter refuses everything, which is not a bound but an absence')
  assert.ok(seen.heat > 0, 'nothing was refused: the envelope reaches 2^48, where the products do not end')
  assert.equal(seen.range, 0, 'a RangeError is the engine\'s own size limit, reached by working: the meter must refuse before that')
  swept = true
})

test('THE BOUND DID NOT COST THE READINGS — every formula still gives what its Lean definition gives', () => {
  // NEGATIVE CONTROL for the sweep: a completion assertion passes trivially if the evaluator refuses everything. These
  // are the values the unmetered rules produce, by their literal products, pinned so a budget that is too TIGHT fails here.
  const product = (count: bigint, factor: (x: bigint) => bigint): bigint => { let acc = 1n; for (let x = 1n; x <= count; x++) acc *= factor(x); return acc }
  for (let j = 0n; j <= 64n; j++) {
    assert.equal(call('sympProd', j), product(j, (x) => (1n << (2n * x)) - 1n), `sympProd ${j}`)
    assert.equal(call('stabProd', j), product(j, (x) => (1n << x) + 1n), `stabProd ${j}`)
    assert.equal(call('factorial', j), product(j, (x) => x), `factorial ${j}`)
    assert.equal(call('glProd', j, j), product(j, (x) => (1n << j) - (1n << (x - 1n))), `glProd ${j} ${j}`)
    assert.equal(call('mintOf', j), 1n << j, `mintOf ${j}`)
  }
  // the composed definitions, at values the literature states: |Sp(6, 2)|, the two-qubit stabilizer states, |GL(3, 2)|
  assert.equal(call('symplectic', 3n), 1451520n)
  assert.equal(call('stabStates', 2n), 60n)
  assert.equal(call('gl2', 3n), 168n)
  assert.equal(call('fibFusion', 10n), 55n)
  assert.equal(call('qftStates', 10n), 1024n)
  assert.equal(call('periodOf', 2n, 15n), 4n)
  assert.equal(call('half', 7n, 15n), 4n)
  // a period the fuel reaches is still found: the order of 2 modulo the prime 8191 = 2^13 − 1 is 13
  assert.equal(call('periodOf', 2n, 8191n), 13n)
})

test('a formula past the budget is refused as undecided, never answered with a wrong value', () => {
  assert.ok(swept, 'the sweep above did not pass, and making these calls in this process would be the runaway itself')
  // each of these is the runaway by another door: the product, the fold, the power with no modulus, the loop on fuel
  assert.ok(refused('sympProd', 65536n), 'sympProd at the flow window: the call that stopped the suite')
  assert.ok(refused('symplectic', 65536n))
  assert.ok(refused('stabProd', 65536n))
  assert.ok(refused('stabStates', 65536n))
  assert.ok(refused('glProd', 65536n, 65536n))
  assert.ok(refused('gl2', 65536n))
  assert.ok(refused('factorial', 281474976710655n))
  assert.ok(refused('fibFusion', 281474976710655n))
  assert.ok(refused('mintOf', 281474976710655n), 'a shift past the engine\'s size limit is refused by the meter, not by a RangeError')
  assert.ok(refused('qftStates', 281474976710655n))
  assert.ok(refused('chooseOf', 16777215n, 8388607n))
  assert.ok(refused('powMod', 3n, 16777215n, 0n), 'x % 0 = x in Lean, so a power modulo 0 is the power itself')
  // 2 is a unit modulo the prime 16777213 and its order is far past the budget: the loop is cut, and the answer is
  // undecided — ZERO would say "no period", which is a different claim
  assert.ok(refused('periodOf', 2n, 16777213n))
})

test('the budget is the lattice\'s own window, not a figure typed here', () => {
  const L = latticeNamesOf()
  assert.equal(LEAN_STEPS, BigInt(mintOf(L.hexbit * L.hexbit)), 'one evaluation takes at most mintOf(hexbit²) steps: the window the flows carry')
  assert.ok(leanArityOf(model, 'sympProd') === 1 && leanLinksOf(leanSource).declarations.some((d) => d.name === 'sympProd'))
})
