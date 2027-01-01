#!/usr/bin/env node
// leads-gate — THE RELEASE GATE: no version ships while a lead is open.
//
// (the captain's order, 2026-08-25: "next release only possible if all leads verified. lead is anything not
// verified. automate")
//
// A commit may carry leads; that is what work in progress is, and guard already refuses the classes it can decide
// per commit. A RELEASE is a different act — it is telling the world the tree is what it says it is — so this
// runs on the release path and asks the one question the per-commit gate does not: is anything still unverified?
//
// THE READINGS ARE GATHERED HERE, THE VERDICT IS COMPUTED IN src/leads.ts. Same split the tree keeps everywhere:
// spawning and file reading are the boundary's job, the law is the library's, and the law can therefore be driven
// by a test with no checkout (see tests/leads.test.ts, which feeds it the refusals directly).
//
// EVERY SOURCE REPORTS WHETHER IT WAS READ. A source that throws does NOT contribute an empty list — it reports
// UNREAD and blocks, because an unread source and a clean source return the same empty list, and a gate that
// cannot tell them apart is the instrument theorem no_instrument_narrower_than_its_question forbids. This gate
// exists to refuse unverified claims; shipping on a census nobody managed to take would be one.
import { readFileSync, existsSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { commitChange, renderPlan } from '../quantum/os/installer/index.js'
import { join } from 'node:path'
import { ROOT } from './api.js'
import { leadCensus, renderCensus, read, unread, type Lead, type SourceReading } from '../leads.js'
import { doorOfProgram } from '../hex-programs.js'
import { API_LEAD_READERS } from '../api-leads.js'
import { leadsPass } from '../lead-cross.js'
import { readCatalog } from './vector-host.js'
import { sealedKeysIn, involutionOf, leadVerdictOf, type KernelOk, type SealedStatement } from '../refusal-trials.js'
import { buildTrialRecord, reopenedBecause, kernelCheckOf } from './trial-refusals.js'
import { handleOf } from '../handle.js'
import { toUuid } from '../address.js'
import { coverage } from '../publish.js'
import { gridGaps, pairsGaps } from '../grid.js'
import { theorems, theoremNeighbours } from '../theorems/index.js'
import { hexbitPortCoverage, CATALOGUE_FILE } from '../quantum/os/catalogue/index.js'

/** A LEAD IS OPEN UNTIL IT IS TRIED (the captain, 2026-09-14: "no version ships while a lead is held — exactly for this
 *  reason all leads go to trial before entering any list"). A lead that has had its trial is not waiting on one, whatever its
 *  verdict: verified, or open with its record and what it owes, both published with the version. So this source reads
 *  the TRIAL RECORD, and it answers only when the committed record is exactly what the court computes now — same seal
 *  over the inputs, the docket and every row. An absent record, or one whose seal differs (stale, or edited by hand),
 *  is UNREAD and blocks: a release never ships on a trial nobody can recompute. */
function ledgerLeads(): SourceReading {
  const p = join(ROOT, 'lean', 'refusal-trials.json')
  try {
    if (!existsSync(p)) return unread('ledger', 'lean/refusal-trials.json is absent — no lead has been tried, so every lead is open')
    const committed = JSON.parse(readFileSync(p, 'utf8')) as { seal?: string; trials?: { lead?: string }[] }
    const computed = buildTrialRecord()
    if (committed.seal !== computed.seal) {
      return unread('ledger', 'the trial record is not what the court computes now (stale, or edited) — run `npm run x -- trial-refusals`')
    }
    const tried = new Set((committed.trials ?? []).map((t) => String(t.lead ?? '').trim()))
    const open: Lead[] = computed.trials.filter((t) => !tried.has(t.lead.trim())).map((t) => ({
      source: 'ledger', what: t.lead,
      owes: 'its trial: npm run x -- trial-refusals — every lead is tried before it enters any list',
    }))
    // REOPENED BY DEFAULT: a refuted lead whose settlement does not recompute is open, and blocks a release like any
    // lead in trial — no one withdraws a settlement, its author can only prove what it meant
    const reopened: Lead[] = computed.trials.flatMap((t) => (t.settlement && !t.settlement.stands ? [{
      source: 'ledger', what: t.lead,
      owes: `the sealed theorem that proves what its settlement meant — ${reopenedBecause(t.settlement)}`,
    }] : []))
    return read('ledger', [...open, ...reopened], tried.size - reopened.length)
  } catch (e) {
    return unread('ledger', `the trial could not be recomputed (${e instanceof Error ? e.message : String(e)})`)
  }
}

/** the coordinates where the ledger's own structure exposes an unsealed seat — a lonely principle, a broken grid
 *  seat, a pair gap. Each is a place the tree ALREADY KNOWS something is missing, which is the definition. */
function exposeLeads(): SourceReading {
  try {
    // the SAME three walks uuidna_expose serves, from the same primitives — one derivation, so the gate and the
    // served surface can never disagree about what is exposed
    // A THEOREM WITH SIXTY-THREE SIBLINGS IS NOT ALONE, whatever its principle is called. This rule read only the
    // PRINCIPLE, and it was therefore measuring naming rather than mathematics: all 68 of its open leads were two
    // indexed families. 64 are xor_translation_preserves_adjacency_<n>, one per wing EquilibriumXor1..64, split that
    // way because each is a single enormous `by decide` — one peaks at 5.1 GB and 51.8 s — so the split is a host
    // constraint, not a missing sibling. The other 4 are the court's own verdict wings (involution_<handle>,
    // proof_<handle>), which hold exactly ONE verdict by design and always will.
    //
    // THE EXEMPTION IS DERIVED, NOT LISTED, which is the whole condition the laws put on it (the captain, 2026-09-14:
    // "remove any allow lists or disallowed or any manual logic whatsoever not coming from lean decisions"). Strip a
    // trailing index or handle from the key and ask the LEDGER whether siblings exist under that stem. Nothing names
    // EquilibriumXor or involution_ here; a family that stops being a family stops being exempt on the next run.
    //
    // AND IT IS NOT VACUOUS: most keys in the ledger have a stem no other key shares — the majority of them, measured
    // by walking theorems() and grouping on the stem this exemption strips — so any one of those sitting alone in a
    // principle still reads as a lead. The finder's surface is intact; what left it was the false half.
    //
    // (The two figures that stood here were a ledger count in prose, which no generator keeps current: correct the
    // day they were written and wrong on the next landing. The guard refuses them by name, and updating them would
    // only schedule the next drift — so the source is named instead of the reading.)
    //
    // WHAT THIS DOES NOT CLAIM: that a one-member principle makes a good monograph. It may well be thin — but that is
    // a PUBLICATION question, which the coverage source already owns and states in its own words, and this lead's own
    // sentence asks for "a second theorem", which is false wherever the siblings already exist.
    const stemOf = (key: string): string => key.replace(/_[0-9]+$/, '').replace(/_[0-9a-f]{8}$/, '')
    const familySize = new Map<string, number>()
    for (const t of theorems()) familySize.set(stemOf(t.key), (familySize.get(stemOf(t.key)) ?? 0) + 1)
    const lonely = theorems().filter((t) =>
      theoremNeighbours(t.key).count === 0 && (familySize.get(stemOf(t.key)) ?? 1) < 2)
    const open: Lead[] = [
      ...lonely.map((t) => ({ source: 'expose', what: `${t.key} is alone in its principle "${t.principle}" (${t.file})`, owes: 'a second theorem in that principle, or a sealed statement that one is genuinely enough' })),
      ...gridGaps().map((g) => ({ source: 'expose', what: g.what, owes: g.fix })),
      ...pairsGaps().map((g) => ({ source: 'expose', what: g.what, owes: g.fix })),
    ]
    return read('expose', open, theorems().length - lonely.length)
  } catch (e) {
    return unread('expose', `the coordinate walk threw (${e instanceof Error ? e.message : String(e)})`)
  }
}

/** a sealed theorem shown in no monograph is a proof the reader cannot reach — verified in the kernel, unpublished
 *  in the record. coverage's per-theorem check is implied by its per-FILE one (a publication is
 *  composed of every theorem in its file), so this surfaces uncovered FILES as the load-bearing half. */
function coverageLeads(): SourceReading {
  try {
    const c = coverage()
    const open: Lead[] = c.uncoveredFiles.map((f) => ({
      source: 'coverage', what: `${f} carries sealed theorems and has no publication`,
      owes: 'a PRINCIPLE [file, title, blurb] entry in lean-ledger, so the proofs it holds are reachable by a reader',
    }))
    return read('coverage', open, c.covered)
  } catch (e) {
    return unread('coverage', `the coverage census threw (${e instanceof Error ? e.message : String(e)})`)
  }
}

/** research-leads.json — what the support audit found unreachable and handed to R&D */
function researchLeads(): SourceReading {
  const p = join(ROOT, 'research-leads.json')
  try {
    if (!existsSync(p)) return unread('research', `${p} is absent — run npm run x -- support`)
    const j = JSON.parse(readFileSync(p, 'utf8')) as { leads?: { what?: string; fix?: string }[] }
    if (!Array.isArray(j.leads)) return unread('research', 'research-leads.json has no leads[] array — a shape drift')
    return read('research', j.leads.map((l) => ({
      source: 'research', what: String(l.what ?? 'an unreachable module'),
      owes: String(l.fix ?? 'wire it, or retire it — a module nothing reaches is unverified by construction'),
    })), 0)
  } catch (e) {
    return unread('research', `research-leads.json could not be parsed (${e instanceof Error ? e.message : String(e)})`)
  }
}

/** Alpine community — majority of the published catalogue. Gaps are open leads; a full port settles them.
 *  Derived from hexbitPortCoverage('community') over mirror/alpine-catalogue.tsv, never hand-edited into leads.json. */
function alpineCommunityLeads(): SourceReading {
  try {
    const cat = join(ROOT, CATALOGUE_FILE)
    if (!existsSync(cat)) return unread('alpine-community', `${CATALOGUE_FILE} is absent — restore the Alpine catalogue mirror`)
    const cov = hexbitPortCoverage('community')
    if (cov.total === 0) return unread('alpine-community', 'community census is empty — catalogue present but no community rows')
    const open: Lead[] = cov.missing.map((name) => ({
      source: 'alpine-community',
      what: `alpine community package ${name} does not compile to hexbits`,
      owes: 'catalogueCompile over mirror/alpine-catalogue.tsv community rows — regenerate via gen-alpine-catalogue / gen-os when the mirror moves',
    }))
    if (cov.ported < cov.total && open.length === 0) {
      open.push({
        source: 'alpine-community',
        what: `alpine community hexbit port ${cov.ported}/${cov.total} without named gaps`,
        owes: 'name the failing community packages in hexbitPortCoverage missing[]',
      })
    }
    return read('alpine-community', open, cov.ported)
  } catch (e) {
    return unread('alpine-community', `community census threw (${e instanceof Error ? e.message : String(e)})`)
  }
}

/** THE DECLARED SOURCES. Adding one is a line here; the census does the rest, and a source that throws blocks
 *  rather than disappears. */
/** THE OUTSIDE WORLD IS A LEAD SOURCE (the captain, 2026-09-25: "automate so all apis are source of new leads to
 *  base new releases on"). Every source above reads the repository, which is this gate's blind spot rather than its
 *  design: the tree asks npm, Zenodo, doi.org, Crossref, DataCite and the public search APIs constantly — on a daily
 *  cron in research.yml — and wrote every answer to an artefact that the RELEASE gate never opened. So an API could
 *  contradict this tree every day and no release would notice. These readers open those artefacts; the verdict for
 *  each is computed in src/api-leads.ts, keeping this file's boundary job separate from the law, as above. An absent
 *  artefact reads as UNREAD and blocks, because an API that was never asked has cleared nothing. */
const apiLeadSources: (() => SourceReading)[] = API_LEAD_READERS.map(({ source, path, of }) => () => {
  const p = join(ROOT, path)
  try {
    if (!existsSync(p)) return of(null)
    return of(JSON.parse(readFileSync(p, 'utf8')))
  } catch (e) {
    return unread(source, `${path} could not be parsed (${e instanceof Error ? e.message : String(e)}) — a malformed answer is not an answer`)
  }
})

// ── REFUSALS BECOME LEADS (the captain, 2026-09-28: "send refusals to leads") ────────────────────────────────────────
//
// A refusal named in a census report binds nothing. refusal-census has counted the tree's gates since this morning —
// 386 of them, 162 grounded in a sealed theorem and 224 bare — and printed the list every audit while the number went
// UP: three gates added that day, none grounded, none removed. Printing is not holding. A lead holds a release, which
// is the only thing in this tree that makes an order outlive the session that gave it.
//
// ONE LEAD PER FILE, NOT PER SITE. 224 sites across 35 files: a lead per site would be 224 rows saying the same thing
// about the same module, and the decision is per file anyway — either that module's refusals rest on a theorem it names
// or they do not. The site count rides in the text so the weight is visible.
//
// THE SECURITY CARVE-OUT IS THE CAPTAIN'S OWN AND CHANGES WHAT THE LEAD OWES, NEVER WHETHER IT EXISTS. "This never
// licenses deleting access control or secret handling; derive them instead" (2026-09-14), so a file whose refusals guard
// credentials or secrets owes a DERIVATION, and the lead says so rather than asking for a deletion that would be
// refused. Four such sites are in the bare set.
//
// AND IT READS THE ARTIFACT, SO AN UNRUN CENSUS BLOCKS. The census is a door with its own receipt; this source reads
// what that door sealed. If the artifact is absent the reading is UNREAD and holds the release — because "no refusals
// found" and "I never counted" are the same empty list, which is the defect this whole module exists to refuse.
function refusalLeads(): SourceReading {
  let census: { sites: number; files: { file: string; gates: number; grounded: boolean; security: number }[] }
  try {
    const raw = JSON.parse(readFileSync(join(ROOT, 'lean', 'refusal-census-receipt.json'), 'utf8')) as Record<string, unknown>
    const value = (raw.value ?? raw) as typeof census
    if (!Array.isArray(value.files)) throw new Error('no files array')
    census = value
  } catch (e) {
    return unread('refusals', `lean/refusal-census-receipt.json is absent or unreadable (${e instanceof Error ? e.message : String(e)}) — run \`npm run x -- refusal-census\`; an uncounted tree is not an ungated one`)
  }
  const gated = census.files.filter((f) => f.gates > 0)
  const bare = gated.filter((f) => !f.grounded)
  const groundedSites = gated.filter((f) => f.grounded).reduce((n, f) => n + f.gates, 0)
  const open: Lead[] = bare
    .slice()
    .sort((a, b) => (b.gates - a.gates) || (a.file < b.file ? -1 : 1))
    .map((f) => ({
      source: 'refusals',
      what: `${f.file} refuses ${f.gates} time(s) with no sealed theorem named in it`,
      owes: f.security > 0
        ? `${f.security} of these guard access control or secrets, which the captain exempts from deletion — DERIVE them from a theorem and name it in the file`
        : 'name the theorem the refusal rests on, or remove the gate — a refusal that answers to nothing is furniture with authority',
    }))
  return read('refusals', open, groundedSites)
}

const LEAD_SOURCES: readonly (() => SourceReading)[] = [ledgerLeads, exposeLeads, coverageLeads, researchLeads, alpineCommunityLeads, refusalLeads, ...apiLeadSources]

export function gatherLeads(): SourceReading[] {
  return LEAD_SOURCES.map((s) => {
    // a source that throws OUTSIDE its own try is still a reading, never a silence
    try { return s() } catch (e) { return unread(s.name || 'anonymous', `the source itself threw (${e instanceof Error ? e.message : String(e)})`) }
  })
}

// ── SETTLING IS A COMMAND NOW, NOT JSON SURGERY (the captain: "refusals and refutals do not stand in the way") ──
//
// Every lead settled in this session was settled the same way: a `node -e` that read lean/leads.json, spliced an
// entry from trial[] into refuted[], and wrote it back — followed by three generators run by hand, because
// docs/leads.md, docs/school.md and docs/open-questions.md all derive from that file and go stale the moment it
// moves. Forget one and the suite goes red on a surface nobody edited. measure.ts names this exactly: "a
// one-liner is manual work wearing computation's clothes — it computes, and it is not reusable, sealed, testable
// or citable." It was the most repeated manual act of the session, so it is the one most worth folding.
//
// THE LAW IS ENFORCED HERE RATHER THAN DISCOVERED LATER. A refutation without killed_by is exactly what the school
// test rejects, so this declines it at the door with the reason, instead of writing a record that fails a test three
// steps downstream. There is no refusal to settle into: a lead is proved, refuted by a measurement, or in trial
// (2026-09-14). And it never deletes: a settled lead moves, keeping what was tried, because the record of a dead end
// is the only thing that stops it being walked again.
type LeadRowShape = Record<string, unknown>
/** lean/leads.json as the settle pass reads it: trial and refuted always, proved only if the record carries one */
export interface LeadsFile { trial: LeadRowShape[]; refuted: LeadRowShape[]; proved?: LeadRowShape[]; [k: string]: unknown }
/** a lead's handle, computed as the court computes it: from its trimmed text */
const handleOfLead = (row: LeadRowShape): string => handleOf(toUuid(String(row.lead ?? '').trim()))
const leadCount = (r: LeadsFile): number => r.trial.length + r.refuted.length + (Array.isArray(r.proved) ? r.proved.length : 0)
const sealedStatements = (): SealedStatement[] => theorems().map((t) => ({ key: t.key, statement: String(t.statement) }))

export interface SettledMove { lead: string; handle: string; key: string; to: 'refuted' | 'proved' | 'trial' }
export interface AutoSettleResult { record: LeadsFile; moved: SettledMove[]; before: number; after: number }

/** autoSettle(record, sealed, kernelOk) → the record with every lead the kernel has decided moved, and nothing else
 *  changed. A trial lead whose `involution_<h> : ¬ lead_<h>` is sealed moves to refuted; a lead whose `lead_<h>` is
 *  proved moves to proved when the record has that list, and otherwise stays in trial carrying `proved: <key>`. A
 *  refuted lead the kernel proves moves to proved only when that list exists; without it the row stays, and the court
 *  reopens it (trial-refusals settlementOf). Each deciding theorem must pass kernelOk. Leads are only moved: the total
 *  is counted before and after, and a difference throws with nothing returned. Pure. */
export function autoSettle(record: LeadsFile, sealed: readonly SealedStatement[], kernelOk: KernelOk): AutoSettleResult {
  const before = leadCount(record)
  const hasProved = Array.isArray(record.proved)
  const proved: LeadRowShape[] = hasProved ? [...record.proved!] : []
  const trial: LeadRowShape[] = []
  const refutedIn: LeadRowShape[] = [...record.refuted]
  const moved: SettledMove[] = []
  const decided = (row: LeadRowShape) => {
    const handle = handleOfLead(row)
    const v = leadVerdictOf(handle, sealed)
    return v.key !== null && v.disposition !== 'open' && kernelOk(v.key) ? { handle, key: v.key, disposition: v.disposition } : { handle, key: null, disposition: 'open' as const }
  }
  for (const row of record.trial) {
    const d = decided(row)
    const lead = String(row.lead ?? '')
    if (d.key !== null && d.disposition === 'refuted') {
      refutedIn.push({ ...row, killed_by: typeof row.killed_by === 'string' && row.killed_by ? row.killed_by : `theorem ${d.key} : ¬ lead_${d.handle}`, evidence: [d.key] })
      moved.push({ lead, handle: d.handle, key: d.key, to: 'refuted' })
    } else if (d.key !== null && d.disposition === 'verified' && hasProved) {
      proved.push({ ...row, proved_by: d.key })
      moved.push({ lead, handle: d.handle, key: d.key, to: 'proved' })
    } else if (d.key !== null && d.disposition === 'verified' && row.proved !== d.key) {
      trial.push({ ...row, proved: d.key })
      moved.push({ lead, handle: d.handle, key: d.key, to: 'trial' })
    } else trial.push(row)
  }
  const refuted: LeadRowShape[] = []
  for (const row of refutedIn) {
    const d = hasProved ? decided(row) : null
    if (d && d.key !== null && d.disposition === 'verified') {
      proved.push({ ...row, proved_by: d.key })
      moved.push({ lead: String(row.lead ?? ''), handle: d.handle, key: d.key, to: 'proved' })
    } else refuted.push(row)
  }
  const out: LeadsFile = { ...record, trial, refuted, ...(hasProved ? { proved } : {}) }
  const after = leadCount(out)
  if (after !== before) throw new Error(`autoSettle — CONTENT WOULD BE LOST: ${before} leads before, ${after} after. A settled lead MOVES; nothing is returned.`)
  return { record: out, moved, before, after }
}

/** autoSettleLeads() → run autoSettle over lean/leads.json against the served ledger and the kernel's fresh,
 *  axiom-free receipts, writing the record only when a lead moved */
function autoSettleLeads(): Omit<AutoSettleResult, 'record'> {
  const path = join(ROOT, 'lean/leads.json')
  const record = JSON.parse(readFileSync(path, 'utf8')) as LeadsFile
  const { record: next, moved, before, after } = autoSettle(record, sealedStatements(), kernelCheckOf().ok)
  if (moved.length) writeFileSync(path, JSON.stringify(next, null, 2) + '\n')
  return { moved, before, after }
}

/** leads.json is the source for generated pages; each is regenerated after the record moves */
const regenerateSurfaces = (): boolean => {
  for (const gen of ['trial-refusals.js', 'gen-leads.js', 'gen-school.js', 'gen-open-questions.js']) {
    try {
      execFileSync(process.execPath, [join(ROOT, 'dist/scripts', gen)], { cwd: ROOT, stdio: 'pipe' })
      console.log(`  ✓ ${gen}`)
    } catch (e) {
      console.error(`  ✗ ${gen} failed — the record moved but its surfaces did not: ${e instanceof Error ? e.message.slice(0, 120) : String(e)}`)
      return false
    }
  }
  return true
}

const settleLead = (argv: readonly string[]): number => {
  const arg = (flag: string): string | null => {
    const i = argv.indexOf(flag)
    return i >= 0 && argv[i + 1] !== undefined ? String(argv[i + 1]) : null
  }
  const match = arg('--refute')
  // --because is evidence text recorded beside the refutation; the kernel's involution is the refutation
  const because = arg('--because')

  if (!match) {
    console.error('✗ settle — name the lead: --refute "<prefix>" [--because "<evidence>"]')
    return 1
  }

  const path = join(ROOT, 'lean/leads.json')
  const record = JSON.parse(readFileSync(path, 'utf8')) as { trial: Record<string, unknown>[]; refuted: Record<string, unknown>[] }
  const before = record.trial.length + record.refuted.length
  // EXACTLY ONE LEAD: an ambiguous prefix would let the wording choose which lead is settled
  const hits = record.trial.flatMap((h, i) => (String(h.lead ?? '').startsWith(match) ? [i] : []))
  if (hits.length !== 1) {
    console.error(`✗ settle — ${hits.length} leads IN TRIAL start with ${JSON.stringify(match.slice(0, 60))}; name exactly one. Leads in trial now:`)
    for (const h of record.trial) console.error('    · ' + String(h.lead ?? '').slice(0, 96))
    return 1
  }
  const idx = hits[0]!
  // LEAN DECIDES THE REFUTATION: the lead's own claim stated as `lead_<h> : Prop` and the kernel's proof of
  // `involution_<h> : ¬ lead_<h>`, with a fresh, axiom-free receipt. A theorem named in --because states some other
  // proposition, so it is recorded as evidence and never accepted as the refutation.
  const handle = handleOfLead(record.trial[idx]!)
  const inv = involutionOf(handle, sealedStatements())
  if (!inv || !inv.refutes) {
    console.error(inv
      ? `✗ settle — the kernel PROVES lead_${handle} (${inv.key}): the lead holds, so it is not refuted.`
      : `✗ settle — the kernel has not refuted this lead: state its claim as def lead_${handle} : Prop and seal theorem involution_${handle} : ¬ lead_${handle}. A theorem named in --because is evidence, never the refutation.`)
    return 1
  }
  if (!kernelCheckOf().ok(inv.key)) {
    console.error(`✗ settle — ${inv.key} has no fresh, axiom-free kernel receipt in lean/axioms.json: its wing changed since the audit, or the kernel named an axiom. Re-run the axiom audit, then settle.`)
    return 1
  }
  const evidence = [...new Set([inv.key, ...sealedKeysIn(because ?? '')])]
  // THE PLAN IS SHOWN BEFORE THE WRITE, apk-style, because settling REMOVES a lead from trial[] and a removal
  // that nobody sees is how content is lost (a `git checkout` on the conveyor discarded thirty accepted claims
  // the same session, and the ledger dropped 30 theorems with nothing reporting it). Here the removal is the
  // whole point, so it is allowed — but it is allowed EXPLICITLY, with the reason recorded in the call, and the
  // affected key is named rather than folded into a count.
  const trial0 = record.trial.map((h) => ({ key: String(h.lead ?? '').slice(0, 48) }))
  const [lead] = record.trial.splice(idx, 1)
  const trial1 = record.trial.map((h) => ({ key: String(h.lead ?? '').slice(0, 48) }))
  const commit = commitChange(trial0, trial1, { allowRemovals: true, reason: 'refuted with evidence' })
  for (const line of renderPlan(commit.plan, 'lead in trial')) console.log('  ' + line)

  record.refuted.push({ ...lead, killed_by: because ?? `theorem ${inv.key} : ¬ lead_${handle}`, evidence })

  // AND THE TOTAL MUST NOT DROP. A lead moves between arrays; it is never destroyed, so the two lengths must sum to
  // what they summed to BEFORE anything moved — counted before the splice, not re-derived after it.
  const total0 = before
  const total1 = record.trial.length + record.refuted.length
  if (total0 !== total1) {
    console.error(`✗ settle — CONTENT WOULD BE LOST: ${total0} leads before, ${total1} after. A settled lead MOVES; nothing is written.`)
    return 1
  }
  writeFileSync(path, JSON.stringify(record, null, 2) + '\n')

  console.log(`✓ settle — REFUTED: ${String(lead.lead).slice(0, 72)}…`)
  console.log(`  in trial ${record.trial.length} · refuted ${record.refuted.length}`)

  // AND THE SURFACES FOLLOW IN THE SAME BREATH, which is the half that kept being forgotten. leads.json is the
  // source for three generated pages; settling without regenerating leaves a tree that is correct in its record
  // and red in its tests, which reads as a broken suite rather than as an unfinished act.
  return regenerateSurfaces() ? 0 : 1
}

// THE ARC RUNS ONLY WHEN IT IS THE COMMAND — importing this module gives you the sources, running it renders the
// verdict and exits. Same guard every runner in this tree carries.
if (process.argv[1]?.endsWith('leads-gate.js')) {
  if (process.argv.includes('--settle')) process.exit(settleLead(process.argv.slice(2)))
  // THE KERNEL'S VERDICTS MOVE FIRST, so the census reads a record in which every decided lead already sits where the
  // kernel put it
  try {
    const auto = autoSettleLeads()
    if (auto.moved.length) {
      for (const m of auto.moved) console.log(`✓ settle — ${m.to === 'trial' ? 'PROVED (kept in trial, no proved list)' : m.to.toUpperCase()} by ${m.key}: ${m.lead.slice(0, 72)}`)
      console.log(`  leads ${auto.before} before · ${auto.after} after`)
      if (!regenerateSurfaces()) process.exit(1)
    }
  } catch (e) {
    console.error(`✗ settle — ${e instanceof Error ? e.message : String(e)}`)
    process.exit(1)
  }
  const census = leadCensus(gatherLeads(), doorOfProgram)
  // THE PRODUCT COMBINATIONS FIRST (src/lead-products.ts, read through the one pass of src/lead-cross.ts): which leads name
  // catalog products, and which combinations of them. A grouping and a question, never a verdict.
  const pass = leadsPass(census.open.map((l) => ({ source: l.source, what: l.what, owes: l.owes })), readCatalog().map((c) => ({ slug: c.product.slug, title: c.product.title })))
  console.log(`leads by product combination — ${pass.combinations.reduce((n, c) => n + c.leads.length, 0)} of ${census.open.length} open lead(s) name catalog products, in ${pass.combinations.length} combination(s)`)
  for (const c of pass.combinations.slice(0, 5)) console.log(`  ${String(c.leads.length).padStart(3)} on ${c.key}`)
  console.log()
  console.log('leads — A LEAD IS ANYTHING NOT VERIFIED. No release ships while one is open.\n')
  for (const line of renderCensus(census)) console.log(line)
  console.log(`\n  receipt ${census.receipt}`)
  if (!census.ready) {
    console.log('\n  Settle a lead only by the kernel\'s evidence:')
    console.log('    · prove it: state it as def lead_<handle> : Prop and seal a theorem whose statement is lead_<handle>')
    console.log('    · or refute it: seal theorem involution_<handle> : ¬ lead_<handle>; this gate then moves it, or run')
    console.log('      npm run x -- leads-gate --settle --refute "<exact lead>" [--because "<evidence>"]')
    console.log('  A lead is never settled by deletion or by wording — the record keeps what was tried.')
  }
  process.exit(census.ready ? 0 : 1)
}
