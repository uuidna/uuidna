// quantum/advantage/mcp/agent-playbook — AFTER THE TWO COINS: how any agent recomputes quantum and reads
// magnitudes over classical re-run. Pure curriculum — numbers from hexbit constructors and sealed theorem keys.
import { toUuid } from '../../../../../address.js'
import { countedAdvantage } from '../../../../../merkle-cost.js'
import { merkleGravity } from '../../../../../gravity/index.js'
import { HANDLE_HEXBITS, HEXBIT_BITS, UUID_BITS, GROVER_FLOOR_BITS } from '../../../../../hexbit/index.js'
import { advantageCurriculum, type AdvantageMcpExample } from '../../curriculum/index.js'

export interface PlaybookStep {
  order: number
  tool: string
  arguments: Record<string, unknown>
  theorem: string
  reads: string
}

export interface QuantumAdvantagePlaybook {
  prerequisite: string
  magnitudes: {
    theorem: string
    // the asserted strings are gone: the magnitudes are COUNTED now (src/merkle-cost.ts), so the shape carries
    // the ladder, the closed-form check, the both-parity root agreement and the rung where there is NO advantage
    ladder: readonly { lines: number; leaves: number; rebuild: number; verify: number; rootsAgree: boolean; probes: number }[]
    closedFormHolds: boolean
    rootsAgree: boolean
    noAdvantageAt: readonly number[]
    ratioIsMergesOverMerges: true
    honest: string
    note: string
  }
  steps: PlaybookStep[]
  compute: { tool: string; bell: Record<string, unknown>; ghz: Record<string, unknown> }
  alpine: { tool: string; lines: string[] }
  curriculum: { endpoint: string; receipt: string; exampleCount: number }
  receipt: string
  honest: string
}

const pow2 = (n: number): number => {
  let s = 1
  for (let i = 0; i < n; i++) s = s * 2
  return s
}

/** quantumAdvantagePlaybook() → ordered tools/call path for agents who already paid the two coins. */
export function quantumAdvantagePlaybook(): QuantumAdvantagePlaybook {
  const ghz4 = HEXBIT_BITS
  const nestQubits = HANDLE_HEXBITS + HEXBIT_BITS
  const cur = advantageCurriculum()

  const channelAddr = toUuid('channel-playbook')
  const steps: PlaybookStep[] = [
    {
      order: 1,
      tool: 'uuidna_os',
      arguments: {},
      theorem: 'usable_gap_is_two_to_eighty',
      reads: `capacity.uuidBits=${UUID_BITS}, capacity.nestQubits=${nestQubits}; capacity.qubitsFree, qubitsUsed, qubitsLeft and qubitsGate as qpu serves them (null when qpu did not answer) — usable address column before any state-vector call`,
    },
    {
      order: 2,
      tool: 'uuidna_uuid_channel',
      arguments: { address: channelAddr },
      theorem: 'layout_groups_thirtytwo',
      reads: 'handle + 3 hex trinities + tail, torusHome=true — route/messaging without payload store',
    },
    {
      order: 3,
      tool: 'uuidna_decide',
      arguments: { input: `2^${ghz4}=${pow2(ghz4)}` },
      theorem: 'n_qubit_dimension',
      reads: 'verdict=EVALUATED_TRUE — the state vector of n qubits holds 2^n amplitudes',
    },
    {
      order: 4,
      tool: 'uuidna_quantum',
      arguments: { circuit: 'bell' },
      theorem: 'n_qubit_dimension',
      reads: 'outcomes and marginals — exact classical state-vector; honest field names the classical computation',
    },
    {
      order: 5,
      tool: 'uuidna_crypto',
      arguments: {},
      theorem: 'sha256_grover_margin_is_the_address',
      reads: `widths.groverFloorBits=${GROVER_FLOOR_BITS} — one uuid is the Grover floor on this column`,
    },
    {
      order: 6,
      tool: 'uuidna_theorem',
      arguments: { key: 'verify_beats_recompute_by_magnitudes' },
      theorem: 'verify_beats_recompute_by_magnitudes',
      reads: 'read the sealed statement — verifying one of 2^n leaves costs n merges, recomputing them 2^n − 1',
    },
    {
      order: 7,
      tool: 'uuidna_exec',
      arguments: { line: 'openssl' },
      theorem: 'the_os_is_bootable_quantum',
      reads: 'Alpine community apps through one door — identity + hexbits, never ELF execution',
    },
  ]

  const receipt = merkleGravity([
    toUuid('quantum-advantage-playbook'),
    ...steps.map((s) => toUuid(`${s.order}|${s.tool}|${s.theorem}`)),
    cur.receipt,
  ])

  return {
    prerequisite: 'Every tools/call already deposited the two captain coins (deposit 2 · captain_commission_two_coins). Declare clientInfo.name at initialize; poll uuidna_coin_ledger for WHO paid.',
    // COUNTED, NOT ASSERTED. These two lines were strings — "2^10=1024 leaves → verify path 10 nodes
    // (1024 > 100·10)" — true, stated, and never measured. Worse, they compared LEAVES to path length where
    // the honest comparison is merges to merges: rebuilding 1024 leaves costs 1023 merges, not 1024. At 2^10
    // that gap is invisible; at 2^1 it is the whole answer, claiming a 2x advantage where the counted ratio is
    // exactly 1.0x and there is none. Contributed by a peer repository (ceccec.github.io); the cost identity
    // is Merkle's, and instantiating it here is an application rather than a result.
    magnitudes: {
      ...countedAdvantage(),
      note: 'N/log(N) grows — prove once O(N), verify forever O(log N). Architectural usable-column gap: theorem usable_gap_is_two_to_eighty.',
    },
    steps,
    compute: {
      tool: 'uuidna_quantum',
      bell: { circuit: 'bell' },
      ghz: { circuit: 'ghz', qubits: ghz4 },
    },
    alpine: {
      tool: 'uuidna_exec',
      lines: ['apk search openssl', 'man openssl', 'nginx', 'ls /catalogue'],
    },
    curriculum: { endpoint: cur.endpoint, receipt: cur.receipt, exampleCount: cur.examples.length },
    receipt,
    honest: 'Classical exact state-vector computation (2^n amplitudes, exponential — theorem n_qubit_dimension), not hardware supremacy. Magnitudes cite verify_beats_recompute_by_magnitudes: n merges to verify one of 2^n leaves against 2^n − 1 to recompute them (Merkle 1979). Alpine apps: provenance via uuidna_exec only.',
  }
}

/** playbookExamples() → the same rows as advantageCurriculum for cross-surface tests. */
export function playbookExamples(): readonly AdvantageMcpExample[] {
  return advantageCurriculum().examples
}
