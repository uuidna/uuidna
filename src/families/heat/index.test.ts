import { test } from '../../quantum/processing/unit/receipted/index.js'
import assert from 'node:assert/strict'
import { verifyHex } from '../verify.js'
import { HeatFormulas } from './index.js'
import '../../mcp/families/index.js'
import { hexRegisterOf } from '../../quantum/processing/unit/index.js'
import { flowFamiliesOf } from '../merkaba/index.js'

/** CODE QUALITY AS PHYSICS. A file's temperature is its commits over its days; its coherence the days it holds per fix;
 *  its signal the photon-to-thermal ratio; its quality the signal held over the coherence time. A hot file is split to
 *  cool it — ⌈T/k⌉ each — and the astronomical case splits into residue jobs joined by the CRT. Erasing nothing is
 *  free: a reversible computation costs no Landauer energy. Every value is exact and crosses heat → physics (or crypto).*/
test('heat: temperature, coherence, cooling and the Landauer floor — exact, crossing to physics', async (t) => {
  const id = HeatFormulas.identity(100)
  assert.equal((id as { kind?: unknown }).kind, 'heat', 'deepest identity is kind: heat')
  assert.equal((id as { identity?: unknown }).identity, 'heat')
  assert.ok(id.hex, 'heat.identity has a hex')
  assert.equal((HeatFormulas.temperature(10, 100) as { kind?: unknown }).kind, 'heat')
  assert.equal(HeatFormulas.temperature(10, 100).value, 100, 'T = ⌊1000 · commits / days⌋')
  assert.equal(HeatFormulas.temperature(5, 10).value, 500)
  assert.equal(HeatFormulas.coherence(100, 0).value, 100, 'no fix: the whole window holds')
  assert.equal(HeatFormulas.coherence(100, 3).value, 25, 'T₂ = ⌊days / (fixes + 1)⌋')
  assert.equal(HeatFormulas.cooling(100, 4).value, 25, '⌈T / k⌉')
  assert.equal(HeatFormulas.cooling(100, 3).value, 34)
  assert.equal(HeatFormulas.cooling(100, 0).holds, false, 'a split is into at least one part')
  assert.equal(HeatFormulas.ways(100, 25).value, 4, 'the least k with ⌈T/k⌉ ≤ target')
  assert.equal(HeatFormulas.ways(10, 100).value, 1, 'already cold enough: one part')
  assert.equal(HeatFormulas.ways(100, 0).holds, false)
  assert.equal(HeatFormulas.residue(10, 7).value, 2, '2^10 = 1024 ≡ 2 mod 7')
  assert.equal(HeatFormulas.residue(4, 13).value, 3, '2^4 = 16 ≡ 3 mod 13')
  assert.equal(HeatFormulas.split(10, 5).value, 5, 'five residue jobs, one per prime 2, 3, 5, 7, 11')
  assert.equal(HeatFormulas.landauer(0, 310).value, 0, 'erasing nothing costs nothing — a reversible computation is free')
  assert.ok(HeatFormulas.erasure(0, 0, 4).value >= 0, 'the bits a batch must erase are non-negative, 0 exactly when reversible')
  const s0 = HeatFormulas.signal(0).value
  assert.ok(s0 > 0 && HeatFormulas.signal(1000).value <= s0, 'the signal is highest at absolute cold and never rises with heat')
  assert.equal(HeatFormulas.quality(10, 100, 3).value, HeatFormulas.signal(HeatFormulas.temperature(10, 100).value).value * HeatFormulas.coherence(100, 3).value, 'Q = S(T) · T₂')
  assert.equal(HeatFormulas.temperature(10, 100).dst, 'physics')
  await verifyHex('heat', 12, [['identity', [100], 100], ['temperature', [10, 100], 100], ['coherence', [100, 3], 25], ['cooling', [100, 4], 25], ['ways', [100, 25], 4]])
  t.diagnostic('12 formulas; identity kind heat; T 100, T₂ 25, cooling 25, ways 4, residue 2, split 5 jobs, landauer(0) = 0 reversible; crossing to physics')
})

test('heat.slow is never established: a speed claim is not a theorem and reads no clock', async () => {
  hexRegisterOf('zzslow', 'spin', () => 1)
  const r = (await HeatFormulas.slow(flowFamiliesOf().indexOf('zzslow'), 0)) as unknown as { value: number; holds: boolean; formula: string }
  assert.equal(r.holds, false, 'the statement is not established')
  assert.equal(r.value, 0)
  assert.match(r.formula, /not a theorem/)
})

// HEAT IS GATED: the finder names a file the heat family calls hot, with the family's own cure, and passes a cold one.
test('the heat gate names a hot file with heat.ways and passes a cold one', async () => {
  const { heatGaps } = await import('../../scripts/one-receipt.js')
  const at = (file: string, commits: number, days: number) => ({ file, commits, days, fixes: 0, lines: 100, age: days, since: 0 })
  // 10 changes over 94 days is 106 mK, signal 2: cold. 299 changes over 30 days is 9966 mK, signal 0: hot.
  const gaps = heatGaps([at('src/cold.ts', 11, 94), at('src/hot.ts', 300, 30)])
  assert.deepEqual(gaps.map((g) => g.what.split(' ')[0]), ['src/hot.ts'])
  assert.match(gaps[0]!.fix, /split it \d+ way\(s\) \(heat\.ways\)/)
  assert.deepEqual(heatGaps([]), [], 'no history, no heat')
})

// BOTH CURES THE GATE PRINTS MUST BE ABLE TO WORK (found 2026-12-09, when it named 2,202 of 3,892 files hot). The
// temperature was commits over the file's ACTIVE span, first commit to last: a file stops that span when it stops
// changing, so "let it hold still" never cooled anything, and a file's creating commit read as one change in one day,
// 1000 mK, so every new file was born hot — the parts of a split included. 1,604 of the 2,202 were committed once;
// 2,183 had not changed in a week. A file is hot when it KEEPS changing: its changes after creation over its life to HEAD.
test('a file committed once and never changed is cold — its creation is not a change', async () => {
  const { heatGaps } = await import('../../scripts/one-receipt.js')
  assert.deepEqual(heatGaps([{ file: 'src/once.ts', commits: 1, days: 1, fixes: 0, lines: 10, age: 0, since: 0 }]), [],
    'one commit is the file arriving; a split part starts here too, so the split cure must read cold')
})

test('a file that changed eight times in one day and then held still 72 days is cold — holding still cools', async () => {
  const { heatReadingsFromLog, heatGaps } = await import('../../scripts/one-receipt.js')
  const day = 86400, t0 = 1_700_000_000, head = t0 + 72 * day
  const log = `@${head}\tlater work\nsrc/other.ts\n` + Array.from({ length: 8 }, (_, i) => `@${t0 + i}\tedit ${i}\nsrc/still.ts\n`).join('')
  const readings = heatReadingsFromLog(log, () => 10)
  const still = readings.find((r) => r.file === 'src/still.ts')!
  assert.equal(still.days, 73, 'its life runs to HEAD, not to its own last commit')
  assert.deepEqual(heatGaps(readings), [],
    'seven changes over 73 days is 95 mK: cold; the file committed once at HEAD is cold too')
  assert.deepEqual(heatReadingsFromLog(log, (f) => (f === 'src/other.ts' ? null : 10)).map((r) => r.file), ['src/still.ts'],
    'a file since removed carries no heat')
})

test('a file that keeps changing stays hot under the corrected window', async () => {
  const { heatReadingsFromLog, heatGaps } = await import('../../scripts/one-receipt.js')
  const day = 86400, head = 1_700_000_000 + 30 * day
  const log = Array.from({ length: 60 }, (_, i) => `@${head - i * 12 * 3600}\tedit ${i}\nsrc/busy.ts\n`).join('')
  assert.deepEqual(heatGaps(heatReadingsFromLog(log, () => 10)).map((g) => g.what.split(' ')[0]), ['src/busy.ts'],
    'fifty-nine changes over a 30-day life is 1966 mK: hot, so the correction cools only what holds still')
})
