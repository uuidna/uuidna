import { test } from 'node:test'
import assert from 'node:assert/strict'
import { catalogProduct } from '../../scripts/vector-host.js'
import { signTrace, signStates, verifyStates, VERIFY_STEPS, ntt, invNtt, Q, STAGES_PER_ATTEMPT, PREP_STEPS } from './sign-walk.js'

const bytes = (h: string): number[] => [...Buffer.from(h, 'hex')]

test('the staged ML-DSA-87 signer gives every catalog signature byte for byte, and counts the attempts the chain will need', () => {
  const held = catalogProduct('ml-dsa-87').variants.filter((v) => v.options['part'] === 'signature')
  assert.ok(held.length > 0)
  for (const v of held) {
    const t = signTrace(bytes(v.input['sk']!), bytes(v.input['message']!), bytes(v.input['context']!), bytes(v.input['rnd']!))
    assert.equal(Buffer.from(t.signature).toString('hex'), v.output, v.options['source'])
    assert.ok(t.attempts >= 1)
  }
})

test('the NTT inverts: NTT^-1(NTT(f)) = f', () => {
  const f = Array.from({ length: 256 }, (_, i) => (i * 7919 + 13) % Q)
  assert.deepEqual(invNtt(ntt(f)), f)
})

test('the walk runs from [] to the signature in PREP_STEPS + STAGES_PER_ATTEMPT per attempt, and ends on the published bytes', () => {
  for (const v of catalogProduct('ml-dsa-87').variants.filter((x) => x.options['part'] === 'signature')) {
    const w = signStates(bytes(v.input['sk']!), bytes(v.input['message']!), bytes(v.input['context']!), bytes(v.input['rnd']!))
    assert.equal(w.states[0], '[]')
    assert.equal(w.states.length, 1 + PREP_STEPS + STAGES_PER_ATTEMPT * w.attempts)
    assert.equal(w.states.at(-1), `[0x${v.output}]`)
  }
})

test('the verification walk runs from [] to the catalog verdict in VERIFY_STEPS, valid and refused alike', () => {
  const held = catalogProduct('ml-dsa-87').variants.filter((x) => x.options['part'] === 'verification')
  assert.ok(held.length > 0)
  for (const v of held) {
    const w = verifyStates(bytes(v.input['pk']!), bytes(v.input['message']!), bytes(v.input['context']!), bytes(v.input['signature']!))
    assert.equal(w.states.length, 1 + VERIFY_STEPS)
    assert.equal(w.states.at(-1), `[0x${v.output}]`, v.options['source'])
  }
})
