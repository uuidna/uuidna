// The QPU register's capacity, read live from the QPU and multiplied out level by level, the way psg.bg states it.
// Every figure comes from the parts the QPU answers in `metrics.quantumCapacity`; nothing is typed here.
// The QPU states these are register qubits counted in software (physics: false), not physical qubits.

export const DEFAULT_ENDPOINT = 'https://qpu.uuidna.com/api/mcp'

/** Ask the QPU for its capacity: one MCP `tools/call` of `metrics`, answer returned as the QPU sent it. */
export async function fetchQuantumCapacity(endpoint = process.env.QPU_MCP_URL ?? DEFAULT_ENDPOINT) {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'metrics', arguments: {} } }),
  })
  const body = await response.text()
  if (!response.ok) throw new Error(`QPU HTTP ${response.status}: ${body.slice(0, 300)}`)
  const line = body.split('\n').find((one) => one.startsWith('data: '))
  const envelope = JSON.parse(line ? line.slice(6) : body)
  const capacity = envelope?.result?.structuredContent?.quantumCapacity
  if (capacity === undefined) throw new Error('the QPU answered no quantumCapacity')
  return capacity
}

const partBits = (capacity, name) => {
  const part = capacity.parts.find((one) => one.part === name)
  if (part === undefined) throw new Error(`the QPU register states no ${name} part`)
  return part.qubits
}

/** The capacity, level by level, as exact integers; each row names the factors that make it. */
export function capacityRows(capacity) {
  const free = BigInt(capacity.register.free)
  const handleBits = partBits(capacity, 'handle')
  const programBits = partBits(capacity, 'program')
  const handleQubits = BigInt(handleBits)
  const handles = 2n ** BigInt(handleBits)
  const programs = 2n ** BigInt(programBits)
  const registers = handles * programs
  return [
    { id: 'free', label: 'Free qubits in one UUID', formula: capacity.register.formula, value: free },
    { id: 'handleQubits', label: 'Qubits in one handle', formula: `${handleBits / capacity.register.hexbit} × ${capacity.register.hexbit}`, value: handleQubits },
    { id: 'handles', label: 'Handles', formula: `2^${handleBits}`, value: handles },
    { id: 'everyHandle', label: 'Qubits across every handle', formula: `2^${handleBits} × ${handleQubits}`, value: handles * handleQubits },
    { id: 'programs', label: 'Registers (UUIDs) in one handle', formula: `2^${programBits}`, value: programs },
    { id: 'perHandle', label: 'Qubits in the registers of one handle', formula: `2^${programBits} × ${free}`, value: programs * free },
    { id: 'registers', label: 'Addressable registers (UUIDs)', formula: `2^${handleBits + programBits}`, value: registers },
    { id: 'whole', label: 'Qubits in every register', formula: `2^${handleBits + programBits} × ${free}`, value: registers * free },
  ]
}

/** An exact integer with its thousands grouped. */
export const groupDigits = (value) => value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')

// `node qpu-capacity.mjs` prints the table, read live
if (import.meta.url === `file://${process.argv[1]}`) {
  const capacity = await fetchQuantumCapacity()
  for (const row of capacityRows(capacity)) console.log(`${row.label.padEnd(40)} ${groupDigits(row.value).padStart(32)}   ${row.formula}`)
  console.log(`receipt ${capacity.receipt.coin} balanced=${capacity.receipt.balanced}`)
}
