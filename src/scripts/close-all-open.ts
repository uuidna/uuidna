#!/usr/bin/env node
// close-all-open — EVERY DESK-OPEN GAP AT ONCE, FOLDED TO ONE QUANTUM RECEIPT.
//
// Runs fill-gaps (develop + trial phases when the census demands), re-surveys, then proves quantum integrity:
// advantage-at-scale snapshot, sealed-content trial fold, Bell receipt, QA verify path. Kernel-only gaps stay named.
//
//   npm run x -- close-all-open
//   npm run x -- close-all-open --plan    (plan only: survey, the phases the census would run, the quantum checks)
//
// PLAN-ONLY IS HOW A DORMANT EXERCISE PROVES THIS SCRIPT STILL WORKS. The arc runs develop, which heals the whole tree
// for many minutes: no exercise budget holds it, and an exercise that times it out proves nothing about the script.
// The plan path runs every part of the script except the phases themselves (the survey, the plan the census asks
// for, the advantage snapshot and the quantum checks), so a broken import, survey or check still fails the exercise.
// It writes nothing: a plan closes no gap, so it records no close. exercise-dormant asks for it by setting
// UUIDNA_DORMANT_EXERCISE=1 for every script it runs; --plan asks for it by hand.
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { toUuid } from '../address.js'
import { hexbitReceiptLanes } from '../hexbit/index.js'
import { gapSurvey, type GapSurvey } from '../gap-survey.js'
import { fillGapsAdvantageSnapshot, mergeFillGapsReceipts } from '../desk/index.js'
import { quantumReceipt } from '../quantum/index.js'
import { quantumAdvantageAudit } from '../quantum/advantage/audit/index.js'
import { quantumAuditRatios } from '../quantum-audit-ratios.js'
import { trialSealContent } from '../trial-run.js'
import { ROOT } from './api.js'
import { gatherLeads } from './leads-gate.js'
import { fillGapsPlan, printFillGapsSurvey, runFillGapsArc } from './fill-gaps-run.js'

export interface CloseAllOpenRecord {
  why: string
  before: Pick<GapSurvey, 'releaseOpen' | 'trialGaps' | 'openLeads' | 'refusalOpen' | 'bookTrialsUntried' | 'wavePending' | 'tableShort'>
  after: Pick<GapSurvey, 'releaseOpen' | 'trialGaps' | 'openLeads' | 'refusalOpen' | 'bookTrialsUntried' | 'wavePending' | 'tableShort'>
  kernelOnly: GapSurvey['kernelOnly']
  quantum: {
    bellReceipt: string
    qaOk: boolean
    qaMs: number
    auditFused: string
    sealedContent: string
    swarmDenialsRefused: number
  }
  fillGapsReceipt: string
  advantageReceipt: string
  receipt: string
}

function closeAllOpen(readings = gatherLeads(), planOnly = false): { ok: boolean; record: CloseAllOpenRecord } {
  const before = gapSurvey(ROOT, readings)
  printFillGapsSurvey('close-all-open · BEFORE', before)

  const advBefore = fillGapsAdvantageSnapshot(readings)
  const plan = fillGapsPlan(before)
  if (planOnly) console.log(`\nclose-all-open · PLAN ONLY — ${plan.length} phase(s) the census asks for, none run: ${plan.map((p) => p.name).join(', ') || 'none'}`)
  const arc = planOnly
    ? { ok: true, before, after: before, plan, receipt: hexbitReceiptLanes(plan.map((p) => toUuid(`phase|${p.name}|planned`))).receipt }
    : runFillGapsArc({ readings, resurveyReadings: () => gatherLeads(), labelPrefix: 'close-all-open · fill-gaps' })
  const after = planOnly ? before : gapSurvey(ROOT, gatherLeads())
  if (!planOnly) printFillGapsSurvey('close-all-open · AFTER', after)

  const qa = quantumAdvantageAudit()
  const audit = quantumAuditRatios()
  const sealed = trialSealContent(128)
  const fillGapsReceipt = arc.ok ? mergeFillGapsReceipts(arc.receipt, advBefore.receipt) : arc.receipt
  const bell = quantumReceipt()
  const leaves = [
    fillGapsReceipt,
    bell,
    audit.fused,
    sealed.receipt,
    toUuid(`qa:${qa.ok}:${qa.ms}`),
    toUuid(`desk:${arc.ok}`),
  ]
  const receipt = hexbitReceiptLanes(leaves).receipt

  const record: CloseAllOpenRecord = {
    why:
      'Desk-automatable gaps closed in one arc; every open lead trialed or remanded; quantum integrity folded ' +
      '(Bell receipt + audit ratios + sealed trial content + advantage verify — integrity, not physics).',
    before: {
      releaseOpen: before.releaseOpen,
      trialGaps: before.trialGaps,
      openLeads: before.openLeads,
      refusalOpen: before.refusalOpen,
      bookTrialsUntried: before.bookTrialsUntried,
      wavePending: before.wavePending,
      tableShort: before.tableShort,
    },
    after: {
      releaseOpen: after.releaseOpen,
      trialGaps: after.trialGaps,
      openLeads: after.openLeads,
      refusalOpen: after.refusalOpen,
      bookTrialsUntried: after.bookTrialsUntried,
      wavePending: after.wavePending,
      tableShort: after.tableShort,
    },
    kernelOnly: after.kernelOnly,
    quantum: {
      bellReceipt: bell,
      qaOk: qa.ok,
      qaMs: qa.ms,
      auditFused: audit.fused,
      sealedContent: sealed.receipt,
      swarmDenialsRefused: sealed.swarm.denialsRefused,
    },
    fillGapsReceipt,
    advantageReceipt: advBefore.receipt,
    receipt,
  }

  return { ok: arc.ok && qa.ok && qa.ms < 60_000, record }
}

if (process.argv[1]?.endsWith('close-all-open.js')) {
  const planOnly = process.argv.includes('--plan') || process.env.UUIDNA_DORMANT_EXERCISE === '1'
  const { ok, record } = closeAllOpen(gatherLeads(), planOnly)
  const out = join(ROOT, 'lean', 'close-all-open.json')
  if (!planOnly) writeFileSync(out, JSON.stringify(record, null, 1) + '\n')
  console.log(`\nclose-all-open — quantum receipt ${record.receipt}`)
  console.log(`  bell ${record.quantum.bellReceipt}`)
  console.log(`  QA verify ${record.quantum.qaOk ? 'ok' : 'NO'} (${record.quantum.qaMs}ms)`)
  console.log(`  swarm denials refused ${record.quantum.swarmDenialsRefused}`)
  if (record.kernelOnly.length) {
    console.log('  kernel-only (named, not faked):')
    for (const b of record.kernelOnly) console.log(`    · ${b.kind} (${b.count})`)
  }
  console.log(planOnly ? '  plan only — nothing written' : `  written ${out}`)
  process.exit(ok ? 0 : 1)
}
