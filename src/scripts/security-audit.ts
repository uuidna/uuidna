#!/usr/bin/env node
// security-audit (CLI) — the full recomputable security gate: the shipped package posture (securityAudit) PLUS the
// repo-tree scans that need the source (no committed secret across every tracked file; the crypto KAT suite wired),
// folded to ONE order-invariant receipt and printed as a table. Exits non-zero if any check fails — a dimension of
// `npm run audit`, recomputable by anyone from the same tree. Integrity.
import { readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { securityAudit, type SecurityCheck } from '../security-audit.js'
import { toUuid, merkleGravity } from '../index.js'
import { ROOT } from './lean-gen.js'
import { listTracked } from './api.js'
import { KAT_ANCHORS, katMissingOf } from '../vector-catalog.js'
import { readCatalog } from './vector-host.js'

// HIGH-CONFIDENCE credential patterns only — real leaked secrets
// passphrases and crypto prose, so a loose scan would cry wolf). Each pattern is the literal shape of a live token.
const SECRET_PATTERNS: [string, RegExp][] = [
  ['private-key-pem', /-----BEGIN (?:RSA |EC |OPENSSH |DSA |PGP )?PRIVATE KEY-----/],
  ['aws-access-key-id', /\bAKIA[0-9A-Z]{16}\b/],
  ['github-token', /\bgh[posru]_[A-Za-z0-9]{36,}\b/],
  ['slack-token', /\bxox[baprs]-[0-9A-Za-z-]{10,}\b/],
  ['google-api-key', /\bAIza[0-9A-Za-z_-]{35}\b/],
  ['npm-token', /\bnpm_[A-Za-z0-9]{36}\b/],
]
// the scanner's own source carries these pattern strings — never scan them (they are shapes.
const SKIP = new Set(['src/security-audit.ts', 'src/scripts/security-audit.ts'])

// scan every tracked text file for a credential pattern — recomputable from `git ls-files`.
let tracked: string[] = []
let gitOk = true
try { tracked = listTracked() }
catch { gitOk = false }
const hits: { file: string; pattern: string }[] = []
for (const rel of tracked) {
  if (SKIP.has(rel)) continue
  const abs = join(ROOT, rel)
  let buf: Buffer
  try { if (statSync(abs).size > 2 * 1024 * 1024) continue; buf = readFileSync(abs) } catch { continue }
  if (buf.includes(0)) continue // binary — skip
  const text = buf.toString('utf8')
  for (const [name, re] of SECRET_PATTERNS) if (re.test(text)) hits.push({ file: rel, pattern: name })
}
// THE KAT CLAIM IS BACKED BY VECTORS. This check used to assert that src/tests/kat.test.ts exists
// — a hardcoded path, which a legitimate refactor breaks and an EMPTY file with the right name would satisfy. What
// actually backs "KAT-verified" is that the standards' own published outputs are asserted somewhere in the tests, so
// that is what is counted: each anchor below is a vector no implementation can produce without conforming. Since
// uuidna/uuidna#26 the tests read their vectors from the catalog (src/tests/vectors/<product>.json), so an anchor
// counts when a test types it or opens the catalog file holding it (katMissingOf). The anchors are KAT_ANCHORS
// (src/vector-catalog.ts), each labelled by the source of the catalog vector that holds it (unsourcedAnchorsOf).
const readTracked = (f: string): string => { try { return readFileSync(join(ROOT, f), 'utf8') } catch { return '' } }
const tests = tracked.filter((f) => f.startsWith('src/') && f.endsWith('.test.ts')).map(readTracked)
// the catalog through the one opener (uuidna/uuidna#34): a file that does not parse refuses the audit by name, rather
// than dropping out of it and leaving its vectors "missing" for a reason nobody is told
const catalog = readCatalog()
const katMissing = katMissingOf(KAT_ANCHORS, tests, catalog)
const katPresent = katMissing.length === 0

const repoChecks: SecurityCheck[] = [
  { id: 'no-committed-secrets', ok: gitOk && hits.length === 0,
    detail: !gitOk ? 'git unavailable — cannot scan the tree'
      : hits.length ? `FOUND ${hits.length}: ${hits.map((h) => `${h.pattern} in ${h.file}`).join('; ')}`
      : `scanned ${tracked.length} tracked files — no credential pattern (PEM key, AWS/GitHub/Slack/Google/npm token)`,
    address: toUuid(`security|no-committed-secrets|${gitOk && hits.length === 0}|${hits.map((h) => h.file + ':' + h.pattern).join(',')}`) },
  { id: 'crypto-kat-suite-present', ok: katPresent,
    detail: katPresent ? `the crypto KAT suite is wired into the tests — all ${KAT_ANCHORS.length} standard anchors asserted (${KAT_ANCHORS.map(([label]) => label).join('; ')}), each typed in a test or held by a catalog file a test opens, located by VECTOR so a rename cannot fake or break the claim`
      : `MISSING ${katMissing.length} standard vector(s): ${katMissing.join('; ')} — the KAT-verified claim would be unbacked`,
    address: toUuid(`security|crypto-kat-suite-present|${katPresent}|${katMissing.join(',')}`) },
]

const pkg = securityAudit()
const all = [...pkg.checks, ...repoChecks]
const failed = all.filter((c) => !c.ok)
const receipt = merkleGravity(all.map((c) => c.address))

console.log('security audit — the recomputable posture (package) + the repo scan:')
for (const c of all) console.log(`  ${c.ok ? '✓' : '✗'} ${c.id} — ${c.detail}`)
console.log(`  receipt : ${receipt}  (order-invariant fold of ${all.length} checks — recheck it yourself)`)

if (failed.length) { console.error(`\n✗ security audit FAILED — ${failed.length} check(s): ${failed.map((c) => c.id).join(', ')}`); process.exit(1) }
console.log(`\n✓ security audit — ${all.length} checks pass, folded to ${receipt}.`)
