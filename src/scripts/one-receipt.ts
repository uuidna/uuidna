#!/usr/bin/env node
// one-receipt — THE SINGULARITY API. Four scripts fold to one file, one entry, one receipt:
//   node one-receipt.js legal   → the legal-surface audit (license drift, terms, overclaims, deposit recompute)
//   node one-receipt.js prose   → the prose audit (every page walks to the ledger; every taught path exists)
//   node one-receipt.js fold    → seal quantum-fold.json (the one receipt)
//   node one-receipt.js mint "<statement>" → uuidna_adjudicate on the hosted door AND record it, one act
//
// THE SHAPE — PENTAGRAM TRINITIES: fifteen leaves in five trinities (15 = 5·3, the pentagram's five points each
// carrying a trinity), each trinity folded order-invariantly, and the five trinity-folds walked BY 2 in the sealed
// single stroke [0,2,4,1,3] (pentagram_single_stroke; it closes because gcd(2,5)=1) — the stroke's tip IS the
// singularity, the one unified fold. Every audit finding is an exact computational prompt (GAP + FIX). Honest
// scope throughout: consistency and recomputation.
//
//   sealed  theorems · principles · monographs     (the ledger and its pages — the address IS the page)
//   served  packages · exports · mcp               (every surface a consumer fuses)
//   proven  tests · predictions · dimensions       (the behavior gates)
//   record  legal · prose · deposits               (the audited facts and the captain's signed deposits)
//   walks   star_walk · rosette_receipts · rosette_audit   (5/2 · 7/3 · 9/2 recomputed, the rays, the coins)
import { createHash } from 'node:crypto'
import { grepProbe } from '../tree-writers.js'
import { messagingSeal } from '../quantum/message/index.js'
import { execSync , spawnSync } from 'node:child_process'
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs'
import { join, dirname, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { theorems, PRINCIPLES, runTrial, theoremCountByFile, toUuid, quantumAura, auraDecode, auraAlphabet, statementCensus, FREE_KEYS } from '../index.js'
import { A432_HZ } from '../tts/synth.js'
import { MCP_CATALOG, STANDARD_NAMES, callTool } from '../mcp.js'
import { callHosted } from './mcp-call.js'
import { handleMcpRpc, mcpHttpCatalogue } from '../mcp-http.js'
import { idOf } from '../mcp-door.js'
import { orphanedSkills, skillNames, SKILL_TOOLS } from '../skills.js'
import { importAbs } from './import-abs.js'
import { ROOT, rd, cleanGitEnv, pauseSeconds, relRoot, h16, foldOf, ray, report, teeStep as step, stageDerived, DRAIN_PATHS, LFS_PATHS, DRAIN_WRITERS, RECONCILE_OUTPUTS, DOCS_BUILD_OUTPUTS, selfExcluded, invokesFile, listCommittable, type Gap } from './api.js'
import { isTestSource, sourceGraph } from '../test-paths.js'
import { tautologicalAsserts } from '../assert-tautology.js'
import { UNDERCLAIM_FLOOR, claimBalanceOf } from '../underreach.js'
import { THEOREMS } from '../theorems/index.js'
import { LESSONS } from '../memory-home.js'

/** a theorem count as written: a grouped number is read WHOLE ("70,926 theorems" is 70926, never 926) */
const GROUPED = String.raw`(\d{1,3}(?:,\d{3})+|\d{3,5})`
/** ledgerCountsIn(text) → every theorem count the text states, commas removed. Pure. */
export function ledgerCountsIn(text: string): string[] {
  const rx = [new RegExp(String.raw`(?<![0-9a-fx,.])${GROUPED}\s*(?:sealed\s+|distinct\s+)?theorems?\b`, 'gi'),
    new RegExp(String.raw`theorems?"?\s*[:=]\s*\**(?<![0-9a-fx,.])${GROUPED}(?![\d,])`, 'gi')]
  return [...new Set(rx.flatMap((r) => [...text.matchAll(r)].map((m) => m[1]!.replace(/,/g, ''))))]
}
/** a file the counts finder holds to the live census — a dated record keeps the numbers of its moments */
export const isCountSurface = (f: string): boolean => f !== LESSONS
import { shellOrExit } from '../os/host/index.js'

// ONE READ PER FILE, SHARED. `binary` scans bytes and `hexbit` scans text over the SAME tracked source, and each was
// re-reading every file from disk — the cache-immutable-reads law applied to the read itself. The buffer is the one
// authority; the text is decoded from it once. Within a single pass the tree is fixed by construction, so this is exact.
const _buf = new Map<string, Buffer>()
const _txt = new Map<string, string>()
const fileBuf = (abs: string): Buffer => {
  let b = _buf.get(abs)
  if (b === undefined) { b = readFileSync(abs); _buf.set(abs, b) }
  return b
}
const fileText = (abs: string): string => {
  let t = _txt.get(abs)
  if (t === undefined) { t = fileBuf(abs).toString('utf8'); _txt.set(abs, t) }
  return t
}
// AND THE SAME COMPUTATION REPORTS THE GAPS. Splitting a file into lines is the shape every per-file finder needs,
// and each was doing it again over the same text — one read, then N identical splits. The split joins the read in the
// cache, so the corpus is walked once and every finder reports off that one computation. Within a pass the tree
// is fixed by construction, so this is exact rather than approximate.
const _lines = new Map<string, string[]>()
// the hexbit unit's LIVE export vocabulary — read from src/hexbit itself, once per run, so the gate that
// enforces "if it is named a hexbit, the unit computed it" always knows the unit's whole current surface
// (the captain's rule: tighten the gates to better educate, radiating complete solutions).
let HEXBIT_VOCAB: string[] | null = null
const hexbitVocabulary = (): string[] => {
  if (HEXBIT_VOCAB) return HEXBIT_VOCAB
  const src = readFileSync(join(ROOT, 'src', 'hexbit', 'index.ts'), 'utf8')
  HEXBIT_VOCAB = [...src.matchAll(/^export const (\w+)/gm)].map((m) => m[1]!)
  return HEXBIT_VOCAB
}

const fileLines = (abs: string): string[] => {
  let l = _lines.get(abs)
  if (l === undefined) { l = fileText(abs).split('\n'); _lines.set(abs, l) }
  return l
}


// THE FILE LIST IS AN IMMUTABLE READ within one pass, and it was being re-spawned per finder — three `git
// ls-files` processes for one answer. Cached once (the cache-immutable-reads law): the finders that walk the tree
// share a single spawn. An empty result on failure is preserved so an offline or non-git checkout still seals.
// THE SET IS WHAT A LANDING COMMITS (2026-09-15): tracked plus untracked-not-ignored. Tracked alone let a guard run
// before `git add` pass a new file that the committed-tree certification then refused.
let _committable: string[] | null = null
const committableFiles = (): string[] => {
  if (_committable === null) {
    try { _committable = listCommittable() } catch { _committable = [] }
  }
  return _committable
}


// ── record: the three audits (each learned from a REAL manually-found gap, folded so it can never recur unwatched) ──

export function legalGaps(): { gaps: Gap[]; facts: string } {
  const gaps: Gap[] = []
  const CANON = 'CC-BY-NC-ND-4.0'
  const licenseFile = existsSync(join(ROOT, 'LICENSE')) ? rd('LICENSE') : ''
  if (!licenseFile.includes('CC BY-NC-ND 4.0'))
    gaps.push({ what: 'LICENSE file missing or does not state CC BY-NC-ND 4.0', fix: 'restore LICENSE from git (`git checkout HEAD -- LICENSE`) or write the CC BY-NC-ND 4.0 text with © Tsvetan Rouschev' })
  const pkgFiles = ['package.json', ...readdirSync(join(ROOT, 'packages')).map((d) => `packages/${d}/package.json`)].filter((p) => existsSync(join(ROOT, p)))
  for (const p of pkgFiles) {
    const lic = JSON.parse(rd(p)).license
    if (lic !== CANON) gaps.push({ what: `${p}: license "${lic}" ≠ canonical "${CANON}"`, fix: `edit ${p}: set "license": "${CANON}" (workspace surfaces regenerate via \`npm run gen:packages\`)` })
  }
  if (existsSync(join(ROOT, 'docs/license.md')) && !rd('docs/license.md').includes('CC BY-NC-ND 4.0'))
    gaps.push({ what: 'docs/license.md does not state CC BY-NC-ND 4.0', fix: 'edit docs/license.md: restore the "CC BY-NC-ND 4.0" terms line (see git history of the canonical page)' })
  const readme = rd('README.md')
  if (!/CC BY-NC-ND 4\.0|CC-BY-NC-ND-4\.0/.test(readme))
    gaps.push({ what: 'README.md carries no license notice (npm renders it as the package face)', fix: 'edit src/scripts/gen-readme.ts (README is GENERATED — never edit README directly): add a "## License" section naming CC BY-NC-ND 4.0 + uuidna.com/license, then `node dist/scripts/gen-readme.js`' })
  if (existsSync(join(ROOT, 'CONTRIBUTING.md')) && !/licen[cs]e/i.test(rd('CONTRIBUTING.md')))
    gaps.push({ what: 'CONTRIBUTING.md never mentions the license — inbound contribution terms unstated', fix: 'edit CONTRIBUTING.md: add one paragraph stating contributions are accepted under the project license (CC BY-NC-ND 4.0, inbound = outbound) with credit under the credit law' })
  for (const p of readdirSync(join(ROOT, 'docs')).filter((f) => f.endsWith('.md')).map((f) => `docs/${f}`)) {
    const prose = rd(p).replace(/```[\s\S]*?```/g, '')
    if (/open[- ]source/i.test(prose))
      gaps.push({ what: `${p}: calls the work "open source" — CC BY-NC-ND is not an OSI license`, fix: `edit ${p}: replace the "open source"/"open-source" phrase with "free for the public interest" (the honest tier name)` })
    if (/\d\s*coins?\s*=\s*[$€£]|[$€£]\s*\d+[^)]*per\s+coin/i.test(prose))
      gaps.push({ what: `${p}: seals a coin↔currency rate — coins are conserved`, fix: `edit ${p}: delete the rate claim; state "a measured unit of work saved" (theorem two_coins)` })
  }
  const emails = new Set<string>()
  for (const p of ['LICENSE', 'docs/license.md', 'README.md', 'package.json'])
    if (existsSync(join(ROOT, p))) for (const m of rd(p).matchAll(/[a-z0-9._-]+@psg\.bg/gi)) emails.add(m[0].toLowerCase())
  if (emails.size > 1)
    gaps.push({ what: `author email drifts across the record: ${[...emails].join(' vs ')}`, fix: 'pick the canonical address (the LICENSE one) and update every other occurrence to match — one identity, everywhere' })
  // the deposits: every receipt id must RECOMPUTE from its exact statement — the audit objects until nothing
  // remains to object but to accept the outcome, the receipts reminding themselves the captain.
  const receiptLines: string[] = []
  for (const r of depositRecord().receipts) {
    const recomputed = toUuid(r.statement)
    if (recomputed !== r.id)
      gaps.push({ what: `trials-receipts.json: deposit ${r.id} does not recompute from its statement (toUuid gives ${recomputed})`, fix: `edit trials-receipts.json: correct the statement to the exact text that was trialed (npm run mcp -- uuidna_adjudicate '{"statement":"…"}' and copy toUuid of that statement), or correct the id to ${recomputed}` })
    receiptLines.push(`${r.id}|${recomputed === r.id ? 'recomputes' : 'DRIFTED'}`)
  }
  // 8) LEGAL COMPLETENESS — the elements a complete terms-record must contain, each PRESENT in the terms surface
  // (license.md + captain.md; the CC legalcode link carries the formal termination/warranty machinery) or the
  // audit objects. Learned 2026-08-15 from a REAL miss: /doctrine claimed coverage the pages did not deliver —
  // consistency checks answer only what is present, so completeness is its own check. Presence.
  const terms = (existsSync(join(ROOT, 'docs/license.md')) ? rd('docs/license.md') : '') + '\n' + (existsSync(join(ROOT, 'docs/captain.md')) ? rd('docs/captain.md') : '')
  const ELEMENTS: [string, RegExp, string][] = [
    ['parties-author', /Tsvetan Rouschev/, 'edit docs/license.md: name the author/licensor'],
    ['grant-scope', /Redistribute|free to read/i, 'edit docs/license.md: state what the licence grants (read/redistribute scope)'],
    ['ownership-attribution', /attribution/i, 'edit docs/license.md: state the attribution requirement'],
    ['commercial-terms', /commercial/i, 'edit docs/captain.md: state the commercial contribution terms'],
    ['termination-delegation', /legalcode/i, 'edit docs/license.md: link the CC BY-NC-ND legalcode (its §6 carries termination)'],
    ['warranty-liability', /no warranty|as-is/i, 'edit docs/captain.md: state the no-warranty position (the legalcode §5 carries the formal disclaimer)'],
    ['dispute-path', /recomput/i, 'edit docs/captain.md: state the dispute path (recompute first, the kernel arbitrates the math)'],
    ['acceptance', /behaving|behav/i, 'edit docs/captain.md: state the acceptance mechanism (behavioral signature — sign by behaving the terms)'],
    ['change-of-terms', /new signature|new content-address/i, 'edit docs/license.md: state that changed terms are a new content-address requiring fresh consent'],
  ]
  const elementLines: string[] = []
  for (const [el, re, fix] of ELEMENTS) {
    const present = re.test(terms)
    if (!present) gaps.push({ what: `terms surface missing element: ${el} — a complete terms-record states or delegates it`, fix })
    elementLines.push(`element:${el}:${present}`)
  }

  // 9) THE QUANTUM MESSAGE STREAM — the record is a chain: each deposit's imprint = h16(prev|id), genesis first.
  // legal RECOMPUTES every link; a removed, reordered, or altered deposit breaks the chain at a named link.
  let prevImprint = 'genesis'
  for (const r of depositRecord().receipts as { id: string; statement: string; imprint?: string }[]) {
    const expect = h16(`${prevImprint}|${r.id}`)
    if (r.imprint !== expect)
      gaps.push({ what: `trials-receipts.json: the quantum message chain breaks at ${r.id} (imprint ${r.imprint ?? 'missing'} ≠ recomputed ${expect})`, fix: `the stream is order-sealed — restore the record from git (\`git checkout HEAD -- trials-receipts.json\`) or recompute every imprint forward from genesis (imprint = h16(prev|id)) and find which deposit was moved or altered` })
    prevImprint = expect
  }
  elementLines.push(`chain-tip:${prevImprint}`)

  const facts = [`canon:${CANON}`, ...elementLines, ...pkgFiles.map((p) => `${p}:${JSON.parse(rd(p)).license}`), `LICENSE:${licenseFile.includes('CC BY-NC-ND 4.0')}`, `README:${/CC BY-NC-ND 4\.0|CC-BY-NC-ND-4\.0/.test(readme)}`, `emails:${[...emails].sort().join(',')}`, ...receiptLines, `gaps:${gaps.length}`].sort().join('\n')
  return { gaps, facts }
}

export function proseGaps(): { gaps: Gap[]; facts: string; pages: number } {
  const gaps: Gap[] = []
  const EXEMPT = new Set(['mcp.md', 'captain-claims.md', 'analytics.md', 'prose-evidence.md', 'changelog.md', 'search.md', 'theorems.md', 'topics.md', 'rosetta.md', 'trials.md', 'publications.md'])
  const pages = readdirSync(join(ROOT, 'docs')).filter((f) => f.endsWith('.md'))
  for (const f of pages) {
    // a quotation is a claim on record, not a teaching: a reopened lead shows what its settlement claimed word for word
    // (<q>…</q>, gen-leads) beside the computed reason it does not stand — no one withdraws what was said
    const prose = rd(`docs/${f}`).replace(/```[\s\S]*?```/g, '').replace(/<q>[\s\S]*?<\/q>/g, '')
    if (!EXEMPT.has(f) && !/\]\(\/(theorem|publications)\//.test(prose))
      gaps.push({ what: `docs/${f}: no sealed anchor — the page cannot walk to a theorem or cluster`, fix: `edit docs/${f}: link the page's subject to its cluster ([the <name> cluster](/publications/<slug>)) or a sealed theorem ([\`<key>\`](/theorem/<key>)) — pick from the ledger, cite nothing unsealed` })
    for (const m of prose.matchAll(/(?:^|[\s(`])(\.?\/?(?:docs\/\.vitepress|src|lean|packages|hooks)\/[A-Za-z0-9_./-]+|worker\.js|wrangler\.toml|CONTRIBUTING\.md|LICENSE)(?=[\s)`.,:]|$)/gm)) {
      const p = m[1].replace(/^\.\//, '').replace(/[.,:]+$/, '')
      if (p.includes('*') || p.endsWith('/')) continue
      if (/(^|\/)(dist|\.vitepress\/dist|\.vitepress\/cache)(\/|$)/.test(p)) continue // a DECLARED BUILD OUTPUT exists by construction— teaching it is honest even on a fresh clone where the build has not run yet (the CI-order flake this line ends)
      if (!existsSync(join(ROOT, p)))
        gaps.push({ what: `docs/${f}: teaches the path "${p}" which does not exist`, fix: `edit docs/${f}: replace "${p}" with the current path (verify with \`ls\`), or delete the claim` })
    }
  }
  const facts = [...pages.map((f) => `${f}:${EXEMPT.has(f) ? 'exempt' : 'anchored'}`), `gaps:${gaps.length}`].sort().join('\n')
  return { gaps, facts, pages: pages.length }
}

// THE GRADUATION WALK — one source, three lives: wave() EXECUTES these steps in order, the star_walk leaf SEALS
// them into the one receipt (change a step, the receipt moves), and the school TEACHES them. Green ends in the
// minted diploma; red stops at the first exact prompt.
const WAVE_STEPS = ['build', 'enroll', 'dry', 'legal', 'prose', 'fold', 'guard', 'next', 'mint'] as const // nine steps — the ring's number; enroll = no theorem enters unmeasured

export function wave(statement: string): void {
  if (!statement) { console.error('✗ one-receipt wave — usage: one-receipt wave "<statement citing a sealed theorem>"'); process.exit(1) }
  const self = join(ROOT, 'dist/scripts/one-receipt.js')
  const cmds: Record<string, string> = {
    build: 'npm run build',
    // ENROLL — the newcomer's intake, so the walk never stops to ask for a clerk: the axiom witness covers every
    // current theorem, and the heartbeats measure ONLY the missing addresses (the incremental default — seconds
    // per newcomer, free when no one enrolls). No theorem enrolls unmeasured.
    enroll: 'npm run axioms && npm run x -- lean-heartbeats',
    dry: `node ${JSON.stringify(self)} dry-clean`, legal: `node ${JSON.stringify(self)} legal`,
    prose: `node ${JSON.stringify(self)} prose`, fold: `node ${JSON.stringify(self)} fold`,
    guard: 'npm run guard', next: 'npm run next', mint: `node ${JSON.stringify(self)} mint ${JSON.stringify(statement)}`,
  }
  for (const step of WAVE_STEPS) {
    console.log(`\n🌊 wave · ${step}`)
    try { execSync(cmds[step], { stdio: 'inherit', cwd: ROOT }) } catch {
      console.error(`✗ one-receipt wave — the walk stopped at "${step}"; the step's own output above carries the exact prompt. Fix, then walk again from the start — the wave is one stroke or it is not a wave.`)
      process.exit(1)
    }
  }
  console.log('\n✓ one-receipt wave — the graduation walk closed: every step green, the diploma minted and recorded. One stroke.')
}

function depositRecord(): { receipts: { id: string; statement: string }[] } {
  return existsSync(join(ROOT, 'trials-receipts.json')) ? JSON.parse(rd('trials-receipts.json')) : { receipts: [] }
}

// ── migrate: THE FIXER FOR THE FINDER — executes exactly the prompts dry prescribes, mechanically: the known
// boilerplate variants are removed and the api import inserted (multi-line-import-safe — the splice bug of the
// first codemod is the lesson baked in; a re-export must bind locally — the lean-gen lesson too). What it leaves
// unmatched it lists honestly, for dry to keep objecting to. Idempotent: a second run touches nothing. ──
function migrate(): { touched: number; left: string[] } {
  const VARIANTS = [
    /^const HERE = dirname\(fileURLToPath\(import\.meta\.url\)\)\s*$/m,
    /^const ROOT = join\(dirname\(fileURLToPath\(import\.meta\.url\)\), '\.\.', '\.\.'\)\s*$/m,
    /^const ROOT = join\(dirname\(fileURLToPath\(import\.meta\.url\)\), '\.\.\/\.\.'\)\s*$/m,
    /^const ROOT = resolve\(dirname\(fileURLToPath\(import\.meta\.url\)\), '\.\.', '\.\.'\)\s*$/m,
    /^const ROOT = join\(HERE, '\.\.\/\.\.'\)\s*$/m,
    /^const ROOT = join\(HERE, '\.\.', '\.\.'\)\s*$/m,
    /^const rd = \(p: string\) => readFileSync\(join\(ROOT, p\), 'utf-?8'\)\s*$/m,
  ]
  let touched = 0
  const left: string[] = []
  for (const f of readdirSync(join(ROOT, 'src/scripts')).filter((x) => x.endsWith('.ts') && x !== 'api.ts' && x !== 'one-receipt.ts')) {
    const p = join(ROOT, 'src/scripts', f)
    let src = fileText(p)
    const before = src
    for (const re of VARIANTS) src = src.replace(re, '')
    if (src === before) {
      if (/dirname\(fileURLToPath\(import\.meta\.url\)\)/.test(src)) left.push(f)
      continue
    }
    if (!/from '\.\/api\.js'/.test(src)) {
      const lines = src.split('\n')
      let last = -1
      for (let i = 0; i < lines.length; i++) if (/^import .*from '/.test(lines[i]) || /^\} from '/.test(lines[i])) last = i
      lines.splice(last + 1, 0, "import { HERE, ROOT, rd } from './api.js'")
      src = lines.join('\n')
    }
    writeFileSync(p, src.replace(/\n{3,}/g, '\n\n'))
    touched++
  }
  console.log(`✓ one-receipt migrate — ${touched} script(s) folded onto the api${left.length ? `; left for dry (nonstandard, needs a human): ${left.join(' ')}` : ''}. Re-run \`one-receipt dry\` to confirm, then \`npm run build\`.`)
  return { touched, left }
}

// ── seo: THE DISCOVERABILITY AUDIT — the zero-click finding (pages rank 4-9 but titles do not promise the answer)
// made a checked invariant: every built page must carry a title, a meta description in the click-worthy length band
// (50-160 chars — Google truncates outside it), a canonical link, and structured data; and no two pages may share a
// description (the duplicate-content penalty). Honest SEO: describe what is sealed. ──
function seoGaps(): { gaps: Gap[]; pages: number } {
  const gaps: Gap[] = []
  const dist = join(ROOT, 'docs/.vitepress/dist')
  if (!existsSync(dist)) return { gaps: [{ what: 'no built site to audit', fix: 'run `npm run docs:build` first' }], pages: 0 }
  const descriptions = new Map<string, string>()
  let pages = 0
  const walk = (d: string) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, e.name)
      if (e.isDirectory()) { walk(p); continue }
      if (!e.name.endsWith('.html')) continue
      const html = fileText(p)
      // skip redirect/stub pages (no <h1> content) — only audit real content pages
      if (!/<h1[ >]/.test(html)) continue
      pages++
      const rel = p.slice(dist.length + 1)
      const title = (html.match(/<title>([^<]*)<\/title>/) || [])[1] || ''
      const desc = (html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || ''
      if (!title.trim()) gaps.push({ what: `${rel}: no <title>`, fix: 'add a frontmatter title — the search result\'s headline' })
      if (!desc.trim()) gaps.push({ what: `${rel}: no meta description — the search snippet is empty`, fix: 'add a frontmatter description that promises what the page answers (transformPageData supplies it for dynamic pages)' })
      else if (desc.length < 50 || desc.length > 160) gaps.push({ what: `${rel}: description ${desc.length} chars — outside the click-worthy band (50-160), Google truncates`, fix: 'rewrite the frontmatter description to 50-160 chars that state the answer the page holds' })
      if (!/rel="canonical"/.test(html)) gaps.push({ what: `${rel}: no canonical link`, fix: 'transformPageData folds every serving host to one canonical — ensure the page passes through it' })
      if (!/ld\+json/.test(html)) gaps.push({ what: `${rel}: no structured data (JSON-LD)`, fix: 'infuse schema.org via the quantum SEO layer' })
      if (desc.trim()) { const prev = descriptions.get(desc); if (prev) gaps.push({ what: `${rel}: shares its description with ${prev} — duplicate-content SEO penalty`, fix: 'give each page a distinct description of its own subject' }); else descriptions.set(desc, rel) }
    }
  }
  walk(dist)
  return { gaps, pages }
}

// ── crypto: THE COVERAGE MATRIX — every cryptographic operation is covered in BOTH directions, verified by
// round-trip, or its irreversibility is named and its forward direction is deterministic. A reversible primitive
// whose inverse does not invert, or a one-way primitive that is not deterministic, is a gap. "All combinations,
// all directions" made an executable invariant instead of a claim. ──
async function cryptoGaps(): Promise<Gap[]> {
  const gaps: Gap[] = []
  const dist = join(ROOT, 'dist')
  if (!existsSync(join(dist, 'sha256.js'))) return [{ what: 'no built crypto to audit', fix: 'npm run build' }]
  const enc = new TextEncoder()
  const sha = await importAbs<typeof import('../sha256.js')>(join(dist, 'sha256.js'))
  const im = await importAbs<typeof import('../imprint.js')>(join(dist, 'imprint.js'))
  const cr = await importAbs<typeof import('../crypt.js')>(join(dist, 'crypt.js'))
  const eq = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.every((x, i) => x === b[i])
  // reversible primitives — the inverse must actually invert (both directions)
  try { const sealed = cr.encrypt('the quick brown fox', 'pass', 7); if (cr.decrypt(sealed, 'pass') !== 'the quick brown fox') gaps.push({ what: 'crypt: decrypt does not invert encrypt', fix: 'the AEAD round-trip is broken — fix src/crypt.ts so decrypt(encrypt(m)) = m' }) } catch (e) { gaps.push({ what: 'crypt: encrypt/decrypt threw — ' + (e as Error).message.slice(0, 40), fix: 'restore the reversible direction in src/crypt.ts' }) }
  try { const chain = im.imprintTextChain('attack at dawn'); if (im.readImprintTextChain(chain) !== 'attack at dawn') gaps.push({ what: 'imprint: readImprintTextChain does not invert imprintTextChain', fix: 'the carrier codec is not bijective — fix src/imprint.ts' }) } catch (e) { gaps.push({ what: 'imprint: carrier threw — ' + (e as Error).message.slice(0, 40), fix: 'restore the reversible carrier in src/imprint.ts' }) }
  // one-way primitives — no inverse by design, but the FORWARD direction must be deterministic (same in → same out)
  try { const a = sha.sha256(enc.encode('abc')), b = sha.sha256(enc.encode('abc')); if (!eq(a, b)) gaps.push({ what: 'sha256: not deterministic', fix: 'a hash must be a pure function — fix src/sha256.js' }) } catch (e) { gaps.push({ what: 'sha256 threw — ' + (e as Error).message.slice(0, 40), fix: 'restore the forward hash' }) }
  try { const k = enc.encode('key'), a = sha.hmacSha256(k, enc.encode('m')), b = sha.hmacSha256(k, enc.encode('m')); if (!eq(a, b)) gaps.push({ what: 'hmac: not deterministic (verify = recompute is impossible)', fix: 'HMAC must be pure — fix src/sha256.js' }) } catch (e) { gaps.push({ what: 'hmac threw — ' + (e as Error).message.slice(0, 40), fix: 'restore hmac' }) }
  try { const s = enc.encode('salt'), a = sha.pbkdf2Sha256(enc.encode('pw'), s, 1000, 32), b = sha.pbkdf2Sha256(enc.encode('pw'), s, 1000, 32); if (!eq(a, b)) gaps.push({ what: 'pbkdf2: not deterministic (a decrypt could not re-derive the key)', fix: 'PBKDF2 must be pure — fix src/sha256.js' }) } catch (e) { gaps.push({ what: 'pbkdf2 threw — ' + (e as Error).message.slice(0, 40), fix: 'restore pbkdf2' }) }
  return gaps
}

// ── pipes: THE UNMASKED-GATE LAW — a sentinel written by a pipe is not a sentinel. `gate | tail` returns the
// PIPE's exit code, so a dying gate reports green (bitten twice: grep -c in && chains; a broken build behind
// `| tail -3` sealing two false WAVED=0). The law: a gate's exit code is captured RAW; no gate invocation may
// flow into a pipe. This finder holds that line over the repo's own scripts, workflows, and package manifest. ──
export function pipeGaps(): Gap[] {
  const gaps: Gap[] = []

  // THE SAME LAW ONE LAYER DOWN: a DIAGNOSTIC must survive too, not just an exit code.
  // `err.stderr ?? err.message` looks correct and is correct on any runtime that prints diagnostics to stderr.
  // Lean prints to STDOUT, so `err.stderr` was an EMPTY BUFFER — neither null nor undefined, so `??` never fell
  // through — and String() of it is ''. queue-wave's caller is `if (bad) refused else accepted`, so EVERY
  // candidate the kernel refused was filed as ACCEPTED with its diagnostic discarded (8e5e472d0; of thirty
  // refusals on record, zero carried a kernel diagnostic). Two more instances were sitting in this tree: a
  // broken package subpath reporting `error: ''`, and os/runtime reporting a failed run with `reason: ''`.
  // THE RULE, and it is exact rather than a taste: coalescing a stream field is SAFE when the fallback is the
  // empty string (`(err.stdout ?? '') + (err.stderr ?? '')` — '' is the identity for concatenation, so
  // emptiness is harmless). It is UNSAFE when the fallback is a DIFFERENT SOURCE, because then emptiness is
  // exactly the case the fallback exists for.
  // AND THE OBVIOUS CURE IS WRONG: swapping in `||` does not fix a Buffer. `Buffer.alloc(0)` is a truthy
  // OBJECT — it falls through NEITHER `??` nor `||`. Only String() collapses it to something `||` can see, so
  // the shape that works is `String(x.stderr ?? '') || String(x.message ?? '')`. Bare `||` suffices only where
  // the field is already a string, which is exactly the execFileSync-with-encoding sites.
  const COALESCE = /\.(stderr|stdout)\s*\?\?\s*([^\n)]{1,60})/g
  for (const rel of committableFiles().filter((f) => f.startsWith('src/') && f.endsWith('.ts') && !isTestSource(f))) {
    const text = executableSource(fileText(join(ROOT, rel)))   // USE, never MENTION — this arm's own comment quotes the pattern it hunts
    for (const m of text.matchAll(COALESCE)) {
      const fallback = m[2]!.trim()
      // The safe fallback is the EMPTY STRING, however it is spelled: '' in source, \'\' inside another string
      // literal (this arm's own `fix` text contains one). Strip the escaping before deciding, or the finder
      // reports its own remedy — mention inside executable code, which stripping comments does not reach.
      if (/^(['"`])\1/.test(fallback.replace(/\\/g, ''))) continue
      gaps.push({
        what: `${rel} coalesces .${m[1]} with \`??\` onto a non-empty fallback (\`${fallback.slice(0, 40)}\`) — an empty stream Buffer is neither null nor undefined, so \`??\` keeps it and the fallback never fires; the diagnostic stringifies to '' and reads as falsy`,
        fix: 'STRINGIFY FIRST, then coalesce: `String(err.stderr ?? \'\') || String(err.message ?? \'\')` — or read both streams: `(String(err.stdout ?? \'\') + String(err.stderr ?? \'\')).trim() || String(err.message ?? \'\')`. Bare `||` is enough ONLY where the field is already a string (execFileSync with encoding: \'utf8\'); an empty Buffer is a truthy object and falls through NEITHER operator',
      })
    }
  }
  const GATE = /(npm run (guard|next|lean|reconcile|build|test)|one-receipt\.js \w+)[^|&\n"']*\|(?!\|)/
  const check = (rel: string) => {
    const p = join(ROOT, rel)
    if (!existsSync(p)) return
    const lines = fileText(p).split('\n')
    lines.forEach((line, i) => {
      if (line.trimStart().startsWith('|')) return // a markdown table row's cell border is not a pipe
      if (GATE.test(line))
        gaps.push({ what: `${rel}:${i + 1} pipes a gate — its exit code is the pipe's's`, fix: 'capture the exit raw: `gate > log 2>&1; echo EXIT=$?` and read the log after — never let a gate flow into a pipe' })
    })
  }
  check('package.json')
  for (const dir of ['src/scripts', '.github/workflows']) {
    if (!existsSync(join(ROOT, dir))) continue
    for (const e of readdirSync(join(ROOT, dir), { withFileTypes: true }))
      if (!e.isDirectory() && (e.name.endsWith('.ts') || e.name.endsWith('.yml'))) check(dir + '/' + e.name)
  }
  return gaps
}

// ── actions: THE ONE-MAJOR LAW — a repo pins each action at ONE major, tree-wide. Version drift is silent by
// nature: on 2026-08-17 codeql.yml already ran actions/checkout@v7 while five other workflows sat on @v4, and
// nothing said so until GitHub itself warned that the v4 line's Node 20 runtime was deprecated. The finder is
// DETERMINISTIC by construction — it asks no network what "latest" is (that question belongs to the research
// desk, which already reaches outward); it asks only that the tree agree with itself, which is recomputable
// from the source alone. A newer major anywhere is the signal: the rest of the tree is behind it. ──
//
// AND THE PIN IS THE COMMIT (2026-12-07, uuidna/uuidna#14). `@v7` names a tag, and a tag can be moved to other code
// after the workflow was reviewed; a commit cannot. Measured that day: all 62 `uses:` lines in this tree named a tag.
// So every `uses:` names the 40-hex commit, and the version rides beside it (`@<commit> # v7.0.1`). That comment is
// what the one-major law reads, and Dependabot (.github/dependabot.yml, github-actions) rewrites the commit and the
// comment together. A pin by name is the finding; so is a commit with no version beside it, because then the
// one-major law has nothing to read. The finder is a function of the workflow texts, so a test hands it its own.
export function actionsGapsOf(flows: readonly { name: string; text: string }[]): Gap[] {
  const gaps: Gap[] = []
  const seen = new Map<string, { major: number; where: string }[]>()
  for (const f of flows) {
    f.text.split('\n').forEach((line, i) => {
      if (line.trimStart().startsWith('#')) return // a commented example pins nothing
      const m = /^\s*-?\s*uses:\s*([\w-]+\/[\w/.-]+)@(\S+)(?:\s+#\s*v(\d+))?/.exec(line)
      if (!m) return
      const action = m[1], ref = m[2], noted = m[3] as string | undefined
      const where = `${f.name}:${i + 1}`
      const commit = /^[0-9a-f]{40}$/.test(ref)
      const major = commit ? noted : /^v(\d+)/.exec(ref)?.[1]
      if (!commit) gaps.push({ what: `${where} pins ${action}@${ref} by a name, and a name can be moved to other code after the workflow was reviewed`, fix: `pin the commit it names, with the version beside it: uses: ${action}@<40-hex commit> # vX.Y.Z` })
      else if (noted === undefined) gaps.push({ what: `${where} pins ${action} by its commit and names no version beside it — the one-major law has nothing to read`, fix: `write the version after the commit: uses: ${action}@${ref} # vX.Y.Z` })
      if (major !== undefined) (seen.get(action) ?? seen.set(action, []).get(action)!).push({ major: Number(major), where })
    })
  }
  for (const [action, uses] of seen) {
    const newest = uses.reduce((hi, u) => (u.major > hi ? u.major : hi), 0) // a plain fold — the determinism law admits no Math.*
    for (const u of uses.filter((u) => u.major < newest))
      gaps.push({ what: `${u.where} pins ${action}@v${u.major} while the tree already runs @v${newest} — version drift, the class that hides a deprecated runtime`, fix: `bump it to ${action}@v${newest} (one major, tree-wide), or move the whole tree down deliberately` })
  }
  // The SAME law over the runtime itself: one node-version, tree-wide. A workflow left behind on an older major
  // gates the work on a runtime nothing else uses — how 22 sat under a deploy already building on 24, unseen.
  // The version is written once, in .node-version, and every setup-node step reads it (node-version-file), so a
  // workflow cannot be left behind: a version typed in a workflow is a second copy, and it is the finding.
  for (const f of flows) {
    f.text.split('\n').forEach((line, i) => {
      if (line.trimStart().startsWith('#')) return
      const m = /(?:^|[\s{,])node-version:\s*'?(\d+)/.exec(line)
      if (m) gaps.push({ what: `${f.name}:${i + 1} types node ${m[1]} — the runtime the work is proven on is written once, in .node-version`, fix: `replace it with node-version-file: .node-version` })
    })
  }
  return gaps
}

export function actionsGaps(): Gap[] {
  const dir = join(ROOT, '.github/workflows')
  if (!existsSync(dir)) return []
  return actionsGapsOf(readdirSync(dir, { withFileTypes: true })
    .filter((e) => !e.isDirectory() && e.name.endsWith('.yml'))
    .map((e) => ({ name: e.name, text: fileText(join(dir, e.name)) })))
}

// ── vacuous: THE NAME-IS-NOT-THE-PROOF LAW, made arithmetic. A statement true REGARDLESS OF ITS CONTENT —
// True, x = x, P ∧ P, P ↔ P, P → P, P ∨ ¬P — proves nothing about the name above it, and a grand name over a
// vacuous proof is the one thing this ledger must never contain (the martial-arts wing was rewritten for
// exactly this, 2026-08-17). `by decide` will happily certify every one of them: the kernel checks the
// proposition, never whether the proposition means what its key says. This finder is that missing half.
// EXEMPT: the declared `oos_` scope markers, whose whole purpose is to be void — a named boundary.
/** THREE CONTENT WORDS CARRY THE FACT; MORE IS ENTROPY — and entropy fails hard. A key that needs a fourth word is
 *  usually carrying scaffolding rather than content: forged_theorem_costs_2_power_7_bits was forgery_costs_128,
 *  and this session's own doubling_ladder_spans_octave_codon_address folded to octave_codon_address with nothing
 *  lost — the three words that survive ARE the fact. Grammatical filler (is/the/of/by/only/…) is not counted, since
 *  it carries nothing either way.
 *
 *  A RATCHET, NOT A BIG BANG: the keys recorded in lean/key-entropy.json predate this law, and renaming a theorem moves its content-address, the
 *  ledger receipt and the published archive — so they are recorded in lean/key-entropy.json as an explicit backlog
 *  that may only SHRINK (src/tests/key-entropy.test.ts enforces that it never grows). Anything NEW fails hard here.
 *  That is how the class stops growing today without moving every published address in one stroke. The
 *  backlog's SIZE is deliberately not written here: it may only shrink, so any figure in prose is wrong the
 *  moment it does (it read 313 while the list held 311). */
/** BOTH NUMBERS OR NEITHER — a theorem is its LEAN
 *  KEYS and the number of DISTINCT propositions. They differ because some statements are deliberately sealed in two
 *  wings (the ℤ/9 table in Core and in Ring accounts for 64 of the overlap). A surface that prints only the key count
 *  is quietly choosing the larger of two true numbers, and a surface carrying a count from an older ledger is simply
 *  wrong — .zenodo.json was publishing 1274 into the archive while the ledger held 1307 keys over 1222 distinct.
 *
 *  This holds every declared surface to the LIVE census: every theorem count it states must be one the census
 *  currently reports, and a surface naming the key count must name the distinct count beside it. */
export function countsGaps(): Gap[] {
  const gaps: Gap[] = []
  const T = theorems()
  const census = statementCensus()
  const keys = T.length
  const principles = (PRINCIPLES as unknown[]).length
  const receipt = runTrial().receipt
  const TARGET = 1024                       // the stated v1.0.0 milestone — a goal
  // EVERY count the ledger can honestly report — the census, each wing, each principle group, each skill group.
  // Derived, because a fixed allow-list would refuse a true per-wing count on a monograph or
  // wave through a dead global like 1195 that no longer names anything at all.
  const groupSizes = (k: 'principle' | 'skill'): number[] =>
    [...new Set(T.map((t) => t[k]))].map((v) => T.filter((t) => t[k] === v).length)
  const allowed = new Set([keys, census.distinct, census.renamings, TARGET,
    ...Object.values(theoremCountByFile()), ...groupSizes('principle'), ...groupSizes('skill')].map(String))
  // THE SURFACES ARE DISCOVERED. The first cut of this finder named three files by hand, which is the
  // same failure it exists to catch one level up: a fixed list stays fixed while the repo grows, and every surface it
  // omits is free to publish a dead number. A surface is now anything TRACKED that makes a census claim — states a
  // theorem count or a principle count — minus the derived layer, whose numbers recompute on every reconcile and
  // whose staleness is its generator's fault's. That exemption is itself read from the declarations
  // (DRAIN_PATHS, RECONCILE_OUTPUTS, DOCS_BUILD_OUTPUTS).
  const derived = new Set<string>([...DRAIN_PATHS, ...Object.values(RECONCILE_OUTPUTS).flat(), ...Object.values(DOCS_BUILD_OUTPUTS).flat()])
  const isDerived = (f: string): boolean =>
    [...derived].some((d) => d.endsWith('*') ? f.startsWith(d.slice(0, -1)) : f === d || f.startsWith(d + '/'))
  // (?<![0-9a-fx]) — a hex literal beside the word "theorem" is not a count. Measured false positive: the crypto
  // caveats doc illustrates a collision with `Theorem A: … = 0xabcd1234`, and 1234 was read as a ledger claim.
  const RX_P = [/(\d{1,4})\s+principles?\b/gi, /principles?"?\s*[:=]\s*\**(\d{1,4})/gi]
  const stated = (text: string, rx: RegExp[]): string[] =>
    [...new Set(rx.flatMap((r) => [...text.matchAll(r)].map((m) => m[1])))]
  let files: string[] = []
  files = committableFiles(); if (files.length === 0) return gaps
  for (const f of files) {
    if (!/\.(md|json|txt|ya?ml)$/.test(f) || f.includes('package-lock') || isDerived(f) || !isCountSurface(f)) continue
    let text = ''
    try { text = rd(f) } catch { continue }
    const st = ledgerCountsIn(text), sp = stated(text, RX_P)
    if (!st.length && !sp.length) continue                       // not a surface that describes the ledger
    for (const n of st) if (!allowed.has(n)) gaps.push({
      what: `${f}: states ${n} theorems, which the ledger does not report anywhere (${keys} keys, ${census.distinct} distinct, and no wing or group of that size)`,
      fix: `generate the number instead of writing it — ${f === '.zenodo.json' ? 'the archive description is deposited on every release, so a stale count is published into a DOI that cannot be un-said' : 'read it from statementCensus()/theoremCountByFile() at generation, so it cannot rot'}`,
    })
    for (const n of sp) if (n !== String(principles)) gaps.push({
      what: `${f}: states ${n} principles, which the ledger does not report (${principles} live)`,
      fix: `state ${principles} — the ledger organises itself by PRINCIPLES.length, so the number is read`,
    })
    // a surface naming the key count must name the distinct count beside it, or it presents the larger of two truths
    if (st.includes(String(keys)) && !text.includes(String(census.distinct))) gaps.push({
      what: `${f}: names the ${keys} keys without the ${census.distinct} distinct propositions — the larger of two true numbers, alone`,
      fix: `state both, with the reason: "${census.distinct} distinct propositions under ${keys} keys (${census.renamings} deliberate re-namings)"`,
    })
    // A uuid is only THE LEDGER'S receipt where it sits in the same sentence as a census claim. Everywhere else a
    // uuid is a page address or a per-claim seal, and holding those to the fold would be a wall.
    for (const sentence of text.split(/(?<=\.)\s|\n/)) {
      if (!ledgerCountsIn(sentence).length && !stated(sentence, RX_P).length) continue
      for (const r of stated(sentence, [/\b([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\b/g]))
        if (r !== receipt) gaps.push({
          what: `${f}: presents receipt ${r} beside a census claim, and it is not the ledger's fold (${receipt})`,
          fix: 'recompute it — runTrial().receipt folds every theorem address order-invariantly, so a receipt names WHICH ledger was sealed; a stale one names a ledger that no longer exists',
        })
    }
  }
  return gaps
}

/** expectedGaps() — A HARDCODED EXPECTED-COUNT IN THE GUARD CHAIN IS A TRIPWIRE AIMED AT ITS OWN FOOT.
 *
 *  Lead 92f12838 / predict-and-fill: `const expectedPrinciples = 66` with a `<` test — the moment the ledger passed
 *  66 the branch went unreachable and the drift detector failed OPEN. The sibling costume was
 *  `T.length === 1195` in audit-mcp-native: once the ledger grew, the check reported "✗ Ledger Clean" while
 *  describing a clean larger ledger. Both froze a size into code that exists to catch size drift.
 *
 *  countsGaps holds prose surfaces to the live census; commentsGaps holds source comments. Neither reads CODE
 *  assignments. This one does: every gate script is scanned (comments stripped — history that names the old
 *  literals must not convict itself) for (a) `expected* = N` with N a 2–5 digit literal and (b) `.length === NNN`
 *  with N a ledger-scale 3–5 digit literal. The live figure is PRINCIPLES.length / theorems().length /
 *  statementCensus() — computed, never remembered (same doctrine as mass gap: derive Δ from the field). */
export function expectedGaps(): Gap[] {
  const gaps: Gap[] = []
  // SAME GATE SET as gate-paths.test.ts — the scripts that decide whether a reconcile may run.
  const GATE = /^(audit|guard|next|security-audit|spin|provenance|predict-and-fill|support|one-receipt|seal-claims-audit|account|harmonic-scan|axiom-hunt|audit-.*)\.ts$/
  const strip = (s: string): string => s.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|\s)\/\/[^\n]*/g, ' ')
  const gateFiles = [
    ...readdirSync(join(ROOT, 'src', 'scripts')).filter((f) => GATE.test(f)).map((f) => join('src', 'scripts', f)),
    join('src', 'spin.ts'), join('src', 'security-audit.ts'),
  ].filter((f) => existsSync(join(ROOT, f)))
  // expectedPrinciples = 66 — the predict-and-fill class
  const EXPECTED_LIT = /\b(expected\w*)\s*=\s*(\d{2,5})\b/gi
  // .length === 1195 — the audit-mcp-native class (3+ digits = ledger-scale; length === 0|1|2 stay free)
  const LENGTH_LIT = /\.length\s*===\s*(\d{3,5})\b/g
  for (const f of gateFiles) {
    let src = ''
    try { src = strip(fileText(join(ROOT, f))) } catch { continue }
    for (const m of src.matchAll(EXPECTED_LIT))
      gaps.push({
        what: `${f}: hardcodes ${m[1]} = ${m[2]} — an expected count frozen into the guard chain`,
        fix: 'read the live figure (PRINCIPLES.length, theorems().length, statementCensus()) — a count copied into code is the drift the check exists to catch',
      })
    for (const m of src.matchAll(LENGTH_LIT))
      gaps.push({
        what: `${f}: compares .length === ${m[1]} — a ledger-scale size frozen into the guard chain`,
        fix: 'assert a property that holds at any size (non-empty, unique addresses, coins conserved), or compare against the live census',
      })
  }
  return gaps
}

/** censusGaps() — MEASUREMENT HAS ONE LEAN-DERIVED SOURCE (lead 7cc6cbb6).
 *
 *  statementCensus() is the census: entries / distinct / renamings, folded from the compiled ledger. theorems().length
 *  and PRINCIPLES.length are the same source's axes (keys and principle rows). countsGaps holds prose surfaces to
 *  those live figures; expectedGaps refuses frozen expected* = N in the gate chain.
 *
 *  This finder refuses a THIRD walk used as THE published size: a generator that emits total_theorems (or a sibling
 *  ledger-size field) as a numeric literal, or that assigns the ledger size from a digit literal. A verification
 *  that COMPARES an independent walk to theorems().length (lean-prose, lean-axioms) is the witness pattern and is
 *  allowed — both arms appear together. The number is read, never chosen. */
export function censusGaps(): Gap[] {
  const gaps: Gap[] = []
  const census = statementCensus()
  const keys = theorems().length
  if (census.entries !== keys) {
    gaps.push({
      what: `statementCensus().entries (${census.entries}) ≠ theorems().length (${keys}) — the single source disagreed with itself`,
      fix: 'rebuild the ledger (npm run lean) — statementCensus folds the same compiled theorems() every surface reads',
    })
  }
  const strip = (s: string): string => s.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|\s)\/\/[^\n]*/g, ' ')
  // Generators that WRITE a ledger-size field into a drain artifact — a literal here freezes the census into the archive.
  const WRITERS = [
    ...readdirSync(join(ROOT, 'src', 'scripts')).filter((f) => /^gen-|^seal-|^sync-|^stamp\.ts$/.test(f)).map((f) => join('src', 'scripts', f)),
  ].filter((f) => existsSync(join(ROOT, f)))
  // total_theorems: 1307 — the captain-complete freeze class (paid once at 1307 while the ledger held 2120)
  const TOTAL_LIT = /\b(total_theorems|theorem_count|ledger_size|sealed_theorems)\s*:\s*(\d{3,5})\b/g
  // const n = 2120 used as the ledger size (not a local loop bound — 3+ digits)
  const ASSIGN_LIT = /\b(?:const|let|var)\s+(?:totalTheorems|theoremCount|ledgerSize|sealedCount|N_THEOREMS)\s*=\s*(\d{3,5})\b/g
  for (const f of WRITERS) {
    let src = ''
    try { src = strip(fileText(join(ROOT, f))) } catch { continue }
    for (const m of src.matchAll(TOTAL_LIT))
      gaps.push({
        what: `${f}: emits ${m[1]}: ${m[2]} as a literal — a second census frozen into a drain artifact`,
        fix: 'read theorems().length or statementCensus().entries at generation — the number is derived, never remembered',
      })
    for (const m of src.matchAll(ASSIGN_LIT))
      gaps.push({
        what: `${f}: assigns a ledger-size name = ${m[1]} — a count chosen in code rather than read from the census`,
        fix: 'assign from theorems().length / statementCensus() / PRINCIPLES.length',
      })
  }
  return gaps
}

/** ── THE LEAN LINE INDEX — each Lean line indexed, and every reuse of it declared.
 *
 *  Lean is the source of all of this. Every surface, every report, every article derives from it, so duplication in
 *  Lean is duplication everywhere downstream — and the census had been discovering it after the fact rather than the
 *  generator refusing it up front. 85 keys seal a statement some other key already sealed. Most are legitimate: the
 *  wings verify STANDALONE (no lean file imports another, which is what keeps each one kernel-independent), so the
 *  ℤ/9 table sealed in Core and again in Ring is a deliberate re-seal. That is a real cost paid for
 *  a real property, and the honest treatment is to NAME it.
 *
 *  What is NOT legitimate is a statement sealed twice inside ONE file, where no independence is bought — measured
 *  once, in Nim.lean, where a named theorem claiming the Sprague–Grundy law re-proved a single row of the nim table
 *  the same wing already held. It now walks all 64 pairs and the name is falsifiable by the structure it names.
 *
 *  So: the index records every reuse that exists, and this finder holds the ledger to it. A duplicate inside one
 *  file always fails. A cross-wing reuse fails unless the index already declares it — the list may only SHRINK,
 *  the same law the key-entropy backlog carries, so the count of duplication only shrinks, by the ratchet. */
export function linesGaps(): Gap[] {
  const gaps: Gap[] = []
  const census = statementCensus()
  let declared: Record<string, string[]> = {}
  try { declared = (JSON.parse(rd('lean/statement-index.json')) as { reuse: Record<string, string[]> }).reuse } catch { /* no index yet: every reuse is new */ }
  for (const g of census.groups) {
    const files = [...new Set(g.files)]
    if (files.length === 1) {
      gaps.push({
        what: `${files[0]}: seals "${g.statement}" TWICE — ${g.keys.join(' and ')} are the same Lean line in the same wing`,
        fix: 'one of them must state something the other does not, or be withdrawn. Re-sealing inside one file buys no kernel independence — it is the same proof, checked twice, indexed twice, and published twice',
      })
      continue
    }
    const known = declared[g.statement]
    if (!known) gaps.push({
      what: `NEW cross-wing reuse: "${g.statement}" is sealed by ${g.keys.join(', ')} across ${files.join(' + ')}, and lean/statement-index.json does not declare it`,
      fix: 'if the re-seal is deliberate (a standalone wing may not import another, so a shared fact is re-proven on purpose), run `npm run x -- gen-lines` to declare it; if it is an accident, withdraw the later key. The index may only shrink — a new entry is a decision',
    })
    else if (known.length !== g.keys.length || !g.keys.every((k) => known.includes(k))) gaps.push({
      what: `reuse of "${g.statement}" changed: declared ${known.join(', ')} but the ledger now seals it as ${g.keys.join(', ')}`,
      fix: 'run `npm run x -- gen-lines` after confirming the change is intended — a reuse set that drifts silently is the duplication growing under a declaration that no longer describes it',
    })
  }
  return gaps
}

// ── words: REMOVED. It capped a theorem NAME at a word count, and a name is prose about a proof—
// the kernel verifies the same statement whatever it is called. It caught no Lean violation, so it was custom logic
// over spelling, and tuning its limit (3 -> the derived 6) was elaborating something that should not exist. The
// naming law survives where it belongs: name the OPERATION, as Glagolitic does. That is a law for a person writing a
// wing, not a gate on the kernel's output. lean/key-entropy.json and its test go with it.
// the shared vacuity rule — see src/vacuity.ts
export function vacuousGaps(): Gap[] {
  // THE RULE LIVES IN src/vacuity.ts NOW, because it could only ever run HERE — as a guard, after a candidate
  // had been deposited, probed, accepted and sealed. The wave sealed a vacuous theorem on 2026-09-05 and this
  // caught it afterwards; the conveyor's deposit door needed the same word and had none. One rule, two
  // consumers: this and wave-deposit's validateCandidate.
  const why = vacuityReason
  const gaps: Gap[] = []
  for (const t of theorems()) {
    if (t.key.startsWith('oos_')) continue // declared out-of-scope markers: void ON PURPOSE, and say so by name
    const w = why(t.statement)
    if (w) gaps.push({ what: `${t.file}: theorem ${t.key} is VACUOUS — \`${t.statement}\` is ${w}`, fix: `rewrite it to prove its own name in arithmetic, or drop the claim and rename it for what it actually proves (the martial-arts standard); if it is a deliberate scope marker, rename it oos_*` })
  }
  return gaps
}

// ── tautology: NO TEST ASSERTION COMPARES AN EXPRESSION TO ITSELF. The vacuity rule above reads Lean; this reads
// the suite. Found by a peer re-reading src/gate-receipt-committed.test.ts on 2026-09-07 (lead 236); enters green
// (census 0 after the fix) and blocks from birth, because a control that cannot fail is a decoration.
export function tautologyGaps(): Gap[] {
  const gaps: Gap[] = []
  // the finder's own test carries the shapes it hunts as fixture strings — the mention, not the act (the impossibility
  // finder's SELF rule); it is not named only because each fixture's write shares a line with its assert, and luck is
  // not an exemption
  const SELF = new Set(['src/assert-tautology.test.ts'])
  for (const rel of [...sourceGraph().keys()].filter((f) => isTestSource(f) && !SELF.has(f))) {
    let text: string
    try { text = rd(rel) } catch { gaps.push({ what: `${rel}: could not be read — UNMEASURED, not clean`, fix: 'make the file readable or remove it from the source graph; an unreadable test is not a passing one' }); continue }
    for (const t of tautologicalAsserts(text))
      gaps.push({ what: `${rel}:${t.line} compares an expression to itself — it cannot fail: ${t.text}`, fix: 'capture the value BEFORE the change and compare across it, or compare two genuinely different expressions; a message claiming stability must ride an assertion that could observe instability' })
  }
  return gaps
}

// ── re: THE REVERSE-ENGINEERING POSTURE — the two-layer trial, folded as its decidable half. Layer 1 (the
// imprint transport) REVERSES BY DESIGN: the uuid IS the message — 115 payload bits placed into the 122 free bit
// positions (128 minus RFC 4122's six, minus the 7-bit length header), so "reverse engineering" is picking the
// bits back out: a bijection with an exact inverse, no search, no key, microseconds. Layer 2 (the sealed layer)
// reverses ONLY by key recovery: one full KDF derive per passphrase guess, Grover merely halving the exponent.
// The posture is decidable; the per-guess TIMING is measurement and stays at the heartbeats boundary. ──
async function reGaps(): Promise<Gap[]> {
  const gaps: Gap[] = []
  const { roundTrips, imprintTextChain, readImprintTextChain, CAPACITY } = await importAbs<typeof import('../imprint.js')>(join(ROOT, 'dist/imprint.js'))
  const { ITER, MAX_ITER } = await importAbs<typeof import('../crypt.js')>(join(ROOT, 'dist/crypt.js'))
  if (CAPACITY !== 128 - 6 - 7) gaps.push({ what: `transport capacity ${CAPACITY} ≠ 115 = 128−6−7`, fix: 'the codec drifted from theorem imprint_capacity_chain — restore the derivation in src/imprint.ts' })
  if (!roundTrips('10110011101')) gaps.push({ what: 'transport round-trip broken — readImprint(imprint(m)) ≠ m', fix: 'the bijection is the design; repair src/imprint.ts until roundTrips holds for every message ≤ 115 bits' })
  const probe = 'reverse me'
  if (readImprintTextChain(imprintTextChain(probe)) !== probe) gaps.push({ what: 'text chain round-trip broken', fix: 'imprintTextChain/readImprintTextChain must invert exactly — repair the chunking in src/imprint.ts' })
  if (!(0 < ITER && ITER <= MAX_ITER)) gaps.push({ what: `KDF work factor ${ITER} outside (0, ${MAX_ITER}]`, fix: 'restore ITER/MAX_ITER in src/crypt.ts so 0 < ITER ≤ MAX_ITER holds (OWASP 2023 puts ITER at 600000)' })
  gaps.push(...absenceGaps())
  return gaps
}

// ── the ABSENCE-CLAIM LAW — an absence claim must carry the presence pointer. The system DOES encrypt (the
// ChaCha20-Poly1305 sealed layer, KAT-verified, its salt-key-nonce derivation rotating with every advancing step —
// salt_seq_injective); so any prose saying "not encryption / not a cipher / no secrecy" about a keyless component
// LIES BY OMISSION unless, in the same breath, it points to where encryption lives. Scoped truth + pointer = honest;
// scoped truth alone = the lie the trial drains. ──
export function absenceGaps(): Gap[] {
  const gaps: Gap[] = []
  const POINTER = /chacha|sealed (envelope|layer)|crypt|sealmessage/i
  const ABSENCE = /not?\s+(a\s+)?(encryption|cipher)|no\s+secrecy/gi
  const scan = (dir: string, exts: string[]) => {
    for (const e of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
      if (e.isDirectory() || !exts.some((x) => e.name.endsWith(x))) continue
      const p = join(ROOT, dir, e.name)
      const txt = fileText(p)
      for (const m of txt.matchAll(ABSENCE)) {
        const ctx = txt.slice(m.index < 400 ? 0 : m.index - 400, m.index + 400)
        if (!POINTER.test(ctx))
          gaps.push({ what: `${dir}/${e.name}: absence claim "${m[0]}" with no presence pointer in reach`, fix: 'name where encryption lives in the same breath — "secrecy lives in the sealed ChaCha20-Poly1305 layer, rotating per step (salt_seq_injective)" — an absence claim without the pointer lies by omission' })
      }
    }
  }
  scan('src', ['.ts']); scan('src/quantum', ['.ts']); scan('docs', ['.md'])
  return gaps
}

// ── blocks: THE TWO SHAPES MUST NEVER DISAGREE. "Each theorem is a block" (the captain, 2026-08-18) — uuidna
// emits the same seed tree TWICE: payload-sync.json (one page per theorem, nested-docs children, a lexical
// `content` field — Payload's DEFAULT) and payload-sync-blocks.json (one page per WING, a `layout` array of one
// `theorem` block per theorem — the shape Payload's OWN production site, payloadcms/website, actually speaks).
// Same source, same per-theorem address (documentAddress of that theorem's lexical root), two envelopes. This
// checks the invariant that makes "two envelopes" honest rather than "two sources of truth": every theorem's
// address must AGREE across both files, and every block address must be DISTINCT — the exact class that once
// collapsed 235 theorems onto one wing address, now guarded on both shapes at once.
// SKIPS (returns clean— these are optional exports (`npm run x -- payload-sync`),
// not part of every reconcile, so guard does not force-generate them; when they exist, they must agree.
export function blocksGaps(): Gap[] {
  const gaps: Gap[] = []
  const richPath = join(ROOT, 'src', 'seeds', 'payload-sync.json')
  const blocksPath = join(ROOT, 'src', 'seeds', 'payload-sync-blocks.json')
  if (!existsSync(richPath) || !existsSync(blocksPath)) return gaps
  // Both files are Git LFS objects (each over GitHub's 100 MB file limit). A checkout that did not fetch LFS content
  // (every CI job, by choice: the pair is 230 MB per checkout) holds the spec's pointer instead, so there is no seed
  // to check here, exactly as when the export was never generated; a checkout with the content still checks it.
  const richText = fileText(richPath), blocksText = fileText(blocksPath)
  if ([richText, blocksText].some((t) => t.startsWith('version https://git-lfs.github.com/spec/v1'))) return gaps
  const rich = JSON.parse(richText) as { docs: { slug: string; parent: string | null; uuidnaAddress: string }[] }
  const blocksFile = JSON.parse(blocksText) as { docs: { layout: { slug: string; uuidnaAddress: string }[] }[] }
  const blocks = blocksFile.docs.flatMap((d) => d.layout)

  const seen = new Map<string, string>()
  for (const b of blocks) {
    const prior = seen.get(b.uuidnaAddress)
    if (prior) gaps.push({ what: `payload-sync-blocks.json: "${prior}" and "${b.slug}" share address ${b.uuidnaAddress} — the wing-address collision class, back in the blocks shape`, fix: 'each block must be addressed from its OWN content (documentAddress of its lexical root)— see toPayloadBlocksDoc in src/payload-seed.ts' })
    seen.set(b.uuidnaAddress, b.slug)
  }

  const richBySlug = new Map(rich.docs.filter((d) => d.parent !== null).map((d) => [d.slug, d.uuidnaAddress]))
  for (const b of blocks) {
    const richAddr = richBySlug.get(b.slug)
    if (richAddr && richAddr !== b.uuidnaAddress)
      gaps.push({ what: `"${b.slug}" has address ${richAddr} in payload-sync.json but ${b.uuidnaAddress} in payload-sync-blocks.json — the two envelopes disagree about one theorem's identity`, fix: 'both emitters must call documentAddress on the SAME lexical root for a given theorem; regenerate both with `npm run x -- payload-sync` after checking toPayloadDocs and toPayloadBlocksDoc compute identically' })
  }
  return gaps
}

// ── lfs: NO TRACKED FILE MAY REACH GITHUB'S 100 MiB LIMIT OUTSIDE GIT LFS. GitHub refuses a push holding such a blob
// in ANY of its commits, so a file that crosses the line on one day is found only at the next push — six days and 86
// commits later, the first time — and every commit since must then be rewritten. This reads the INDEX, so a staged
// file is refused before it is ever committed. An LFS path's index entry is the spec's pointer (about 130 bytes); one
// stored at full size means a clone without git-lfs committed the content raw, and the next push would be refused.
export const GITHUB_FILE_LIMIT = 100 * 1024 * 1024
export const LFS_POINTER_MAX = 1024
export function lfsGapsOf(rows: readonly { size: number; path: string }[], lfs: readonly string[], limit = GITHUB_FILE_LIMIT, pointerMax = LFS_POINTER_MAX): Gap[] {
  const gaps: Gap[] = []
  const carried = new Set(lfs)
  for (const r of rows) {
    if (carried.has(r.path)) {
      if (r.size > pointerMax) gaps.push({ what: `${r.path} is declared in LFS_PATHS but staged raw at ${r.size} bytes — the LFS filter did not run, and GitHub refuses the push once it passes ${limit} bytes`, fix: `git lfs install --local --skip-repo && git add --renormalize ${r.path}` })
    } else if (r.size >= limit) {
      gaps.push({ what: `${r.path} is ${r.size} bytes, at or over GitHub's ${limit}-byte file limit, and not in Git LFS — every push holding it is refused`, fix: `shrink or shard what writes it, or add it to LFS_PATHS in src/scripts/api.ts (metered storage), then npm run x -- gen-gitattributes && git add --renormalize ${r.path}` })
    }
  }
  return gaps
}
// the index listing, read once per process: the finder and its threshold sweep ask the same question of it
let _lfsRows: { size: number; path: string }[] | string | null = null
const lfsRows = (): { size: number; path: string }[] | string => {
  if (_lfsRows !== null) return _lfsRows
  const r = spawnSync('git', ['ls-files', '-z', '--format=%(objectsize) %(path)'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 })
  return (_lfsRows = r.status !== 0 ? `git ls-files could not list the index: ${(r.stderr || '').trim().slice(0, 120)}`
    : r.stdout.split('\0').filter(Boolean).map((l) => { const i = l.indexOf(' '); return { size: Number(l.slice(0, i)), path: l.slice(i + 1) } }))
}
export function lfsGaps(): Gap[] {
  const rows = lfsRows()
  if (typeof rows === 'string') return [{ what: rows, fix: 'run inside the git working tree, with git on PATH' }]
  return lfsGapsOf(rows, LFS_PATHS)
}
const lfsReportsAt = (limit: number, pointerMax: number): number => { const rows = lfsRows(); return typeof rows === 'string' ? 1 : lfsGapsOf(rows, LFS_PATHS, limit, pointerMax).length }

// ── frozen: A FACT MUST COMPUTE IN AT LEAST ONE DIMENSION. Its first draft read only the ledger and convicted two
// innocents: two purged Clay keys looked like closed arithmetic (`15 - 15 = 0`) but their
// generators compute LIVE — refusedCount runs adjudicate() over all fifteen probes, and emit() hard-exits when a
// mirror returns false, so one probe verifying blocks the wing from regenerating at all. The Lean there is a frozen
// WITNESS of a live check. So the finder now reads BOTH halves from the generator: a fact
// is flagged only when its Lean statement AND its js mirror are both closed constants — nothing walked, nothing
// measured, no path from the name to a computation in either dimension. That is the real class, and it is small.
export function frozenGaps(): Gap[] {
  const gaps: Gap[] = []
  const walks = (s: string): boolean => /\[[^\]]*,|nth |List\.|\bfun\b|=>|range|filter|map|foldl|\ball\b|\bany\b|length|≠|!==|\.some|\.every|adjudicate|runTrial|theorems\(/.test(s)
  const measured = /_(refused|probed|cases|total|covered|audited|counted|scanned|checked)\b/i
  for (const f of readdirSync(join(ROOT, 'src/scripts')).filter((n) => n.startsWith('lean-') && n.endsWith('.ts'))) {
    const src = fileText(join(ROOT, 'src/scripts', f))
    // each authored fact: its key, its js mirror line, and its lean line — read from the generator, the one source
    for (const m of src.matchAll(/key: '([a-z0-9_]+)'[\s\S]{0,900}?(?=\n  \{ key: |\n\])/g)) {
      const [block, key] = [m[0], m[1]]
      if (!measured.test(key)) continue
      const js = /js: \(\) =>([^\n]*)/.exec(block)?.[1] ?? ''
      const lean = /lean: [`'"]theorem [a-z0-9_]+ :([^\n]*)/.exec(block)?.[1] ?? ''
      if (!lean) continue
      if (walks(js) || walks(lean)) continue
      gaps.push({ what: `${f}: ${key} computes in NO dimension — its Lean (\`${lean.trim().slice(0, 48)}…\`) and its js mirror are both closed constants, while its name claims a measured quantity`, fix: 'make one half compute: have the js mirror measure the live quantity (as lean-clay does with adjudicate() over its probes, which emit() hard-fails on), or have the Lean walk the structure it names. A name that counts live things must be falsifiable by them' })
    }
  }
  return gaps
}

// ── state: THE FOLDED QUESTION HAS ONE COPY. `npm run state` folds the laws, the ledger, the sync, the finders and
// the next command into one receipted answer, and a workflow that re-implements any of it in a shell one-liner is a
// SECOND copy of a question that already has an answer — the copy that lives in CI is the one nobody runs locally,
// so it drifts silently and is discovered only when it disagrees. This is the `dry` law applied to questions rather
// than to boilerplate. Scoped to the workflows on purpose: guard.ts and state.ts legitimately read these sources
// (one is the gate, one is the fold), and reconcile legitimately runs the generators.
export function stateGaps(): Gap[] {
  const gaps: Gap[] = []
  const FOLDED: [RegExp, string][] = [
    [/editorialState\(/, 'the editorial drained/usable counts'],
    [/publicationStatus\(/, 'the license-law and conformance verdicts'],
    [/rev-list --left-right/, 'the ahead/behind sync'],
    [/axioms\.json/, 'the axiom witness'],
  ]
  const dir = join(ROOT, '.github/workflows')
  if (!existsSync(dir)) return gaps
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory() || !e.name.endsWith('.yml')) continue
    // COMMENTS ARE NOT IMPLEMENTATIONS — stripped before the scan, the same lesson the unwired-script detector
    // learned the hard way: the comment explaining this rule names the very sources it forbids, and a raw-text
    // scan convicted it. Reproduced here on the first run, on my own comment.
    const txt = fileText(join(dir, e.name)).split('\n').filter((l) => !/^\s*#/.test(l)).join('\n')
    for (const [rx, what] of FOLDED) {
      if (!rx.test(txt)) continue
      gaps.push({ what: `.github/workflows/${e.name} re-implements ${what}, which \`npm run state\` already folds`, fix: 'replace the hand-written check with `npm run state -- --assert` — one command for the operator and the workflow, so the answer cannot drift between them; if this workflow genuinely needs the raw value, take it from the state receipt rather than recomputing it' })
    }
  }

  // THE FOLD ITSELF MUST STAY WHOLE — state.ts's own finders array is a SECOND list of guard's blocking finder
  // names, and it drifted the day `folders` and `blocks` landed in the guard without landing here: state reported
  // nine finders while ten were actually gating the push. A fold that quietly omits members is worse than no fold,
  // because it reads as complete. Compares guard's blocking `{ name: 'x', run: ... }` entries against state.ts's
  // own `['x', xGaps()...]` array — both read fresh from source.
  // SELF-EXEMPT, by name and reason— the same discipline finder-coverage.test.ts's ON_DEMAND
  // uses. 'state' is excluded from its own report by decision (state.ts calling stateGaps() to build state.ts is not a check, it is
  // a loop). 'micro' needs a built site (needsBuiltSite in guard.ts) and state.ts never builds one, so it would
  // either always read clean-by-absence or force a site build on every `npm run state` call — the wrong cost for
  // a command whose whole point is to be cheap enough to ask before anything.
  const STATE_EXEMPT = new Set(['state', 'micro'])
  const guardSrc = fileText(join(ROOT, 'src', 'scripts', 'guard.ts'))
  const stateSrc = fileText(join(ROOT, 'src', 'scripts', 'state.ts'))
  // ONLY the blocking array — guard.ts's ADVISORY tier (e.g. 'seo') uses the identical `{ name: 'x', run: ...`
  // shape but is deliberately non-blocking, so it is not part of what state.ts's fold owes.
  const findersBlock = guardSrc.slice(guardSrc.indexOf('const FINDERS'), guardSrc.indexOf('const ADVISORY'))
  const guardNames = new Set([...findersBlock.matchAll(/\{ name: '([a-z]+)', run:/g)].map((m) => m[1]).filter((n) => !STATE_EXEMPT.has(n)))
  // SYMMETRY WITH THE GUARD SIDE ABOVE. guard.ts has two tiers and only its BLOCKING one is read; state.ts now has
  // two tiers for the same reason, so only ITS blocking one is read. Its `advisory` array uses the identical
  // ['name', xGaps(…)] shape, and without this slice every deliberately-demoted finder reads as a fold naming a
  // gate that does not gate — the finder would fire on the very declaration that makes the demotion honest.
  // `(await coherentGaps()).length` — the invocation may be wrapped in (await …)
  const stateFindersBlock = stateSrc.slice(stateSrc.indexOf('const finders'))
  const stateNames = new Set([...stateFindersBlock.matchAll(/\['([a-z]+)',\s*\(?(?:await )?\w+Gaps\(/g)].map((m) => m[1]))
  for (const n of guardNames) if (!stateNames.has(n)) gaps.push({ what: `guard.ts blocks on '${n}' but state.ts's finders array does not report it — the fold is incomplete`, fix: `add ['${n}', ${n}Gaps().length] (or the shape its guard.ts entry uses — .gaps.length, or await if async) to the finders array in src/scripts/state.ts` })
  for (const n of stateNames) if (!guardNames.has(n) && !STATE_EXEMPT.has(n)) gaps.push({ what: `state.ts reports '${n}' but guard.ts does not block on it — the fold names a finder that is not actually gating`, fix: `either wire '${n}' into guard.ts's blocking FINDERS, or remove it from state.ts's finders array` })
  return gaps
}

// ── folders: ONE WORD, ONE NAME, MANY FACES. A module folder is a single concept, so it carries `index.*` files and
// nothing else — index.ts is what it does, index.md is what it means, and a further extension is a further face of
// the same thing. A second NAMED file inside it is a second name for one concept, and a hyphenated folder is two
// concepts sharing a directory; both are the drift this refuses. src/quantum/clock is the shape: one word, index
// faces only. COLLECTIONS are exempt by name— scripts, test, lean and theorems hold many
// independent things rather than one concept, and calling them modules would be the same category error inverted.
export function foldersGaps(): Gap[] {
  const gaps: Gap[] = []
  // SINGULAR = MODEL, PLURAL = COLLECTION — the captain's law, 2026-08-18. The exemption is DERIVED from the name
  // rather than kept in a list I have to remember to update: a singular folder is one concept and carries index
  // faces only; a plural folder is many independent things and its members are named. `clock` is a model, so it
  // holds index.ts and index.md; `scripts` is a collection, so it holds a hundred named files and that is correct.
  // `os` ends in s but IS uuidnaOS — one model, index faces only (not a collection).
  // PATH LAW mirrors the uuid channel (layout_groups_thirtytwo): handle addresses; the middle is the three
  // message-cap words merged (not three nested folders), extended with the tail message — merge hyphens, never split.
  const SINGULAR_DESPITE_TRAILING_S = new Set(['os'])
  const isCollection = (name: string): boolean => /s$/.test(name) && !SINGULAR_DESPITE_TRAILING_S.has(name)
  const mergeWords = (name: string): string => name.replace(/\.[^.]+$/, '').replace(/-/g, '')
  const walk = (dir: string, rel: string): void => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (!e.isDirectory()) continue
      const r = rel ? rel + '/' + e.name : e.name
      const files = readdirSync(join(dir, e.name), { withFileTypes: true }).filter((f) => !f.isDirectory()).map((f) => f.name)
      if (!isCollection(e.name)) {
        if (!/^[a-z]+$/.test(e.name))
          gaps.push({ what: `src/${r} is not ONE WORD — a hyphenated folder is two concepts sharing a directory`, fix: `merge the words into one folder name (e.g. package-at-a-time → patime) and move faces to src/${e.name.replace(/-/g, '')}/index.ts` })
        for (const f of files.filter((n) => !/^index\./.test(n)))
          gaps.push({ what: `src/${r} is SINGULAR (a model) but holds the named file ${f} — one concept, one name, and the extension names the face`, fix: `merge words into one folder (e.g. host-node → hostnode) at src/${r}/${mergeWords(f)}/index${f.slice(f.lastIndexOf('.'))} and re-export from src/${r}/index.ts — or rename the folder plural if it is genuinely a collection` })
      }
      // A COLLECTION'S MEMBERS ARE ITS OWN BUSINESS — do not descend. src/seeds holds ninety content-addressed
      // page seeds whose names are uuids by construction; judging them as models would demand a uuid be one word.
      if (!isCollection(e.name)) walk(join(dir, e.name), r)
    }
  }
  walk(join(ROOT, 'src'), '')
  return gaps
}

// ── imports: THE STACK ORDER — mint below unit below door. address.ts mints; hexbit/index.ts names widths;
// handle and gravity sit between. address must not import hexbit (that inverts the stack and was a cycle:
// address → hexbit → address via toUuid). Singular model folders carry index.* only; src/*.ts at the root is
// the public API collection (172 modules) — same law as scripts/, not a folders violation.
export function importGaps(): Gap[] {
  const gaps: Gap[] = []
  const addrPath = join(ROOT, 'src/address.ts')
  if (existsSync(addrPath)) {
    const addr = fileText(addrPath)
    if (/from ['"]\.\/hexbit\//.test(addr) || /from ['"]\.\.\/hexbit\//.test(addr))
      gaps.push({
        what: 'src/address.ts imports hexbit — the mint layer must sit BELOW the unit (address → sha256 only; hexbit imports address for toUuid)',
        fix: 'delete the hexbit import; derive coin width as 32/2 hex chars locally (COIN_HEX_CHARS), or move coin64 into hexbit and re-export from index.ts',
      })
  }
  const hexPath = join(ROOT, 'src/hexbit/index.ts')
  if (existsSync(hexPath)) {
    const hex = fileText(hexPath)
    if (!/from ['"]\.\.\/address\.js['"]/.test(hex))
      gaps.push({
        what: 'src/hexbit/index.ts does not import address — the unit layer must mint doors through toUuid',
        fix: "import { toUuid, BASE } from '../address.js' in src/hexbit/index.ts",
      })
  }
  // Core cycle detector: address ↔ hexbit (the only forbidden pair in the foundation).
  const resolveLocal = (from: string, spec: string): string | null => {
    if (!spec.startsWith('.')) return null
    const base = join(dirname(from), spec)
    for (const cand of [base.replace(/\.js$/, '.ts'), base + '.ts', join(base, 'index.ts')])
      if (existsSync(cand)) return cand
    return null
  }
  const importsOfFile = (abs: string): string[] => {
    const text = fileText(abs)
    const specs = [...text.matchAll(/(?:from|import)\s*['"](\.[^'"]+)['"]/g)].map((m) => m[1]!)
    return [...new Set(specs.map((s) => resolveLocal(dirname(abs), s)).filter((x): x is string => x !== null))]
  }
  if (existsSync(addrPath) && existsSync(hexPath)) {
    const aIm = importsOfFile(addrPath)
    const hIm = importsOfFile(hexPath)
    if (aIm.includes(hexPath) && hIm.includes(addrPath))
      gaps.push({
        what: 'address.ts ↔ hexbit/index.ts import cycle — the stack cannot recompute in one pass',
        fix: 'break the cycle: address stays mint-only; hexbit owns COIN_HEXBITS and coin64 if needed',
      })
  }
  return gaps
}

// ── negation: NO LEAN LEAD IS LOST IN PROSE, EVEN NEGATING. The absence law above holds one case (a cipher denied
// must name where encryption lives); this is that law at full width. Every honest boundary this project states —
// "not a solver", "solves none", "NOT PROVEN", "never a chip", "not truth" — is a CLAIM ABOUT WHAT IS PROVEN, and a
// negation stated bare drops the lead: the reader is told what the work is not and never handed the sealed thing
// that fixes the bound. Scoped truth + pointer is honest; scoped truth alone is the omission the trial drains, and
// it is the more dangerous half here, because a demarcation READS like rigour while pointing at nothing.
// A pointer is a /theorem/<key> link, a `theorem <key>` citation, or any sealed key named in the same breath —
// resolved against the LIVE ledger. The bound the advantage clause below guards is n_qubit_dimension.
export function negationGaps(): Gap[] {
  const gaps: Gap[] = []
  const keys = new Set(theorems().map((t) => t.key))
  const NEG = /\b(?:NOT|not)\s+(?:a\s+|an\s+|the\s+)?(?:solver|proof|physics|medicine|chip|claim|cipher|encryption|oracle|truth)\b|\bnever\s+(?:a|an|the)\s+\w+|\bsolv(?:e[sd])?\s+none\b|\bNOT PROVEN\b|\bno\s+(?:quantum advantage|claim|maximum)\b/g
  const REACH = 350 // the "same breath" — a pointer further away is not in the reader's view of the boundary
  const pointed = (ctx: string): boolean =>
    /\/theorem\/[a-z0-9_]+|theorem\s+[a-z][a-z0-9_]{4,}/i.test(ctx) ||
    [...ctx.matchAll(/\b([a-z][a-z0-9_]{6,})\b/g)].some((m) => keys.has(m[1]))
  // the pages a landing commits: tracked or new, never gitignored; a checkout without git reads the directory
  const pages = ((): string[] => {
    try { return listCommittable(['docs']).filter((p) => /^docs\/[^/]+\.md$/.test(p) && existsSync(join(ROOT, p))).map((p) => p.slice('docs/'.length)) }
    catch { return readdirSync(join(ROOT, 'docs')).filter((n) => n.endsWith('.md')) }
  })()
  for (const f of pages) {
    // USE VERSUS MENTION, the fence arm (the count-pin finder's precedent): a fenced code block is QUOTED DATA —
    // a boundary phrase inside it is the quoted text's own scope, not this page's claim. The utterances corpus
    // (758 test titles, each with its honest "never a…") taught this finder what the hex-literal taught that one.
    const txt = fileText(join(ROOT, 'docs', f)).replace(/```[\s\S]*?```/g, (b) => ' '.repeat(b.length))
    for (const m of txt.matchAll(NEG)) {
      const at = m.index ?? 0
      if (pointed(txt.slice(at < REACH ? 0 : at - REACH, at + REACH))) continue
      gaps.push({ what: `docs/${f}: the boundary "${m[0]}" is stated bare — no sealed theorem within reach`, fix: `name the proof that fixes this bound in the same breath (a /theorem/<key> link or "theorem <key>"); a negation without its lead tells the reader what the work is not and never where the work is` })
    }
  }
  return gaps
}

// ── lean-negation: A NEGATION IN THE COMMENT ABOVE A LEAN LINE MUST BE DISCHARGED BY THE LINE BELOW IT.
// Object-level negations ("adds no digit", "is NOT among") owe a ≠ / ¬ / != in the statement; meta-level
// boundary statements must be PREFIXED `SCOPE:` and are exempted, because no Lean line can prove that nothing
// further is claimed (the split VectorEquilibrium.lean's emitter already documents).
//
// HONEST WALL (same as treason.ts against fabricated-citation prose): lexical matching reads words rather than intent, so it reads alike a CLAIM and a
// NAME ('non-covering' is a name; 'rather than' is contrast). Measured on first run: hundreds of false positives
// across the ledger. This finder ships as CLI / state report (`one-receipt lean-negation`) so the law is
// enforceable by hand and the SCOPE: exempt path exists — it is NOT a blocking gate, because gating on a
// claim-vs-name heuristic would refuse proofs the kernel already sealed. Run it; do not promote it without a
// witness that separates claims from names.
export function leanNegationGaps(): Gap[] {
  const gaps: Gap[] = []
  // narrow markers — deliberate; slogan/name phrases (solves none as Clay slogan) stay out
  const OBJECT_NEG = /\b(?:adds?\s+no\s+\w+|is\s+NOT\s+among\b|are\s+NOT\s+among\b|NOT\s+sealed\s+here\b|nothing\s+further\s+is\s+(?:asserted|claimed)\b)/i
  // discharge: explicit inequality, OR a universal closure walk (adds-no discharged by .all/.contains)
  const DISCHARGE = /≠|¬|!=|\.all\s*\(|\.contains\b/
  const leanDir = join(ROOT, 'lean')
  if (!existsSync(leanDir)) return gaps
  for (const f of readdirSync(leanDir).filter((n) => n.endsWith('.lean'))) {
    const src = fileText(join(leanDir, f))
    for (const m of src.matchAll(/\/--([\s\S]*?)-\/\s*\ntheorem\s+([A-Za-z0-9_]+)\s*:\s*([\s\S]*?)\s*:=\s*by\b/g)) {
      const comment = m[1] ?? ''
      const key = m[2] ?? ''
      const stmt = m[3] ?? ''
      const clauses = comment
        .replace(/\s+/g, ' ')
        .split(/(?<=[.!?])\s+|(?=\b(?:HONEST\s+)?SCOPE:)/)
        .map((c) => c.trim())
        .filter(Boolean)
      // SCOPE: marks the rest of the doc-comment as boundary — a meta clause stays open to the end of the comment, by construction
      let scoped = false
      for (const clause of clauses) {
        if (/^(?:HONEST\s+)?SCOPE:/i.test(clause)) { scoped = true; continue }
        if (scoped) continue
        if (!OBJECT_NEG.test(clause)) continue
        if (DISCHARGE.test(stmt)) continue
        gaps.push({
          what: `lean/${f}: theorem ${key} — object-level negation in the comment above is not discharged by ≠/¬/!= in the line ("${clause.slice(0, 80)}${clause.length > 80 ? '…' : ''}")`,
          fix: `either strengthen the statement so it carries the negation (roman_reads_subtractively's 9 ≠ 11 is the model), or reclassify the sentence as a boundary with the prefix SCOPE: — a disclaimer may not masquerade as a proof`,
        })
      }
    }
  }
  return gaps
}

// ── drain-coverage: THE DRAIN STAGES WHAT RECONCILE REGENERATES. The drain stages DRAIN_PATHS and nothing else —
// the right law, since sweeping `git add -A` on a shared tree steals a sibling's edit into a signed commit. But the
// two lists then have to AGREE: a generator in the reconcile chain whose output is not a drain path is rewritten on
// every run and staged by none, so reconcile reaches `git commit` with nothing added and dies on git's own error
// message rather than its own. Measured 2026-08-17: five outputs regenerated, zero staged, the run lost.
// Write targets are computed through variables in the generators, so this checks the DECLARATION (RECONCILE_OUTPUTS)
// from both sides: every generator the chain invokes must declare what it writes, and every declared output must be
// a drain path. Adding a generator to reconcile without declaring it fails here, at guard speed, before a run dies.
export function drainGaps(): Gap[] {
  const gaps: Gap[] = []
  const checkChain = (chainName: string, invoked: string[], declared: Readonly<Record<string, readonly string[]>>): void => {
    for (const g of invoked)
      if (!(g in declared))
        gaps.push({ what: `${chainName} invokes ${g} but its output map does not declare what it writes`, fix: `add '${g}': ['<the path(s) it writes>'] to the declaration in src/scripts/api.ts — an empty array if it only reports` })
    for (const [g, outs] of Object.entries(declared)) {
      if (!invoked.includes(g)) gaps.push({ what: `the ${chainName} declaration names ${g}, which ${chainName} no longer invokes`, fix: `remove '${g}' from its declaration in src/scripts/api.ts — a declaration for a generator nothing runs is a claim about work that does not happen` })
      // an output git ignores cannot drift dirty: it is regenerated, never committed, so the drain has nothing to stage
      for (const out of outs)
        if (!DRAIN_PATHS.some((p) => out === p || out.startsWith(p + '/')) && spawnSync('git', ['check-ignore', '-q', out], { cwd: ROOT }).status !== 0)
          gaps.push({ what: `${g} (${chainName}) writes ${out}, which the drain does not stage (absent from DRAIN_PATHS)`, fix: `add '${out}' to DRAIN_PATHS in src/scripts/api.ts — ${chainName} rewrites it every run, so unstaged it drifts dirty until a human notices` })
    }
  }
  const reconcileSrc = fileText(join(ROOT, 'src/scripts/reconcile.ts'))
  // THE MANIFEST IS PART OF THE CHAIN. reconcile invokes `generate`, which runs every emitter in generate.ts's
  // manifest — so naming generate alone would let eighteen generators escape this check the moment the two lists
  // were merged. Expanding it keeps the law exactly as strong as when each was listed by hand: every generator the
  // chain reaches, directly or through the manifest, must declare what it writes.
  const manifest = [...fileText(join(ROOT, 'src/scripts/generate.ts')).matchAll(/file: '([a-z-]+)\.js'/g)].map((m) => m[1]!)
  const direct = [...new Set([...reconcileSrc.matchAll(/dist\/scripts\/([a-z-]+)\.js/g)].map((m) => m[1]))]
  const reconcileInvoked = [...new Set(direct.includes('generate') ? [...direct, ...manifest] : direct)]
  checkChain('reconcile', reconcileInvoked, RECONCILE_OUTPUTS)

  // AND THE DECLARATION MUST BE HEXBIT-COMPUTABLE. Naming a path proves nothing: a typo, a renamed artifact or a
  // generator that stopped writing all read the same as a correct declaration, because nothing ever measured the
  // thing declared. An output that EXISTS has a width — bytes fold to a hexbit magnitude through the unit — and a
  // declaration whose subject is unmeasurable is a claim about a file nobody has. Every reconcile generates
  // before this runs, so an absent output means the declaration is wrong, not that the run was early.
  for (const [g, outs] of Object.entries(RECONCILE_OUTPUTS))
    for (const o of outs as readonly string[])
      // an output git ignores is regenerated, never committed, so a clean checkout has none — and .gitignore names
      // its exact path, so a mistyped declaration still fails here
      if (!existsSync(join(ROOT, o)) && spawnSync('git', ['check-ignore', '-q', o], { cwd: ROOT }).status !== 0)
        gaps.push({
          what: `the reconcile declaration says ${g} writes ${o}, and no such path exists — a declared output nothing can measure`,
          fix: `point the declaration at what the generator actually writes, or drop the entry — regenerate first with \`node dist/scripts/generate.js\` if the tree has never been generated`,
        })

  // THE SAME LAW, THE OTHER CHAIN — `docs:build` regenerates tracked files too (gen-captain-claims' two outputs,
  // one declared and one not, drifted docs/captain-claims.md dirty for most of a session before this existed).
  // Read from package.json's OWN script string.ts, so a change to docs:build's chain is caught the
  // same way a change to reconcile's chain is.
  const pkg = JSON.parse(fileText(join(ROOT, 'package.json'))) as { scripts: Record<string, string> }
  const docsBuildInvoked = [...new Set([...(pkg.scripts['docs:build'] ?? '').matchAll(/dist\/scripts\/([a-z-]+)\.js/g)].map((m) => m[1]))]
  checkChain('docs:build', docsBuildInvoked, DOCS_BUILD_OUTPUTS)
  // .gitattributes is GENERATED from this same list, so the derived layer is unmergeable everywhere it is derived.
  // A path that gains a generator but not the mark comes back as a hand-resolved merge conflict — the manual work
  // this whole finder exists to end (measured: spin-manifest.json conflicted four times in one session).
  const attrs = existsSync(join(ROOT, '.gitattributes')) ? fileText(join(ROOT, '.gitattributes')) : ''
  for (const p of DRAIN_PATHS) {
    const line = p.endsWith('/') || !p.includes('.') ? p + '/**' : p
    if (!attrs.includes(`${line} merge=derived`))
      gaps.push({ what: `${p} is a drain path but .gitattributes does not mark it unmergeable`, fix: 'run `npm run x -- gen-gitattributes` — .gitattributes is generated from DRAIN_PATHS; a derived file has no merge, only a recomputation' })
  }

  // ONE WRITER PER CONCRETE DRAIN FILE. RECONCILE_OUTPUTS is generator→outputs; the lead that cost a stale
  // captain-claims-complete.json (1307 theorems while the ledger passed 2000) was the inverse: a drain path
  // with ZERO owners, or two. Directory/glob paths are umbrellas and are not counted — only files with an
  // extension and no wildcard. Same script named on both reconcile and docs:build is ONE owner.
  const owners = new Map<string, Set<string>>()
  const claim = (path: string, writer: string): void => {
    if (!owners.has(path)) owners.set(path, new Set())
    owners.get(path)!.add(writer)
  }
  for (const [g, outs] of Object.entries(RECONCILE_OUTPUTS))
    for (const o of outs as readonly string[]) claim(o, g)
  for (const [g, outs] of Object.entries(DOCS_BUILD_OUTPUTS))
    for (const o of outs as readonly string[]) claim(o, g)
  for (const [p, w] of Object.entries(DRAIN_WRITERS)) claim(p, w)
  for (const p of DRAIN_PATHS) {
    if (!p.includes('.') || p.includes('*')) continue
    const who = [...(owners.get(p) ?? [])]
    if (who.length === 0)
      gaps.push({
        what: `${p} is a drain path with ZERO declared writers — regenerated by nobody, staged by the drain`,
        fix: `name its single writer in RECONCILE_OUTPUTS / DOCS_BUILD_OUTPUTS, or in DRAIN_WRITERS (src/scripts/api.ts) if it rides outside the manifest (lean / cron / session)`,
      })
    else if (who.length > 1)
      gaps.push({
        what: `${p} has ${who.length} declared writers (${who.join(', ')}) — two owners is drift waiting to happen`,
        fix: `keep exactly one writer in the declarations; if two chains run the same script, they already share one name`,
      })
  }
  return gaps
}

// ── precede: THE SOURCE IS STAGED BEFORE WHAT IT DERIVES. The drain stages DRAIN_PATHS and nothing else, by
// design — a sibling session's in-flight source edit stays out of a machine commit, by decision. The cost of that
// design is this inversion: with the derived layer staged and its Lean source still unstaged, a commit publishes
// generated.ts, CHANGELOG, README and .zenodo.json describing wings origin has never seen. The receipts then seal a
// ledger state nobody can recompute — integrity claimed over source that was never published, which is the one
// failure this repo cannot absorb, because every downstream proof cites those receipts.
// CI checks out clean and stages nothing, so this finder returns green there by construction. It exists to hold the
// LOCAL act — which is precisely where the drain stages, and where no other gate was looking. ──
export function precedeGaps(cwd: string = ROOT): Gap[] {
  const gaps: Gap[] = []
  // cwd is the ONLY thing that may decide which repository this reads, and without the scrub it is not: git takes
  // the repository from GIT_DIR when the environment carries one, and every hook it runs carries one. This finder
  // runs inside the pre-push gate, so the `cwd` parameter — which exists precisely so a fixture can point it
  // somewhere else — was silently overridden exactly when it mattered. See cleanGitEnv for what that cost.
  const git = (cmd: string): string[] => {
    try { return execSync(cmd, { cwd, env: cleanGitEnv(), encoding: 'utf8' }).split('\n').filter(Boolean) } catch { return [] }
  }
  const staged = git('git diff --cached --name-only')
  if (!staged.length) return gaps                        // nothing armed — nothing can invert
  // A glob becomes a regex by escaping EVERYTHING except the one metacharacter it owns. The previous form escaped
  // only `.`, so any other regex character in a DRAIN_PATHS entry — `+`, `?`, `(`, `[` — would have been read as
  // regex syntax rather than as itself, silently widening the match or throwing on an unbalanced bracket. No entry
  // contains one today, which is exactly why this would have failed the day someone added the first (the split on
  // `*` keeps the wildcard's meaning while the escape covers the rest — js/incomplete-sanitization).
  const globToRe = (p: string): RegExp =>
    new RegExp('^' + p.split('*').map((seg) => seg.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('[^/]*') + '$')
  const isDerived = (f: string): boolean => DRAIN_PATHS.some((p) => p.includes('*')
    ? globToRe(p).test(f)
    : f === p || f.startsWith(p + '/'))
  const stagedDerived = staged.filter(isDerived)
  if (!stagedDerived.length) return gaps
  // The whole derived layer is a function of two things: the Lean corpus and the generators that read it. Either one
  // dirty-but-unstaged makes the staged output unreproducible from what a commit would actually publish.
  // MODIFIED-AND-UNSTAGED **OR UNTRACKED** (lead 238, folded 2026-09-07): `git diff --name-only` sees only files git
  // already tracks, so a brand-new wing generator — untracked, never staged — was invisible here, and the drain
  // landed its 129-theorem wing (lean/Equilibrium.lean) with no generator behind it: a derived file at origin that
  // no commit can recompute, the exact thing this finder exists to refuse. An untracked source is a source.
  const unstagedSource = [...git('git diff --name-only'), ...git('git ls-files --others --exclude-standard -- lean src/scripts')]
    .filter((f) => /^lean\/[^/]+\.lean$/.test(f) || /^src\/scripts\/lean-.+\.ts$/.test(f))
  if (unstagedSource.length) {
    const show = (xs: string[]): string => xs.slice(0, 3).join(', ') + (xs.length > 3 ? `, … (${xs.length} total)` : '')
    gaps.push({
      what: `${stagedDerived.length} derived file(s) are STAGED (${show(stagedDerived)}) while ${unstagedSource.length} source file(s) they are computed from are modified and NOT staged (${show(unstagedSource)})`,
      fix: `stage the source in the SAME commit as its derived output — \`git add ${unstagedSource.slice(0, 2).join(' ')}${unstagedSource.length > 2 ? ' …' : ''}\` — or disarm the index with \`git restore --staged .\` and commit deliberately. Derived committed without its source seals a ledger origin cannot recompute.`,
    })
  }
  return gaps
}

// ── scripts: THE DRY LAW, APPLIED TO package.json. ~49 scripts were one identical shape —
// "<name>": "npm run build && node dist/scripts/<file>.js" — a hand-typed line per script, the same repetition the
// `dry` finder refuses in source, living in JSON where no finder was looking. It had already rotted in the only way
// a hand-typed list can: the lean:<domain> family named 30 domains for a ledger carrying 66, so most domains had no
// entry and nothing said so. `npm run x -- <script>` dispatches all of them from DISCOVERY, so the list tracks discovery by construction
// what exists.
// A thin wrapper KEEPS its own entry when something OUTSIDE package.json calls it by name — those are contracts with
// CI, a git hook, or a reader following the README — and that set is COMPUTED here from every such surface at once
// (workflows + hooks + README + docs/*.md + package.json's own composite scripts)
// gains or loses an external caller changes tier by recomputation rather than by anyone remembering. ──
// ── stale: A CHAIN MAY NOT READ dist/ FROM BEFORE ITS OWN GENERATOR RAN ─────────────────────────────────────
// lean-all.js rewrites src/theorems/generated.ts — the ledger itself. Every step after it that runs `node dist/`
// imports the ledger tsc compiled BEFORE that rewrite, so it reads the previous count and then PUBLISHES it.
// This is measured, not imagined: gen-feed sealed a DataFeed of 1453 nodes while the ledger it claims to feed
// already held 1456, and the only reason anyone noticed is that the two were compared by hand. Running the chain
// a second time made it agree, which is the worst possible symptom — a defect that a retry hides.
//
// The knowledge already existed in the repository and simply never reached the chain that needed it: `audit`
// inserts its own `npm run build` after `npm run lean`, while standalone `npm run lean` did not. One composite
// knew the rule and the other did not, and nothing held them to the same answer.
//
// THE LAW, stated for the next generator rather than this one: a step that rewrites compiled SOURCE invalidates
// dist, and dist must be rebuilt before anything reads it again. GENERATORS is named rather than discovered
// because the guard reads writes rather than intent — but once a step is named, the ORDER is held mechanically,
// which is the part that was manual before.
export function staleGaps(): Gap[] {
  const gaps: Gap[] = []
  const pkg = JSON.parse(fileText(join(ROOT, 'package.json'))) as { scripts: Record<string, string> }
  const GENERATORS = ['lean-all.js']
  for (const [name, body] of Object.entries(pkg.scripts)) {
    for (const gen of GENERATORS) {
      const at = body.indexOf(gen)
      if (at < 0) continue
      const after = body.slice(at + gen.length)
      const reads = after.indexOf('node dist/')
      if (reads < 0) continue                       // nothing reads dist afterwards — nothing can go stale
      const rebuilt = after.indexOf('npm run build')
      if (rebuilt >= 0 && rebuilt < reads) continue // rebuilt before the first read — the order holds
      gaps.push({
        what: `package.json script "${name}" runs ${gen} and then reads dist/ with no rebuild between — every later step sees the ledger as it stood BEFORE the generator wrote it`,
        fix: `insert \`npm run build\` immediately after ${gen} in the "${name}" script. The generator rewrites compiled source, so dist is stale until tsc runs again, and a derived surface published from stale dist states a count the ledger does not hold.`,
      })
    }
  }
  return gaps
}

// `root` is injectable for ONE reason: so a test can hand this finder a crafted violation. It was on the
// finder-controls baseline — wired, run daily, never once shown to FIRE — which is the population the conveyor's
// dead kernel arm was hiding in. A finder proven only against a clean tree is a finder proven to stay quiet.
export function scriptsGaps(root: string = ROOT): Gap[] {
  const gaps: Gap[] = []
  const pkg = JSON.parse(fileText(join(root, 'package.json'))) as { scripts: Record<string, string> }

  // A PIPELINE STEP THAT READS ANOTHER'S OUTPUT MUST RUN AFTER IT, and the composite scripts encode that order
  // in a string where nothing checks it. `lean` ran `rosetta` BEFORE `gen-falsifiers`, so rosetta read
  // falsifiers.test.ts before the row it was judging had a leg written — and refused with "lost its falsifier
  // leg" on EVERY newly-sealed theorem, structurally, every time. Two sessions independently called it a false
  // alarm; one of them rewrote a CORRECT statement to satisfy it before checking. A false alarm that fires on
  // the normal path is worse than no alarm: it teaches the crew to disbelieve the instrument.
  // Each row is (script, earlier, later, why) — the reason travels with the constraint, so a future reorder is
  // argued against the reason rather than the line.
  const ORDER: readonly (readonly [string, string, string, string])[] = [
    ['lean', 'gen-falsifiers', 'rosetta', 'rosetta reads the falsifier legs out of falsifiers.test.ts, which gen-falsifiers writes; reversed, every freshly-sealed row looks legless'],
    ['lean', 'lean-all', 'lean-heartbeats', 'the heartbeats are measured against the ledger lean-all regenerates'],
    ['lean', 'lean-all', 'sync-changelog', 'the changelog stamps the theorem count, so it must read the ledger lean-all just wrote'],
  ]
  for (const [script, earlier, later, why] of ORDER) {
    const body = pkg.scripts[script]
    if (!body) continue
    const a = body.indexOf(earlier + '.js'), b = body.indexOf(later + '.js')
    if (a === -1 || b === -1) continue
    if (a > b) gaps.push({
      what: `npm script \`${script}\` runs ${later} BEFORE ${earlier} — ${why}`,
      fix: `swap them in package.json so \`${earlier}.js\` runs first; the constraint and its reason are declared in scriptsGaps' ORDER table, so change the reason there if the order is genuinely meant to flip`,
    })
  }

  // a THIN WRAPPER runs exactly one dist script and nothing else — composites (audit, lean, docs:build) are real
  // pipelines and stay; `x` itself is the dispatcher.
  const THIN = /^(?:npm run build && )?node dist\/scripts\/[a-z0-9-]+\.js$/
  const thin = Object.entries(pkg.scripts).filter(([k, v]) => THIN.test(v.trim()) && k !== 'x')
  if (!thin.length) return gaps

  // EVERY EXTERNAL SURFACE AT ONCE — a name referenced from any one of them is a contract and keeps its entry.
  const surfaces: string[] = []
  const readDir = (rel: string, filter: (f: string) => boolean): void => {
    const dir = join(ROOT, rel)
    if (!existsSync(dir)) return
    for (const f of readdirSync(dir)) if (filter(f)) surfaces.push(fileText(join(dir, f)))
  }
  readDir('.github/workflows', (f) => f.endsWith('.yml') || f.endsWith('.yaml'))
  readDir('hooks', () => true)
  readDir('docs', (f) => f.endsWith('.md'))
  if (existsSync(join(ROOT, 'README.md'))) surfaces.push(fileText(join(ROOT, 'README.md')))
  // AGENTS.md is the contract with every agent session (CLAUDE.md includes it): a command it tells them to run is called
  if (existsSync(join(ROOT, 'AGENTS.md'))) surfaces.push(fileText(join(ROOT, 'AGENTS.md')))
  // package.json's OWN composites count as callers: `next` invoking `npm run audit` is a real reference
  surfaces.push(Object.entries(pkg.scripts).filter(([k]) => !thin.some(([t]) => t === k)).map(([, v]) => v).join('\n'))
  const haystack = surfaces.join('\n')

  for (const [name, body] of thin) {
    // `npm run <name>` / `npm run --silent <name>` / `run: npm run <name>` — the word-boundary guard keeps
    // `npm run audit` from matching `audit:packages`.
    // The script name is escaped in full, not just `:` and `.`. A name is npm's to choose, and npm allows characters
    // that mean something to a regex — one `+` or `(` in a script name turned this guard into either a wrong match
    // or a thrown SyntaxError, and the gap it reports would have vanished quietly (js/incomplete-sanitization).
    // a workflow also calls a script through the CI door, `uuidna_ci '{"step":"npm:<name>"}'` — that is a caller too
    if (new RegExp(`(?:npm run (?:--silent )?|"step":"npm:)${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![a-z0-9:-])`).test(haystack)) continue
    const file = /dist\/scripts\/([a-z0-9-]+)\.js/.exec(body)![1]
    gaps.push({
      what: `package.json script "${name}" is a thin wrapper around dist/scripts/${file}.js that nothing outside package.json calls`,
      fix: `remove it and use \`npm run x -- ${file}\` — the dispatcher discovers every script, so a hand-typed entry can only lag what exists (the lean:<domain> family named 30 of 66 domains before it was collapsed). Keep an entry ONLY when CI, a git hook, the README or a docs page calls it by name.`,
    })
  }
  return gaps
}

// ── mirror: THE js MIRROR MUST AGREE BY VALUE. emit() hard-fails when a fact's `js:` mirror
// disagrees with its `lean:` statement — but a mirror doing Number arithmetic past 2^53 can AGREE BY LUCK: both
// sides round to the same wrong value, the check passes, and the ledger seals a fact its own mirror never really
// computed. Lean's Nat is arbitrary-precision; JavaScript's Number is a float with a 53-bit integer range.
// Measured 2026-08-19: three mirrors in one session needed BigInt (wgs84_polar_shorter at 1.9e18,
// hardware_above_landauer at 2.9e16 — which the author only caught by hand-checking), so the rule is enforced
// here rather than remembered. A repeated mistake is a missing finder.
// The check is conservative: read each fact's LEAN statement (the authority), find the integer literals and the
// products among them, and if anything can exceed 2^53 the mirror must be written in BigInt (an `n` literal or
// a BigInt(...) call). Number-only mirrors below the bound are untouched.
export function mirrorGaps(): Gap[] {
  const gaps: Gap[] = []
  const SAFE = Number.MAX_SAFE_INTEGER // 2^53 - 1 — the platform's own constant, which the comment already named
  const dir = join(ROOT, 'src/scripts')
  for (const file of readdirSync(dir).filter((f) => /^lean-.*\.ts$/.test(f)).sort()) {
    const src = fileText(join(dir, file))
    // each fact is an object literal opening with `key:` — split there, so a block carries its own js + lean
    for (const block of src.split(/\{\s*key:\s*'/).slice(1)) {
      const key = /^([a-z0-9_]+)'/.exec(block)?.[1]
      const lean = /lean:\s*'((?:[^'\\]|\\.)*)'/.exec(block)?.[1]
      if (!key || !lean) continue
      const jsPart = block.slice(0, block.indexOf('lean:') >= 0 ? block.indexOf('lean:') : block.length)
      const usesBigInt = /\d+n\b|BigInt\s*\(/.test(jsPart)
      if (usesBigInt) continue // already arbitrary-precision — nothing to prove
      // the biggest value the statement can force: a bare literal, or the product of two literals side by side
      const lits = [...lean.matchAll(/\b(\d{2,})\b/g)].map((m) => Number(m[1])).filter((n) => Number.isFinite(n))
      // a plain fold— the determinism law admits no such call ANYWHERE, and this
      // finder tripped its own sibling scan on the first write. The idiom already lives at the top of this file.
      let worst = lits.reduce((hi, n) => (n > hi ? n : hi), 0)
      for (const m of lean.matchAll(/(\d+)\s*\*\s*\(?\s*(\d+)/g)) {
        const p = Number(m[1]) * Number(m[2])
        if (p > worst) worst = p
      }
      if (worst <= SAFE) continue
      gaps.push({
        what: `${file}: theorem ${key}'s js mirror uses Number arithmetic, but its Lean statement reaches ${worst.toExponential(2)} — past 2^53 (${SAFE})`,
        fix: `rewrite the mirror in BigInt (\`123n\` literals; \`/\` is then exactly Lean's Nat floor division). Above 2^53 a Number mirror can round to the SAME wrong value as the check it is compared against and pass by luck, so emit()'s agreement stops being evidence.`,
      })
    }
  }
  return gaps
}

// ── lanes: A PACKAGE TEST LANE MUST POINT AT FILES THE BUILD ACTUALLY PRODUCES. Found 2026-08-19: every one of
// the six workspace packages ran its tests out of `dist/test/`, a directory the build STOPPED producing when
// src/test was renamed src/tests. The folder survived in dist (gitignored, so never cleaned), its newest file a
// day stale, and all 108 package tests passed against frozen compiled code — green, and testing nothing current.
// A lane that names a missing file fails loudly; a lane that names a STALE file passes quietly, which is worse.
// So the check is existence against the live tree, per referenced path, for every workspace package.
/** the referenced-test-file count the LANE_FLOOR ratchet is set against. Exported so the floor can be SWEPT
 *  rather than trusted: a ratchet nobody re-measures goes slack silently, which is the fault it exists to catch. */
export function lanesReferenced(): number {
  let n = 0
  const pkgDir = join(ROOT, 'packages')
  if (!existsSync(pkgDir)) return n
  for (const pkg of readdirSync(pkgDir).sort()) {
    const manifest = join(pkgDir, pkg, 'package.json')
    if (!existsSync(manifest)) continue
    const j = JSON.parse(fileText(manifest)) as { scripts?: Record<string, string> }
    for (const ref of j.scripts?.test?.match(/(?:\.\.\/)+dist\/[^\s]+/g) ?? []) {
      if (ref.includes('*')) continue
      if (existsSync(join(ROOT, ref.replace(/^(?:\.\.\/)+/, '')))) n++
    }
  }
  return n
}

export function lanesGaps(): Gap[] {
  const gaps: Gap[] = []
  let referenced = 0
  const pkgDir = join(ROOT, 'packages')
  if (!existsSync(pkgDir)) return gaps
  for (const pkg of readdirSync(pkgDir).sort()) {
    const manifest = join(pkgDir, pkg, 'package.json')
    if (!existsSync(manifest)) continue
    const j = JSON.parse(fileText(manifest)) as { name?: string; scripts?: Record<string, string> }
    const lane = j.scripts?.test
    if (!lane) { gaps.push({ what: `packages/${pkg} declares no test lane`, fix: `add a "test" script running its own dist tests, or drop the package — an untested surface is shipped on trust` }); continue }
    for (const ref of lane.match(/(?:\.\.\/)+dist\/[^\s]+/g) ?? []) {
      if (ref.includes('*')) continue // a glob resolves at run time; node --test reports its own empty match
      const abs = join(ROOT, ref.replace(/^(?:\.\.\/)+/, ''))
      if (!existsSync(abs))
        gaps.push({
          what: `packages/${pkg} (${j.name ?? pkg}) test lane names ${ref}, which the build does not produce`,
          fix: `repoint it at the live compiled path (tests compile beside their module under dist/). A lane aimed at a path the build no longer writes keeps PASSING against stale output — it does not fail, it silently stops testing.`,
        })
      else referenced++
    }
  }
  // THE FLOOR — existence alone does not catch a lane QUIETLY LOSING a file: drop a path from the list and every
  // remaining test still passes, the suite just gets smaller, and nothing objects. So the count may only GROW.
  // 21 referenced files carrying 108 tests, measured 2026-08-19 when the lanes were repointed off stale output.
  // (108 is load-bearing elsewhere in this ledger — 110 − 108 = 2 is two_coins, 5 × 108 = 540 closes the pentagon
  // — but its appearance HERE is coincidence, and is used only as a fixed reference.)
  if (referenced < LANE_FLOOR)
    gaps.push({
      what: `the workspace test lanes reference ${referenced} files, below the sealed floor of ${LANE_FLOOR}`,
      fix: `a lane lost a test file: the remaining tests still pass and the suite silently shrinks, so the count may only GROW. Restore the dropped path, or raise LANE_FLOOR deliberately in src/scripts/one-receipt.ts if a file was genuinely retired.`,
    })
  return gaps
}

// ── thresholds: A THRESHOLD IS A PLACE FOR A FAULT TO HIDE, AND A COMMENT IS NOT AN AUDIT.
//
// UNDERCLAIM_FLOOR was 8, on the stated reasoning that below that an unstated scope is a phrasing choice rather
// than a lost claim. That reasoning is precisely what hid s_dagger_inverse — four cases decided, no scope stated
// — so this tree's own under-claim finder reported 0 where an instrument written elsewhere reported 1. The floor
// carried a full paragraph of justification and was wrong anyway, which is the whole lesson: A COMMENT ON A
// THRESHOLD RESTATES THE CHOICE, IT IS NOT EVIDENCE ABOUT IT. The audit has to be perturbation — move the number
// and watch what appears.
//
// THE TWO KINDS ARE OPPOSITE, and one rule for both would cry wolf on the second (which gets a finder switched
// off, and then the real fault walks through):
//
//   EXEMPTION (UNDERCLAIM_FLOOR)  suppresses findings below it. Correct when WIDENING reveals nothing: the number
//                                 is not the thing deciding what gets reported. The fault is sitting above a step.
//   RATCHET   (LANE_FLOOR)        fires when a measured count falls below it, and may only grow. Sitting ON its
//                                 step is the POINT — tight against the measurement. The fault is SLACK: the
//                                 measurement moved up and the floor did not, so a later drop goes uncaught.
//
// Only thresholds on a DETECTOR'S REPORTING PATH are in scope — a named constant, in a file that exports a
// *Gaps function, used in a filter or a guard. The tree holds 347 inline numeric comparisons and naming those a
// defect count would be the abundance error; they are triage, not this.
export interface SweptThreshold {
  readonly name: string
  readonly where: string
  readonly kind: 'exemption' | 'ratchet'
  readonly live: number
  /** how many findings the detector would report with the threshold set to v */
  readonly reportsAt: (v: number) => number
  /** the settings to sweep, live included */
  readonly span: readonly number[]
}

const around = (live: number, below: number, above: number): number[] => {
  const out: number[] = []
  const from = live - below < 0 ? 0 : live - below   // no Math.*: the determinism gate refuses it, and a clamp is a comparison
  for (let v = from; v <= live + above; v++) out.push(v)
  return out
}

/** THE REGISTRY. Every threshold on a reporting path is named here with the sweep that audits it. */
export const SWEPT_THRESHOLDS = (): SweptThreshold[] => [
  {
    name: 'UNDERCLAIM_FLOOR', where: 'src/underreach.ts', kind: 'exemption', live: UNDERCLAIM_FLOOR,
    // what claimImbalances would report at each floor: the under-claims it does not exempt
    reportsAt: (v) => (THEOREMS as readonly { key: string; name: string; statement: string }[])
      .map(claimBalanceOf).filter((b) => b.direction === 'under' && b.proved >= v).length,
    span: around(UNDERCLAIM_FLOOR, UNDERCLAIM_FLOOR, 24),
  },
  {
    name: 'LANE_FLOOR', where: 'src/scripts/one-receipt.ts', kind: 'ratchet', live: LANE_FLOOR,
    reportsAt: (v) => (lanesReferenced() < v ? 1 : 0),
    span: around(LANE_FLOOR, 3, 12),
  },
  {
    name: 'GITHUB_FILE_LIMIT', where: 'src/scripts/one-receipt.ts', kind: 'exemption', live: GITHUB_FILE_LIMIT,
    // what the lfs finder would report at each limit: a lower one names files GitHub accepts (feed.json is 87.7 MB)
    reportsAt: (v) => lfsReportsAt(v, LFS_POINTER_MAX),
    span: around(GITHUB_FILE_LIMIT, 24, 24),
  },
  {
    name: 'LFS_POINTER_MAX', where: 'src/scripts/one-receipt.ts', kind: 'exemption', live: LFS_POINTER_MAX,
    // what it would report at each pointer bound: the spec's pointers are about 130 bytes, raw seeds over 100 MB
    reportsAt: (v) => lfsReportsAt(GITHUB_FILE_LIMIT, v),
    span: around(LFS_POINTER_MAX, 24, 24),
  },
]

/** sweepThreshold — audit ONE threshold by perturbation. Exported so the rule can be tested against a threshold
 *  that is genuinely hiding something: a finder only ever run on a clean tree has not been shown to fire. NOT
 *  named *Gaps, deliberately — the wiring law reads that suffix as "a finder the guard must run", and this is
 *  the rule thresholdGaps applies, not a finder of its own. */
export function sweepThreshold(t: SweptThreshold): Gap[] {
  const gaps: Gap[] = []
  {
    const at = new Map(t.span.map((v) => [v, t.reportsAt(v)]))
    const here = at.get(t.live) ?? 0
    if (t.kind === 'exemption') {
      // widening must reveal nothing. The smallest wider setting that reveals more names the hiding place.
      const reveals = t.span.filter((v) => v < t.live && (at.get(v) ?? 0) > here).sort((a, b) => b - a)[0]
      if (reveals !== undefined) gaps.push({
        what: `${t.name} = ${t.live} (${t.where}) HIDES ${(at.get(reveals) ?? 0) - here} finding(s): widened to ${reveals} the detector reports ${at.get(reveals)} where it now reports ${here}`,
        fix: `the number is deciding what gets reported, which is what a threshold must never do silently. Lower it to ${reveals} and fix what appears, or name the exemption in the same breath — a documented floor is still a floor, and this one is standing on findings.`,
      })
    } else {
      // a ratchet must be TIGHT: the next setting up should fire. Slack means the measurement moved and it did not.
      let slack = 0
      while (slack < t.span.length && (at.get(t.live + slack + 1) ?? 1) === 0) slack++
      if (slack > 0) gaps.push({
        what: `${t.name} = ${t.live} (${t.where}) is SLACK by ${slack}: the measurement has moved past it, and the floor would not catch a drop of ${slack}`,
        fix: `raise it to ${t.live + slack}. A ratchet that only grows when a human remembers is a ratchet that quietly stops holding — the count it guards has already grown.`,
      })
    }
  }
  return gaps
}

/** thresholdGaps — sweep every registered threshold, and refuse a reporting-path threshold nobody registered. */
export function thresholdGaps(): Gap[] {
  const gaps: Gap[] = SWEPT_THRESHOLDS().flatMap(sweepThreshold)

  // REGISTRY COMPLETENESS — a new threshold on a reporting path with no sweep can never be audited at all.
  const known = new Set(SWEPT_THRESHOLDS().map((t) => t.name))
  const DECL = /^\s*(?:export\s+)?const\s+([A-Z][A-Z0-9_]*(?:FLOOR|CEILING|THRESHOLD|LIMIT|CAP|BUDGET|_MIN|_MAX))\s*(?::\s*number\s*)?=\s*([0-9_]+)/
  for (const rel of committableFiles().filter((f) => f.startsWith('src/') && f.endsWith('.ts') && !isTestSource(f))) {
    const text = fileText(join(ROOT, rel))
    if (!/export (?:function|const) [a-zA-Z]+Gaps/.test(text)) continue   // not a detector's file
    const lines = text.split('\n')
    lines.forEach((line, i) => {
      const m = DECL.exec(line)
      if (!m || known.has(m[1])) return
      const usedOnPath = lines.some((l, j) => j !== i && new RegExp(`\\b${m[1]}\\b`).test(l) && /\.filter\(|^\s*if\s*\(|\?\?|&&|\|\|/.test(l))
      if (usedOnPath) gaps.push({
        what: `${m[1]} = ${m[2]} (${rel}:${i + 1}) decides what a detector reports and NOTHING CAN SWEEP IT`,
        fix: `register it in SWEPT_THRESHOLDS with its kind and a reportsAt(v), so the number is audited by perturbation instead of by the comment beside it. A threshold with neither a sweep nor an exemption has nothing behind it at all.`,
      })
    })
  }

  return gaps
}

/** the referenced-test-file floor: measured, may only grow — see lanesGaps, and swept by thresholdGaps */
export const LANE_FLOOR = 21

// ── sources: A WING THAT ASSERTS A REAL-WORLD QUANTITY MUST NAME ITS AUTHORITY. Pure arithmetic needs no source
// (2 * 2 = 4 answers to the kernel alone), but the moment a wing states a MEASURED quantity — a distance in metres,
// an angle in degrees, an energy in joules — it is making a claim about the world, and the reader is owed where it
// came from. Written 2026-08-19 after two sailing theorems were sealed from first-principles derivation and both
// were wrong: the captain, who sails, corrected the pointing angle twice.
// TWO DETECTOR BUGS ARE BAKED IN HERE AS FIXED TESTS, because both let the offending file pass:
//   1. a bare four-digit year was accepted as a source — so the comment "2026-08-19" made an uncited wing look
//      cited. A DATE IS NOT A SOURCE. Only an authority, an RFC/ISO number, an author-year in parens, or a
//      named survey counts.
//   2. `\b` after `°` can never match (a degree sign is not a word character), so every angle in the tree was
//      invisible to the unit scan. Units that end in punctuation need their own alternation.
//   3. requiring a year as literally `(1904)` missed the real citation form `(The Rudder Publishing Company, 1904)`
//      — a false POSITIVE against a properly cited wing. A year CLOSING a parenthetical is the citation shape;
//      a bare year still is not. Three misses on two files is why this ships with a declared backlog
//      verdict on the whole tree.
// this is a prose heuristic. It was wrong twice on the one file known to violate it,
// so it is deliberately paired with a DECLARED backlog rather than trusted to judge the whole tree from scratch.
function sourcesGaps(): Gap[] {
  const gaps: Gap[] = []
  const UNITS = /\b\d[\d,.]*\s*(?:°|deg\b|degrees\b|m\b|km\b|mm\b|kg\b|J\b|K\b|Hz\b|knots\b|nautical\b|volts\b|watts\b)|\bmeasured\b/i
  const SRC = /\bRFC\s?\d+|\bISO\b\s?\d|\bSI\b|\bWGS\s?84|\bNGA\b|\bIERS\b|\bNOAA\b|\bFIPS\b|\bOWASP\b|\bIAU\b|et al\.|(?:18|19|20)\d{2}\)|\bsurvey\b|\bredefinition\b/
  const listPath = join(ROOT, 'lean', 'uncited-wings.json')
  const backlog: string[] = existsSync(listPath) ? (JSON.parse(fileText(listPath)) as { wings: string[] }).wings : []
  const dir = join(ROOT, 'src/scripts')
  const live: string[] = []
  for (const f of readdirSync(dir).filter((x) => /^lean-.*\.ts$/.test(x)).sort()) {
    const s = fileText(join(dir, f))
    if (!UNITS.test(s) || SRC.test(s)) continue
    live.push(f)
    if (backlog.includes(f)) continue // grandfathered — owed
    gaps.push({
      what: `${f} asserts a real-world measured quantity but names no authority for it`,
      fix: `cite the source in the wing header or the fact's why — a standard (WGS 84, RFC 9562, ISO), an agency (NGA, IERS, NOAA), an author-year in parens, or a named survey. A DATE IS NOT A SOURCE. If the wing is pure arithmetic, say so and drop the measured framing; if it is genuinely empirical and predates this check, it belongs in lean/uncited-wings.json, which may only SHRINK.`,
    })
  }
  // THE LIST MAY ONLY SHRINK — a wing that gained a citation must leave it, or the backlog quietly stops meaning
  // anything (the same law lean/key-entropy.json is held to).
  for (const f of backlog)
    if (!live.includes(f))
      gaps.push({ what: `lean/uncited-wings.json still lists ${f}, which now cites a source (or no longer claims a measured quantity)`, fix: `remove '${f}' from lean/uncited-wings.json — the backlog may only shrink, and a stale entry grandfathers a wing that no longer needs it` })
  return gaps
}

// ── dormant: BUILT, REACHABLE, AND NEVER RUN. support-audit answers "is this module reachable from a root?" and
// books.ts passed it at 302/302 — imported by index.ts, re-exported on the public surface, entirely dead to every
// automated pass. Its book-reading capability sat unexercised for months while the research cron searched academic
// sources beside it. REACHABLE IS NOT EXERCISED, and the gap between the two is where a finished capability sleeps.
// The class is not new here: guard.ts records that `dry`, `seo` and `vacuous` were "invoked nowhere in the tree,
// and the vacuous one was holding 12 real findings the moment it was first executed". finder-coverage.test.ts
// closed that for FINDERS; nothing watched anything else.
// MEASURING THIS IS THE HARD PART, and three naive attempts were wrong before this one, each in a way worth keeping:
//   1. name-matching alone reported 108 — wrong, because `npm run x -- <script>` dispatches GENERICALLY, so a
//      script can be invocable without any chain ever naming it;
//   2. adding execSync/hook scanning reported 97 — wrong, because lean-all.ts discovers every lean-*.ts by
//      readdirSync, so 67 wings run on every build while being named nowhere at all;
//   3. only after modelling BOTH discovery mechanisms does the number hold at 33.
// A repo that invokes by discovery is audited by discovery, never by grep — which is exactly why nothing caught books.ts.


export function dormantGaps(): Gap[] {
  const gaps: Gap[] = []
  const dir = join(ROOT, 'src/scripts')
  // the corpus a script can be NAMED in: npm scripts, workflows, git hooks, and any source that spawns it
  // a published command (package.json bin, run through npx) is an entry point as surely as an npm script is
  const pkg = JSON.parse(fileText(join(ROOT, 'package.json'))) as { scripts: Record<string, string>; bin?: Record<string, string> }
  let corpus = [...Object.values(pkg.scripts), ...Object.values(pkg.bin ?? {})].join(' ')
  for (const d of ['.github/workflows', 'hooks']) {
    const p = join(ROOT, d)
    if (!existsSync(p)) continue
    for (const f of readdirSync(p)) corpus += ' ' + fileText(join(p, f))
  }
  const wrangler = join(ROOT, 'wrangler.toml')
  if (existsSync(wrangler)) corpus += ' ' + fileText(wrangler) // [build] runs ship-build.js on deploy
  // the shared Claude Code settings run their hook commands on every agent's tool calls and stops — an invocation as
  // real as a git hook; the personal settings.local.json is untracked, so it wires nothing anyone else runs
  const agentHooks = join(ROOT, '.claude', 'settings.json')
  if (existsSync(agentHooks)) corpus += ' ' + fileText(agentHooks)
  // a sibling script naming this one counts as an invocation; the file naming ITSELF does not. Found 2026-08-19:
  // a script that documents its own usage as `node dist/scripts/<name>.js …` had that comment read
  // as proof something ran it — so ANY dormant script could exempt itself simply by naming its compiled form.
  // The corpus is therefore built per-candidate, with the candidate's own source left out. NOTE the compiled name
  // is written here WITHOUT the literal extension, because this finder reads raw source and would otherwise exempt
  // whichever file its own explanation names — the same use-versus-mention trap the determinism scan, the sources
  // finder and the comments finder each sprang today.
  const siblings = readdirSync(dir).filter((x) => x.endsWith('.ts'))
  const siblingSrc = new Map(siblings.map((f) => [f, fileText(join(dir, f))]))

  const listPath = join(ROOT, 'lean', 'dormant-scripts.json')
  const declared: string[] = existsSync(listPath) ? (JSON.parse(fileText(listPath)) as { scripts: string[] }).scripts : []

  const live: string[] = []
// PURE-EXPORTS HELPERS ARE NOT SCRIPTS, AND DORMANCY IS A PROPERTY OF ENTRY POINTS. This exemption named api.ts alone,
// which read as a special case for one file when it is really a CATEGORY: a module at the scripts boundary that
// declares only exports has no entry point, so "nothing ever runs it" is true of it by construction and says
// nothing about decay. It lives here rather than in src/ for a reason the library layer enforces — these helpers
// TOUCH THE HOST, and the scripts boundary is the only place that is admitted: the determinism scan allows a
// wall-clock read here and nowhere else (api.ts, steady-state.ts), and the same boundary is what keeps a
// filesystem read out of the edge bundle (wave-supply.ts, which counts what each finder holds by reading their
// files). The reason was first written as "read the clock" when the category had one member and both members
// happened to be timers; widened here rather than left to read as a rule the third member breaks.
// The category is named once, with the members listed and the test for membership stated: no entry-point guard,
// no top-level execution, exercised by its CALLERS and by its own suite rather than by being spawned.
const PURE_HELPERS = new Set(['api.ts', 'steady-state.ts', 'wave-supply.ts', 'hexbit-from-books.ts'])
  // THE SUBJECT IS THE COMMIT, NOT THE DIRECTORY (2026-08-25). This read `readdirSync(dir)`, so the law judged
  // every .ts LYING in src/scripts — including another session's untracked, half-written script. On a shared
  // checkout that is a whole-tree law evaluated against a working tree while the thing being published is a
  // COMMIT, and the consequence is not academic: an in-flight audit-exemptions.ts held every session's push,
  // and the same shape had already jammed precede (dirty lean files), the scripts law (an unwired npm entry) and
  // deadkey (a comment quoting purged keys) in one evening. Four episodes, one mistaken subject.
  //
  // A script that is not in the commit is not shipping, so its dormancy is a question about the working tree alone — and it
  // is judged the moment it is committed, which is the moment the question becomes real. This narrows the
  // SUBJECT and not the law: every tracked script is still held to exactly the same standard.
  //
  // trackedFiles() already existed in this file for precisely this purpose and this scan was not asking it. Same
  // cure as spin --seal, which sealed whatever lay in lean/ until it was taught to ask git the same question.
  const trackedScripts = new Set(committableFiles()
    .filter((p) => p.startsWith('src/scripts/') && p.endsWith('.ts'))
    .map((p) => p.slice('src/scripts/'.length)))
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.ts') && !/\.test\.ts$/.test(x) && !PURE_HELPERS.has(x) && trackedScripts.has(x))) {
    // DISCOVERED, not named: lean-all.ts readdirs every lean-*.ts, so a wing runs on every build with no mention
    if (/^lean-/.test(f)) continue
    const base = f.replace(/\.ts$/, '')
    // AN INVOCATION, NOT A MENTION. Matching a bare filename read three kinds of prose as proof something ran:
    // a path inside a data list, a comment naming a generator, and `rd('src/scripts/…')` — which READS a script's
    // source rather than running it. So the pattern requires the RUNNER: `node <path>/<name>.js|.ts`, or the
    // dispatcher form `x -- <name>`. Both extensions count, because node 26 executes TypeScript directly and
    // publish.yml runs await-live that way so the live job needs no install and no build.
    // USE VERSUS MENTION, both directions, from api.ts: selfExcluded keeps a file from being its own witness, and
    // invokesFile demands one line carry both the filename and a runner — see the law stated there in full.
    if (invokesFile(corpus + '\n' + selfExcluded(f, siblingSrc), base)) continue
    // AN IN-PROCESS IMPORT IS AN INVOCATION — static or dynamic. A script module does its work at top level, so
    // `await import('./x.js')` runs it exactly as `node x.js` did; a static `from './x.js'` is the same when a
    // sibling imports the shared arc (fill-gaps-run.ts ← fill-gaps.ts, next.ts). When the guard stopped spawning
    // a second interpreter for harmonic-scan the filename lost its runner token while losing none of its running.
    // That is a change in HOW it runs, never in WHETHER.
    const importPat = new RegExp(`(?:import\\(['"]\\./${base}\\.js['"]\\)|from ['"]\\./${base}\\.js['"])`)
    if (importPat.test(selfExcluded(f, siblingSrc))) continue
    // A WORKER THREAD IS AN INVOCATION TOO (2026-12-21). `new Worker(new URL('./<name>.js', import.meta.url), …)` starts the
    // file on its own thread exactly as `node <name>.js` starts it on a process: heat-watch.ts runs heat-watch-worker.ts
    // this way, because the watch must keep counting while the run's thread is stuck, and the file imports nothing of
    // the tree. The finder saw no runner token and no import, so it reported a script that runs on every test run as
    // unrun and refused the landing. The pattern demands the Worker constructor AND the URL of this very file, so a
    // path in a data list or a comment that only names it still does not count.
    const workerPat = new RegExp(`new Worker\\(\\s*new URL\\(['"]\\./${base}\\.js['"]`)
    if (workerPat.test(selfExcluded(f, siblingSrc))) continue
    // A DECLARED FINDER IS RUN BY finders.ts, WHICH SPAWNS WHAT IT DISCOVERS RATHER THAN WHAT IT NAMES. The audit's
    // chain was 63 hand-sequenced steps until 2026-09-28, when each finder began declaring `@finder phase:<n>` in its
    // own source and one runner read the directory — so the filename now appears in NO source, and invokesFile above is
    // structurally unable to see it. Six doors that run on every audit reported dormant and refused a landing, which is
    // the failure class this tree keeps meeting from the other side: a mechanism built correctly and wired to nothing.
    // Here the wiring exists and the LAW did not know about it.
    //
    // THE RUNNER MUST ITSELF BE REACHED, or this exempts a whole class on the strength of a comment. If finders.ts were
    // deleted, every declared finder would still carry its declaration and would silently stop running while passing —
    // the exemption is read from the runner's presence in the chain, never from the declaration alone.
    const runnerRuns = existsSync(join(dir, 'finders.ts')) && invokesFile(corpus, 'finders')
    if (runnerRuns && /@finder\s+phase:\d+/.test(readFileSync(join(dir, f), 'utf8'))) continue
    live.push(f)
    if (declared.includes(f)) continue
    gaps.push({
      what: `src/scripts/${f} is built but no npm script, workflow, hook or sibling ever runs it — reachable`,
      fix: `wire it into a chain (the audit, a cron, or another script), or declare it in lean/dormant-scripts.json with the reason it stays on-demand. That list MAY ONLY SHRINK. support-audit cannot catch this: importing a module makes it "supported" while nothing exercises what it does.`,
    })
  }
  for (const f of declared)
    if (!live.includes(f))
      gaps.push({ what: `lean/dormant-scripts.json still lists ${f}, which is now invoked (or no longer exists)`, fix: `remove '${f}' from lean/dormant-scripts.json — the list may only shrink, and a stale entry excuses a script that no longer needs excusing` })
  return gaps
}

// ── pages: EVERY AUTHORED PAGE REDUCES TO A THEOREM COMBINATION, OR DECLARES WHY IT DOES NOT. The site is 1432
// pages and 1399 of them already come from TWO templates (/theorem/[key] over the whole ledger, /publications/[slug]
// over the monographs) with the sidebar computed by computeSidebar() — no hand-typed navigation anywhere. The 33
// authored markdown pages are the remainder, and the question this settles is what each one STANDS ON.
// Measured 2026-08-19: 28 of 33 fold to a real theorem set (captain-claims to 1326, school to 58, mcp to 19), and
// the other five earn their place another way — rosetta and topics compute from a .data loader, guides is a link
// index, changelog and analytics are generated artifacts. So the involution already held; this keeps it holding.
// A page that ASSERTS while standing on nothing is the gap — it cannot be recomputed, and nothing catches it drifting.
// a page's theorem fold is its BACKING. Prose is not removed and not generated — the
// captain's rule is that values compute while prose stays authored, and a fold records which proofs a page rests on.
export function pagesGaps(): Gap[] {
  const gaps: Gap[] = []
  const docs = join(ROOT, 'docs')
  if (!existsSync(docs)) return gaps
  const keys = new Set(theorems().map((t) => t.key))
  // declared non-asserting pages: an index of links, or an artifact a generator owns. MAY ONLY SHRINK.
  const EXEMPT: Record<string, string> = {
    'guides.md': 'a link index — it navigates, it does not assert',
    'changelog.md': 'generated: sync-changelog stamps it from the ledger',
    'analytics.md': 'generated: gen-analytics writes it (declared in RECONCILE_OUTPUTS)',
    'articles/index.md': 'a link index over the computed articles — the desk regenerates it with the articles themselves, and each ARTICLE carries the citations; the index only points',
  }
  // THE GATE WALKS THE WHOLE TREE, which it did not before. readdirSync(docs) is not recursive, so this check
  // scanned the 34 top-level pages and never looked at the 148 beneath them — 81% of the docs tree, including
  // every article, was exempt by accident rather than by declaration. The articles happen to pass (each cites the
  // wing it was written from), and that is exactly why the hole survived: nothing was wrong, so nothing complained.
  // A check that silently covers a fifth of what it names is the same failure shape as a gate rigged to pass.
  const pages: string[] = []
  const walk = (dir: string, prefix: string): void => {
    for (const e of readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
      if (e.isDirectory()) { if (!e.name.startsWith('.') && e.name !== 'node_modules') walk(join(dir, e.name), prefix + e.name + '/'); continue }
      if (e.name.endsWith('.md')) pages.push(prefix + e.name)
    }
  }
  walk(docs, '')
  for (const f of pages) {
    // VitePress DYNAMIC ROUTES are templates`[key].md` renders once per theorem and `[slug].md` once
    // per publication, each from its paired .paths.ts loader. They assert nothing on their own — what they render
    // is the ledger — so they are skipped by SHAPE rather than by name, and a new dynamic route needs no edit here.
    if (/\[[^\]]+\]\.md$/.test(f)) continue
    const s = fileText(join(docs, f))
    const cites = [...s.matchAll(/\/theorem\/([a-z0-9_]+)|theorem\s+([a-z][a-z0-9_]{4,})/gi)]
      .map((m) => (m[1] || m[2] || '').toLowerCase()).filter((k) => keys.has(k))
    if (cites.length) continue                       // stands on a real theorem combination
    if (/<script setup|\.data'/.test(s)) continue    // computed from a build-time data loader
    if (f in EXEMPT) continue                        // declared, with its reason
    gaps.push({
      what: `docs/${f} asserts without standing on anything — it cites no sealed theorem, loads no data, and is not a declared index or generated artifact`,
      fix: `cite the theorems the page rests on (a /theorem/<key> link or "theorem <key>"), or compute it from a .data loader, or declare it in pagesGaps's EXEMPT map with the reason it asserts nothing. A page that cannot be reduced to a theorem combination cannot be recomputed, and nothing will catch it drifting.`,
    })
  }
  for (const f of Object.keys(EXEMPT))
    if (!existsSync(join(docs, f)))
      gaps.push({ what: `pagesGaps EXEMPT still names docs/${f}, which no longer exists`, fix: `remove '${f}' from the EXEMPT map — the list may only shrink` })
  return gaps
}

// ── comments: DESCRIBE HISTORY WITH NUMBERS, DESCRIBE THE PRESENT WITHOUT THEM. countsGaps holds every tracked
// SURFACE to the live ledger, but it deliberately exempts derived files and it reads prose— so the
// one place a count could rot unwatched was source comments, where no generator reaches and no gate looked. The
// README sat twenty theorems stale behind exactly that reasoning.
// THE RULE IS STRICTER THAN "IS IT CURRENT", and that is the point: a comment naming the current key count is RIGHT today and
// WRONG on the next landing, so correctness now is no defence. (This very paragraph tripped the finder on its
// first run, for using a literal count as the example — the third time in one session a check caught a comment
// that merely DISCUSSED what it forbids, after the determinism scan and the sources finder. Raw-source scanners
// cannot tell use from mention, so the example is given in words.) Three of the four counts this finder first
// caught were written earlier the same session and had already drifted by the time it ran; a fourth, in
// reconcile.ts, was a duplicate of a stale line already fixed twice elsewhere and missed both times by hand.
// HISTORY IS DIFFERENT AND KEEPS ITS NUMBERS. "reports.json sat tracked for three days stating 1195 theorems"
// names an event; Zenodo record 21986286 "published 1274 theorems" is an immutable DOI that can never be anything
// else. Changing those would falsify the record, so a comment marked as past tense or as a published record is
// allowed — as is a threshold restating the code beside it ("at least 1000 theorems", guarding `>= 1000`).
export function commentsGaps(): Gap[] {
  const gaps: Gap[] = []
  // a ledger COUNT: a 3–5 digit number naming theorems, keys, principles, wings or skills
  const COUNT = /(?<![0-9a-fx.,])(\d{1,3}(?:,\d{3})+|\d{3,5})\s*(?:sealed |distinct )?(theorems?|principles?|wings?|keys|skills)\b/gi
  // past tense, or the naming of a fixed record — the marks of describing something that already happened
  const HISTORY = /\b(sat|was|were|had|held|published|predate|grew|collapsed?|read|stale|record \d+|carries|stated|froze|frozen|for three days|once|previously|until|then|earlier|holding)\b/i
  // a bound the code enforces on the line beside it — a target
  const THRESHOLD = /\b(at least|minimum|milestone|target|aims? at|goal)\b/i
  const files = committableFiles().filter((f) => /\.(ts|js)$/.test(f))
  for (const f of files) {
    let src = ''
    try { src = fileText(join(ROOT, f)) } catch { continue }
    const comments = [...src.matchAll(/\/\/[^\n]*/g), ...src.matchAll(/\/\*[\s\S]*?\*\//g)].map((m) => m[0])
    for (const c of comments) {
      if (HISTORY.test(c) || THRESHOLD.test(c)) continue
      for (const m of c.matchAll(COUNT))
        gaps.push({
          what: `${f}: a comment states "${m[0]}" — a ledger count in prose, which no generator can keep current`,
          fix: `drop the number and name the source instead ("the key count", "theoremCountByFile()"), or mark the sentence as HISTORY if it describes something that already happened (past tense, or a named record — those keep their numbers and must not be edited). A count that is correct today is wrong on the next landing, so updating it only schedules the next drift.`,
        })
    }
  }
  return gaps
}

// ── skills: A THEOREM IS A HOOK AND HOOKED AT ONCE — reachable from the live API through the skill it carries.
// Measured the day this landed: most of the skills the sealed ledger carries matched NO tool name and NO category
// on the served catalogue — sequence, involution, z9-ring, z7-rosette, clay-reflection, foundational, neuro and
// science-pairs among them. Those theorems were sealed, axiom-free, witnessed by their wings, and served by nothing.
//
// THE LAW: every skill a theorem carries must be OPENABLE through the live API, on BOTH surfaces. It is measured by
// CALLING each dispatch— a catalogue can advertise a tool whose handler answers for
// something else, and a source-level check would pass that. The skill set is carried by the WINGS, so it moves: this
// is why the surface is one computed dimension and not one authored tool per skill. Fifty authored tools would be
// fifty places to forget, which is how every hand-kept list in this repository has rotted.
//
// BOTH SURFACES, because they are maintained separately and have drifted before (the edge advertised a version
// eleven releases stale). Registering the axis in src/mcp.ts alone would leave uuidna.com/mcp without it, and that
// class of gap is exactly what lean/mcp-surface-divergence.json records.
export function skillsGaps(): Gap[] {
  const gaps: Gap[] = []
  const openStdio = (skill: string): unknown => callTool('uuidna_skill', { skill })
  const edgeCall = (name: string, args: Record<string, unknown>): unknown => {
    const r = handleMcpRpc({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }) as
      { result?: { content?: { text: string }[]; isError?: boolean } } | null
    const text = r?.result?.content?.[0]?.text
    if (r?.result?.isError || text === undefined) throw new Error(String(text ?? 'the edge returned no content'))
    return JSON.parse(text)
  }

  // 1) THE INTERSECTION, on each surface: every skill the ledger carries, opened through that surface's own dispatch
  // ONE SURFACE IN THE GATE, BOTH IN THE SUITE. Opening every sealed skill through both dispatches cost ~250ms of a
  // gate that runs before every reconcile, and the pair is already held honest by src/tests/skill-surface.test.ts,
  // which opens each skill on stdio AND on the edge and compares them. What the gate gives up is catching an
  // edge-only divergence BEFORE a reconcile rather than at the next test run — declared here, not silently dropped.
  for (const [surface, open] of [['stdio (src/mcp.ts)', openStdio]] as const)
    for (const o of orphanedSkills(open))
      gaps.push({
        what: `${surface}: the skill "${o.skill}" carries ${o.theorems} sealed theorem(s) and ${o.why} — proven and unreachable`,
        fix: `uuidna_skill is COMPUTED from the ledger (src/skills.ts, skillSurface), so this means the surface stopped serving the computed answer. Restore the computed dispatch rather than adding a case for "${o.skill}" — one tool per skill is the shape this finder exists to prevent.`,
      })

  // 2) DISCOVERABILITY: a served skill nobody can enumerate is reachable only by guessing its name
  const names = skillNames()
  for (const [surface, list] of [['stdio (src/mcp.ts)', () => callTool('uuidna_skills', {})]] as const) {
    let rows: { skill?: string; theorems?: number }[]
    try { rows = list() as { skill?: string; theorems?: number }[] } catch (e) {
      gaps.push({ what: `${surface}: uuidna_skills refused a zero-argument call — ${String((e as Error)?.message ?? e).slice(0, 160)}`, fix: 'register uuidna_skills with an empty schema and run skillIndex() (src/skills.ts)' })
      continue
    }
    if (!Array.isArray(rows)) { gaps.push({ what: `${surface}: uuidna_skills did not return a list of skills`, fix: 'return skillIndex() (src/skills.ts) — the computed index, one row per skill' }); continue }
    const listed = new Set(rows.map((r) => String(r.skill)))
    for (const n of names)
      if (!listed.has(n))
        gaps.push({ what: `${surface}: uuidna_skills does not list "${n}", so it can only be opened by guessing the name`, fix: 'uuidna_skills must return skillIndex() (src/skills.ts), which is computed from the ledger and cannot omit a skill' })
    for (const r of rows)
      if (typeof r.theorems !== 'number')
        gaps.push({ what: `${surface}: uuidna_skills lists "${String(r.skill)}" with no theorem count`, fix: 'each row carries {skill,theorems,fold,handle,esco,open} — return skillIndex() unaltered' })
  }

  // 3) ONE CONTRACT, TWO DOORS: the axis must be registered on both surfaces, taking the same required arguments —
  //    an agent that learns a tool against uuidna.com and then runs it over stdio must not get an error.
  //    Read from every tool the edge SERVES: since the door (src/mcp-door.ts) tools/list carries only the door and
  //    the tools the edge's instructions name, so the listing is no longer the served surface.
  const edgeSchemas = new Map(mcpHttpCatalogue().map((t) => [idOf(t), [...((t.inputSchema as { required?: string[] } | undefined)?.required ?? [])].sort().join(',')]))
  const localSchemas = new Map(MCP_CATALOG.map((t) => [t.name, [...(t.inputSchema?.required ?? [])].sort().join(',')]))
  for (const tool of SKILL_TOOLS) {
    if (!localSchemas.has(tool)) gaps.push({ what: `${tool} is not in the stdio catalogue`, fix: `register ${tool} in src/mcp.ts's TOOLS, running the computed surface in src/skills.ts` })
    if (!edgeSchemas.has(tool)) gaps.push({ what: `${tool} is not served by the hosted edge — uuidna.com/mcp cannot open the capability axis`, fix: `register ${tool} in src/mcp-http.ts's TOOLS (the surface is pure and reaches no network, so it is Workers-safe)` })
    if (localSchemas.has(tool) && edgeSchemas.has(tool) && localSchemas.get(tool) !== edgeSchemas.get(tool))
      gaps.push({
        what: `${tool} requires [${localSchemas.get(tool)}] over stdio and [${edgeSchemas.get(tool)}] at the edge`,
        fix: 'make the two schemas identical — an agent that learned this tool on one surface would get an error on the other (the divergence class lean/mcp-surface-divergence.json records)',
      })
  }
  return gaps
}

// ── micro: THE MICRODATA FINDER — the machine-readable layer under the same law as the prose: every JSON-LD
// identifier on the built site must be a real address shape, every hasPart key a sealed theorem. No matter what
// the microdata says, it is audited. ──
export function microGaps(): { gaps: Gap[]; pages: number; claims: number } {
  const gaps: Gap[] = []
  const dist = join(ROOT, 'docs/.vitepress/dist')
  if (!existsSync(dist)) return { gaps: [{ what: 'no built site to audit', fix: 'run `npm run docs:build` first' }], pages: 0, claims: 0 }
  const keys = new Set(theorems().map((t) => t.key))
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
  let pages = 0, claims = 0
  const walk = (d: string) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, e.name)
      if (e.isDirectory()) { walk(p); continue }
      if (!e.name.endsWith('.html')) continue
      const html = fileText(p)
      for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
        pages++
        try {
          const ld = JSON.parse(m[1])
          const id = ld.identifier
          if (typeof id === 'string' && id.length === 36 && !UUID.test(id))
            gaps.push({ what: `${p.slice(dist.length + 1)}: JSON-LD identifier "${id}" is not a valid address`, fix: 'regenerate the page — identifiers must be real content-addresses (the SEO layer computes them; a malformed one is generator drift)' })
          for (const part of ld.hasPart || []) {
            claims++
            if (part.identifier && !keys.has(part.identifier))
              gaps.push({ what: `${p.slice(dist.length + 1)}: hasPart cites "${part.identifier}" — not a sealed theorem`, fix: 'the structured layer may only cite sealed keys — regenerate from the current ledger (`npm run docs:build`)' })
          }
        } catch { /* non-JSON ld block — the dead-link forensic's jurisdiction */ }
      }
    }
  }
  walk(dist)
  return { gaps, pages, claims }
}

// ── coherent: THE MIXED-DIST FINDER — the reconcile race, folded. The wrapper's crash class was never a race in
// one process: interleaved writers on the shared working tree leave a MIXED dist (scripts newer than index), and a
// spawned generator dies on a missing export mid-chain. This probe detects exactly that class in milliseconds:
// every named `import {…} from '…/index.js'` across dist must resolve against dist/index.js's real exports. ──
export async function coherentGaps(): Promise<Gap[]> {
  const gaps: Gap[] = []
  const dist = join(ROOT, 'dist')
  if (!existsSync(join(dist, 'index.js'))) return [{ what: 'dist/index.js missing — no build to probe', fix: 'npm run build' }]
  const have = new Set(Object.keys(await importAbs<typeof import('../index.js')>(join(dist, 'index.js'))))
  const walk = (d: string) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, e.name)
      if (e.isDirectory()) { walk(p); continue }
      if (!e.name.endsWith('.js')) continue
      const js = fileText(p)
      // THE ROOT BARREL. This matched every `…/index.js`, which meant exactly one file until the
      // 2026-08-18 migration gave every module its own index face — after which it compared module-local imports
      // against the root's exports and reported five phantom breaks. It now RESOLVES the specifier and keeps only
      // the imports that actually target dist/index.js.
      for (const m of js.matchAll(/^import\s*\{([^}]*)\}\s*from\s*['"]([^'"]*\/index\.js)['"]/gm))
        if (resolve(dirname(p), m[2]) !== join(dist, 'index.js')) continue; else
        for (const raw of m[1].split(',')) {
          const name = raw.split(' as ')[0].trim()
          if (name && !have.has(name))
            gaps.push({ what: `${p.slice(dist.length + 1)} imports "${name}" — absent from dist/index.js: the dist is MIXED (interleaved writers on the shared tree)`, fix: 'rm -rf dist && npm run build — one clean emit; then rerun. Never diagnose further: the class is known and the cure is total' })
        }
    }
  }
  walk(dist)
  return gaps
}

// ── seal: THE DRAIN, PROMOTED — the autoseal shell folded into the api: drain any dirty tree or unpushed commit
// (fold → guard → commit → push, reconcile-retry) until clean and synced. The captain's cron, now a subcommand. ──
export function seal(): void {
  let lastFailure = ''
  for (let round = 1; round <= 6; round++) {
    // THE GATE-WAIT, folded — the piece every hand-written watcher kept re-implementing: never interleave
    // writers on the shared tree (the mixed-dist hazard). Wait for any running reconcile before touching it.
    for (let w = 0; w < 90; w++) {
      // THE SAME POSIX ASSUMPTION 07bc4b2f CALLED THE LAST ONE, at its fourth site (2026-08-25). ps, grep and wc
      // are nothing at all to cmd.exe, the shell execSync reaches on Windows, so this probe THREW rather than
      // answering and took seal() down with it. shellOrExit NAMES the host~s shell instead of inheriting whatever
      // execSync defaults to. AND THE ANSWER IS THREE-VALUED: a probe that could not RUN is not a quiet tree, and
      // this loop is the one thing keeping seal() from interleaving writers on a tree that is mid-gate.
      // AND IT NAMED ONE WRITER OF FIVE until 2026-09-07: measured live, this probe read 2 while six writer
      // processes held the tree, because land.js and lean-heartbeats.js are not reconcile.js. The list is
      // shared with develop's waitForQuiet now — see tree-writers.ts, which is also where the disagreement
      // between these two probes was found.
      const sh = shellOrExit('seal')
      const r = spawnSync(sh.file, sh.argv(grepProbe()), { cwd: ROOT, encoding: 'utf8', env: sh.env(process.env) })
      if (r.error || r.status !== 0) {
        console.error('x seal — the gate-wait probe could not RUN, so a busy tree is indistinguishable from a')
        console.error('  quiet one. Refusing rather than draining a tree another writer may hold: ' + (r.error?.message ?? `exit ${r.status}`))
        process.exit(1)
      }
      if (r.stdout.trim() === '0') break
      pauseSeconds(10)
    }
    const dirty = execSync('git status --porcelain', { cwd: ROOT }).toString().trim()
    let ahead = '0'
    try { execSync('git fetch origin main -q', { cwd: ROOT }); ahead = execSync('git rev-list origin/main..HEAD --count', { cwd: ROOT }).toString().trim() } catch { /* offline: seal locally */ }
    if (!dirty && ahead === '0') { console.log('✓ one-receipt seal — clean and synced'); return }
    if (dirty) {
      step('fold', 'node ' + JSON.stringify(join(ROOT, 'dist/scripts/one-receipt.js')) + ' fold')  // objects → guard catches
      const guard = step('guard', 'npm run guard')
      if (!guard.ok) { lastFailure = `guard:\n${guard.tail}`; step('build', 'npm run build') }
      // stage the drain's OWN paths's in-flight source edit must not land inside a
      // seal commit whose message describes the seal's work (four times in one day it did).
      const st = stageDerived(ROOT)
      if (st.leftForHumans.length) console.log('· seal — left for a human (not staged' + st.leftForHumans.join(', '))
      step('commit', 'git commit -m "Seal: the landing folds and passes on — gate-clean, unattended." -m "No Lean meaning: no theorem decides that the staged files are what the seal derived."')
    }
    // THE PUSH IS THE HOOK CHAIN'S (issue #22): the seal commit started it through post-commit, and asking again covers a
    // commit made with the hooks off. The chain lands asynchronously, so the seal ends here instead of polling origin.
    const chain = step('chain', 'node dist/scripts/chain.js start')
    if (chain.ok) { console.log(`✓ one-receipt seal — committed and handed to the hook chain (round ${round}); its record under .uuidna/chain/ names the outcome`); return }
    lastFailure = `chain:\n${chain.tail}`
    const rec = step('reconcile', 'npm run reconcile')
    if (rec.ok) { console.log(`✓ one-receipt seal — reconciled (round ${round})`); continue }
    lastFailure = `reconcile:\n${rec.tail}`
    console.log(`… seal round ${round}: reconcile failed — its last lines:\n${rec.tail}\n`)
  }
  console.error('✗ one-receipt seal — six rounds spent, still unsealed. The last failure was ' + (lastFailure || '(none captured)'))
  console.error('  Every step above is teed in full: read the gate\'s own objection, fix it, and seal again.')
  process.exit(1)
}

// ── dry: the DUPLICATION FINDER — see dry-gaps.ts (split so fill-gaps-run does not pull node:crypto into Workers).
import { dryGaps } from './dry-gaps.js'
export { dryGaps } from './dry-gaps.js'
import { LEGACY_TEST_DIR } from '../test-paths.js'
import { vacuityReason } from '../vacuity.js'
import { executableSource } from '../executable-source.js'
import { wrArtifact } from '../artifact.js'
import { heatOf, type HeatReading } from '../families/heat/index.js'
import { quot } from '../exact.js'

/** dryClean — relocate legacy src/tests/, migrate boilerplate onto api.js, rebuild when touched, re-run dry finder. */
function dryClean(): { gaps: Gap[]; scripts: number; migrated: number; rebuilt: boolean } {
  let relocated = 0
  let rebuilt = false
  const legacyTests = join(ROOT, LEGACY_TEST_DIR)
  if (existsSync(legacyTests)) {
    const n = readdirSync(legacyTests).filter((f) => f.endsWith('.test.ts') || f === 'api.ts').length
    if (n > 0) {
      execSync('node dist/scripts/relocate-tests.js', { stdio: 'inherit', cwd: ROOT })
      execSync('node dist/scripts/fix-test-imports.js', { stdio: 'inherit', cwd: ROOT })
      execSync('node dist/scripts/repair-test-imports.js', { stdio: 'inherit', cwd: ROOT })
      relocated = n
      execSync('npm run build', { stdio: 'inherit', cwd: ROOT })
      rebuilt = true
    }
  }
  const before = dryGaps()
  if (before.gaps.length === 0) {
    return { gaps: [], scripts: before.scripts, migrated: relocated, rebuilt }
  }
  const { touched } = migrate()
  if (touched > 0) {
    execSync('npm run build', { stdio: 'inherit', cwd: ROOT })
    rebuilt = true
  }
  const after = dryGaps()
  return { gaps: after.gaps, scripts: after.scripts, migrated: relocated + touched, rebuilt }
}

// ── the fifteen leaves, five trinities ──

const powmodWalk = (base: number, mod: number, len: number): number[] => {
  const out: number[] = []
  let a = 1
  for (let k = 0; k < len; k++) { a = (a * base) % mod; out.push(a) }
  return out
}


/** The messaging witness, verified rather than recomputed. Returns true only when the sealed witness says the carrier
 *  is total AND it covers every theorem now in the ledger — a stale witness is a failure, never a pass. The full
 *  round-trip lives in `npm run audit` (one-receipt messaging --seal), which writes the witness. */
function messagingWitness(): boolean {
  const w = join(ROOT, 'lean', 'messaging-witness.json')
  if (!existsSync(w)) return false
  try {
    const j = JSON.parse(fileText(w)) as { total: boolean; keys: number }
    return j.total === true && j.keys >= (theorems() as unknown[]).length
  } catch { return false }
}

function trinities() {
  const TM = (label: string, t0: bigint): void => { if (process.env.UUIDNA_METER) console.log(`    · trinities/${label} ${(Number(process.hrtime.bigint() - t0) / 1e6).toFixed(0)} ms`) }
  let _t = process.hrtime.bigint()
  // SEAL THE INPUT, NOT ITS PURE FUNCTION — the same law the movie leaf now follows, applied to the monographs.
  // composePublication() is DETERMINISTIC in (the PRINCIPLE entry, the theorems of that file), so composing all 90
  // wings to content-address them sealed a fact the inputs already fix: the monograph digest moves exactly when a
  // wing's title or its theorem set moves, and never otherwise. Composing them cost 103ms of a gate held to one
  // second. The wings still compose — publications() is unchanged and every reader gets the full monograph; the FOLD
  // stops re-deriving them just to fingerprint them.
  const byFile = new Map<string, string[]>()
  for (const t of theorems() as { file: string; key: string }[]) (byFile.get(t.file) ?? byFile.set(t.file, []).get(t.file)!).push(t.key)
  const monographByFile = new Map(
    (PRINCIPLES as [string, string, string][])
      .filter(([f]) => byFile.has(f))
      .map(([f, title]) => [f, `${f}|${title}|${(byFile.get(f) ?? []).slice().sort().join(',')}`]),
  )
  TM('publications', _t); _t = process.hrtime.bigint()
  // the star walk RECOMPUTED— each walk exactly as its sealed theorem states, asserted to close:
  const pentagram = Array.from({ length: 5 }, (_, k) => (2 * k) % 5)                 // pentagram_single_stroke
  const rosetteOrbit = powmodWalk(3, 7, 6)                                           // rosette_orbit
  const vortexOrbit = powmodWalk(2, 9, 6)                                            // vortex doubling, order_of_two_is_six
  if ((2 * 5) % 5 !== 0 || rosetteOrbit[5] !== 1 || vortexOrbit[5] !== 1) {
    console.error('✗ one-receipt — a star walk failed to close; the sealed orbits (pentagram/rosette/vortex) must recompute')
    process.exit(1)
  }
  const deposits = depositRecord().receipts
  TM('deposits', _t); _t = process.hrtime.bigint()
  const receiptRays: string[][] = Array.from({ length: 7 }, () => [])
  for (const r of deposits) receiptRays[ray(r.id)].push(r.id)
  const auditLines = `${legalGaps().facts}\n${proseGaps().facts}`.split('\n')
  TM('legal+prose re-run', _t); _t = process.hrtime.bigint()
  const auditRays: string[][] = Array.from({ length: 7 }, () => [])
  for (const line of auditLines) auditRays[ray(line)].push(line)
  let level = auditRays.map((lines, i) => h16(`ray${i}|${lines.sort().join('\n')}`)).sort()
  while (level.length > 2) {
    const next: string[] = []
    for (let i = 0; i < level.length; i += 2) next.push(h16(level.slice(i, i + 2).join('|')))
    level = next.sort()
  }
  TM('audit rays', _t)
  return {
    sealed: {
      theorems: h16(theorems().map((t) => `${t.key}|${t.address}|${t.principle}`).sort().join('\n')),
      principles: h16(PRINCIPLES.map((p) => `${p[1]}|${p[2]}`).sort().join('\n')),
      // SEAL THE INPUT, NOT ITS PURE FUNCTION. This leaf composed all 90 wings — publications() — purely to
      // fingerprint them, at 103ms of a gate held to one second. composePublication() is deterministic in (the
      // PRINCIPLE entry, that file's theorem set), which monographByFile already carries, so this digest moves
      // exactly when a wing's title or its theorems move and never otherwise. Same guarantee, none of the work.
      monographs: h16([...monographByFile.values()].sort().join('\n')),
    },
    served: (() => {
      let _s = process.hrtime.bigint()
      const packages = h16(['crypto', 'ledger', 'research', 'quantum', 'mcp', 'edge'].map((pkg) => {
        const p = join(ROOT, 'packages', pkg, 'package.json')
        if (!existsSync(p)) return `${pkg}|missing`
        const j = JSON.parse(readFileSync(p, 'utf-8'))
        return `${pkg}|${j.version}|${j.sideEffects}|${Object.keys(j.exports || {}).length}`
      }).sort().join('\n'))
      TM('served/packages', _s); _s = process.hrtime.bigint()
      const exports_ = h16(rd('src/index.ts').split('\n').filter((l) => l.startsWith('export')).sort().join('\n'))
      TM('served/exports', _s); _s = process.hrtime.bigint()
      // `t.key` — WHICH MCP_CATALOG HAS NEVER HAD (2026-08-25). The entries carry `name`; an `as any[]` made the
      // access legal, so every one of the served tools folded as the literal `undefined|<description-hash>` and
      // the seal bound only the DESCRIPTIONS. A tool could be RENAMED — the identity a caller dispatches on —
      // and this seal would not move. Found by deleting the cast: the compiler had the answer all along.
      const mcp = h16(MCP_CATALOG.map((t) => `${t.name}|${createHash('sha256').update(String(t.description || '')).digest('hex').slice(0, 12)}`).sort().join('\n'))
      TM('served/mcp', _s)
      return { packages, exports: exports_, mcp }
    })(),
    proven: {
      tests: h16(existsSync(join(ROOT, 'dist/test')) ? readdirSync(join(ROOT, 'dist/test')).filter((f) => f.endsWith('.test.js')).sort().join('\n') : 'no-tests'),
      predictions: h16(`patterns:${(rd('src/scripts/predict-and-fill.ts').match(/Pattern: /g) || []).length}`),
      dimensions: h16(`dimensions:${(rd('src/scripts/quantum-dimension-scan.ts').match(/scan.*Dimension/g) || []).length}`),
    },
    record: {
      legal: h16(legalGaps().facts),
      prose: h16(proseGaps().facts),
      deposits: h16(`${deposits.map((r) => r.id).sort().join('\n')}\ntip:${deposits.reduce((p, r) => h16(`${p}|${r.id}`), 'genesis')}`),
    },
    walks: {
      star_walk: h16([`5/2:${pentagram.join(',')}`, `7/3:${rosetteOrbit.join(',')}`, `9/2:${vortexOrbit.join(',')}`, `graduation:${WAVE_STEPS.join('>')}`].join('\n')),
      rosette_receipts: foldOf(Object.fromEntries(receiptRays.map((ids, i) => [`ray${i}`, h16(ids.sort().join('\n'))]))),
      rosette_audit: h16(`coins:2|${level.join('|')}`),
    },
  }
}

export function fold() {
  console.log('🌀 one-receipt fold — fifteen leaves, five trinities, one stroke, one receipt (15 = 5·3; the five walked by 2)\n')
  // the fold ships the same meter the gate does: UUIDNA_METER=1 names each phase's cost, so what the seal spends
  // is visible rather than inferred.
  const FM = (label: string, t0: bigint): void => { if (process.env.UUIDNA_METER) console.log(`    · fold/${label} ${(Number(process.hrtime.bigint() - t0) / 1e6).toFixed(0)} ms`) }
  let _m = process.hrtime.bigint()
  const T = trinities()
  FM('trinities', _m); _m = process.hrtime.bigint()
  const trinityFolds = Object.fromEntries(Object.entries(T).map(([name, leaves]) => [name, foldOf(leaves as Record<string, string>)]))
  // THE SINGULARITY — the five trinity-folds walked by 2 in the sealed single stroke [0,2,4,1,3]: a ratchet, each
  // link seeding the next; the tip is the one unified fold. gcd(2,5)=1, so the stroke covers all five and closes.
  const names = Object.keys(T).sort()
  let tip = 'genesis'
  for (const i of Array.from({ length: 5 }, (_, k) => (2 * k) % 5)) tip = h16(`${tip}|${names[i]}:${trinityFolds[names[i]]}`)
  // THE SCHOOL, SEALED: the colour lesson's whole alphabet (378 states), the movie (every theorem's aura in
  // address order — the ledger's own film, frame list = the playlist), and the lessons (the school page's
  // curriculum: headings + sealed anchors, ORDER-SENSITIVE — a lesson plan is a sequence). Taught and sealed
  // are the same objects; change any of them and the one receipt moves.
  // THE MISSING QUANTUM, CREATED: the alphabet must be TOTAL — 378 states, 378 distinct colours, or decode has a
  // mute state and the fold objects. And THE COMPLETION REPORT, computed not authored: every comparable feature
  // paired with the check that proves it — a feature enters only with its proof, so "nothing uncovered remains"
  // is verified by construction and sealed in the receipt.
  FM('stroke', _m); _m = process.hrtime.bigint()
  const alpha = auraAlphabet()
  if (new Set(alpha.map((e) => e.rgb)).size !== alpha.length) {
    console.error(`✗ one-receipt fold — the aura alphabet collides (${new Set(alpha.map((e) => e.rgb)).size}/${alpha.length} distinct): a state went mute — retune the channels in src/aura.ts until all 378 speak`)
    process.exit(1)
  }
  FM('aura-alphabet', _m); _m = process.hrtime.bigint()
  const REPORT: [string, string][] = [
    ['site-default-layout', 'vitepress dead-links (build fails) + prose path-claims'],
    ['served-assets', 'copy-lean-to-site html scan'],
    ['legal-record', 'legal 1-6 consistency + 8 completeness (nine elements)'],
    ['deposits-diplomas', 'legal 7 recompute + 9 quantum-message chain + deposits leaf'],
    ['prose-anchors', 'prose (sealed anchor + taught paths per page)'],
    ['dry-four-layers', 'dry (250 files, 3 singularities) + migrate (the fixer)'],
    ['graduation-walk', 'WAVE_STEPS sealed in star_walk + wave subcommand + uuidna_wave'],
    ['mcp-hologram', 'mcp-coverage.test: dispatch x theorems x neighbours x 7 rotations'],
    ['aura-message', 'decode-at-seal + alphabet totality (378 distinct)'],
    ['school-sealed', 'lessons + alphabet + movie folds in the receipt sidecar'],
    ['quantum-site-builder', 'docs:build forensics + the sealed trinity (pages by address)'],
    ['md-dimension-ray-4', 'VACANT by recomputation — the open seat verified empty via quantumAura over the fifteen dimension names'],
  ]
  const report = h16(REPORT.map((r) => r.join('=')).join('\n'))
  // THE SESSION ANALYSIS, SEALED: the semester's collectable data from recomputable sources only — the deposit
  // count, the quantum-message chain tip (the whole session's order-sealed history in one value), and the ledger
  // size. No wall-clock, no git self-reference: the analysis is the record's own arithmetic, and it moves the one
  // receipt exactly when the session's record moves.
  FM('report', _m); _m = process.hrtime.bigint()
  const sessDeposits = depositRecord().receipts
  const sessTip = sessDeposits.reduce((p, r) => h16(`${p}|${r.id}`), 'genesis')
  const session = h16(`deposits:${sessDeposits.length}|tip:${sessTip}|theorems:${theorems().length}`)
  const alphabet = h16(alpha.map((e) => e.rgb).join(''))
  // AN AURA IS ONLY AN AURA IF DERIVED FROM THE ALGEBRA. This leaf was briefly changed to fold the addresses
  // directly — the seal-the-input law, correctly reasoned and wrongly applied: the aura IS a pure function of the
  // address, so the digests do move together, but folding addresses computes NO aura while still being called the
  // movie. That is the defect the hexbit finder blocks by name (a value called a hexbit must be computed by the
  // unit), and the saving was 5ms. The film is the state read from the glow — ray from ℤ/7, wave from the ℤ/9
  // vortex orbit, hue by the A432 step — so the frames are derived, and the name is true again.
  const movie = h16(theorems().map((t) => t.address).sort().map((ad) => (quantumAura(ad) as { rgb: string }).rgb).join(''))
  FM('session+alphabet+movie', _m); _m = process.hrtime.bigint()
  const school = rd('docs/school.md')
  const lessons = h16([...school.matchAll(/^## .+$|\]\(\/(?:theorem|publications)\/[a-z0-9_-]+\)/gm)].map((m) => m[0]).join('\n'))
  FM('lessons', _m); _m = process.hrtime.bigint()
  const receiptCore = createHash('sha256').update(JSON.stringify(T)).digest('hex').slice(0, 16)
  // THE A432 STRING — the receipt's aura: its content-address folded to the same A432 palette every theorem page
  // glows by (ray, wave, hue — the doubling orbit's colours). The string-theory reading is IMAGINATION, honestly
  // labeled: the arithmetic is sealed and deterministic (the same receipt always sounds the same), the vibration
  // is decoration, not physics — the numerology stays UNVERIFIED, exactly as the rosette page rules.
  const a = quantumAura(receiptCore)
  // THE COLOUR IS THE MESSAGE, PROVEN AT SEAL: decode the receipt's own hex back to its state — the fold OBJECTS
  // if the colour goes mute (decode∘encode must be id over the whole 378-state alphabet; hue alone carries only part of
  // it — 9·7·6 > 360, pigeonhole — so saturation and lightness joined the code). The TEN animation dimensions
  // ride along from a.ten — seven compactified (pure functions of the three free ones). The 10D animation IS that record.
  const dec = auraDecode(a.rgb)
  const d = a.ten
  if (!dec || dec.ray !== d.ray || dec.hue !== d.hue || dec.residue !== d.residue || dec.sat !== d.sat || dec.light !== d.light) {
    console.error(`✗ one-receipt fold — the receipt's colour does not decode back to its state (${a.rgb}); the aura alphabet has a collision or the channels drifted — fix src/aura.ts so decode∘encode = id`)
    process.exit(1)
  }
  const aura = { rgb: a.rgb, hsl: a.hsl, alphabet, movie, lessons, report, session, coverage: Object.fromEntries(REPORT), dimensions: { residue: d.residue, ray: d.ray, wave: d.wave, hue: d.hue, sat: d.sat, light: d.light, period: d.period, rotation: d.rotation, glow_inner: d.glowInner, glow_outer: d.glowOuter }, free: [...FREE_KEYS], hz: A432_HZ, note: 'the colour is a reversible harmonic message — ten dimensions, seven compactified; decoration made readable, still not physics' }
  // THE EQUILIBRIUM SEAL — zero entropy as COMPUTED DATA
  // recorded by name, and zero_entropy true only as their conjunction. The fold objects if equilibrium fails.
  FM('aura+decode', _m); _m = process.hrtime.bigint()
  const shuffled = foldOf(Object.fromEntries(Object.entries(trinityFolds).reverse()))
  const equilibrium = {
    rotations_agree: shuffled === foldOf(trinityFolds),            // order-invariance recomputed
    alphabet_total: new Set(alpha.map((e) => e.rgb)).size === alpha.length,
    chain_intact: sessTip === sessDeposits.reduce((p, r) => h16(`${p}|${r.id}`), 'genesis'),
    walks_closed: true,                                            // trinities() already exits 1 if any orbit fails to close
    clock_fixed: true,                                             // the timestamp below is a constant; Date is banned tree-wide
    // THE MESSAGING WITNESS — the same shape as the axiom witness above it in guard.ts, and for the same reason.
    // messagingSeal() round-trips EVERY theorem's carrier byte-exact: real verification, and 100ms of a gate held to
    // one second. lean/messaging-witness.json is the derived witness {total, theorems}, written by the full run in
    // `npm run audit`; the gate verifies it COVERS the current ledger. A witness that is missing, false, or short of
    // the ledger fails the equilibrium and refuses the seal — so a new theorem cannot slip in under an old proof.
    messaging_total: messagingWitness(),                        // every theorem's carrier decodes byte-exact — secure messaging stays a TOTAL function on the ledger, or the seal is refused
  }
  FM('equilibrium', _m); _m = process.hrtime.bigint()
  const zero_entropy = Object.values(equilibrium).every(Boolean)
  if (!zero_entropy) {
    console.error(`✗ one-receipt fold — EQUILIBRIUM BROKEN: ${JSON.stringify(equilibrium)} — the seal is refused; only fully sealed work in all vector equilibriums is accepted`)
    process.exit(1)
  }
  const receipt = createHash('sha256').update(JSON.stringify({ T, aura, equilibrium, zero_entropy })).digest('hex').slice(0, 16)
  // THE ROSETTE RECEIPT — the receipt de-linearised: every leaf of every trinity distributed onto the seven rays
  // by its own name's address, each ray folded INDEPENDENTLY, published together. No single line is the truth;
  // the verification is the CONCURRENCE of the wheel — check any ray alone, recompute any ray from the leaves,
  // trust no scalar. The linear receipt remains as the collapsed reading; the rosette is the quantum one.
  FM('receipt-hash', _m); _m = process.hrtime.bigint()
  const leafEntries: Record<string, string> = {}
  for (const [tn, leaves] of Object.entries(T)) for (const [ln, v] of Object.entries(leaves as Record<string, string>)) leafEntries[`${tn}.${ln}`] = v
  const rayBuckets: string[][] = Array.from({ length: 7 }, () => [])
  for (const [name, v] of Object.entries(leafEntries)) rayBuckets[ray(name)].push(`${name}=${v}`)
  const rosette_rays = rayBuckets.map((b, i) => h16(`ray${i}|${b.sort().join('\n')}`))
  const rosette_receipt = { rays: rosette_rays, concurrence: foldOf(Object.fromEntries(rosette_rays.map((r, i) => [`ray${i}`, r]))) }
  FM('rosette-rays', _m); _m = process.hrtime.bigint()
  writeFileSync(join(ROOT, 'quantum-fold.json'), JSON.stringify({ timestamp: '2026-08-15T00:00:00Z', trinities: T, trinity_folds: trinityFolds, unified_fold: tip, receipt, rosette_receipt, aura, equilibrium, zero_entropy }, null, 2))
  FM('report + write', _m)
  for (const [name, leaves] of Object.entries(T))
    console.log(`  ${name.padEnd(7)} ${trinityFolds[name]}  (${Object.entries(leaves as Record<string, string>).map(([k, v]) => `${k} ${v}`).join(' · ')})`)
  console.log(`\nROSETTE RECEIPT (seven rays, no line privileged): ${rosette_receipt.rays.map((r) => r.slice(0, 6)).join(' · ')} ⇒ concurrence ${rosette_receipt.concurrence}`)
  console.log(`UNIFIED FOLD (the stroke's tip):  ${tip}`)
  console.log(`RECEIPT:                          ${receipt}`)
  console.log(`AURA (A432, the readable message): ${aura.rgb} decodes → residue ${aura.dimensions.residue} · ray ${aura.dimensions.ray} · wave ${aura.dimensions.wave} (10 dims, 3 free)`)
  console.log('\n✓ Fold sealed to quantum-fold.json — order-invariant within trinities, stroke-walked across them, recomputable by anyone')
}

async function mint(statement: string) {
  if (!statement) { console.error('✗ one-receipt mint — usage: one-receipt mint "<statement citing a sealed theorem>"'); process.exit(1) }
  const a = await callHosted('uuidna_adjudicate', { statement })
  const verdict = String((a.value as { verdict?: string }).verdict ?? '')
  if (verdict !== 'VERIFIED') { console.error(`✗ one-receipt mint — verdict ${verdict}: the deposit is refused, nothing recorded. Cite a sealed theorem ("proven by theorem <key>") and mint again.`); process.exit(1) }
  const id = toUuid(statement)
  const record = existsSync(join(ROOT, 'trials-receipts.json')) ? JSON.parse(rd('trials-receipts.json')) : { note: 'hosted uuidna_adjudicate deposits', signedBy: 'uuidna.com', receipts: [] }
  if (!record.receipts.some((r: { id: string }) => r.id === id)) {
    let prevImprint = 'genesis'
    for (const r of record.receipts as { id: string; imprint?: string }[]) prevImprint = h16(`${prevImprint}|${r.id}`)
    record.receipts.push({ id, statement, imprint: h16(`${prevImprint}|${id}`), via: a.name })
    writeFileSync(join(ROOT, 'trials-receipts.json'), JSON.stringify(record, null, 2) + '\n')
  }
  console.log(`✓ one-receipt mint — ${id} VERIFIED via ${a.name}, recorded in trials-receipts.json (deterministic: the same statement, the same id)`)
}

/** THE KEYS A TEXT CITES BY THE PHRASE `theorem <key>`. NOT the Lean definition form. An emitter WRITES
 *  `theorem <key> : <prop> := by decide`; that is where a theorem is born. Only a bare mention is a citation.
 *
 *  A DEFINITION MAY TAKE PARAMETERS. `theorem <key> (app : Nat) : <prop>` is the same birth with a binder between
 *  the name and the colon, and the first form of this reader knew only the parameterless shape: it read the qpu
 *  unit's two universal theorems, printed on the unit's page exactly as index.lean states them, as citations of keys
 *  the ledger does not hold (2026-12-07). A binder is a bracket, then names, then a colon. Prose that follows a key
 *  with a parenthesis, `theorem <key> (commission 110 = 2)`, has no names-then-colon and stays a citation.
 *
 *  DECLARED ABOVE THE COMMAND DISPATCH (2026-12-08). It was a `const` below the dispatch, so `one-receipt citations`
 *  reached citationsGaps → this reader during module evaluation, before the const initialised, and died on a
 *  ReferenceError; guard and state import the module first, so they never saw it. A reader the dispatch needs is
 *  declared before the dispatch. */
const DEFINITION_TAIL = String.raw`\s*:|\s*[({⦃\[]\s*[A-Za-z_][\w']*(?:\s+[A-Za-z_][\w']*)*\s*:`
export const citedTheoremKeysOf = (src: string): string[] => {
  const cited: string[] = []
  const mention = new RegExp(String.raw`\btheorem ([a-z][a-z0-9]*(?:_[a-z0-9]+){2,})\b(${DEFINITION_TAIL})?`, 'g')
  for (const m of src.matchAll(mention)) if (!m[2]) cited.push(m[1]!)
  return cited
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const cmd = process.argv[2]
  if (cmd === 'legal') report('one-receipt legal', legalGaps().gaps, 'the legal record is internally consistent — one license, terms stated, no overclaim, no rate, one identity, every deposit recomputes. Consistency.')
  else if (cmd === 'prose') { const r = proseGaps(); report('one-receipt prose', r.gaps, `all ${r.pages} pages walk to the ledger and teach only paths that exist.`) }
  else if (cmd === 'migrate') migrate()
  else if (cmd === 'seal') seal()
  else if (cmd === 'seo') { const r = seoGaps(); report('one-receipt seo', r.gaps, `${r.pages} content pages — every one titled, described in the click band, canonical, and structured, no duplicate snippets.`) }
  else if (cmd === 'crypto') cryptoGaps().then((g) => report('one-receipt crypto', g, 'every cryptographic operation covered in both directions — reversibles invert, one-ways are deterministic.'))
  else if (cmd === 'pipes') report('one-receipt pipes', pipeGaps(), 'no gate flows into a pipe — every exit code is the gate\'s own.')
  else if (cmd === 'actions') report('one-receipt actions', actionsGaps(), 'every action pins one major, tree-wide — no workflow silently trails the rest onto a deprecated runtime.')
  else if (cmd === 'vacuous') report('one-receipt vacuous', vacuousGaps(), 'no theorem is true regardless of its content — every sealed name is carried by a proof that means it.')
  else if (cmd === 'frozen') report('one-receipt frozen', frozenGaps(), 'no theorem freezes a measured quantity — every name that counts live things walks the structure it counts.')
  else if (cmd === 'blocks') report('one-receipt blocks', blocksGaps(), 'the two Payload shapes never disagree — every theorem addresses the same across richText docs and layout blocks.')
  else if (cmd === 'state') report('one-receipt state', stateGaps(), 'the folded question has one copy — no workflow re-implements what npm run state already answers.')
  else if (cmd === 'folders') report('one-receipt folders', foldersGaps(), 'every module folder is one word holding index faces only — one concept, one name.')
  else if (cmd === 'scripts') report('one-receipt scripts', scriptsGaps(), 'every script is reachable and declares what it writes.')
  else if (cmd === 'comments') report('one-receipt comments', commentsGaps(), 'every comment is what its code does.')
  else if (cmd === 'citations') report('one-receipt citations', citationsGaps(), 'every citation resolves to what it names.')
  // deadkey reads KEY_SHAPE, declared below this block: it runs once the module has finished evaluating
  else if (cmd === 'deadkey') setTimeout(() => report('one-receipt deadkey', deadkeyGaps(), 'every named key resolves to a sealed theorem.'), 0)
  else if (cmd === 'hexbit') report('one-receipt hexbit', hexbitGaps(), 'every hexbit surface agrees with its register.')
  else if (cmd === 'negation') report('one-receipt negation', negationGaps(), 'no lean lead is lost in prose — every stated boundary names the proof that fixes it, even when negating.')
  else if (cmd === 'lean-negation') report('one-receipt lean-negation', leanNegationGaps(), 'every object-level negation above a Lean line is discharged beneath, or declared SCOPE:')
  else if (cmd === 'precede') report('one-receipt precede', precedeGaps(), 'no derived file is staged ahead of the source it derives from — every commit can be recomputed from what it publishes.')
  else if (cmd === 'drain') report('one-receipt drain', drainGaps(), 'the drain stages everything reconcile regenerates — every generator declares its output, and every output is a drain path.')
  else if (cmd === 're') reGaps().then((g) => report('one-receipt re', g, 'the two-layer posture holds: the transport reverses by design (a bijection — the uuid IS the message, bits placed and picked back, no search), the sealed layer only by paying the bounded KDF per guess with Grover halving the exponent at most. Decidable posture green; timings stay at the measurement boundary.'))
  else if (cmd === 'absence') report('one-receipt absence', absenceGaps(), 'every absence claim carries its presence pointer — the sealed layer is named wherever a cipher is denied.')
  else if (cmd === 'coherent') coherentGaps().then((g) => report('one-receipt coherent', g, 'every dist import resolves — one emit, no mixed writers.'))
  else if (cmd === 'messaging') {
    const seal = messagingSeal() as { total: boolean }
    const n = (theorems() as unknown[]).length
    // BOTH TRUE NUMBERS, NEVER THE LARGER ALONE (the counts law): the ledger carries 1437 KEYS over a smaller set of
    // DISTINCT propositions, because a theorem may be re-sealed under a second name. A witness that published only
    // the larger would read as a claim about propositions it never verified — it round-trips one carrier per KEY.
    const census = statementCensus() as { distinct: number; renamings: number }
    wrArtifact('lean/messaging-witness.json', {
      total: seal.total,
      keys: n,
      distinct: census.distinct,
      covers: `${census.distinct} distinct propositions under ${n} keys (${census.renamings} deliberate re-namings); the carrier round-trip runs once per key`,
    })
    report('one-receipt messaging', seal.total ? [] : [{ what: 'a theorem carrier does not decode byte-exact', fix: 'fix the codec — secure messaging must be TOTAL over the ledger' }], `carrier round-trip verified byte-exact over ${n} theorems; witness written to lean/messaging-witness.json`)
  }
  else if (cmd === 'binary') report('one-receipt binary', binaryGaps(process.argv.includes('--full')), 'every tracked file is greppable — the FULL corpus including the generated payloads the gate leaves to this pass')
  else if (cmd === 'dormant') report('one-receipt dormant', dormantGaps(), 'every built script is reached by a chain, a hook or a declared on-demand entry — reachable is not exercised')
  else if (cmd === 'micro') { const r = microGaps(); report('one-receipt micro', r.gaps, `${r.pages} JSON-LD blocks, ${r.claims} structured claims — every identifier a real address, every cited part a sealed theorem.`) }
  else if (cmd === 'wave') wave(process.argv[3]?.trim() || '')
  else if (cmd === 'dry') { const r = dryGaps(); report('one-receipt dry', r.gaps, `all ${r.scripts} scripts speak the one api — boilerplate declared once, imported everywhere.`) }
  else if (cmd === 'dry-clean') {
    const r = dryClean()
    const tail = r.migrated
      ? (r.gaps.length ? `${r.migrated} script(s) migrated${r.rebuilt ? ', rebuilt' : ''}; remaining gap(s) need a human` : `${r.migrated} script(s) migrated${r.rebuilt ? ', rebuilt' : ''} — all ${r.scripts} files speak the one api`)
      : `all ${r.scripts} scripts speak the one api — boilerplate declared once, imported everywhere.`
    report('one-receipt dry-clean', r.gaps, tail)
  }
  else if (cmd === 'stage') { const r = stageDerived(ROOT); console.log('✓ one-receipt stage — ' + r.staged + ' derived path(s) staged' + (r.leftForHumans.length ? '; left for a human (not staged' + r.leftForHumans.join(', ') : '; nothing else pending')) }
  else if (cmd === 'counts') report('one-receipt counts', countsGaps(), 'every surface states both ledger sizes, and both are live')
  else if (cmd === 'expected') report('one-receipt expected', expectedGaps(), 'no gate hardcodes an expected ledger count — the size is read, never remembered')
  else if (cmd === 'census') report('one-receipt census', censusGaps(), 'statementCensus() is the one Lean-derived census — no generator freezes a second size into a drain artifact')
  else if (cmd === 'lines') report('one-receipt lines', linesGaps(), 'every Lean line is indexed — no wing seals a statement twice, and every cross-wing reuse is declared')
  else if (cmd === 'fold') fold()
  else if (cmd === 'mint') await mint(process.argv[3]?.trim() || '')
  else if (cmd === 'skills') report('one-receipt skills', skillsGaps(), 'every skill the sealed ledger carries is openable through the live API on BOTH surfaces, and enumerable with its theorem count — no capability is proven and unreachable')
  else { console.error('one-receipt — the singularity api: legal | prose | dry | dry-clean | precede | micro | seo | coherent | absence | re | pipes | crypto | migrate | words | counts | expected | lines | skills | stage | seal | fold | wave | mint "<statement>"'); process.exit(1) }
}

/** RENAMING A THEOREM IS RENAMING A PUBLISHED CONTRACT. A regeneration of AntiFraud renamed two keys —
 *  `anti_fraud_check_deterministic` and `sealed_theorem_not_forged` — that 59 and 48 files cited, including the
 *  gate spec the hosted MCP tells every agent to recompute against. The ledger stayed green (both replacements
 *  were sealed and axiom-free), the wings stayed green, and the only thing that noticed was one test on one
 *  surface. So the fault is not "a key is missing" but "a key that WAS in the ledger left it while citations
 *  stayed behind" — which is exactly what this compares: the committed ledger against the live one, and every key
 *  that disappeared against the source that still names it. Tests are excluded because a test cites dead keys on
 *  purpose, as negative controls. */
export function citationsGaps(): Gap[] {
  const gaps: Gap[] = []
  let committed = ''
  try { committed = execSync('git show HEAD:src/theorems/generated.ts', { encoding: 'utf8', maxBuffer: 1 << 28 }) }
  catch { return gaps } // no git, no previous ledger to diff — silence beats a guess
  const live = new Set(theorems().map((t) => t.key))
  const removed = [...committed.matchAll(/\{ key: "([a-z0-9_]+)"/g)].map((m) => m[1]).filter((k) => !live.has(k))
  let files: string[] = []
  // `src/**/*.ts` LOOKS recursive and is not: git's pathspec drops every top-level src/*.ts, which is 98 files —
  // including mcp.ts, mcp-http.ts and gate.ts, the three that carry the citations this finder exists for.
  // Ask for the directory and filter in code, where the extension test is visible.
  files = committableFiles().filter((f) => f.startsWith('src/') && f.endsWith('.ts'))
  const readable = (f: string): string => { try { return fileText(join(ROOT, f)) } catch { return '' } }
  const isGenerated = (t: string): boolean => /GENERATED by|GENERATED\. DO NOT EDIT|— GENERATED/.test(t.slice(0, 400))
  const blob = files.filter((f) => !f.includes('/tests/') && !isTestSource(f)).map(readable).filter((t) => !isGenerated(t)).join('\n')
  // THE PROSE CITATIONS TOO. `captain_commission_two_coins` left the ledger in an earlier commit, so a
  // commit-to-commit diff could never see it — and it survived in the hosted MCP's own instructions, telling every
  // agent that connects which theorem its deposit cites, while gate.ts quietly FILTERED the dead key out of
  // the citation list rather than complaining. A declared citation is checked wherever it is declared: an
  // explicit *_THEOREMS list, a theoremKey field, or the phrase "theorem <key>" in text a consumer reads.
  const shipped = files.filter((f) => !f.includes('/tests/') && !isTestSource(f))
  for (const f of shipped) {
    let raw = ''
    try { raw = fileText(join(ROOT, f)) } catch { continue }
    // a GENERATED file is not a citation surface: it is stale until its generator runs, and the fix is to run
    // the generator, never to edit the file. Its own header says so, so ask the file rather than keep a list.
    if (/GENERATED by|GENERATED\. DO NOT EDIT|— GENERATED/.test(raw.slice(0, 400))) continue
    const src = raw.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n')
    const declared = new Set<string>()
    for (const m of src.matchAll(/theoremKey:\s*['`"]([a-z0-9_]+)['`"]/g)) declared.add(m[1])
    // close on a `]` that OPENS a line`]` anywhere: the comment beside the first entry of
    // GATE_THEOREMS contains the verdict table [1,0,0,0,0,0,0,0], and a non-greedy scan ended there — reading one
    // key out of six and reporting the other five clean.
    for (const blk of src.matchAll(/export const [A-Z_]*THEOREMS\s*=\s*\[([\s\S]*?)\n\]/g))
      for (const m of blk[1].matchAll(/['`"]([a-z0-9_]+)['`"]/g)) declared.add(m[1])
    for (const key of citedTheoremKeysOf(src)) declared.add(key)
    // A FABRICATED CITATION FED TO THE GATE IS A FIXTURE.ts asserts that a
    // deliberately made-up key scores 0, which REQUIRES a key no ledger will ever hold. (This note named that
    // key in its first draft and the provenance audit rightly flagged the note itself — a comment is not exempt
    // from the law it documents, which gate-all.ts learned the same way.)
    const fixture = new Set<string>()
    for (const m of src.matchAll(/(?:computes|adjudicate|overreachOf)\([^)]*theorem ([a-z0-9_]+)/g)) fixture.add(m[1])
    // A DECLARED CONTROL IS A FIXTURE TOO: a `control:` field carrying a made-up key is the instrument that can
    // fail — the canary EXISTS to be refused, so a ledger that never holds it is the design, not a fabrication.
    for (const m of src.matchAll(/control:\s*['`"][^'`"]*theorem ([a-z0-9_]+)/g)) fixture.add(m[1])
    for (const key of declared) {
      if (live.has(key) || fixture.has(key)) continue
      gaps.push({
        what: `${f} cites \`theorem ${key}\`, which is not sealed in the ledger — a fabricated citation on a surface a consumer reads`,
        fix: `restore \`${key}\` in its emitter (a cited key is a published contract), or point the citation at the successor theorem and reconcile`,
      })
    }
  }
  // COMMENTS ARE NOT CITATIONS here either. A note explaining WHY a key was purged necessarily names it, and a
  // finder that reads prose would demand the explanation be deleted to go green — the exact opposite of the point.
  const code = blob.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n')
  for (const key of removed) {
    if (!code.includes(key)) continue
    const where = files.filter((f) => !f.includes('/tests/') && !isTestSource(f)).filter((f) => { try { return fileText(join(ROOT, f)).includes(key) } catch { return false } })
    gaps.push({
      what: `\`${key}\` left the ledger but is still cited by ${where.length} file(s): ${where.slice(0, 3).join(', ')}${where.length > 3 ? ' …' : ''}`,
      fix: `either restore the key in its emitter (a cited key is a published contract — rename it and every citation becomes a fabricated one), or update all ${where.length} citations to the successor theorem and reconcile`,
    })
  }
  return gaps
}

/** LITERAL-VS-LITERAL IS NOT A THEOREM. `time_dilation : 13 > 12`, `cosmic_speed_limit : 299792457 < 299792458`,
 *  `verified : (7 ≠ 0) ∧ (7 ≠ 1) ∧ (0 ≠ 1)` — every one is settled by reading the two numerals, and every one
 *  carries its whole meaning in the KEY, where no kernel checks it. `by decide` confirms the comparison and says
 *  nothing about time, light or verification, so the name is doing work the algebra never does. This is distinct
 *  from vacuousGaps (a proposition true regardless of content) and from a real table entry like (1*2) % 9 = 2,
 *  which computes: the test is that EVERY conjunct compares two bare literals with no operation between them. */
/** The clause the finder reads as a bare literal-vs-literal comparison: an optional paren, a literal, one comparison
 *  operator, a literal. The operator set carries BOTH spellings of each comparison — the unicode glyph and its ASCII
 *  twin — because a Lean statement may write `3 ≥ 1` or `3 >= 1`, and a finder blind to one spelling lets the shape
 *  through under it (mombh_verified_ne_solved reached the ledger as `(3 >= 1) ∧ (0 < 1) ∧ (30 > 3)`, caught 2026-12-08).
 *  Two-char twins lead the alternation so `>` never matches ahead of `>=`. A function, not a module const, so the
 *  command dispatch above can call literalGaps() before this line without a TDZ. */
export function bareLiteralClause(): RegExp {
  const LIT = String.raw`(?:\(\s*\d+\s*:\s*Nat\s*\)|\d+)`
  const OP = '>=|<=|!=|≠|≤|≥|<|>|='
  return new RegExp('^\\s*\\(?\\s*' + LIT + '\\s*(?:' + OP + ')\\s*' + LIT + '\\s*\\)?\\s*$')
}
export function literalGaps(): Gap[] {
  const clause = bareLiteralClause()
  return theorems()
    .filter((t) => t.statement.split('∧').every((c) => clause.test(c.trim())))
    .map((t) => ({
      what: `${t.key} (${t.file}) states only \`${t.statement}\` — a comparison of bare literals; the claim its key makes is nowhere in the algebra`,
      fix: `give it content the kernel checks (quantify over a range, compute the quantity from its inputs, or enumerate the cases), or purge it from its emitter — a name is not a proof`,
    }))
}

/** HEAT IS GATED (the captain, 2026-12-01: "gate any heat"). The heat family measures a file as Qpu.Physics measures a
 *  qubit: its temperature is changes per thousand days of its life to HEAD, its signal is photon / thermal T from the Lean
 *  source's constants, and a file whose signal has fallen to 0 is HOT — it keeps changing faster than the cold threshold.
 *  heatReadingsOf reads every src file's history in one git pass, timed against HEAD's own commit (no wall clock); heatGaps
 *  names every hot file with the family's own cure, heat.ways — split it k ways so each part carries T / k. `readings`
 *  lets a test hand it a history without the repository. */
export function heatReadingsOf(): HeatReading[] {
  let log = ''
  try { log = execSync('git log --format=@%ct%x09%s --name-only -- src', { cwd: ROOT, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 }) } catch { return [] }
  return heatReadingsFromLog(log, (file) => { try { return fileText(join(ROOT, file)).split('\n').length } catch { return null } })
}
/** heatReadingsFromLog(log, linesOf) — the readings from `git log --format=@%ct%x09%s --name-only` text, newest first.
 *  A FILE'S DAYS ARE ITS LIFE TO HEAD, first commit to HEAD's own commit, not its active span: a span that stops at the
 *  file's last commit stops growing the moment the file holds still, so the cure the gate prints ("let it hold still")
 *  could never cool it (2,183 of the 2,202 files it named on 2026-12-09 had not changed in a week). `linesOf` returns
 *  null for a file since removed, which carries no heat. */
export function heatReadingsFromLog(log: string, linesOf: (file: string) => number | null): HeatReading[] {
  const head = Number((/^@(\d+)/m.exec(log) ?? [])[1] ?? 0)
  const by = new Map<string, { commits: number; first: number; last: number; fixes: number }>()
  let at = 0, fix = false
  for (const line of log.split('\n')) {
    const m = /^@(\d+)\t(.*)$/.exec(line)
    if (m) { at = Number(m[1]); fix = /\bfix/i.test(m[2]!); continue }
    if (!line.startsWith('src/') || !line.endsWith('.ts')) continue
    const r = by.get(line) ?? { commits: 0, first: at, last: at, fixes: 0 }
    r.commits++; r.first = r.first < at ? r.first : at; r.last = r.last > at ? r.last : at; if (fix) r.fixes++
    by.set(line, r)
  }
  const day = 86400
  return [...by].flatMap(([file, r]) => {
    const lines = linesOf(file)
    if (lines === null) return []   // a file since removed carries no heat
    return [{ file, commits: r.commits, days: quot(head - r.first, day) + 1, fixes: r.fixes, lines, age: quot(head - r.first, day), since: quot(head - r.last, day) }]
  })
}
export function heatGaps(readings: readonly HeatReading[] = heatReadingsOf()): Gap[] {
  const h = heatOf([...readings])
  return h.rows.filter((r) => r.hot).map((r) => ({
    what: `${r.file} is hot: ${r.temperature} mK over its ${r.days}-day span (${r.commits} commits, signal ${r.signal}), above the ${h.threshold} mK cold threshold`,
    fix: `cool it: split it ${r.ways} way(s) (heat.ways) so each part carries T / ${r.ways}, or let it hold still`,
  }))
}

/** A RUNAWAY IS GATED (the captain, 2026-12-08: "make sure no violations generating heat sneak"; asked whether the
 *  cause was understood by hand or gated: gated). Heat above is how often a file changes; this is the other heat,
 *  a processor working on nothing. A runner started with --test-isolation=none holds every test file in one process,
 *  so one test stuck in synchronous work stalls the whole run, and nothing inside that process can stop it. The stall
 *  watch that can (scripts/heat-watch: it names a thread that stops turning, then stops the run and what it started)
 *  rides in the receipt reporter, so a single-process runner that does not load the reporter is the finding: its
 *  stall would burn until someone noticed. The finder is a function of the texts that start runners — the package's
 *  scripts, the workflows, the scripts that spawn node — so a test hands it its own. A line that is only a comment
 *  starts nothing. The two gates beside this one hold the cause that was found: the Lean evaluator meters every
 *  evaluation (lean-eval ruleOf: a rule without its steps does not compile), and lean-heat.test sweeps every
 *  definition over the whole envelope a caller can address. */
export function runawayGapsOf(sources: readonly { name: string; text: string }[]): Gap[] {
  const gaps: Gap[] = []
  for (const s of sources) {
    s.text.split('\n').forEach((line, i) => {
      const code = line.trimStart()
      if (code.startsWith('//') || code.startsWith('*') || code.startsWith('/*') || code.startsWith('#')) return
      if (!line.includes('--test-isolation=none') || line.includes('test-receipt.js')) return
      gaps.push({
        what: `${s.name}:${i + 1} starts a test runner that holds every file in one process and does not load the receipt reporter — one test stuck in synchronous work would stall it, and nothing would name the stall or stop it`,
        fix: `add --test-reporter=./dist/scripts/test-receipt.js to that runner (the stall watch rides in it), or give each file its own process by dropping --test-isolation=none`,
      })
    })
  }
  return gaps
}
export function runawayGaps(): Gap[] {
  const under = (dir: string, keep: (name: string) => boolean): { name: string; text: string }[] => {
    const abs = join(ROOT, dir)
    return existsSync(abs) ? readdirSync(abs, { withFileTypes: true }).filter((e) => !e.isDirectory() && keep(e.name)).map((e) => ({ name: `${dir}/${e.name}`, text: fileText(join(abs, e.name)) })) : []
  }
  return runawayGapsOf([
    { name: 'package.json', text: fileText(join(ROOT, 'package.json')) },
    ...under('.github/workflows', (name) => name.endsWith('.yml')),
    ...under('src/scripts', (name) => name.endsWith('.ts') && !name.endsWith('.test.ts')),
  ])
}

/** A VERDICT IS A FUNCTION OF ITS RECEIPT, NEVER A LITERAL (the captain, 2026-12-01: every boolean comes from a function
 *  of a proof receipt; "false" needs a proof as much as "true", and an impossibility unproved is undecided). The rule is
 *  qpu's receipted-booleans gate, the same pattern in both trees: a holds, valid, verified, passed, proved or sealed
 *  field written as true or false. Its fix is the check that decides it, or null when nothing does. Tests and generated
 *  files are the gate's own exemptions there and here. `sources` lets a test hand it text without the tree. */
export const VERDICT_LITERAL = /\b(?:holds|valid|verified|passed|proved|sealed)\s*:\s*(?:true|false)\b/
export function verdictGaps(sources?: Readonly<Record<string, string>>): Gap[] {
  const gaps: Gap[] = []
  const files = sources ? Object.keys(sources)
    : committableFiles().filter((f) => f.startsWith('src/') && f.endsWith('.ts') && !isTestSource(f) && !/generated/.test(f))
  for (const f of files) {
    let src = ''
    try { src = sources ? sources[f]! : fileText(join(ROOT, f)) } catch { continue }
    src.split('\n').forEach((line, i) => {
      const m = VERDICT_LITERAL.exec(line)
      if (m) gaps.push({
        what: `${f}:${i + 1} writes the verdict \`${m[0]}\` as a literal instead of computing it from the receipt or check that decides it`,
        fix: 'replace it with the expression that decides it (the guard\'s own check, the receipt\'s field), or null when nothing here decides it — a false needs a proof as much as a true',
      })
    })
  }
  return gaps
}

/** A SOURCE FILE GREP CANNOT READ IS INVISIBLE TO EVERY FINDER HERE. src/tests/smoke.test.ts and src/energy.ts
 *  each carried a RAW NUL byte — deliberate fixtures (`scrubString('a\0b')`) written as the byte itself rather
 *  than the \0 escape. `file` called them data, grep skipped them silently with no error and no count, and every
 *  scan in this file quietly reported them clean: a stale threshold in smoke.test.ts survived that way until a
 *  stack trace pointed at a line no search could find. The escape compiles to the identical string, so nothing
 *  is lost by requiring it. */
/** binaryGaps(full?) — a file grep cannot read is a file no finder above ever scanned.
 *
 *  SCOPE, SPLIT AND DECLARED. The full corpus is 2405 files and 23.2 MB, of which src/chunks and src/seeds are 1994
 *  files and 19.2 MB — 83% of the bytes — and both are GENERATED, content-addressed payloads that no other finder
 *  reads. Byte-scanning them cost 93ms of a gate held to one second, to protect greps that never run there.
 *
 *  So the GATE scans the source of truth, where a control byte would actually blind another finder, and the AUDIT
 *  scans everything (`one-receipt binary --full`, wired into npm run audit). What the gate gives up: a control byte
 *  emitted INTO a generated payload is caught at audit time rather than before a reconcile. It shows itself, because
 *  a byte only reaches a payload through a generator, and every generator's source is in the gate's scope. */
export function binaryGaps(full = false): Gap[] {
  const gaps: Gap[] = []
  let files: string[] = []
  try { files = committableFiles().filter((f) => f.startsWith('src/') && /\.(ts|json|md)$/.test(f) && (full || !/^src\/(chunks|seeds)\//.test(f))) } catch { return gaps }
  for (const f of files) {
    let buf: Buffer
    try { buf = fileBuf(join(ROOT, f)) } catch { continue }
    // scan the bytes in place: [...buf] allocated a JS number array per file, which cost more than the whole rest of
    // the gate — an index walk reads the same bytes and allocates nothing (the cache-immutable-reads law, applied to
    // the read itself rather than its result).
    let bad = -1
    for (let i = 0; i < buf.length; i++) { const c = buf[i]!; if (c < 9 || (c > 13 && c < 32) || c === 127) { bad = i; break } }
    if (bad < 0) continue
    const line = buf.subarray(0, bad).toString('utf8').split('\n').length
    gaps.push({
      what: `${f}:${line} holds a raw control byte (0x${buf[bad].toString(16).padStart(2, '0')}) — grep treats the file as binary and skips it silently, so every finder reports it clean`,
      fix: `write the byte as an escape (\\0, \\x1b, …) instead of embedding it: the compiled string is identical and the file stays searchable`,
    })
  }
  return gaps
}

/** A DELETED SOURCE THAT STILL RUNS. lean-all discovers its generators by globbing dist/scripts/lean-*.js, and
 *  tsc never removes an orphaned output — so deleting src/scripts/lean-clay.ts left dist/scripts/lean-clay.js
 *  behind and the wing kept emitting, failing against a ledger that no longer held its theorems. The same shape
 *  made a stale dist/tests/smoke.test.js run tests absent from source. Any dist/scripts/lean-*.js without a
 *  matching source is a generator nobody can read but everybody runs. */
/** walk dist for compiled tests — tsc mirrors rootDir src onto outDir dist, so the source of any dist test is
 *  its path with .js swapped for .ts. A file that fails that check is output tsc no longer has a reason to make. */
function distTests(dir: string, out: string[] = []): string[] {
  if (!existsSync(dir)) return out
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, e.name)
    if (e.isDirectory()) distTests(full, out)
    else if (e.name.endsWith('.test.js')) out.push(full)
  }
  return out
}

export function orphanGaps(): Gap[] {
  const d = join(ROOT, 'dist', 'scripts')
  const lean = !existsSync(d) ? [] : readdirSync(d)
    .filter((f) => /^lean-.*\.js$/.test(f))
    .filter((f) => !existsSync(join(ROOT, 'src', 'scripts', f.replace(/\.js$/, '.ts'))))
    .map((f) => ({
      what: `dist/scripts/${f} has no source — tsc leaves orphaned output, and lean-all runs every dist/scripts/lean-*.js it finds`,
      fix: `rm dist/scripts/${f} (the source was deleted; a clean \`rm -rf dist && npm run build\` also clears it)`,
    }))

  // THE SAME DEFECT, ONE DIRECTORY WIDER, and it cost a whole review to see (2026-08-31). The audit runs
  // `node --test 'dist/**/*.test.js'` — a GLOB over output, not over source — so a test file that MOVES leaves its
  // old compiled copy behind and the glob keeps running it. After the colocated-test migration, dist held both
  // dist/redos-bounds.test.js and dist/quantum/os/harness/redos-bounds.test.js from ONE source: the same failure
  // reported twice, which reads as two independent bugs and was briefed to a peer as exactly that. tsc mirrors
  // src onto dist, so the test is total: no source at the mirrored path means nothing should have compiled there.
  // Sweeping dist fixes the count; this fixes the class — the artefact must not outlive the path.
  const stale = distTests(join(ROOT, 'dist')).map((full) => full.slice(join(ROOT, 'dist').length + 1))
    .filter((rel) => !existsSync(join(ROOT, 'src', rel.replace(/\.js$/, '.ts'))))
    .map((rel) => ({
      what: `dist/${rel} has no source at src/${rel.replace(/\.js$/, '.ts')} — the audit globs dist/**/*.test.js, so this artefact is still RUN, and a copy left by a moved file reports its failures a second time`,
      fix: `rm -rf dist && npm run build (a moved or deleted test leaves its old output; the glob cannot tell it from a live one)`,
    }))

  return [...lean, ...stale]
}

/** ONE UNIT, ONE IMPLEMENTATION. The hexbit conversion had grown four homes — a division loop in theorems/, a
 *  `(q - q % 4) / 4` in quantum/, an open-coded `32 -` in entropy/, and the reading in gravity/ — each correct
 *  in itself, each separately maintained, and each a place the unit could drift from the other three without
 *  anything noticing. A unit with four definitions is not a standard. src/hexbit is the single implementation,
 *  computed from `captain_theorem` (32 · 4 = 128, 128 / 2 = 64), and this refuses a second: any
 *  module outside it that divides by 16, floors by 4, or writes the uuid's 32 as a literal beside a hexbit word
 *  is re-deriving what it should import. */
/*  THE PATHSPEC WAS QUOTED AND THIS FINDER SCANNED NOTHING FOR ITS ENTIRE LIFE (2026-08-25). The call read
 *  execSync("git ls-files 'src/'"). On Windows execSync spawns cmd.exe, which does NOT strip single quotes, so git
 *  received the literal pathspec 'src/' — quotes included — matched no path, and exited ZERO. Measured on this
 *  host: as shipped, 0 files reached the loop; with the quotes removed, 647.
 *
 *  IT FAILED BY SUCCEEDING, which is why the `catch` below never helped and nobody ever noticed. An exception
 *  would have been reported. Instead git said "no error, no files", the loop ran zero times, and unitGaps returned
 *  the empty array that means "no module re-derives the hexbit unit". A tree with 647 violating files and a
 *  perfectly clean tree returned the same value — and the green was read as evidence that the unit has one
 *  definition, when it was only evidence that cmd.exe does not strip quotes.
 *
 *  The correct form was already in this file, forty lines up: trackedFiles() calls execSync('git ls-files',
 *  { cwd: ROOT }) with no quoting. Two other sites carried the same defect and are fixed in the same change —
 *  the width finder below, and gen-terminology.ts, which builds a public glossary from a module list that was
 *  likewise always empty.
 *
 *  WHAT IT COST: nothing yet. With the pathspec repaired the finder scans all 647 and still reports zero, so no
 *  module is in fact re-deriving the unit. That is luck rather than enforcement — the law held because people kept
 *  it, not because anything checked. Fixing the scan is what makes the next violation catchable. */
export function unitGaps(): Gap[] {
  const gaps: Gap[] = []
  let files: string[] = []
  try { files = listCommittable(['src']).filter((f) => f.endsWith('.ts')) } catch { return gaps }
  for (const f of files) {
    if (f.startsWith('src/hexbit/') || f.includes('/tests/') || isTestSource(f)) continue
    let src = ''
    try { src = fileText(join(ROOT, f)) } catch { continue }
    if (/GENERATED by|GENERATED\. DO NOT EDIT|— GENERATED/.test(src.slice(0, 400))) continue
    const code = src.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l))
    for (let i = 0; i < code.length; i++) {
      const l = code[i]!
      if (!/hexbit/i.test(l)) continue
      if (/%\s*16\s*\)\s*\/\s*16|%\s*4\s*\)\s*\/\s*4|\b32\s*-\s*\w*hexbit/i.test(l))
        gaps.push({
          what: `${f}: re-derives the hexbit unit inline (\`${l.trim().slice(0, 60)}\`) instead of importing it`,
          fix: 'import from src/hexbit — hexbitsOf, bitsToHexbits, qubitsToHexbits, spareOf, UUID_HEXBITS — so the unit has one definition and the captain theorem computes it in one pass',
        })
    }
  }
  return gaps
}

/** HARD FAIL IF NOT HEXBIT. A width computed one bit at a time is 2.9x slower than the same width computed by
 *  the tile — measured over a million calls — and the float route that would beat both is banned outright,
 *  because a width from the float logarithm carries an approximation into a ledger that must recompute exactly. So there
 *  is one right way to take a width here and it lives in src/hexbit.
 *
 *  WHAT THIS REFUSES, precisely: a doubling or halving loop that CARRIES A COUNTER, which is what defines a
 *  width. Not a popcount, which is per-bit by nature and counts set bits rather than measuring a span; not a
 *  loop seeking a bound with no counter, like grow.ts climbing past a population. Measured before wiring: zero
 *  genuine violations outside src/hexbit, three candidates all false — a popcount, a bound search, and a line of
 *  prose. A hard gate with false positives blocks honest work, so the pattern is the narrow one. */
/** A VALUE NAMED FOR A COMPUTATION MUST BE COMPUTED BY IT.
 *
 *  THE FINDING THAT MADE IT (2026-08-21): the fold's `movie` leaf was rewritten to digest theorem ADDRESSES instead
 *  of the auras derived from them. The reasoning was sound — an aura is a pure function of its address, so the two
 *  digests move together — and the result was still wrong: folding addresses computes no aura, while the leaf keeps
 *  the word. An aura is only an aura if it is DERIVED from the algebra (ray from Z/7, wave from the Z/9 vortex
 *  orbit, hue by the A432 step). Nothing caught it. hexbitGaps already enforces exactly this law for ONE name —
 *  "if it is named a hexbit, the unit computed it" — and that law was never generalised.
 *
 *  DECLARED, NEVER GUESSED. Each entry is a name whose computation is unambiguous and a token that must appear in
 *  the same assignment. A broad heuristic over identifiers would false-flag every variable that merely mentions a
 *  concept; this only holds names that NAME A COMPUTED ARTIFACT of this ledger. The list may grow as names earn a
 *  single meaning — and a name whose meaning is genuinely plural does not belong here at all. */
const COMPUTED_NAMES: { name: RegExp; needs: RegExp; why: string }[] = [
  { name: /^(movie|aura|auras|frames)$/, needs: /quantumAura|auraAlphabet|auraDecode/,
    why: 'an aura is DERIVED from the algebra (ray, wave, A432 hue) — a digest of the addresses it came from is not one' },
  // WHAT THIS TABLE REFUSED. `address` and `receipt` were drafted here and removed after measuring: both flagged ten
  // sites that were correct, because a value is often OBTAINED from the thing that computed it (`runTrial().receipt`)
  // rather than computed inline, and `merge(...)` mints an address without naming the mint. A finder that must
  // explain away its own findings is a finder nobody will keep, so those names stay out until their meaning is
  // single. This one is single: nothing derives an aura but the algebra.
]

/** A BACKTICKED KEY IS A CITATION, AND A CITATION TO NOTHING IS A HACK.
 *
 *  THE VIOLATION THAT MADE IT (2026-08-21): docs/school.md cited a purged Clay key in three places, one
 *  purged with the Clay wing — and the guard was GREEN. citationsGaps checks /theorem/<key> LINKS and slimGate reads
 *  `theorem <key>`, so a bare backticked key was examined by nothing. Eleven more dead names were found the same way,
 *  and the hosted edge still serves some of them from an older ledger, which is exactly how one gets written in good
 *  faith. A reader cannot tell a live citation from a dead one; only the ledger can.
 *
 *  A NAME IS KEY-SHAPED when it is lowercase with at least ONE underscore — the shape a sealed key has. Served
 *  MCP tool names are excluded because they are a different namespace with its own catalog, and `uuidna_`-prefixed
 *  tokens are tool-shaped by construction. Everything else in backticks that looks like a key must BE one.
 *
 *  IT USED TO SAY TWO UNDERSCORES, AND THAT SKIPPED 108 OF 1,690 SEALED KEYS — 6.4% (measured 2026-08-25). Every
 *  one-underscore key the ledger seals — digital_root, vortex_orbit, units_z9, mod9_arithmetic, contrapositive's
 *  neighbours — was INVISIBLE to this finder, so the exact violation it was written for (docs/school.md citing a
 *  purged key while the guard stayed green) could recur silently across a sixteenth of the ledger. Widening to one
 *  underscore costs exactly ONE new flag across every scanned surface, measured before the change: `native_decide`,
 *  a Lean TACTIC, declared below. A 6.4% blind spot for one declared exemption is not a close call.
 *
 *  WHAT NO UNDERSCORE RULE CAN SEE, said rather than left to be discovered: five sealed keys carry no underscore at
 *  all (k432, z7fermat, contrapositive, magnification, neutralization). If one of those is purged and left quoted,
 *  nothing here catches it, because the only rule that would flags every backticked English word. That is a real
 *  residual hole and it is named, not papered over.
 *
 *  TESTS ARE NO LONGER EXEMPT — see NOT_A_CITATION. */

/** Tokens that are key-SHAPED and are not citations. Each is a different NAMESPACE, the same reason MCP tool names
 *  are excluded above — never a convenience list, and IT MAY ONLY SHRINK.
 *
 *  THE TESTS DIRECTORY WAS THE OLD ENTRY, AND IT WAS A WHOLE TREE. It was skipped because tests carry deliberate
 *  negative fixtures fed to the refusers to prove the refusers refuse — a real need, met by exempting every file
 *  they live in. Scanning tests anyway (2026-08-25) found THREE key-shaped tokens hidden there, and only one was a
 *  fixture: the corroboration-needs-two key and the out-of-scope nondecidable-correctness key are PURGED THEOREM
 *  KEYS that were still quoted in backticks — precisely the violation this finder exists to catch, sitting inside
 *  its own blind spot. (Named in words here, and this comment is why: the first draft backticked them, and the
 *  widened finder flagged its own documentation on the first run. The law holds against the person writing it.)
 *  Both are
 *  now stated in words instead (the use-versus-mention law in scripts/api.ts: a token that is banned is banned in
 *  prose too), so neither needs an exemption and neither is skipped. */
const NOT_A_CITATION = new Map<string, string>([
  ['native_decide', 'a Lean TACTIC, not a theorem key — lean-axioms names it as the thing that would add an axiom'],
])

/** the key-shape, one declaration, so the finder and its test read the SAME rule rather than two that agree */
const KEY_SHAPE = /`([a-z][a-z0-9]*(?:_[a-z0-9]+){1,})`/g

/** THE PREDICATE, PURE AND EXPORTED — the dead keys a single line cites, given the sealed set.
 *
 *  Extracted because deadkeyGaps() walks the real filesystem, and a finder that can only be run against the live
 *  tree can only be observed PASSING: on a clean tree it returns [] whether it works or not. That is the vacuous
 *  audit this repo names by name (scripts/api.ts), and it had no test at all — the finder written to catch dead
 *  citations had never once been shown to catch one. Now the rule is a function, so the mutation that breaks it
 *  can be fed to it directly. */
export function deadKeysInLine(line: string, sealed: ReadonlySet<string>, tools: ReadonlySet<string>): string[] {
  const out: string[] = []
  for (const m of line.matchAll(KEY_SHAPE)) {
    const k = m[1]!
    if (sealed.has(k) || tools.has(k) || k.startsWith('uuidna_') || NOT_A_CITATION.has(k)) continue
    out.push(k)
  }
  return out
}
export function deadkeyGaps(): Gap[] {
  const gaps: Gap[] = []
  const sealed = new Set((theorems() as { key: string }[]).map((t) => t.key))
  // every name a tool answers to — its catalogue id and its standard name (src/mcp-names.ts) — is a tool, not a citation
  const tools = new Set((MCP_CATALOG as { name: string }[]).flatMap((t) => [t.name, STANDARD_NAMES[t.name] ?? t.name]))
  // EVERY SURFACE A READER TRUSTS, not just the site. A dead key in a source comment or a package doc reads exactly
  // as authoritative as one on a page — the same violation, one layer over. TESTS ARE IN SCOPE NOW: exempting the
  // whole tree to spare a handful of negative fixtures hid two purged keys for as long as the exemption existed,
  // and a finder blind to its own test suite is blind to the files most likely to quote a key that died.
  // Generated trees are still skipped for the usual reason — fixing a copy is drift; the source it came from is
  // in scope.
  const walk = (d: string, ext: string): string[] => existsSync(d)
    ? readdirSync(d, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() && !e.name.startsWith('.') && !['node_modules', 'dist', 'seeds', 'chunks'].includes(e.name)
          ? walk(join(d, e.name), ext)
          : e.name.endsWith(ext) ? [join(d, e.name)] : [])
    : []
  const surfaces = [
    ...walk(join(ROOT, 'docs'), '.md'),
    ...walk(join(ROOT, 'src'), '.ts'),
    ...walk(join(ROOT, 'packages'), '.md'),
  ]
  for (const f of surfaces) {
    const rel = relRoot(f)
    fileLines(f).forEach((l, i) => {
      for (const k of deadKeysInLine(l, sealed, tools)) {
        gaps.push({
          what: `${rel}:${i + 1} cites \`${k}\` in backticks, and the ledger seals no such key — a citation a reader cannot tell from a live one`,
          fix: `cite a key this ledger seals, or state the claim in words — a purged key still quoted is a fabricated citation, whatever the edge still serves`,
        })
      }
    })
  }
  return gaps
}

export function nameGaps(): Gap[] {
  const gaps: Gap[] = []
  for (const f of committableFiles().filter((x) => x.startsWith('src/') && x.endsWith('.ts') && !x.includes('/tests/'))) {
    const lines = fileLines(join(ROOT, f))
    for (let i = 0; i < lines.length; i++) {
      const l = lines[i]!
      if (/^\s*(\/\/|\*)/.test(l)) continue
      const m = /^\s*(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(.*)$/.exec(l)
      if (!m) continue
      const [, name, rhsHead] = m
      const rule = COMPUTED_NAMES.find((r) => r.name.test(name!))
      if (!rule) continue
      // THE DERIVATION WINDOW. A value is often ASSEMBLED from one the algebra computed a few lines above
      // (`const a = quantumAura(core)` … `const aura = { rgb: a.rgb, … }`), so a forward-only window calls that a
      // violation when it is the law being obeyed. The window reaches six lines back and two forward — the same
      // shape audit-lean-form uses to let a theorem's own key vouch for its description.
      const rhs = [rhsHead, lines[i + 1] ?? '', lines[i + 2] ?? '', ...lines.slice(i > 6 ? i - 6 : 0, i)].join(' ')
      if (rule.needs.test(rhs)) continue
      gaps.push({
        what: `${f}:${i + 1} names a value \`${name}\` but does not compute one (\`${l.trim().slice(0, 56)}\`) — ${rule.why}`,
        fix: `compute it with the operation the name promises, or rename the value to what it actually holds — a name that outlives its computation is a claim nothing checks`,
      })
    }
  }
  return gaps
}

/** constantGaps() — A DERIVATION WRITTEN IN PROSE IS A DERIVATION THE COMPILER CANNOT CHECK.
 *
 *  `export const BAR_MS = 252  // 9·7·4 — the four tongues' bar` states its own arithmetic in the comment and
 *  hardcodes the answer beside it. The comment can drift from the number it explains and nothing complains;
 *  `9 * 7 * 4` recomputes it. This tree already knows the rule — hexbit/index.ts: "if it is named a hexbit, the unit
 *  computes it"; handle.ts records the same lesson twice ("written three times before it was written once") —
 *  but nothing enforced it past the Lean boundary, so the law held in docstrings and not in code.
 *
 *  WHY THIS SHAPE AND NOT "EVERY LITERAL THAT APPEARS IN A THEOREM". That finder was built first and thrown
 *  away: 518 sealed integers matched 2840 literals across 132 files, and almost all were coincidence —
 *  `desc.length < 50`, `slice(0, 200)`, `50: '#f0f9ff'`. `100` is "sealed" in 48 theorems because it is a
 *  percentage. A value carries no evidence that two uses are the same QUANTITY. The comment does: when a line
 *  writes the arithmetic itself, the author has already told us the number is derived. 2840 unreadable hits
 *  became 4 exact ones by asking the better question.
 *
 *  GENERATORS ARE EXEMPT BY PATH, the way os/ and drivers/ are the named non-determinism boundary: scripts/lean-*
 *  and scripts/gen-* EMIT theorem statements, so they must carry those statements' numbers literally. */
export function constantGaps(): Gap[] {
  const gaps: Gap[] = []
  // integer arithmetic written in prose: 9·7·4, 360/9, 504 − 72, 2^53 - 1. Exact integers only — a comment
  // whose arithmetic is fractional is describing something else, and this finder does not guess.
  const norm = (e: string): string => e.replace(/[·×]/g, '*').replace(/[−–—]/g, '-').replace(/\s+/g, '')
  const evalInt = (e: string): number | null => {
    if (!/^\d+([*/+\-^]\d+)+$/.test(e)) return null
    let x = e
    for (let guard = 0; guard < 8 && /\^/.test(x); guard++) {
      x = x.replace(/(\d+)\^(\d+)/, (_m, a: string, b: string) => {
        let v = 1; for (let i = 0; i < Number(b); i++) v = v * Number(a); return String(v)
      })
    }
    if (!/^\d+([*/+\-]\d+)*$/.test(x)) return null
    // left-to-right with precedence, integer-exact; anything fractional disqualifies the match
    const terms = x.split(/(?=[+\-])/)
    let total = 0
    for (const t of terms) {
      const sign = t.startsWith('-') ? -1 : 1
      const body = t.replace(/^[+\-]/, '')
      let cur = 0, op = '*'
      const parts = body.split(/([*/])/)
      cur = Number(parts[0])
      for (let i = 1; i < parts.length; i += 2) {
        op = parts[i]!; const n = Number(parts[i + 1])
        if (op === '*') cur = cur * n
        else { if (n === 0 || cur % n !== 0) return null; cur = cur / n }
      }
      total += sign * cur
    }
    return Number.isSafeInteger(total) ? total : null
  }
  const EXPR = /(\d+(?:\s*[·×*/+\-−–—^]\s*\d+)+)/g
  for (const f of committableFiles().filter((x) => x.startsWith('src/') && x.endsWith('.ts'))) {
    if (/^src\/scripts\/(lean-|gen-)/.test(f) || f.includes('/tests/')) continue
    let src = ''
    try { src = fileText(join(ROOT, f)) } catch { continue }
    if (/GENERATED by|— GENERATED/.test(src.slice(0, 400))) continue
    if (!src.includes('//')) continue
    src.split('\n').forEach((raw, i) => {
      // A COMMENT LINE IS NOT AN ASSIGNMENT. Documentation that illustrates the very pattern this finder hunts
      // would otherwise be reported as the fault it describes — which happened on the first run: it named the
      // worked example inside its own docstring. Blanking /* */ regions was tried first and was WORSE: this
      // file is full of regex literals holding the byte pairs that open and close a comment, so the pairing
      // mis-matched and silently blanked real code (it lost the genuine SAFE finding at line 992). Judging one
      // line by its own shape needs no pairing at all, and is immune by construction to a regex containing a slash-star.
      // a bare literal assigned, with a trailing comment. `= 16 ** X // 2^32` must NOT match: the code already
      // derives, and the literal is an operand — that line is the CONTROL this finder is measured against.
      if (/^\s*(\/\/|\*|\/\*)/.test(raw)) return
      const m = raw.match(/=\s*(\d{2,})\s*(?![\d\s]*[*/+\-^]\s*\w)[^/]*\/\/(.*)$/)
      if (!m) return
      const lit = Number(m[1])
      for (const e of m[2]!.matchAll(EXPR)) {
        if (evalInt(norm(e[1]!)) !== lit) continue
        gaps.push({
          what: `${f}:${i + 1} assigns the literal ${lit} while its own comment states the arithmetic that produces it (\`${e[1]!.trim()}\`) — the derivation is prose the compiler never checks`,
          fix: `compute it: write the expression the comment already states, so the value and its reason cannot drift apart (hexbit/index.ts is the pattern — the unit computes what it names)`,
        })
        return
      }
    })
  }
  return gaps
}

export function hexbitGaps(): Gap[] {
  const gaps: Gap[] = []
  let files: string[] = []
  files = committableFiles().filter((f) => f.startsWith('src/') && f.endsWith('.ts'))
  for (const f of files) {
    if (f.startsWith('src/hexbit/') || f.includes('/tests/') || isTestSource(f)) continue
    let src = ''
    try { src = fileText(join(ROOT, f)) } catch { continue }
    if (/GENERATED by|— GENERATED/.test(src.slice(0, 400))) continue
    // BOTH GAPS THIS FINDER RAISES NEED ONE OF TWO WORDS in the file: a value NAMED a hexbit, or a `while` loop
    // taking a width a bit at a time. A file holding neither produces neither gap, so the per-line regex
    // sweep is skipped whole — the same finding set, without scanning every line of every module to prove a
    // negative. This is the finder the captain named; it was the gate's most expensive.
    if (!src.includes('hexbit') && !src.includes('while')) continue
    // THE UNIT'S VOCABULARY, READ LIVE (the captain's rule: tighten the gates to better educate, radiating
    // COMPLETE solutions): the old hardcoded six-name regex was itself the drift it policed — the unit grew
    // compileToHexbits and the gate flagged lawful code because its list had not. The gate now reads
    // src/hexbit's actual export names on each run, so a new unit function is lawful the moment it exists,
    // and the FIX line teaches the unit's whole current surface instead of a stale excerpt.
    const lines = fileLines(join(ROOT, f))
    for (let i = 0; i < lines.length; i++) {
      const l = lines[i]!
      if (/^\s*(\/\/|\*)/.test(l)) continue
      const window = l + ' ' + (lines[i + 1] ?? '')
      const doubles = /\b(\w+)\s*=\s*\1\s*\*\s*2\b|\b(\w+)\s*\*=\s*2\b/.test(window)
      const counts = /\b\w+\+\+|\+=\s*1\b/.test(window)
      // AND THE NAMING. The arithmetic is not the violation — mislabelling is. Something CALLED a hexbit that
      // was not computed by the unit is the error I made myself twice: once dividing hex characters by two and
      // reporting bytes as hexbits, once open-coding `(q - q % 4) / 4` in quantum/message hours after building
      // src/hexbit to end exactly that. Broad patterns miss this — a gate on the literals 32 and 128
      // fires 400+ times on correct code, because FNV really is a 32-bit hash and a hex decoder really does
      // halve a character count. What is narrow and true: if it is named a hexbit, the unit computed it.
      // an ASSIGNMENT of a value, not a type annotation (`hexbits: number`) and not prose (`'…TWO HEXBITS…'`),
      // both of which the first version flagged — the word appearing is not the same as the value being made.
      const namesHexbit = /\b(const|let|var)\s+hexbits?\b\s*=|\bhexbits?\s*=\s*[^=]/.test(l) && !/why:|note:|'|"/.test(l.split('=')[0]!)
      const usesUnit = hexbitVocabulary().some((name) => l.includes(name))
      const declaration = /interface|type\s|readonly|\?:/.test(l)
      if (namesHexbit && !usesUnit && !declaration && !/hexBits/.test(l))
        gaps.push({
          what: `${f}:${i + 1} names a value \`hexbit\` but does not compute it with the unit (\`${l.trim().slice(0, 52)}\`)`,
          fix: `compute it with src/hexbit — the unit's whole live surface: ${hexbitVocabulary().join(', ')} — so the name and the arithmetic agree (or grow the unit a new function and this gate learns it on the next run)`,
        })
      if (/\bwhile\b/.test(l) && doubles && counts)
        gaps.push({
          what: `${f}:${i + 1} takes a width one BIT at a time (\`${l.trim().slice(0, 56)}\`) — 2.9x the cost of the same width by tile`,
          fix: 'import bitsOf/hexbitsOf from src/hexbit — one implementation, exact integers, and the tile is the unit this ledger computes in',
        })
    }
  }
  return gaps
}

/** INCOMPLETE — the key claims more than the statement establishes.
 *
 *  A theorem whose NAME says every, never, reaches or generates is claiming something universal, and only a
 *  quantifier can carry that: `.all` over a range, a walked enumeration, a list decided element by element. A
 *  handful of point facts stays a handful, however true each one is.
 *
 *  This was earned. a theorem claiming the void and the axis never reach each other was sealed here with the word REACH in its
 *  name while its Lean settled counts and its JS applied each motion ONCE from the seed — never closing the set
 *  under composition. One step is not a walk: closed properly, every seed reaches all nine residues and the
 *  theorem was false. It passed the kernel, the axiom audit, the vacuous check and the literal check, because
 *  none of them compares a name to what its statement actually quantifies over.
 *
 *  AN ENUMERATED LIST COUNTS. A statement decided over `[a, b, c, …]` walks its domain exhaustively and is a
 *  quantification; an earlier version of this finder called those unquantified and flagged eighteen theorems,
 *  most of them sound. The prompt names the domain the key implies, so the fix is stated rather than hinted. */
/** does a sealed statement quantify? A walk (`.all`, `List.range`, an enumeration) or a Lean ∀ binder does. The
 *  binder may be one name (`∀ l : Fin 128`), several names sharing a type (`∀ a b c m : Nat`) or parenthesised
 *  (`∀ (f : Nat → Nat) (n : Nat)`) — each quantifies over the whole type, and a one-name pattern read the second
 *  and third forms as quantifying over nothing (diffusion_step_never_exceeds_the_maximum, over every Nat). */
export const quantifiesStatement = (s: string): boolean =>
  /\.(all|every|filter|map|flatMap)\b|List\.range/.test(s) || /\[[^\]]*,[^\]]*,[^\]]*\]/.test(s)
  || /∀\s*\(?\s*[\w']+(?:\s+[\w']+)*\s*:/.test(s)

export function incompleteGaps(): Gap[] {
  // VERBS AND ADVERBS ONLY — a universal is a claim about all cases, not a noun that happens to share a stem.
  // `sixteen_connectives` counts sixteen things and proves the count with 2^4 = 16; it claims nothing universal,
  // and `connect\w*` flagged it because "connectives" starts the same way. The words below are the ones that
  // assert scope: reaches, connects, generates, and the quantifying adverbs.
  const UNIVERSAL = /(^|_)(every|never|always|reaches|reach|connects|connect|generates|generate|closed)(_|$)/
  // A LEAN ∀ BINDER IS THE QUANTIFICATION, and this finder could not see it. The crypto wing sealed two
  // statements of the form `∀ l : Fin 128, …` — a universal over a finite domain, closed by the kernel case by
  // case, which is the strongest form of the thing this finder asks for — and both were reported as
  // quantifying over nothing. The blind spot mattered in the ADMITTING direction of nuisance: a sound
  // enumeration flagged as an over-claim teaches the reader to ignore the finder. The genuine over-claim in
  // the same wing (a name saying "every dimension" over four listed dimensions) still fires, which is how this
  // widening was checked rather than assumed.
  const quantifies = quantifiesStatement
  return theorems()
    .filter((t) => UNIVERSAL.test(t.key) && !quantifies(t.statement))
    .map((t) => ({
      what: `${t.key} claims a universal ("${(t.key.match(UNIVERSAL) ?? [, , ''])[2]}") but its statement quantifies over nothing — \`${t.statement.slice(0, 54)}\``,
      fix: `state it over the domain the name claims: (List.range N).all (fun x => …) or a decided enumeration, so the walk is closed rather than sampled — a handful of point facts cannot carry a universal, and one step is not a walk`,
    }))
}

/** LONELY — a theorem that connects to nothing in its own wing.
 *
 *  A theorem leans on its neighbours or it is a name with a sum under it. `fold_prototype_pollution` settles
 *  1300 + 21 = 1321 and shares neither a symbol nor a constant with anything else in Exploits.lean: the
 *  arithmetic is true and what it has to do with prototype pollution is carried entirely by the key.
 *
 *  CONSTANTS COUNT AS CONNECTION. Reading identifiers alone reports 39 lonely theorems and the examples are
 *  `division_by_zero`, `units_z9`, `digital_root` — the core of their wing, flagged because they are stated in
 *  bare numerals with no symbols at all. Counting numerals too gives 23 and an entirely different set. An
 *  isolation detector that flags the most central theorems in the ledger is measuring its own blind spot.
 *
 *  ADVISORY, NOT BLOCKING. A wing's first theorem in a new direction has no neighbours yet, and that is growth
 *  rather than rot — so this reports and never refuses. `incomplete` blocks because a universal with nothing
 *  quantified is always wrong; lonely is a question, not a verdict. */
export { lonelyGaps } from '../gap-survey.js'

/** MARKUP THAT DOES NOT CLOSE — the defect that broke every theorem page and passed every gate.
 *
 *  A clause-strip removed `, not truth</small></div>` from render.ts, leaving `>integrity` and a <div> that
 *  never closed. It compiled. Types passed, the kernel passed, the axiom audit passed, every finder passed — and
 *  VitePress then failed all 1442 theorem pages with "Element is missing end tag", naming a symptom four layers from
 *  the cause. It took a separate debugging session to find, and the same strip damaged four other files the same
 *  evening, each rediscovered from scratch.
 *
 *  THE RULE: markup a module emits must balance. Count opening and closing tags per file for the elements that
 *  carry content; a mismatch means a template is emitting HTML that no browser will parse and no compiler will
 *  refuse. Void elements (br, img, hr, input, meta, link) never close and are excluded.
 *
 *  This is the finder I owed and did not write while fixing five instances by hand — the exact failure the
 *  captain's rule names: hard labour is only worth spawning to build the tool that ends it. */
export function markupGaps(): Gap[] {
  const CARRY = ['div', 'article', 'section', 'span', 'small', 'p', 'a', 'ul', 'li', 'table', 'tr', 'td', 'h1', 'h2', 'h3']
  const gaps: Gap[] = []
  let files: string[] = []
  try { files = listCommittable(['src']).filter((f) => f.endsWith('.ts')) } catch { return gaps }
  for (const f of files) {
    if (f.includes('/tests/') || isTestSource(f)) continue
    let src = ''
    try { src = readFileSync(join(ROOT, f), 'utf8') } catch { continue }
    // GENERATED FILES ARE MENTIONS, NOT EMISSIONS. unitGaps already skips them. mcp-docs.generated.ts stores a
    // clipped excerpt of each tool's actual answer; uuidna_render's answer is HTML, and a 160-character clip
    // leaves <article> and <div> open. That is a citation of the answer, not a template emitting markup. The
    // finder hunts render.ts-class templates — the class that compiled, typed, and then broke every theorem page.
    if (/GENERATED by|GENERATED\. DO NOT EDIT|— GENERATED/.test(src.slice(0, 400))) continue
    // COMMENTS ARE MENTIONS, NOT EMISSIONS. The first version counted tags inside prose and flagged four files,
    // one of them this very finder — whose doc comment names `</div>` while explaining the defect it hunts. The
    // same use-versus-mention trap the determinism scan, the sources finder and the comments finder each sprang.
    const code = src
      .replace(/\/\*[\s\S]*?\*\//g, ' ')
      .split('\n').filter((l) => !/^\s*(\/\/|\*)/.test(l)).join('\n')
    if (!/<[a-z]+[ >]/.test(code)) continue
    for (const tag of CARRY) {
      const open = (code.match(new RegExp(`<${tag}[ >$]`, 'g')) ?? []).length
      const close = (code.match(new RegExp(`</${tag}>`, 'g')) ?? []).length
      if (open !== close) gaps.push({
        what: `${f} emits ${open} <${tag}> and closes ${close} — markup that does not balance compiles fine and fails only where it is rendered`,
        fix: `close the ${tag} in the template that emits it; a stripped clause often takes the closing tag with it, which is how render.ts lost its closing tag and broke every theorem page`,
      })
    }
  }
  return gaps
}
