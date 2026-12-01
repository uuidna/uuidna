// Data loader for /receipts — THE LEAN QUANTUM RECEIPTS, IN QPU'S INDEX FORMAT, SCORED AGAINST THE ISO STANDARDS. A theorem
// row carries what Lean's index writes for it in qpu's format (lean/tools/Theorems.lean: key, module, hex, statement,
// axioms, deps); a row with no hex has not been indexed yet and is counted as undecided, not hidden. Rows are grouped by
// module (the wing file), and each group is scored clause by clause (receipt-iso): met, failed or undecided, never typed
// "compliant". Derives from the compiled package, so Lean stays the single source.
import { theorems } from '../../dist/index.js'
import { receiptIsoOf, isoAllOf, type IsoRecord } from '../../dist/receipt-iso.js'
import { theoremLinkOf, theoremLinkResolves } from '../../dist/refusal-trials.js'

type Row = { key: string; file: string; hex?: string; deps?: readonly string[]; axioms?: readonly string[] }

export interface ModuleView {
  module: string
  theorems: number
  sample: { key: string; hex: string; deps: number }[]
  iso: IsoRecord
}

export default {
  load() {
    const rows = theorems() as unknown as Row[]
    const byModule = new Map<string, Row[]>()
    for (const r of rows) {
      if (typeof r.hex !== 'string') continue
      const g = byModule.get(r.file) ?? []
      g.push(r)
      byModule.set(r.file, g)
    }
    const modules: ModuleView[] = [...byModule.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([module, rs]) => {
      const body = { kind: 'lean-index', module, rows: rs.map((r) => ({ key: r.key, hex: r.hex, deps: r.deps ?? null, axioms: r.axioms ?? null })) }
      const links = rs.map((r, face) => theoremLinkOf(face, r.key))
      const iso = receiptIsoOf(body, {
        authentic: null,
        witnessesSealed: links.every((l) => l.ledgerAddress !== null),
        linksResolve: isoAllOf(links.map(theoremLinkResolves)),
        addressCarried: null,
        auditLink: null,
      })
      return { module, theorems: rs.length, sample: rs.slice(0, 3).map((r) => ({ key: r.key, hex: r.hex!, deps: r.deps?.length ?? 0 })), iso }
    })
    const indexed = modules.reduce((a, m) => a + m.theorems, 0)
    return { modules, theorems: rows.length, indexed, undecided: rows.length - indexed }
  },
}
