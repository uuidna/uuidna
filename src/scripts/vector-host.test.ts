// vector-host — THE PROVER'S VERDICT ON THIS SOURCE, AND NO OTHER (measured by the #25 session on qpu, 2026-12-08):
//   1. qpu's `lean` tool marks a rejection isError, so the house door's callOnce throws it as a DoorError whose message
//      is the prover's JSON, receipt included. vector-receipts took that throw for a crash; a rejection is an answer.
//   2. an answer counts only when qpu seals the content of THIS source with that verdict to the receipt the prover
//      gave; an answer bound to another text is asked again. That seal does NOT catch a misread of the bytes sent:
//      Cipher#0 (20 KB) came back "expected token" at a `∧`, then accepted, and both receipts seal over the same
//      source. That case is a qpu door defect (see verdictOf), outside what these tests can show.
// The prover and the seal are injected, so no test reaches the network.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DoorError } from './mcp-call.js'
import { answerInError, noVerdictOf, verdictOf, type LeanAnswer, type Prover } from './vector-host.js'
import { receiptContentOf, type SealItem } from '../vector-gate.js'

const SOURCE = '-- after genesis\ntheorem t : 1 = 1 ∧ 2 = 2 := by decide\n'
const GARBLED = '-- after genesis\ntheorem t : 1 = 1 ? 2 = 2 := by decide\n'
const TOOLCHAIN = 'leanprover/lean4:v4.33.0'
/** a seal that addresses each text by itself, so an address names exactly the content it was given */
const seal = async (texts: readonly string[]): Promise<SealItem[]> => texts.map((t) => ({ address: `A(${t.length}:${t})`, sha256: `S(${t.length})` }))
/** the prover's answer for `source`: its receipt is the address of that source's content with this verdict */
async function answerFor(source: string, ok: boolean, messages: unknown[] = []): Promise<LeanAnswer> {
  const [s] = await seal([receiptContentOf({ messages, ok, source, toolchain: TOOLCHAIN })])
  return { ok, verdict: ok ? 'accepted' : 'rejected', ms: 5, messages, toolchain: TOOLCHAIN, receipt: { address: s!.address } }
}
/** a prover that gives these answers (or throws these errors) in turn, counting the calls */
function prover(turns: (LeanAnswer | Error)[]): Prover & { calls: number } {
  const p = {
    calls: 0,
    ask: async (_source: string): Promise<LeanAnswer> => { const t = turns[p.calls++]; if (!t) throw new Error('no more turns'); if (t instanceof Error) throw t; return t },
    seal,
    wait: async (_ms: number): Promise<void> => {},
  }
  return p
}

test('a rejection thrown by the door is read back as the prover\'s answer', async () => {
  const rejected = await answerFor(SOURCE, false, [{ severity: 'error', data: 'type mismatch' }])
  assert.deepEqual(answerInError(new DoorError(JSON.stringify(rejected), 'tool')), rejected)
  // the door appends its ledger line after the tool's text
  assert.deepEqual(answerInError(new DoorError(`${JSON.stringify(rejected)}\nledger: qpu lean 5 ms`, 'tool')), rejected)
  assert.equal(answerInError(new DoorError('could not reach https://qpu.uuidna.com/mcp: fetch failed', 'net')), null)
})

test('verdictOf records a genuine rejection with its messages instead of crashing', async () => {
  const rejected = await answerFor(SOURCE, false, [{ severity: 'error', data: 'type mismatch' }])
  const p = prover([new DoorError(JSON.stringify(rejected), 'tool')])
  const v = await verdictOf(SOURCE, p)
  assert.equal(v.ok, false)
  assert.deepEqual(v.messages, rejected.messages)
  assert.equal(v.receipt.address, rejected.receipt.address)
  assert.ok(v.sha256, 'the verdict carries qpu\'s SHA-256 of its content')
  assert.equal(p.calls, 1)
})

test('verdictOf asks again when the answer was given for another text, and keeps the one for this source', async () => {
  const p = prover([new DoorError(JSON.stringify(await answerFor(GARBLED, false, [{ severity: 'error', data: 'expected token' }])), 'tool'), await answerFor(SOURCE, true)])
  const v = await verdictOf(SOURCE, p)
  assert.equal(v.ok, true)
  assert.equal(p.calls, 2)
})

test('verdictOf never records an acceptance given for another text', async () => {
  const garbled = await answerFor(GARBLED, true)
  const p = prover([garbled, garbled, garbled, garbled, garbled, garbled])
  await assert.rejects(verdictOf(SOURCE, p), /another text/)
  assert.equal(p.calls, 5, 'five tries in all')
})

test('verdictOf waits out a busy prover and asks again; an error with no answer is thrown as it is', async () => {
  const waited: number[] = []
  const busy = new DoorError(JSON.stringify({ code: 'prover_busy', retryAfterSeconds: 3 }), 'tool')
  const p = prover([busy, await answerFor(SOURCE, true)])
  p.wait = async (ms: number) => { waited.push(ms) }
  assert.equal((await verdictOf(SOURCE, p)).ok, true)
  assert.deepEqual(waited, [3000])
  await assert.rejects(verdictOf(SOURCE, prover([new DoorError('could not reach qpu: fetch failed', 'net')])), /could not reach/)
})

test('a source Lean did not decide in time is no verdict, and says to cut the source smaller or chain it', async () => {
  // measured by the #25 session, 2026-12-08: lean/Equilibrium.lean, 65 `by decide` theorems in 54,158 characters, fit the
  // door's 65,536 characters but not its 300 s; qpu answered isError with this JSON first, the ledger line after it
  const timeLimit = new DoorError('{"code":"time_limit","retryable":false,"limitSeconds":300}\nledger: qpu lean 300000 ms', 'tool')
  assert.equal(answerInError(timeLimit), null, 'a time limit is not a verdict on the source')
  await assert.rejects(verdictOf(SOURCE, prover([timeLimit])), /time_limit/)
  const why = noVerdictOf(timeLimit)
  assert.equal(why.code, 'time_limit')
  assert.equal(why.retryable, false)
  assert.match(why.next, /cost in src\/vector-lean\.ts/)
  assert.match(why.next, /chain/)
})

test('an unreachable or cold prover is no verdict that a rerun asks again', () => {
  const net = noVerdictOf(new DoorError('could not reach https://qpu.uuidna.com/mcp: connect EHOSTUNREACH', 'net'))
  assert.equal(net.code, 'unreachable')
  assert.equal(net.retryable, true)
  assert.match(net.next, /npm run x -- vector-receipts/)
  const cold = noVerdictOf(new DoorError('{"code":"prover_unavailable","retryable":true}', 'tool'))
  assert.equal(cold.code, 'prover_unavailable')
  assert.equal(cold.retryable, true)
  assert.match(cold.next, /npm run x -- vector-receipts/)
})
