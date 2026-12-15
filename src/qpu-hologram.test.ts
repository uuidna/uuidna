import { test } from 'node:test'
import assert from 'node:assert/strict'
import { QPU_HOST, QPU_HREF, QPU_POINTS, qpuCircuitOf, qpuHopOf, qpuMachineOf, qpuReverseHrefOf, qpuSeatOf, qpuWidthOf } from './qpu-hologram.js'
import { handleQpuFetch, qpuDiscoveryOf, qpuEdgeOf } from './qpu-edge.js'
import { callTool } from './mcp.js'
import { HEXBIT_BITS, VE_FACES } from './hexbit/index.js'

test('uuidna reverse-hops to live QPU and keeps the classical seat empty', () => {
  const circuit = qpuCircuitOf()
  const seat = qpuSeatOf()
  const edge = qpuEdgeOf()
  const machine = qpuMachineOf()
  assert.equal(QPU_HOST, 'qpu.uuidna.com')
  assert.equal(QPU_HREF, 'https://qpu.uuidna.com')
  assert.equal(qpuReverseHrefOf('/storage'), 'https://qpu.uuidna.com/storage')
  assert.equal(qpuReverseHrefOf('mcp'), 'https://qpu.uuidna.com/mcp')
  assert.equal(seat.seat, 'empty')
  assert.equal(seat.host, 'uuidna')
  assert.equal(circuit.host, QPU_HOST)
  assert.equal(circuit.attributed, 'qpu.uuidna.com')
  assert.equal(circuit.theorem, 'quantum')
  assert.equal(circuit.bits, 32)
  assert.equal(circuit.amplitudes, 4294967296)
  assert.equal(circuit.kv.added, circuit.amplitudes)
  assert.equal(circuit.kv.amplitudes, circuit.amplitudes + circuit.amplitudes)
  assert.equal(circuit.faces, VE_FACES)
  assert.equal(circuit.fused, 120259084288)
  assert.equal(circuit.next, circuit.fused + circuit.fused)
  assert.equal(circuit.hz, 432)
  assert.equal(circuit.holds, true)
  assert.equal(edge.reverse, true)
  assert.equal(edge.holds, true)
  assert.equal(machine.reverse, true)
  const width = qpuWidthOf()
  const hop = qpuHopOf()
  const discovery = qpuDiscoveryOf('https://uuidna.com')
  assert.equal(width.host, QPU_HOST)
  assert.deepEqual(width.points, [...QPU_POINTS])
  assert.equal(width.binds, QPU_POINTS[0])
  assert.equal(width.pentagram, QPU_POINTS.length)
  assert.equal(hop.width.binds, hop.width.points[0])
  assert.equal(hop.deposit, 'QpuDeposit')
  assert.equal(hop.fanout.tool, 'uuidna_fanout')
  assert.equal(hop.fanout.host, QPU_HOST)
  assert.equal(hop.holds, true)
  assert.equal(hop.seat.seat, 'empty')
  assert.equal(discovery.href, QPU_HREF)
  assert.equal(discovery.deposit, 'QpuDeposit')
  assert.equal(discovery.fanout.tool, 'uuidna_fanout')
  assert.equal(discovery.width.host, QPU_HOST)
  assert.equal(discovery.seat.seat, 'empty')
})

test('uuidna_quantum past HEXBIT_BITS × HEXBIT_BITS hands a non-Clifford circuit to qpuHopOf', () => {
  // a Clifford circuit past the width is answered here by the stabilizer tableau (quantum/stabilizer/index.test.ts); one with
  // a Toffoli is not Clifford, so it is still handed to qpu
  const n = HEXBIT_BITS * HEXBIT_BITS + 1
  const r = callTool('uuidna_quantum', { qubits: n, ops: [{ gate: 'ccx', qubits: [0, 1, 2] }] }) as ReturnType<typeof qpuHopOf> & { circuit: string; qubits: number }
  assert.equal(r.qubits, n)
  assert.equal(r.href, QPU_HREF)
  assert.equal(r.deposit, 'QpuDeposit')
  assert.equal(r.fanout.tool, 'uuidna_fanout')
  assert.equal(r.fanout.host, QPU_HOST)
})

test('reverse discovery names qpu.uuidna.com', async () => {
  const res = await handleQpuFetch(new Request('https://uuidna.com/.well-known/qpu.json'))
  assert.equal(res.status, 200)
  const body = (await res.json()) as { reverse: boolean; href: string; host: string }
  assert.equal(body.reverse, true)
  assert.equal(body.href, 'https://qpu.uuidna.com')
  assert.equal(body.host, 'qpu.uuidna.com')
})

test('live QPU still answers JSON', async (t) => {
  const res = await fetch('https://qpu.uuidna.com/', { headers: { accept: 'application/ld+json, application/json' } }).catch(() => null)
  // A HOST THAT ANSWERS SOMETHING ELSE IS UNMEASURED, NOT FALSE. Measured 2026-11-08: qpu.uuidna.com served the
  // Payload site's HTML on every route, so this live read could not measure the unit at all; the unit's own JSON is
  // measured in-process by src/quantum/processing/unit/live/index.test.ts. A reading of somebody else's host never fails
  // the committed tree (the same rule the unit's release suite keeps).
  if (!res || !res.ok || !(res.headers.get('content-type') ?? '').includes('json')) {
    t.skip(`qpu.uuidna.com answered ${res ? `${res.status} ${res.headers.get('content-type') ?? ''}` : 'nothing'} — not the unit's JSON; unmeasured here`)
    return
  }
  const page = (await res.json()) as { kind?: string; fused?: number; host?: string }
  assert.equal(page.kind, 'quantum')
  assert.equal(page.host, 'qpu.uuidna.com')
})
