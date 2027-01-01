#!/usr/bin/env node
// @non-harmonic: reads the outside world — the data door asks public hosts, and what they answer and under which
// certificate is theirs — and writes the served document. Never imported by the harmonic core.
// certify-readings — THE READINGS ARE MADE WHERE THE CERTIFICATE SHOWS.
//
// The edge shows its fetch no peer certificate; Node does (certificate.ts). So this generator runs from Node: it
// reads each named source of the data door, keeps the reading's receipt with the certificate of every host that
// answered it, and writes docs/public/certified-readings.jsonld, which the edge serves as it stands.
//
//   npm run x -- certify-readings funding --day 2026-12-08   read the named sources and write the document
//   npm run x -- certify-readings --check                    read what the document names and say what moved
//
// REACHED THROUGH THE DISPATCHER, with no npm script of its own: nothing outside package.json calls it by name, and
// the manifest keeps an entry only for a name CI, a hook or a docs page calls (one-receipt scriptsGaps).
//
// THE DAY IS HANDED IN (--day, ISO 8601): this tree reads no clock, and the document says the day was declared.
// A READING, NOT A GENERATOR, AND NAMED SO. The generate chain is recomputable and every gen-* that writes belongs in
// it (derived-attribute.test); this reads hosts that answer in their own time, so two runs differ whenever a source
// or a certificate moved, and it cannot ride that chain: the chain holds only what two runs reproduce. What the chain would have held is held otherwise: the
// document's shape by certified-readings.test (byte for byte what the code renders from its own figures), and its
// content by --check below.
// ALL OR NOTHING: a source that gave no sealed reading (out of reach, refused, unknown) stops the run before
// anything is written, so a served document is never replaced by one with a hole in it.
//
// --check WRITES NOTHING. It reads the sources the served document itself names, under the day that document
// declares, and names each receipt or certificate that differs (certified-readings movedSince): exit 0 when the
// served statement still holds, 1 when something moved or a source gave no reading. The research desk runs it once
// a day (research.yml) and reports the answer. It must stay silent on disk there: the desk reads the tree's status
// to decide whether the day had news, and a file rewritten by a check would mint a release on a quiet day.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from './api.js'
import '../mcp/families/index.js'
import { dataOf } from '../mcp/qpufused/index.js'
import type { CertificateReading } from '../certificate.js'
import { certifiedReportOf, movedSince, servedDayOf, servedSourcesOf, type CertifiedReading, type ServedFigure } from '../certified-readings.js'
import { reportDataset } from '../microdata.js'
import { auditJsonLd } from '../schema-org-vocab.js'

const SERVED = join(ROOT, 'docs', 'public', 'certified-readings.jsonld')
const args = process.argv.slice(2)
const check = args.includes('--check')
const at = args.indexOf('--day')
const named = args.filter((a, i) => a !== '--check' && a !== '--day' && (at < 0 || i !== at + 1))

/** what the served document holds, or nothing when there is none to read */
const servedFigures = (): ServedFigure[] => {
  try { return (JSON.parse(readFileSync(SERVED, 'utf8')) as { variableMeasured?: ServedFigure[] }).variableMeasured ?? [] } catch { return [] }
}
const served = check ? servedFigures() : []
const sources = check && named.length === 0 ? servedSourcesOf(served) : named
const day = check ? servedDayOf(served) : at < 0 ? '' : (args[at + 1] ?? '')
if (sources.length === 0 || day === '') {
  if (check) console.error('✗ certify-readings --check — docs/public/certified-readings.jsonld names no source and no day, so there is no statement to check')
  else {
    console.error('✗ certify-readings — name the sources and the day: npm run x -- certify-readings funding --day 2026-12-08')
    console.error('  the sources are those of the data door (dataOf); the day is ISO 8601 and is handed in, the tree reads no clock')
  }
  process.exit(2)
}

const readings: CertifiedReading[] = []
for (const source of sources) {
  const r = (await dataOf(source)) as { kind?: string; url?: string; receipt?: string; certificates?: CertificateReading[]; warning?: string; denied?: string; reading?: unknown }
  if (r.kind !== 'data' || typeof r.receipt !== 'string' || !Array.isArray(r.certificates)) {
    console.error(`✗ certify-readings — ${source} gave no sealed reading: ${r.denied ?? r.warning ?? 'no receipt'}${typeof r.reading === 'string' ? ` (${r.reading})` : ''}`)
    console.error(check ? '  Nothing was compared: the served statement is neither confirmed nor moved.' : '  Nothing was written: the served document stands as it was.')
    process.exit(1)
  }
  readings.push({ source, url: r.url ?? '', receipt: r.receipt, certificates: r.certificates })
  const read = r.certificates.filter((c) => c.read).length
  console.log(`  ${source} — receipt ${r.receipt}, ${read} certificate(s) read${read < r.certificates.length ? `, ${r.certificates.length - read} host(s) without one` : ''}`)
  for (const c of r.certificates) console.log(c.read ? `    ${c.origin}  ${c.sha256}  ${c.issuer}  until ${c.notAfter}` : `    none: ${c.why}`)
}

const report = certifiedReportOf(readings, day)
if (check) {
  const moved = movedSince(served, report)
  if (moved.length === 0) {
    console.log(`✓ certify-readings --check — the served statement of ${day} still holds: ${readings.length} source(s) read, every receipt and certificate as served`)
    process.exit(0)
  }
  console.error(`✗ certify-readings --check — the served statement of ${day} no longer holds; ${moved.length} figure(s) moved:`)
  for (const m of moved) console.error(`    ${m}`)
  console.error(`  Nothing was written. Refresh it: npm run x -- certify-readings ${sources.join(' ')} --day <today, ISO 8601>`)
  process.exit(1)
}

const dataset = reportDataset(report)
// the vocabulary gate runs at generation, as it does for every served report: an unvetted term stops the write
const failures: string[] = []
auditJsonLd(dataset, 'certified-readings.jsonld', failures)
if (failures.length) {
  console.error('✗ certify-readings — the structured form used terms outside the vetted vocabulary:')
  for (const f of failures) console.error(`    ${f}`)
  process.exit(1)
}
mkdirSync(join(ROOT, 'docs', 'public'), { recursive: true })
writeFileSync(SERVED, JSON.stringify(dataset, null, 2) + '\n')
console.log(`✓ certify-readings — ${readings.length} source(s) read on ${day}, identifier ${dataset.identifier}, written to docs/public/certified-readings.jsonld`)
