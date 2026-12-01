// Data loader for /receipts — THE LEAN QUANTUM RECEIPTS, SCORED AGAINST THE ISO STANDARDS. Every theorem's hex is the
// kernel's term hash, asked through the MCP door's hosted prover (term-hex); each answer came under a door receipt. This
// groups the ledger's rows by that receipt and scores each receipt clause by clause (receipt-iso): met, failed or
// undecided, never typed "compliant". Derives from the compiled package, so Lean stays the single source. Rows the door
// has not answered are counted as undecided, not hidden.
import { theorems } from '../../dist/index.js'
import { receiptIsoOf, isoAllOf, type IsoRecord } from '../../dist/receipt-iso.js'
import { theoremLinkOf, theoremLinkResolves } from '../../dist/refusal-trials.js'

type Row = { key: string; file: string; hex?: string; hexReceipt?: string; deps?: readonly string[] }

export interface ReceiptView {
  receipt: string
  theorems: number
  files: string[]
  sample: { key: string; hex: string; deps: number }[]
  iso: IsoRecord
}

export default {
  load() {
    const rows = theorems() as unknown as Row[]
    const byReceipt = new Map<string, Row[]>()
    for (const r of rows) {
      if (typeof r.hex !== 'string' || typeof r.hexReceipt !== 'string') continue
      const g = byReceipt.get(r.hexReceipt) ?? []
      g.push(r)
      byReceipt.set(r.hexReceipt, g)
    }
    const receipts: ReceiptView[] = [...byReceipt.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([receipt, rs]) => {
      const body = { kind: 'lean-term-hex', receipt, rows: rs.map((r) => ({ key: r.key, hex: r.hex, deps: r.deps ?? [] })) }
      const links = rs.map((r, face) => theoremLinkOf(face, r.key))
      const iso = receiptIsoOf(body, {
        authentic: null,
        witnessesSealed: links.every((l) => l.ledgerAddress !== null),
        linksResolve: isoAllOf(links.map(theoremLinkResolves)),
        addressCarried: null,
        auditLink: null,
      })
      return {
        receipt,
        theorems: rs.length,
        files: [...new Set(rs.map((r) => r.file))].sort(),
        sample: rs.slice(0, 3).map((r) => ({ key: r.key, hex: r.hex!, deps: r.deps?.length ?? 0 })),
        iso,
      }
    })
    const answered = receipts.reduce((a, r) => a + r.theorems, 0)
    return { receipts, theorems: rows.length, answered, undecided: rows.length - answered }
  },
}
