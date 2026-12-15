#!/usr/bin/env npx ts-node
// src/scripts/gen-readme.ts — GENERATE README.md (published on every release / Zenodo path).
// Every magnitude is computed from the ledger or a sealed JSON at generation. No hollow superlatives.
// Edit THIS file — never README.md directly.
import { UNREACHED } from '../rosetta-mirror.js'
import { STANDING_DOI } from '../handle-permanence.js'
import { writeFileSync, readFileSync, existsSync } from 'fs'
import { join } from 'path'
import { clayBlock } from './gen-clay.js'
import { buildReceiptMd } from '../build-graph.js'
import { ROOT as ROOT_DIR } from './api.js'
import { injectPorts } from '../quantum/os/ports/index.js'
import {
  theorems, statementCensus, shapeCensus, runTrial, coins, RESEARCH_SOURCE_NAMES,
  byGravity, decidedMass, gravityOf, isUnbound, wingRatings, ledgerMass, hexbitsOf,
  HANDLE_SPAN, HANDLE_HEXBITS, HEXBIT_BITS, HEXBIT_STATES, COINS, PRINCIPLES, tamperCosts, phdProofs,
  sha256IsFourSixtyfours,
} from '../index.js'
import { legalFacts } from '../legal.js'
import { mirrorRows, LEGS } from '../rosetta-legs.js'
import { CANONICAL_LICENSE_SPDX, CANONICAL_LICENSE_URL } from '../publication-metadata.js'
import {
  CLAY_INVOLUTION_DOI, CLAY_INVOLUTION_DOI_URL, CLAY_INVOLUTION_RECORD_URL,
} from '../clay-involution.js'
import { unlockReadmeBlock } from '../unlocks.js'
import { timeShorFullUse } from '../os/host/index.js'
import { SITE } from '../site/index.js'

interface AlpineMonitor {
  all?: { total: number; ported: number }
  community?: { total: number; ported: number }
  completeness?: { total: number; witnessed: number; pct?: number; definition?: string; missing?: string[] }
}

function alpineLine(): string {
  const p = join(ROOT_DIR, 'lean', 'alpine-hexbit-monitor.json')
  if (!existsSync(p)) return '_Alpine hexbit monitor not sealed yet — run gen-os._'
  const j = JSON.parse(readFileSync(p, 'utf8')) as AlpineMonitor & {
    man?: { all?: { total: number; ported: number } }
    receipt?: string
  }
  const all = j.all
  const community = j.community
  if (!all || !community) return '_Alpine monitor present but missing all/community rows._'
  const allPct = all.total === 0 ? 0 : ((all.ported * 100) - ((all.ported * 100) % all.total)) / all.total
  const cPct = community.total === 0 ? 0 : ((community.ported * 100) - ((community.ported * 100) % community.total)) / community.total
  const man = j.man?.all
  const manLine = man
    ? ` man compile ${man.ported.toLocaleString('en-US')} / ${man.total.toLocaleString('en-US')};`
    : ''
  const driven = j.completeness
  const drivenPct = driven
    ? (driven.pct ?? (driven.total === 0 ? 0 : ((driven.witnessed * 100) - ((driven.witnessed * 100) % driven.total)) / driven.total))
    : null
  const completenessLine = driven && drivenPct !== null
    ? ` man→app→hexbit ${driven.witnessed.toLocaleString('en-US')} / ${driven.total.toLocaleString('en-US')} (${drivenPct}%)`
      + (driven.missing?.length ? `; orphans \`${driven.missing.join('`, `')}\`` : '')
      + ';'
    : ''
  const receipt = j.receipt ? ` monitor receipt \`${j.receipt}\`;` : ''
  return [
    `- **Alpine catalogue (hexbit port — upgraded with the captain unlocks):** completeness is **man pages testing the apps** folded into hexbits${completenessLine}`,
    `  provenance compile ${all.ported.toLocaleString('en-US')} / ${all.total.toLocaleString('en-US')} packages (${allPct}%)`,
    `  ([lean/alpine-hexbit-monitor.json](lean/alpine-hexbit-monitor.json);`,
    `  community ${community.ported.toLocaleString('en-US')} / ${community.total.toLocaleString('en-US')} = ${cPct}%;${manLine}${receipt}`,
    `  VitePress monitor [/os](https://uuidna.com/os)). Nothing installed or executed — provenance on the hexbit lattice`,
    `  ([the_os_is_bootable_quantum](https://uuidna.com/theorem/the_os_is_bootable_quantum)).`,
    `  Captain unlocks ride every sealed key — each theorem unlocks what it states`,
    `  (illustrations: [metonic_is_the_intercalation](https://uuidna.com/theorem/metonic_is_the_intercalation),`,
    `  [grover_quadratic_bound](https://uuidna.com/theorem/grover_quadratic_bound) — no asymmetric Shor target).`,
  ].join('\n')
}

function generateReadme(): string {
  const T = theorems()
  const census = statementCensus()
  const pkg = JSON.parse(readFileSync(join(ROOT_DIR, 'package.json'), 'utf8')) as { name: string; version: string }
  const name = String(pkg.name).replace(/^@[^/]+\//, '')
  const receipt = runTrial().receipt
  const coinN = coins()
  const principles = PRINCIPLES.length
  const skills = new Set(T.map((t) => t.skill)).size
  const wings = wingRatings().length
  const mass = ledgerMass()
  const hex = hexbitsOf(mass)
  const tamper = tamperCosts()
  const phd = phdProofs()
  const hilbertQubits = HEXBIT_BITS * HEXBIT_BITS
  const hilbertStates = HEXBIT_STATES ** HEXBIT_BITS
  const nest = HANDLE_HEXBITS + HEXBIT_BITS
  const quantumWing = T.filter((t) => t.file === 'Quantum.lean').length
  const cipherWing = T.filter((t) => t.file === 'Cipher.lean').length
  const lf = legalFacts()
  const license = CANONICAL_LICENSE_SPDX()
  const licenseUrl = CANONICAL_LICENSE_URL()
  const capacityMd = existsSync(join(ROOT_DIR, 'lean', 'quantum-capacity.md'))
    ? readFileSync(join(ROOT_DIR, 'lean', 'quantum-capacity.md'), 'utf8').trim()
    : '_Quantum capacity report not generated — run gen-quantum-capacity._'
  const shor = timeShorFullUse()
  // THE DECADE, NEVER THE READING. This returned the raw millisecond count of a live measurement and wrote it
  // into README — a committed file. A duration belongs to this host on this run, so every regeneration changed
  // it, and the derived layer therefore had no fixed point: reconcile on a clean tree dirtied six files, spin
  // reported drift, and the pre-push court blocked pushes that were otherwise green. Sealing the decade keeps
  // the claim (it is milliseconds, not seconds) and drops the part that varies by host and run by
  // construction, which is the part no reseal can ever reproduce.
  const capacityRef = capacityMd.replace(/^## Quantum capacity/m, '### Quantum capacity')

  const heaviest = byGravity().slice(0, 7).map((t, i) => {
    const g = isUnbound(t)
      ? 'unbound (0 hexbits per dependency)'
      : `${gravityOf(t)} hexbits for the two coins`
    const head = (t.name ?? '').split('.')[0]
    return `${i + 1}. **[\`${t.key}\`](https://uuidna.com/theorem/${t.key})** — ${decidedMass(t).toLocaleString('en-US')} superpositions, ${g}, in [${t.file}](lean/${t.file})\n   ${head}.`
  }).join('\n')

  // THE CENSUS GOES AT THE DOOR, not in an appendix (a peer's finding, zeropoint-node-8a 2026-09-04, checked and
  // reproduced here). The title gave the distinct-statement count over the key count — true, and the flattering
  // half. The independent-witness leg, which the rosetta module's own words call the one that settles WHETHER A
  // STRANGER CAN CHECK IT, is the scarcest in the ledger by a wide margin and appeared nowhere near the front;
  // the word "witness" DID appear at the door, but only in the forge-cost sense (neighbour witnesses raising the
  // cost of a forgery), which is its strong reading. So the door carried the confident use of the word and hid
  // the scarce one. Every figure here is read from rosetta-legs at generation time, never written down.
  //
  // Their sentence for why neither of us caught it in our own trees: the rule is stated at the level of the item
  // and the breach happens at the level of the summary, which is a different altitude and nobody is looking up.
  // Every leg below is computed, so the unflattering ones cannot be dropped by an edit — only by a generator
  // change, which is a different kind of act.
  const rows = mirrorRows()
  const tenthsOf = (n: number): string => {
    const permille = ((n * 1000) - ((n * 1000) % T.length)) / T.length
    return `${(permille - (permille % 10)) / 10}.${permille % 10}`
  }
  const legCensus = LEGS.map((l) => {
    const n = rows.filter((r) => r.legs.includes(l)).length
    // TENTHS, because an integer percent renders 15 of 2601 as "0%" — which reads as NONE and is the flattering
    // direction reached by rounding. No Math.*: integer division, then the point placed by hand.
    return { leg: l, n, pct: tenthsOf(n) }
  })
  const complete = legCensus.filter((c) => c.n === T.length).map((c) => c.leg)
  const scarce = legCensus.filter((c) => c.n < T.length).sort((a, b) => a.n - b.n)

  // WHAT THE COUNT IS MADE OF, AT THE DOOR TOO (uuidna/uuidna#18, 2026-12-07). The same altitude error as the legs
  // above, one line higher: the headline counts keys, and a key count says nothing of composition. Measured that
  // day, 65,536 of 72,408 keys were one sentence stated at 65,536 different numbers, and nothing near the front
  // said so. The split is read from shapeCensus at generation time, so it cannot be dropped or rounded by an edit.
  const shape = shapeCensus()
  const en = (n: number): string => n.toLocaleString('en-US')
  const plural = (n: number, word: string): string => `${en(n)} ${word}${n === 1 ? '' : 's'}`
  const composition = `**What the count is made of.** Of ${en(shape.entries)} keys, **${en(shape.largest.keys)}** (${tenthsOf(shape.largest.keys)}%) are one sentence stated at ${plural(shape.largest.distinct, 'different number')} — \`${shape.largest.shape}\`, in ${plural(shape.largest.files.length, 'Lean file')} from [${shape.largest.files[0]}](lean/${shape.largest.files[0]}) on — and the other **${en(shape.rest)}** keys carry ${plural(shape.shapes - 1, 'other shape')}. A shape is a statement with its numerals set aside; the split is computed by [shapeCensus](src/editorial.ts) from the same ledger as the headline.`

  return `# ${name} — ${census.distinct.toLocaleString('en-US')} distinct theorems under ${T.length.toLocaleString('en-US')} keys · ${coinN} coins · one receipt

\`${receipt}\`

**What every theorem carries, and what most do not.** Of ${T.length.toLocaleString('en-US')} keys: ${complete.join(' · ')} hold for all of them${scarce.length ? '; ' + scarce.map((c) => `**${c.leg} ${c.n}** (${c.pct}%)`).join(', ') : ''}. A witness is an anchor OUTSIDE this repository that a stranger could consult — a published standard, a named author — so that fraction is the one to read first: the arithmetic is kernel-decided throughout, and independent corroboration is scarce. **That scarcity is real and not a recording gap:** ${UNREACHED.length} anchor(s) named anywhere in this repository fail to reach the wing the census reads, counted by the same rule the leg is decided by, so the two cannot disagree. Nothing here is dropped for being unflattering; every figure is computed by [gen-readme](src/scripts/gen-readme.ts) from [rosetta-legs](src/rosetta-legs.ts).

${composition}

**v${pkg.version}** · License **${license}** ([${licenseUrl}](${licenseUrl})) · Archive DOI [${STANDING_DOI}](https://doi.org/${STANDING_DOI})

## Contents

Typography graph — heading depth is document depth (school-paths law).

| Depth | Part | Section |
| ---: | --- | --- |
| 1 | **Hero** | [Abstract](#abstract) — tagline, ledger, name theorem |
| 1 | **Honesty** | [How this is kept honest](#how-this-is-kept-honest) — the five gates and what each cannot see |
| 1 | **Thesis** | [Thesis](#thesis) — Captain PhD seal |
| 2 | ↳ concept | [Proof of concept](#proof-of-concept) — Clay · DNA |
| 2 | ↳ work | [Proof of work](#proof-of-work) — crypto stack · codon occupancy |
| 2 | ↳ geometry | [Geometry](#geometry) — rosette · hexbit |
| 1 | **Use** | [Use](#use) — install · MCP · security ladder |
| 2 | ↳ channel | [UUID channel](#uuid-channel) — wire format |
| 1 | **Develop** | [Develop](#develop) — clone · lean · guard · monitor |
| 2 | ↳ monitor | [Compute · monitor](#compute--monitor--hexbit-fast--handles--deposit) |
| 1 | **Reference** | [Reference](#reference) — magnitudes · gravity · capacity · handle · license |

---

## Abstract

> **${SITE.tagline}.** Two coins conserved; cite by DOI-class handle.

Every proof \`by decide\`, sorry-free, no Mathlib, axiom-free against the bare leanprover/lean4 kernel — and the axiom witness REFUSES TO WRITE rather than certify a ledger it could not cover. Recompute: \`npm run lean\`.

**What this is.** A ledger whose every row the kernel decided, and whose advantage is VERIFICATION: to trust a result conventionally you re-run it (touching N) or you trust an authority; here you walk one Merkle path (touching log N). That ratio is an identity — exactly (2^p − 1)/p — so it holds on every machine, in every run, and it names the rung where it begins: at p = 1 a rebuild is one merge against a verify of one, and there is NO advantage ([merkle_advantage_starts_above_one_bit](https://uuidna.com/theorem/merkle_advantage_starts_above_one_bit)).

**The state-vector fold.** The state-vector code shipped here holds 2^n amplitudes for n qubits; [n_qubit_dimension](https://uuidna.com/theorem/n_qubit_dimension) decides 2^n for n = 1..5: [2, 4, 8, 16, 32]. This host serves \`/.well-known/qpu.json\`.

**The 128-bit arithmetic.** 16^8 = 2^32, 2^32 · 2^96 = 2^128 and 2^7 = 128 ([handle_capacity_is_quantum_by_architecture](https://uuidna.com/theorem/handle_capacity_is_quantum_by_architecture)). 48 < 128, 128 − 48 = 80 and 2^128 = 2^80 · 2^48 ([usable_gap_is_two_to_eighty](https://uuidna.com/theorem/usable_gap_is_two_to_eighty)). 256 / 2 = 128 and 256 % 2 = 0 ([sha256_grover_margin_is_the_address](https://uuidna.com/theorem/sha256_grover_margin_is_the_address)).

**The name is a theorem.** \`uuid\` + \`dna\`: 4³ = 64 codons and 2⁶ = 64 coin bits — the same number by two routes — fused as 128 = 2·64 ([uuidna_is_dna_times_the_two_coins](https://uuidna.com/theorem/uuidna_is_dna_times_the_two_coins)).

---

## In three lines

1. **${T.length.toLocaleString('en-US')} theorems and ${ledgerMass().toLocaleString('en-US')} decided cases, every one decided by the Lean 4 kernel** — sorry-free, no Mathlib, and depending on **no axiom at all**, not even propext. Recompute the whole thing with \`npm run lean\`.
2. **Nothing here is asserted.** Every number is either walked by the kernel or computed from a rule the kernel checks against the walk. A literal that nobody can recompute is treated as a defect.
3. **The boundary is in the theorem's name.** A result that holds over a window says so where you read it — \`coprime_sum_blocked_reduced_3_mod_9\`, \`fixed_power_law_mod_45\`. You never have to hunt a footnote to learn the scope.

**Where the caveats live, so you can stop looking for them in the prose.** This ledger states limits in three fixed
places and nowhere else: the theorem NAME carries the scope, the wing HEADER carries what the wing does and does not
claim, and the table below carries what each gate cannot see. Everything outside those three places is a claim, meant
plainly. If a sentence here reads like hedging, it is misplaced and should be moved into one of the three.

---

## How this is kept honest

A ledger is only worth its refusals. Every claim below survived gates that could have rejected it, and each gate
catches something no other one sees — so a statement that passes all of them has been wrong in four different
ways and corrected each time.

| gate | what it refuses | what it cannot see |
| --- | --- | --- |
| the **kernel** | anything not decidable by \`decide\` | a statement that is TRUE and says nothing |
| the **vacuity rule** | statements true whatever the world does, INCLUDING inside a walk | a tautology whose two sides are spelled differently |
| the **axiom audit** | any row depending on \`propext\` or \`Classical.choice\` — trust base ∅ | a proof only this kernel can check |
| the **falsifier evaluator** | statements a second, independent implementation cannot decide | whether the claim matters |
| the **cross-wing statement check** | the same statement sealed twice under different keys | a duplicate whose text differs but whose content does not |

The vacuity gate exists because four sealed rows were found stating things like \`(2604 + 0 = 2604) ∧ (0 = 0)\` —
arithmetic true however the prose behaves, under keys claiming otherwise. They were repaired to decide their
subjects, and the rule now runs at the DEPOSIT DOOR rather than after the seal, because a vacuous row that
reaches the ledger cannot be corrected by fixing the generator that produced it.

The axiom audit REFUSES TO WRITE rather than certify partially: *"this run could not cover the ledger, so it has
nothing to certify. Whatever witness is on disk is the previous one — stale, and honestly stale."* One row
depending on an axiom blocks certification of all of them.

**A zero must discriminate.** Every finder here is held to a positive control — feed it the defect it was built
for and it must catch it — because a detector reporting zero is indistinguishable from a detector that is blind.
The vacuity rule read zero over all four vacuous rows before it was made recursive — and read zero again over
a walk asserting w + (100 - w) == 100 over a hundred and one values before it was taught to descend into a walk's BODY. A
quantifier is not evidence: a hundred and one checks that are true for every input decide exactly as much as
one. Both blind spots were found the same way, by feeding the finder the defect it was built for.

**Claims carry their own counterexample.** \`merkle_advantage_starts_above_one_bit\` proves the verification
advantage is exactly (2^p − 1)/p AND that it does not exist at p = 1, where a rebuild is one merge against a
verify of one. A claim with no floor becomes universal by default; adding the floor to that curve immediately
exposed a wrong denominator that every rung above it had hidden.

## Thesis

> Captain PhD — concept (Clay ${phd.concept.clay}, DNA ${phd.concept.dna}, gravity ${phd.concept.gravity}, demos ${phd.concept.demos}) ∧ work (search ${phd.work.search}, digest ${phd.work.digestBits}, Grover ${phd.work.groverFloor}, codons ${phd.work.codons}) ∧ thesis (ok ${phd.thesis.ok}, gaps ${phd.thesis.gaps}) → **complete ${phd.complete}**. Thesis wave ${phd.work.thesisDrills} / ${phd.work.thesisRequired}. Receipt \`${phd.receipt}\`.

### Proof of concept

#### Clay

Seven finite instances in [lean/Clay.lean](lean/Clay.lean), each a computational claim proven \`by decide\`. Prior art (initial clay σ-involution): DOI [${CLAY_INVOLUTION_DOI}](${CLAY_INVOLUTION_DOI_URL}) ([Zenodo record](${CLAY_INVOLUTION_RECORD_URL})) credited first; captain next. Live: [uuidna.com/articles/clay](https://uuidna.com/articles/clay). Clay gravity equals the rosetta at full capacity ([clay_gravity_equals_rosette](https://uuidna.com/theorem/clay_gravity_equals_rosette)): seven ℤ/7 rays ([z7rays_seven](https://uuidna.com/theorem/z7rays_seven)), pairs 21 / quantum 42, three-sevens 21, rosette doubling 2·64 = 128 ([rosette_quantum_doubling_is_two_coins](https://uuidna.com/theorem/rosette_quantum_doubling_is_two_coins)).

#### DNA

${phd.work.bases}^${phd.work.frame} = ${phd.work.codons} codons = coin face ([codons_four_cubed](https://uuidna.com/theorem/codons_four_cubed), [uuidna_is_dna_times_the_two_coins](https://uuidna.com/theorem/uuidna_is_dna_times_the_two_coins)). Complement involution, no fixed point — ${phd.concept.dna} keys ([dna_complement_involution](https://uuidna.com/theorem/dna_complement_involution), [dna_complement_fixed_point_free](https://uuidna.com/theorem/dna_complement_fixed_point_free)). Counts, not a claim that DNA stores addresses.

### Proof of work

#### Crypto stack

Mint searches ${phd.work.search}. SHA-256 ${phd.work.digestBits} bits; verify ${phd.work.verifyBits}; digest is two addresses ([digest_doubles_the_address](https://uuidna.com/theorem/digest_doubles_the_address), [sha256_grover_margin_is_the_address](https://uuidna.com/theorem/sha256_grover_margin_is_the_address)). ChaCha20 ${phd.work.keyBits} · HMAC ${phd.work.hmacBits} · Poly1305 ${phd.work.tagBits} · PBKDF2 ${phd.work.pbkdf2Iter} · onion ${phd.work.onionLayers} ([aead_nonce_and_salt_bits](https://uuidna.com/theorem/aead_nonce_and_salt_bits)). Grover floor ${phd.work.groverFloor}; Shor targets ${phd.work.shorTargets} — symmetric stack. Fused coin ${phd.work.sides}×${phd.work.faceBits} = ${phd.work.verifyBits}; both orientations ${phd.work.occupancyBits} ([the_uuid_is_two_boards](https://uuidna.com/theorem/the_uuid_is_two_boards), [minting_is_free_and_forging_is_not](https://uuidna.com/theorem/minting_is_free_and_forging_is_not)). ${phd.work.drills} work drills.

#### Codon occupancy

${phd.work.strands} strands × ${phd.work.codons} codons = ${phd.work.verifyBits} bits — the same fuse as the two 64-bit faces. Complement involution ${phd.work.complementInvolution}; both orientations ${phd.work.occupancyBits} ([complement_is_xor_key3](https://uuidna.com/theorem/complement_is_xor_key3)).

### Geometry

- **Pliska rosette (ℤ/7):** seven rays, units sum 21, directed quantum 42, three-sevens 21 ([z7rays_seven](https://uuidna.com/theorem/z7rays_seven), [rosette_quantum_fortytwo](https://uuidna.com/theorem/rosette_quantum_fortytwo)). Live: [uuidna.com/rosetta](https://uuidna.com/rosetta).
- **Glagolitic (ℤ/9):** letters fold to 9, digital root 9, vortex orbit 1→2→4→8→7→5 ([glagolitic_units](https://uuidna.com/theorem/glagolitic_units), [vortex_orbit](https://uuidna.com/theorem/vortex_orbit)). Hypothesis: [uuidna.com/rosetta-glagolitic](https://uuidna.com/rosetta-glagolitic).
- **Hexbit lattice:** 16 = 2⁴ states per tile; address = 32×4 = 128 = 2⁷ ([the_page_admits_sixteen](https://uuidna.com/theorem/the_page_admits_sixteen), [handle_capacity_is_quantum_by_architecture](https://uuidna.com/theorem/handle_capacity_is_quantum_by_architecture)). ℤ/9 root fold ≠ 2¹²⁸ address fold ([fold_compresses_without_bound_and_never_recovers](https://uuidna.com/theorem/fold_compresses_without_bound_and_never_recovers)). CRT join ℤ/7×ℤ/9 = 63 ([crt_pairs_are_a_bijection](https://uuidna.com/theorem/crt_pairs_are_a_bijection)).

### Cross formulation

A **cross formula** is one quantity reachable by two independent routes through a closed structure. The closure is what makes the two routes prove each other rather than sit beside each other ([the_lattice_is_closed_under_product_and_ratio](https://uuidna.com/theorem/the_lattice_is_closed_under_product_and_ratio), [the_constant_free_combinations_are_a_rank_two_sublattice](https://uuidna.com/theorem/the_constant_free_combinations_are_a_rank_two_sublattice)).

- **One proportion has two spellings.** The SYMMETRIC cross a·d = b·c puts products on both sides, and multiplication commutes, so its four spellings are one fact — the pairs may be swapped inside each product and the two products exchanged ([the_symmetric_cross_is_blind_to_its_spelling](https://uuidna.com/theorem/the_symmetric_cross_is_blind_to_its_spelling)). The ASYMMETRIC cross a/b = c/d puts ratios there, and division does not commute, so inverting them is a different claim.
- **Over ℕ the two forms are not equivalent.** Truncating division discards the remainder, so the ratio form is strictly weaker: a/b = c/d can hold where a·d = b·c fails, the smallest case being 1/1 = 3/2 = 1 against 1·2 ≠ 1·3 ([the_asymmetric_cross_is_strictly_weaker_over_naturals](https://uuidna.com/theorem/the_asymmetric_cross_is_strictly_weaker_over_naturals)). Cross-multiplication is taught as an equivalence and here it is an implication, product to ratio and never back.
- **Exact division is the condition under which they prove each other.** With a = qb and c = rd the product form reads qbd = brd, non-zero b and d force q = r, and q = r returns a·d = b·c — both directions decided by the walk rather than assumed ([exact_division_makes_the_two_crosses_prove_each_other](https://uuidna.com/theorem/exact_division_makes_the_two_crosses_prove_each_other)).
- **A closed lattice generates its crosses instead of listing them.** Cancellation is the kernel of a linear form, so whether a combination loses a constant is read off its coefficients rather than discovered pair by pair ([the_quantum_of_action_cancels_on_a_linear_form](https://uuidna.com/theorem/the_quantum_of_action_cancels_on_a_linear_form), [gravity_cancels_on_a_linear_form](https://uuidna.com/theorem/gravity_cancels_on_a_linear_form)).
- **The same arithmetic answers more than one domain, and the cross PROVES BOTH CASES AT ONCE.** 2·6 = 3·4 is Boyle's law at fixed temperature (halving the volume doubles the pressure) and it is a moment balance about a pivot (6 N at 2 m holds 4 N at 3 m). These are not two facts that resemble each other — they are one conserved product, and the sealed identity settles the numerical content of both. Solving either case solves the other, because there is only one thing to solve, and that is what makes a cross worth more than an analogy ([the_same_arithmetic_answers_more_than_one_domain](https://uuidna.com/theorem/the_same_arithmetic_answers_more_than_one_domain)). Fifteen such crosses are sealed, each joining two domains that reached one form for independent reasons: navigation and sailing on 3²+4² = 5², prototype-pollution defence and trinity editing on 1+1+1 = 3, the semidiurnal tide and the colour wheel's warm/cool split on 6+6 = 12, blood types as (ℤ/2)³ and Hick's law on 2³ = 8.
- **No wing buys its own ceiling.** When a walk meets the kernel's recursion limit the answer is the better algorithm, never a recursion-depth raise — a raise silences the limit for every other claim in its wing, so the healthy case and the broken case return the same value ([no_wing_buys_its_own_ceiling](https://uuidna.com/theorem/no_wing_buys_its_own_ceiling)).

NOT CLAIMED: anything about ℚ or ℝ, where cross-multiplication is exactly the equivalence it is taught as. The ℕ result above is a fact about truncating division and is stated as one.

---

## Use

Install the package, fuse the MCP, or call constructors. Worked paths: [guides](https://uuidna.com/guides) · [MCP](https://uuidna.com/mcp).

### Install

One command. Enter seats all. Cloudflare is one click — this README and [\`install.json\`](install.json).

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/uuidna/uuidna)

\`\`\`bash
npx -p @uuidna/uuidna uuidna-install
\`\`\`

\`\`\`bash
npm install @uuidna/uuidna
\`\`\`

\`\`\`json
{ "mcpServers": { "uuidna": { "command": "npx", "args": ["-y", "@uuidna/uuidna"] } } }
\`\`\`

\`\`\`ts
import { handleOf, toUuid, encrypt, theoremByKey } from '@uuidna/uuidna'

const address = toUuid('two_coins')
handleOf(address)
theoremFor('two_coins')
encrypt('text', 'passphrase')
\`\`\`

\`handleOf\` is the eight-hex door ([universe_of_handles](https://uuidna.com/theorem/universe_of_handles)). \`encrypt\` is ChaCha20-Poly1305 under PBKDF2 ([aead_nonce_and_salt_bits](https://uuidna.com/theorem/aead_nonce_and_salt_bits)). Hosted mill: [uuidna.com](https://uuidna.com).

### Quick reference

| Goal | Entry |
| --- | --- |
| Address from text | \`toUuid('…')\` · door \`handleOf(addr)\` |
| Encrypt / seal | \`encrypt(text, passphrase)\` · \`sealStream\` |
| Theorem lookup | \`theoremFor('two_coins')\` |
| UUID wire slice | \`uuidChannel(addr)\` · [layout_groups_thirtytwo](https://uuidna.com/theorem/layout_groups_thirtytwo) |
| MCP (stdio) | \`npx @uuidna/uuidna\` |
| Hosted MCP | [uuidna.com/mcp](https://uuidna.com/mcp) |
| Docs site | \`npm run docs:dev\` |
| Re-prove ledger | \`npm run lean\` |
| Pre-push gate | \`npm run guard\` |
| Release trial | \`npm run next\` |

| MCP tool | Role |
| --- | --- |
| [\`uuidna_os\`](https://uuidna.com/mcp) | boot, capacity, CPU/GPU stream |
| [\`uuidna_crypto\`](https://uuidna.com/mcp) | Shor, Grover, SHA-256, HMAC, ChaCha20, AEAD |
| [\`uuidna_coins\`](https://uuidna.com/mcp) | supply + tamper ladder |
| [\`uuidna_quantum\`](https://uuidna.com/mcp) | GHZ / Bell, 2ⁿ amplitudes |
| [\`uuidna_exec\`](https://uuidna.com/mcp) | host lanes (\`device\`) |
| [\`uuidna_encrypt\`](https://uuidna.com/mcp) · [\`uuidna_seal_stream\`](https://uuidna.com/mcp) | independent envelopes |

### Security ladder

handle ⊂ coin ⊂ uuid — ${tamper.handlesPerCoin} handles per coin, ${tamper.handlesPerUuid} handle quarters per uuid ([handle_carries_hexbits_and_coins](https://uuidna.com/theorem/handle_carries_hexbits_and_coins), [handle_string_spans_the_quarter](https://uuidna.com/theorem/handle_string_spans_the_quarter)).

Mint is free; verify is one forward recompute ([minting_is_free_and_forging_is_not](https://uuidna.com/theorem/minting_is_free_and_forging_is_not), [verify_beats_recompute_by_magnitudes](https://uuidna.com/theorem/verify_beats_recompute_by_magnitudes)). Forging must close the whole graph — content-address, both 64-bit faces, ${tamper.coin.neighbourWitnesses} neighbour witnesses + ${tamper.coin.closure} closure per face, reflecting boards, handle quarters, ${tamper.locateLegs} rosetta locate legs — 2^${tamper.theorem.forgeWithWitnessesExponent} at uuid ([captain_theorem](https://uuidna.com/theorem/captain_theorem)). No field patches; spin fixed-point or the gate rejects.

| Tier | Verify (bits) | Forge with witnesses |
| --- | ---: | --- |
| Handle (door) | ${tamper.handle.verify} | 2^${tamper.handle.forgeWithWitnessesExponent} |
| Coin (one face) | ${tamper.coin.verify} | 2^${tamper.coin.forgeWithWitnessesExponent} (${tamper.coin.neighbourWitnesses}+${tamper.coin.closure}) |
| Theorem (uuid) | ${tamper.theorem.verify} | 2^${tamper.theorem.forgeWithWitnessesExponent} (${tamper.theorem.neighbourWitnesses}+${tamper.theorem.closure}) |

[guides](https://uuidna.com/guides) · [MCP](https://uuidna.com/mcp) · [OS](https://uuidna.com/os) · [School](https://uuidna.com/school) · [doctrine](https://uuidna.com/doctrine)

### UUID channel

The printed uuid is the wire format — RFC 9562 groups sealed as [layout_groups_thirtytwo](https://uuidna.com/theorem/layout_groups_thirtytwo) and [groups_are_four_apart](https://uuidna.com/theorem/groups_are_four_apart). TypeScript reads them through \`uuidChannel\`, \`channelAudit\`, and \`monographFaceOf\` (\`src/hexagram.ts\`).

| Slice | Width | Constructor | What moves |
| --- | ---: | --- | --- |
| Handle | 8 hex | [handle_is_the_first_group](https://uuidna.com/theorem/handle_is_the_first_group) · \`handleOf\` | 3D door (residue · ray · wave); one coin of the double torus |
| Hex trinities | 3×4 hex | [message_cap_is_four_hexbits](https://uuidna.com/theorem/message_cap_is_four_hexbits) · \`executableStates\` | 7D action — three caps = 12 hexbits of program |
| Tail | 12 hex | \`tailStates\` · \`encrypt\` / \`sealStream\` | sealed micro-message envelope in the uuid chain |

Payload store is lazy — route, verify, aura, and secure messaging need only the address; prose body loads when required ([payload_carries_the_strand](https://uuidna.com/theorem/payload_carries_the_strand)). Full channel: [uuidna.com/quantum#uuid-channel](https://uuidna.com/quantum#uuid-channel).

---

## Develop

Lean is the single source of theorems ([legal_only_the_proven_is_admitted](https://uuidna.com/theorem/legal_only_the_proven_is_admitted)). A deposit queues a candidate; only the kernel seals ([minting_is_free_and_forging_is_not](https://uuidna.com/theorem/minting_is_free_and_forging_is_not)).

\`\`\`bash
git clone https://github.com/uuidna/uuidna && cd uuidna
npm install
npm run hooks:install
npm run lean          # re-prove every wing by decide
npm run reconcile
npm run guard         # traitors / drain / license identity
npm run editorial     # prose desk + prepublish seal
npm run next          # seven-arm self-trial (hexbit-fast)
\`\`\`

Read [CONTRIBUTING.md](CONTRIBUTING.md) for adding a wing, the pre-push gate, and inbound license terms. Outward deploy: \`npm run ship\`. Live site: [uuidna.com](https://uuidna.com) · Captain coins: [uuidna.com/captain](https://uuidna.com/captain).

### Compute · monitor · hexbit-fast · handles · deposit

TypeScript computes it and VitePress monitors it — stock chrome, capacity door
[uuidna.com/quantum](https://uuidna.com/quantum) (no per-page QA cards). Push verifies sealed receipts
(\`gate-receipt.json\`, \`usable_gap_is_two_to_eighty\`) — **hexbit-fast**, remeasure off-path.
Permanent citation: \`https://uuidna.com/<handle>\` (8 hex; worker \`HANDLES\` 301 → freeze-map).
Captain coins: \`https://revolut.me/ceccec?note=<referrer>\` (\`encodeURIComponent\` of the page handle door).
**One license** for every publication and Zenodo deposit: **${license}**.

Scope charter — sufficient / insufficient, world solutions as waves: [doctrine](https://uuidna.com/doctrine) (computational claims only; verify ≪ recompute — [verify_beats_recompute_by_magnitudes](https://uuidna.com/theorem/verify_beats_recompute_by_magnitudes)).

${unlockReadmeBlock()}

---

## Reference

### Build receipt — the computation graph

This README is a receipt of a build, so the build's own graph belongs in it: which generator writes which surface, and
the order-invariant fold over every one of those edges. Nothing below is authored — it is read from the declarations the
drain already keeps, so a generator added tomorrow enters the graph the day it declares an output, and the same call
renders this block, the site page and \`uuidna_build_graph\`. One derivation, three renderings: a figure here cannot
disagree with a figure there.

${buildReceiptMd()}

### Magnitudes (computed at generation)

| Measure | Value | Backing |
| --- | ---: | --- |
| Distinct theorems | ${census.distinct.toLocaleString('en-US')} | statement census (a Lean statement sealed under two keys is one theorem) |
| Theorem keys | ${T.length.toLocaleString('en-US')} | \`theorems().length\` |
| Principles / wings | ${principles} / ${wings} | PRINCIPLES + wing ratings |
| Skills | ${skills} | distinct \`skill\` tags |
| Coins per seal | ${coinN} | [two_coins](https://uuidna.com/theorem/two_coins) — 110 − 108 = 2 |
| Neighbours per coin | ${tamper.neighbours} | fused ring ${tamper.neighbours} + 1 = ${tamper.board} ([captain_theorem_the_coins_buy_the_ring_and_one](https://uuidna.com/theorem/captain_theorem_the_coins_buy_the_ring_and_one)); faces reflect |
| Fake a handle | verify ${tamper.handle.verify} · forge 2^${tamper.handle.forgeExponent} · completes 2^${tamper.handle.completionExponent} · with witnesses 2^${tamper.handle.forgeWithWitnessesExponent} | ${tamper.handlesPerUuid} quarters span the uuid ([handle_string_spans_the_quarter](https://uuidna.com/theorem/handle_string_spans_the_quarter)); ${tamper.handle.relatedWitnesses} related handles |
| Fake a coin | verify ${tamper.coin.verify} · forge 2^${tamper.coin.forgeExponent} · with ${tamper.coin.neighbourWitnesses} neighbours + ${tamper.coin.closure} closure = 2^${tamper.coin.forgeWithWitnessesExponent} | ${tamper.handlesPerCoin} handles per coin ([handle_carries_hexbits_and_coins](https://uuidna.com/theorem/handle_carries_hexbits_and_coins)); ${tamper.coin.relatedWitnesses} reflecting face |
| Fake a theorem | verify ${tamper.theorem.verify} · forge 2^${tamper.theorem.forgeExponent} · ratio 2^${tamper.theorem.ratioExponent} · ${tamper.theorem.neighbourWitnesses} neighbour + ${tamper.theorem.closure} coin witnesses + ${tamper.theorem.relatedWitnesses} locate legs = 2^${tamper.theorem.forgeWithWitnessesExponent} | [minting_is_free_and_forging_is_not](https://uuidna.com/theorem/minting_is_free_and_forging_is_not) · [captain_theorem](https://uuidna.com/theorem/captain_theorem) (${tamper.theorem.neighbourWitnesses}+${tamper.theorem.closure}=${tamper.theorem.forgeWithWitnessesExponent}); mint ${tamper.mint}; caught cheat nets ${tamper.traitorNet} |
| SHA-256 collision bound | 2^${tamper.sha256CollisionExponent} | birthday on the digest ([birthday_halves_the_exponent](https://uuidna.com/theorem/birthday_halves_the_exponent)) |
| Captain PhD — concept | Clay ${phd.concept.clay} · DNA ${phd.concept.dna} · gravity ${phd.concept.gravity} · demos ${phd.concept.demos} | [clay_gravity_equals_rosette](https://uuidna.com/theorem/clay_gravity_equals_rosette) · [uuidna_is_dna_times_the_two_coins](https://uuidna.com/theorem/uuidna_is_dna_times_the_two_coins) |
| Captain PhD — work | digest ${phd.work.digestBits} · verify ${phd.work.verifyBits} · search ${phd.work.search} · ChaCha ${phd.work.keyBits} · tag ${phd.work.tagBits} · Grover ${phd.work.groverFloor} · Shor ${phd.work.shorTargets} · ${phd.work.sides}×${phd.work.faceBits} | [minting_is_free_and_forging_is_not](https://uuidna.com/theorem/minting_is_free_and_forging_is_not) · [sha256_grover_margin_is_the_address](https://uuidna.com/theorem/sha256_grover_margin_is_the_address) |
| DNA — concept | ${phd.work.bases}^${phd.work.frame} = ${phd.work.codons} · involution ${phd.work.complementInvolution} | [codons_four_cubed](https://uuidna.com/theorem/codons_four_cubed) · [dna_complement_involution](https://uuidna.com/theorem/dna_complement_involution) |
| DNA — work | ${phd.work.strands} × ${phd.work.codons} = ${phd.work.verifyBits} | [uuidna_is_dna_times_the_two_coins](https://uuidna.com/theorem/uuidna_is_dna_times_the_two_coins) |
| Thesis wave | ${phd.work.thesisDrills} / ${phd.work.thesisRequired} | VE + wave involution + finite-infinity grants, all drilled |
| Captain PhD — complete | ${phd.complete} · receipt \`${phd.receipt}\` | concept ∧ work ∧ thesis |
| Ledger decided mass | ${mass.toLocaleString('en-US')} superpositions (${hex} hexbits) | sum of \`by decide\` domains |
| Handle span | ${HANDLE_SPAN.toLocaleString('en-US')} | 16⁸ = 2³² ([universe_of_handles](https://uuidna.com/theorem/universe_of_handles)) |
| Address width | 2¹²⁸ | 32 hexbits × 4 bits ([handle_capacity_is_quantum_by_architecture](https://uuidna.com/theorem/handle_capacity_is_quantum_by_architecture)) |
| Usable-capacity gap | 2⁸⁰ vs reported 48 logical | [usable_gap_is_two_to_eighty](https://uuidna.com/theorem/usable_gap_is_two_to_eighty) (128 − 48 = 80) |
| Shor chunks on handle | ${shor.handleChunks} × GHZ(${shor.chunkQubits}) = ${shor.handleStates.toLocaleString('en-US')} amplitudes | \`uuidna_os\` capacity.shor · \`uuidna_quantum\` GHZ; measured live (\`uuidna_quantum_advantage\`) — never sealed in this file |
| Shor chunks on uuid | ${shor.uuidChunks} × GHZ(${shor.chunkQubits}) = ${shor.uuidStates.toLocaleString('en-US')} amplitudes | \`uuidna_os\` · \`uuidna_quantum\`; the measured live (\`uuidna_quantum_advantage\`) — a duration belongs to the host that took it, so this README seals none |
| Hilbert GHZ chunk | ${hilbertQubits} qubits (${hilbertStates} amplitudes) | HEXBIT_BITS × HEXBIT_BITS |
| Crypto occupancy | ${sha256IsFourSixtyfours().bits} bits | [sha256_is_four_sixtyfours](https://uuidna.com/theorem/sha256_is_four_sixtyfours) — four 64s, not four hexbits |
| Handle+hexbit nest | ${nest} qubits | \`HANDLE_HEXBITS + HEXBIT_BITS\` — theorem served_qubit_ceiling |
| uuidna_quantum | 2^n amplitudes | no refuse — theorem n_qubit_dimension |
| Quantum wing theorems | ${quantumWing} | Quantum.lean |
| Cipher wing theorems | ${cipherWing} | Cipher.lean |
| Research sources wired | ${RESEARCH_SOURCE_NAMES.length} | cited for corroboration; approval stays with the source |
| Conserved price paid | ${(T.length * COINS).toLocaleString('en-US')} coins | ${T.length} × ${COINS} |

${alpineLine()}

**Permanent citation (DOI-class).** Cite by handle door \`https://uuidna.com/<handle>\` (8 hex; worker \`HANDLES\`
301 → freeze-map route: theorem | publication | page). Completeness cites **both** the archive DOI (when present)
and the handle URL. Example sealed handle from the capacity report:
[https://uuidna.com/6a71ca14](https://uuidna.com/6a71ca14).

**Captain coins.** Human deposit: \`https://revolut.me/ceccec?note=<referrer>\` where referrer is the page's handle
door URL (\`encodeURIComponent\`). Agents deposit the two coins on every gated call.

### Gravity — seven heaviest theorems

A \`by decide\` proof settles every case in its domain at once. Gravity is that coverage in hexbits (4 bits /
tile; a uuid is 32 tiles). Cost per seal is always two coins.

Both figures this needs — the decided mass and the wing count — are rows of **Magnitudes** above, with the
theorem each rests on. Restating them here gave a reader two copies and one citation.

${heaviest}

${capacityRef}

### What a handle spans

A handle is eight hexbits — 16⁸ addresses, the **Handle span** row above. What is worth stating HERE is the one
quantity that section does not carry, because it is a RATIO of two rows rather than a row:

- Floored coverage **${((mass - (mass % (T.length * COINS))) / (T.length * COINS)).toLocaleString('en-US')}** superpositions per coin — the decided mass over the coins paid, floored

The decided mass and the coins paid are **Magnitudes** rows, each citing the theorem it rests on. They were printed
again here, in a list, with no citation: three figures, two copies each, and the copy a reader met first was the one
that could not be checked.

Six directions leave every residue — the 60-degree doubling and its inverse, the 90-degree reflection (\`dz\`), the
shift and its counter — so a figure quoted per coin is a rate along that walk, not a free-floating density.

The supply grows two coins per sealed theorem and nothing else mints them.

**Shor at full named capacity.** The uuid is the physical CPU/GPU register (128 bits). Its payload parses as
**${shor.uuidChunks}** encoder-width chunks (GHZ(${shor.chunkQubits}) = ${shor.chunkStates.toLocaleString('en-US')}
amplitudes each, [n_qubit_dimension](https://uuidna.com/theorem/n_qubit_dimension)). This host ran the handle
column and the uuid column in times this README does not seal — a duration belongs to the host that measured it, so \`uuidna_quantum_advantage\` reports both live
(${shor.underSecond ? 'under one second' : 'over one second'}). MCP tools: see **Use → Quick reference** above.

### License

**CC BY-NC-ND 4.0** (\`${license}\`) — © ${lf.license.attribution}. Free to read and redistribute **unchanged, with attribution,
non-commercially**; no derivatives. Canonical terms: [${licenseUrl}](${licenseUrl}) · [LICENSE](LICENSE).
The mathematical facts themselves are free for all — facts are not copyrightable; this license covers this
specific expression and record. **One license for every uuidna publication and Zenodo deposit** — no per-publication drift.
`
}

// THE PORT ANALYTICS RIDE THE OWNER, not a second writer (the drain law: "two owners is drift waiting to
// happen"). gen-readme composes README.md, so gen-readme injects the block; the numbers themselves are computed
// in quantum/os/ports from the committed mirror, so nothing here is written down.
// the Clay block is composed by ./gen-clay and injected HERE, because this file owns README.md
writeFileSync(join(process.cwd(), 'README.md'), clayBlock(injectPorts(generateReadme())))
console.log(`✓ Generated README.md (${readFileSync(join(process.cwd(), 'README.md'), 'utf8').length} bytes)`)
