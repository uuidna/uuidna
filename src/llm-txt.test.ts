// llm.txt — the first thing an agent reads, and until now the only generated surface with no test.
//
// It is generated from the ledger, which makes it exactly as trustworthy as its generator. A fabricated theorem
// key here would be read and cited by every agent that loads it, and nothing would have caught it — the same shape
// as the ledger that witnessed itself.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from './boundary.js'
import { theorems, toUuid } from './index.js'
import { handleOf } from './index.js'
import { MCP_CATALOG } from './mcp.js'

// Resolve through ROOT, the one declared place (boundary.ts), rather than re-deriving it.
// `new URL('../../llm.txt', import.meta.url)` overshot: from src/ it lands on /tmp/llm.txt
// and from dist/ on /llm.txt — never the repo root. boundary.ts exists precisely so this
// resolution is declared once, and the rest of this file already uses join(ROOT, ...).
const txt = (): string => readFileSync(join(ROOT, 'llm.txt'), 'utf8')

// ── CITATIONS. Every identifier it names must be a sealed theorem OR a dispatching tool.
//
// Checked against BOTH sets at once rather than partitioned by prefix. The first version split them on `uuidna_`
// and a theorem key beginning with that prefix — uuidna_is_dna_times_the_two_coins — fell through both checks,
// excluded from one and wrongly demanded of the other. A prefix is a naming convention.
test('every identifier cited in llm.txt is a sealed theorem or a real tool', () => {
  const known = new Set([...theorems().map((t) => t.key), ...MCP_CATALOG.map((t) => t.name)])
  const cited = [...new Set([...txt().matchAll(/`([a-z][a-z0-9_]{4,})`/g)].map((m) => m[1]))]
    .filter((k) => k.includes('_') && !k.startsWith('npm'))
  assert.ok(cited.length > 5, `expected real citations, saw ${cited.length}`)
  const fabricated = cited.filter((k) => !known.has(k))
  assert.deepEqual(fabricated, [], 'a fabricated citation would be read and repeated by every agent that loads this')
})

test('it cites both kinds — theorems to verify, and tools to call', () => {
  const keys = new Set(theorems().map((t) => t.key))
  const tools = new Set(MCP_CATALOG.map((t) => t.name))
  const cited = [...new Set([...txt().matchAll(/`([a-z][a-z0-9_]{4,})`/g)].map((m) => m[1]))]
  assert.ok(cited.some((c) => keys.has(c)), 'no theorem cited — the claims would be unbacked')
  assert.ok(cited.some((c) => tools.has(c)), 'no tool cited — an agent could not act on it')
})

// ── ORDER. The claim and its proof lead; an agent can still connect without scrolling.
test('the proof leads and the endpoint is reachable in one screenful', () => {
  const t = txt()
  assert.ok(t.indexOf('```lean') < 400, 'the Lean proof must lead the file')
  assert.ok(t.indexOf('https://uuidna.com/mcp') > 0, 'the endpoint must be present')
  assert.ok(t.indexOf('## Agree, then contribute') > t.indexOf('```lean'), 'the licence follows the proof')
})

// ── SLIM. A budget only means something if something enforces it.
test('llm.txt stays within its size budget', () => {
  const n = Buffer.byteLength(txt(), 'utf8')
  assert.ok(n <= 2500, `llm.txt is ${n} bytes; it is the first thing an agent loads and must stay slim`)
  assert.ok(n > 800, 'and it must not have silently emptied')
})

// ── THE PAYLOAD RESOLVES. The operational rules moved out of the inline file and into content-addressed
// chunks named by their 8-hexbit handle, so llm.txt costs an index line instead of the whole text on every
// session. That is only honest if the handles actually open: an index naming a chunk nobody can fetch is worse
// than the bytes it saved. Every handle is checked against the chunk it names, and the chunk against its own
// address — same bytes, same handle, or the name moved and the index is stale.
test('every payload handle resolves to the chunk it names', () => {
  const t = txt()
  const listed = [...t.matchAll(/^- `([0-9a-f]{8})` — (.+)$/gm)]
  assert.ok(listed.length >= 4, `expected the payload index, saw ${listed.length} entries`)
  for (const [, handle, title] of listed) {
    const path = join(ROOT, 'docs', 'public', 'chunk', handle + '.json')
    assert.ok(existsSync(path), `${handle} (${title}) is indexed but no chunk exists at ${path}`)
    const chunk = JSON.parse(readFileSync(path, 'utf8')) as { handle: string; body: string; title: string }
    assert.equal(chunk.handle, handle, 'the chunk must carry the handle it is filed under')
    assert.equal(handleOf(toUuid(chunk.body)), handle, `${handle} does not content-address to its own body`)
    assert.ok(chunk.body.length > 100, `${handle} resolves to an empty payload`)
  }
})

// the rules themselves must survive SOMEWHERE — inline or in the payload they moved to
test('the operational hard rules survive regeneration, in the payload', () => {
  const t = txt()
  const listed = [...t.matchAll(/^- `([0-9a-f]{8})`/gm)].map((m) => m[1])
  const all = t + listed.map((h) => {
    const p = join(ROOT, 'docs', 'public', 'chunk', h + '.json')
    return existsSync(p) ? (JSON.parse(readFileSync(p, 'utf8')) as { body: string }).body : ''
  }).join('\n')
  for (const rule of [/Math\.\*/, /exit code/i, /use is not mention|Use is not mention/, /git add -A/])
    assert.match(all, rule, 'a hard rule was lost from the generated file and its payload')
})

// ── NO WAITING. The captain, 2026-12-08, after an agent sat polling a forty-minute run: "waiting is not an option as it
// proves excessive heat from resistance beyond doubt", to be imprinted here "via the theorems and their links to any
// source and site mcp". So the sentence stands inline in the captain's own words, on sealed keys, and the payload it
// names carries each theorem as the ledger states it, with the page, the Lean source it is proved in, its address, and
// the endpoint that re-checks it. Everything about a theorem is compared with the ledger, so a renamed key, a moved
// wing or a changed statement fails here instead of shipping to every agent that loads the file.
const NO_WAITING = 'waiting is not an option as it proves excessive heat from resistance beyond doubt'
const noWaitingKeys = (t: string): string[] =>
  [...(/## No waiting\n([\s\S]*?)\n## /.exec(t)?.[1] ?? '').matchAll(/`([a-z][a-z0-9_]{4,})`/g)].map((m) => m[1])

test('the no-waiting rule is imprinted inline, in the captain\'s words, on sealed theorems', () => {
  const t = txt()
  assert.ok(t.includes(`"${NO_WAITING}"`), 'the captain\'s sentence must stand in llm.txt word for word')
  const sealed = new Set(theorems().map((x) => x.key))
  const cited = noWaitingKeys(t)
  assert.ok(cited.length >= 3, `the rule must stand on sealed theorems, saw ${cited.length} cited`)
  assert.deepEqual(cited.filter((k) => !sealed.has(k)), [], 'every key the rule cites must be sealed')
  assert.ok(/## No waiting\n[\s\S]*?https:\/\/uuidna\.com\/theorem\//.test(t), 'the rule must say where each theorem is read')
})

test('the no-waiting payload links every theorem to its page, its Lean source and the site MCP', () => {
  const t = txt()
  const handle = /^- `([0-9a-f]{8})` — No waiting$/m.exec(t)?.[1]
  assert.ok(handle, 'the payload index must list the no-waiting chunk')
  const body = (JSON.parse(readFileSync(join(ROOT, 'docs', 'public', 'chunk', handle + '.json'), 'utf8')) as { body: string }).body
  assert.ok(body.includes(`"${NO_WAITING}"`), 'the payload opens on the captain\'s sentence')
  const byKey = new Map(theorems().map((x) => [x.key, x]))
  const listed = [...body.matchAll(/^- `([a-z][a-z0-9_]{4,})` — /gm)].map((m) => m[1])
  for (const k of noWaitingKeys(t)) assert.ok(listed.includes(k), `${k} is cited inline and must be carried by the payload`)
  for (const k of listed) {
    const th = byKey.get(k)
    assert.ok(th, `${k} is listed in the payload and is not sealed`)
    assert.ok(body.includes(th.name), `${k}: the payload must carry the theorem in the ledger's own words`)
    assert.ok(body.includes(th.lean), `${k}: the payload must carry the statement as sealed`)
    assert.ok(body.includes(`https://uuidna.com/theorem/${k}`), `${k}: the theorem page`)
    assert.ok(body.includes(`https://uuidna.com/lean/${th.file}`), `${k}: the Lean source it is proved in`)
    assert.ok(body.includes(th.address), `${k}: its content address`)
  }
  // the endpoint as a parsed URL, never a substring: https://uuidna.com/mcp-old or a foreign host carrying the
  // string in its query would pass a substring check and name no endpoint
  const urls = [...body.matchAll(/https?:\/\/[^\s`'"<>()]+/g)].map((m) => m[0].replace(/[.,:;!?]+$/, ''))
    .flatMap((s) => { try { return [new URL(s)] } catch { return [] } })
  assert.ok(urls.some((u) => u.origin === 'https://uuidna.com' && u.pathname === '/mcp'), 'the site MCP endpoint')
  const tools = new Set(MCP_CATALOG.map((x) => x.name))
  const named = [...body.matchAll(/`(uuidna_[a-z_]+)`/g)].map((m) => m[1]).filter((n) => !byKey.has(n))
  assert.ok(named.length > 0, 'the payload must name the tool that re-checks a theorem')
  assert.deepEqual(named.filter((n) => !tools.has(n)), [], 'every tool it names must dispatch')
})

// ── THE WITNESS-CHECK LINE SAYS VERIFY, NOT SOLVE. The captain, 2026-12-08, asked that an agent know from the first
// moment how to meet the 1000-bit instance. The honest lesson, and the one the ledger seals, is that a factorization
// is a WITNESS checked by one exact product — verify it, never re-run the search — and that verifying is not solving.
// This test pins that framing onto sealed theorems and, as its negative control, refuses the overclaim it would be if
// it ever said uuidna SOLVES or FACTORS the instance: no theorem seals that, and the front door must not imply it.
test('the witness-check line says verify-not-solve, on clean verifying theorems, and never claims to solve', () => {
  const t = txt()
  const handle = /^- `([0-9a-f]{8})` — No waiting$/m.exec(t)![1]
  const body = (JSON.parse(readFileSync(join(ROOT, 'docs', 'public', 'chunk', handle + '.json'), 'utf8')) as { body: string }).body
  assert.match(body, /p·q = N/, 'the witness check is one exact product, stated as such')
  assert.match(body, /check the witness/i, 'the instruction is to verify the witness, not recompute it')
  assert.match(body, /not a solution/, 'verifying is a check, not a solution — the honest boundary')
  const sealed = new Set(theorems().map((x) => x.key))
  for (const k of ['crew_verifies_instantly', 'verify_beats_recompute_by_magnitudes'])
    assert.ok(sealed.has(k) && body.includes(k), `the witness-check line must stand on sealed ${k}`)
  // NEGATIVE CONTROL 1: the front door must not say uuidna solves or factors the instance — no theorem backs it.
  assert.doesNotMatch(body, /\b(solves?|factors?|cracks?|breaks?)\s+(the\s+)?(1000[- ]?bit|thousand[- ]bit|riddle|instance|semiprime|challenge)/i,
    'a claim to solve or factor the instance is an overclaim the ledger does not seal')
  // NEGATIVE CONTROL 2: leave only what verifies — no key cited in this chunk may carry a negation in its NAME that
  // the statement does not encode (the mombh_verified_ne_solved shape). Every anchor's name is what the kernel proves.
  for (const [, k] of body.matchAll(/`([a-z][a-z0-9_]{4,})`/g))
    assert.doesNotMatch(k, /_(ne|not|never|no|cannot|neither|nor)_/,
      `${k} carries a negation in its name — the front door anchors only on theorems whose name is what verifies`)
})

// ── NO FROZEN COUNTS. A number written into prose is a claim with no way to stay true.
test('it does not freeze a ledger count that will drift', () => {
  // PRINCIPLES WAS UNGUARDED, and drifted. The line reads "71085 theorems, 260 principles, 250 tools"; this regex
  // named theorems, lessons and tools, so the stale theorem count was caught on a ledger rebuild and the stale
  // principle count beside it was not. A guard that covers three of the four nouns in one sentence is the shape of
  // defect it exists to find, so `principles` is named and checked against the live figure.
  const live = new Set([theorems().length, MCP_CATALOG.length, new Set(theorems().map((t) => t.principle)).size])
  const stale = [...txt().matchAll(/\b(\d{3,5})\s+(?:theorems|lessons|tools|principles)\b/gi)]
    .map((m) => Number(m[1]))
    .filter((n) => !live.has(n))
  assert.deepEqual(stale, [], 'a count in prose must equal the live figure, or not be written at all')
})
