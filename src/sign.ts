// sign — SIGN what a commit message says backs it. A message that names sealed theorems and none fabricated (slimGate
// VERIFIED) is signed: its content-address FOLDED with the cited theorems through merkleGravity — one root,
// order-invariant, through the abstract-0 (÷0=0) fold. The gate checks that each cited NAME is sealed; it does not
// check that the cited statement reaches the change, and it says so in the verdict.
//
// A change no theorem reaches says so on a line of its own, `No Lean meaning: <why>`, and is signed as exactly that
// declaration (the court writes a No-Lean-Meaning trailer, never a Trial-Receipt). Naming a theorem beside such a line
// is refused, since one of the two is false; so is a citation the ledger does not seal. A message that does neither
// passes UNSIGNED (court/index.ts prints the reason and exits 0): nothing downstream reads the signature. Integrity,
// not truth: it signs the citation or the declaration, not the world.
import { slimGate } from './slimgate.js'
import { overreachOf } from './prose-gate.js'
import { toUuid } from './address.js'
import { merkleGravity } from './gravity/index.js'
// the sealed addresses are asked per citation, not mapped at import: the edge answers them from its baked root
import { sealedAddressOf } from './theorems/index.js'

export interface CommitSignature {
  signed: boolean            // true iff slimGate VERIFIED — cites a real sealed theorem AND none fabricated
  verdict: 'VERIFIED' | 'UNVERIFIED'
  address: string            // the message's content-address — the signature handle
  cited: string[]            // the sealed theorems the message cites (its backing)
  citedCount: number         // how many sealed theorems back it — reported, not forced to any number
  fabricated: string[]       // cited proofs NOT in the ledger — the reason a commit is refused
  fold: string               // merkleGravity of (message address + cited theorem addresses) — one root, through ÷0
  declared: string | null    // the reason on a `No Lean meaning: <why>` line, or null when the message declares none
  reason: string
  honest: string
}

/** a line `No Lean meaning: <why>` with a reason on it: the message says no theorem reaches it, and why */
export const NO_LEAN_MEANING = /^No Lean meaning:[ \t]*(\S.*)$/m

/** signCommit(message) → sign the commit message against the sealed ledger. Signed-true iff it cites a real sealed
 *  theorem and none fabricated; the signature is the message address folded with the cited theorems to one gravity
 *  root (order-invariant, through the abstract-0). It signs the CITATION, never the truth of the claim. */
export function signCommit(message: string): CommitSignature {
  const g = slimGate(message)
  const address = toUuid(message)
  const cited = g.real
  const signed = g.verdict === 'VERIFIED'                                       // cites a real sealed theorem, none fabricated
  const fold = merkleGravity([address, ...cited.map((k) => sealedAddressOf(k) as string)]) // one root, through the ÷0 gravity fold
  const declared = message.match(NO_LEAN_MEANING)?.[1]?.trim() ?? null
  const reason = g.fabricated.length
    ? `REFUSED — cites a proof NOT in the ledger: ${g.fabricated.join(', ')}. A commit cannot be signed true on a fabricated citation.`
    : declared !== null && cited.length
      ? `REFUSED — declares no Lean meaning and cites ${cited.join(', ')}: one of the two is false.`
      : declared !== null
        ? `DECLARED — no Lean meaning: ${declared}`
        : cited.length
          ? `SIGNED — cites ${cited.length} sealed theorem(s) by name: ${cited.join(', ')}; whether a cited statement reaches this change is not checked. Folded to ${fold}.`
          : 'UNSIGNED — cites no sealed theorem and declares nothing. Name the theorem whose statement reaches this change, or say on a line of its own: No Lean meaning: <why>.'
  return {
    signed, verdict: g.verdict, address, cited, citedCount: cited.length, fabricated: g.fabricated, fold, declared, reason,
    honest:
      'Signed means the commit message names sealed theorems (a real /theorem/<key>, none fabricated) and is ' +
      'content-addressed and folded with them to one gravity root through the abstract-0. The gate checks that each ' +
      'name is sealed, not that its statement reaches the change, and NOT that the claim is true. A message no ' +
      'theorem reaches declares it on a line `No Lean meaning: <why>` and is signed as that declaration. Integrity, not truth.',
  }
}

/** refusalOf(sig) → why the commit-msg court refuses this signature, or null: a citation the ledger does not seal, or a
 *  declaration of no Lean meaning beside a citation */
export function refusalOf(sig: CommitSignature): string | null {
  return sig.fabricated.length || (sig.declared !== null && sig.cited.length) ? sig.reason : null
}

/** Shell-damage scan — backtick substitution and collapsed whitespace (2026-08-17). Unique: the permanent record
 *  must arrive whole; this is integrity, not an honesty verdict. */
function messageDamage(msg: string): string[] {
  const damage: string[] = []
  const mentioned = (l: string): string => l.replace(/"[^"]*"/g, 'Q').replace(/`[^`]*`/g, 'Q').replace(/'[^']{2,}'/g, 'Q')
  const prose = msg.split('\n').filter((l) => !/^\s*[|\-*+#>]/.test(l) && !/^\s{2,}/.test(l))
  const collapsed = prose.map(mentioned).flatMap((l) => l.match(/\w  +\w/g) ?? [])
  if (collapsed.length) damage.push(`vanished text: ${collapsed.length} gap(s) of doubled space between words, e.g. "${collapsed[0]}"`)
  if ((msg.match(/`/g) ?? []).length % 2 === 1) damage.push('an odd number of backticks — one is unclosed, or its pair was consumed by the shell')
  const scrubbed = mentioned(msg)
  if (/(?:^|[^\w.])\(\s*\)/.test(scrubbed) || /""/.test(scrubbed)) damage.push('an empty delimiter — whatever stood between it is gone')
  return damage
}

const COMMIT_META = /\b(gate|harden\w*|lexicon|overclaim\w*|drain\w*|demarcat\w*|refut\w*|hollow|honesty|provenance|irrational)\b/i

/** gateCommitMessage — full commit-msg court: damage → overreach units → sign. */
export function gateCommitMessage(raw: string): {
  ok: boolean
  damage: string[]
  overreach: { unit: string; kind: string }[]
  sig: CommitSignature
  body: string
} {
  const msg = raw.replace(/^#.*$/gm, '').trim()
  const damage = messageDamage(msg)
  const body = msg.replace(/^Trial-Receipt:.*$/gm, '').trimEnd()
  if (damage.length) return { ok: false, damage, overreach: [], sig: signCommit(body), body }
  if (COMMIT_META.test(msg)) {
    const sig = signCommit(body)
    return { ok: refusalOf(sig) === null, damage: [], overreach: [], sig, body }
  }
  const units = msg.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter((s) => s.length > 3)
  const overreach = units.map((u) => ({ unit: u, kind: overreachOf(u) })).filter((x): x is { unit: string; kind: string } => x.kind !== null)
  if (overreach.length) return { ok: false, damage: [], overreach, sig: signCommit(body), body }
  const sig = signCommit(body)
  return { ok: refusalOf(sig) === null, damage: [], overreach: [], sig, body }
}
