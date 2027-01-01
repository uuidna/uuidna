// vector-host — how the door's answers are read. A door that refuses a call and a prover that is not there yet are two
// different answers, and only one of them is worth asking again. Measured against the door on 2026-12-25: the refusal
// `team-required-for-test-integer` comes back as a JSON-RPC error in about a second, every time, warm or cold, while a
// prover that is starting answers `prover_unavailable` with its own words. Before this test, both were retried four
// times over seven and a half minutes, because an answer carrying no code was read as retryable.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { noVerdictOf } from './vector-host.js'
import { DoorError } from './mcp-call.js'

test('a door that refuses the call is not asked again', () => {
  const refusal = new DoorError('team-required-for-test-integer', 'rpc')
  const n = noVerdictOf(refusal)
  assert.equal(n.retryable, false, 'a JSON-RPC refusal carries no code and is not an outage: asking again cannot change it')
})

test('a prover that is starting is asked again', () => {
  const cold = new DoorError('lean refused: {"code":"prover_unavailable","error":"The prover could not be reached: '
    + 'There is no container instance that can be provided to this Durable Object, try again later."}', 'tool')
  const n = noVerdictOf(cold)
  assert.equal(n.code, 'prover_unavailable', 'the door names this one itself')
  assert.equal(n.retryable, true, 'a container that is starting answers within minutes')
})

test('no network is asked again, and says so', () => {
  const net = new DoorError('could not reach https://qpu.uuidna.com/mcp: EHOSTUNREACH', 'net')
  const n = noVerdictOf(net)
  assert.equal(n.code, 'unreachable')
  assert.equal(n.retryable, true)
})

test('a source the prover did not decide in its limit is not asked again', () => {
  const slow = new DoorError('lean refused: {"code":"time_limit"}', 'tool')
  const n = noVerdictOf(slow)
  assert.equal(n.code, 'time_limit')
  assert.equal(n.retryable, false, 'the cost is the source\'s own: it is cut smaller, never asked again')
})

test('an answer that says it is retryable is asked again', () => {
  const asked = new DoorError('lean refused: {"code":"busy","retryable":true}', 'tool')
  assert.equal(noVerdictOf(asked).retryable, true)
})
