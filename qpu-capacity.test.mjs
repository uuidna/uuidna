import assert from 'node:assert/strict'
import { test } from 'node:test'
import { capacityRows, fetchQuantumCapacity, groupDigits } from './qpu-capacity.mjs'

const check = (capacity) => {
  const rows = Object.fromEntries(capacityRows(capacity).map((row) => [row.id, row.value]))
  const bits = (name) => BigInt(capacity.parts.find((one) => one.part === name).qubits)
  assert.equal(rows.free, BigInt(capacity.parts.reduce((sum, one) => sum + one.free, 0)))
  assert.equal(rows.handles, 2n ** bits('handle'))
  assert.equal(rows.everyHandle, rows.handles * rows.handleQubits)
  assert.equal(rows.perHandle, rows.programs * rows.free)
  assert.equal(rows.registers, 2n ** (bits('handle') + bits('program')))
  assert.equal(rows.whole, rows.registers * rows.free)
  return rows
}

test('the capacity multiplies out from the register parts the QPU states', () => {
  // the parts as the QPU answered them on 2026-12-27 (metrics.quantumCapacity)
  const rows = check({
    register: { hexbit: 4, free: 122, formula: '32 * 4 - 4 - 2 = 122' },
    parts: [
      { part: 'handle', qubits: 32, free: 32 }, { part: 'version', qubits: 4, free: 0 },
      { part: 'program', qubits: 40, free: 40 }, { part: 'variant', qubits: 4, free: 2 },
      { part: 'tail', qubits: 48, free: 48 },
    ],
  })
  assert.equal(groupDigits(rows.everyHandle), '137 438 953 472')
})

test('the live QPU answers a balanced capacity that multiplies out the same way', { skip: process.env.QPU_OFFLINE === '1' }, async () => {
  const capacity = await fetchQuantumCapacity()
  assert.equal(capacity.receipt.balanced, true)
  check(capacity)
})
