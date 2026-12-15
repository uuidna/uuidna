// certified-readings — WHAT THE EDGE SERVES IS WHAT A NODE READER SAW.
//
// The captain, 2026-12-08: "to catch the grants all needs to be done via public apis with public certificates in the
// receipts". A reading made from Node carries the certificate of every host that answered it (certificate.ts). The
// edge shows its fetch no peer certificate, so a reading made there carries none, and a tool that asks the edge for
// grants gets readings that name nobody.
//
// So the certified readings are MADE where the certificate shows and SERVED where it does not. A reader
// (scripts/certify-readings) reads the named sources of the data door from Node, and this module turns what it
// saw into the report the tree serves as a public document, docs/public/certified-readings.jsonld, in the same
// schema.org Dataset form as the other served reports (microdata reportDataset): one figure for each reading's
// receipt, one for each certificate it was read under, and one for the day.
//
// WHAT THE DOCUMENT SAYS, AND NO MORE: on that day a Node reader of this tree read these sources and saw these
// certificates. The edge serves the statement; it did not read the hosts, and the document does not say it did. The
// identifier is the fold of the figures themselves (certifiedReceiptOf), so anyone recomputes it from the document
// alone and a figure edited by hand no longer folds to it. Each certificate is named by the SHA-256 of its DER, the
// name the public Certificate Transparency logs know it by.
//
// THE DAY IS THE CALLER'S. This tree reads no clock, so the generator is handed the date and the figure says it was
// declared, not measured. A certificate's own validity bounds it from below: a reading under a certificate was made
// after that certificate began.
//
// Pure: readings in, report out, the same bytes for the same readings. No network and no I/O here.
import { toUuid } from './address.js'
import type { CertificateReading } from './certificate.js'
import type { Figure, SealedReport } from './microdata.js'

/** One sealed reading of the data door, as the generator keeps it: its receipt and who answered. */
export type CertifiedReading = { source: string; url: string; receipt: string; certificates: readonly CertificateReading[] }

/** the unit of a certificate figure, and the mark a reader finds the certificates by */
export const CERTIFICATE_UNIT = 'SHA-256 of the certificate (DER), lowercase hex'

const ISO_DAY = /^\d{4}-\d\d-\d\d$/
/** the two figure names a reader of the served document finds its day and its sources by */
const DAY_FIGURE = 'day of the readings'
const RECEIPT_FIGURE = ' — receipt of the reading'

/** A figure as the served document holds it: the check below compares names and values and nothing else. */
export type ServedFigure = Pick<Figure, 'name' | 'value'>

/** certifiedReceiptOf(figures) → the fold of the figures themselves, in order: name, value, unit, technique, citation.
 *  It reads nothing else, so it recomputes from the served document's `variableMeasured` exactly as from the report. */
export const certifiedReceiptOf = (figures: readonly Pick<Figure, 'name' | 'value' | 'unitText' | 'measurementTechnique' | 'citation'>[]): string =>
  toUuid('certified-readings|' + JSON.stringify(figures.map((f) => [f.name, f.value, f.unitText ?? null, f.measurementTechnique, f.citation])))

/**
 * certifiedReportOf(readings, day) → the report of what a Node reader saw. The sources are taken in their own order,
 * the certificates in the order each reading holds them (the order of their origins). A host read WITHOUT a
 * certificate stays a figure, with its reason. No day in ISO 8601, or no reading, and there is no report.
 */
export const certifiedReportOf = (readings: readonly CertifiedReading[], day: string): SealedReport => {
  if (!ISO_DAY.test(day)) throw new Error(`certified readings carry their day in ISO 8601 (YYYY-MM-DD), handed in by the caller; got ${JSON.stringify(day)}`)
  if (readings.length === 0) throw new Error('no reading was handed in, so there is nothing to report')
  const figures: Figure[] = [{
    name: DAY_FIGURE, value: day, measurementTechnique: 'declared',
    citation: 'handed to the generator by its caller: this tree reads no clock; each certificate’s validity bounds the day from below',
  }]
  for (const r of [...readings].sort((a, b) => (a.source < b.source ? -1 : a.source > b.source ? 1 : 0))) {
    figures.push({
      name: `${r.source}${RECEIPT_FIGURE}`, value: r.receipt, measurementTechnique: 'measured',
      citation: `the data door’s reading of ${r.source} (${r.url}), made from Node on ${day}; the receipt folds the reading and the addresses of the certificates it was read under`,
    })
    for (const c of r.certificates) {
      figures.push(c.read
        ? {
            name: `${r.source} — certificate of ${c.origin}`, value: c.sha256, unitText: CERTIFICATE_UNIT, measurementTechnique: 'measured',
            citation: `presented on the connection that carried the request and verified against the trusted roots, read ${day}; subject ${c.subject}; issuer ${c.issuer}; serial ${c.serial}; valid ${c.notBefore} to ${c.notAfter}`,
          }
        : { name: `${r.source} — a host read without a certificate`, value: 'none', measurementTechnique: 'measured', citation: c.why })
    }
  }
  return certifiedReportFrom(figures)
}

/**
 * certifiedReportFrom(figures) → the report those figures make: its one name and description, and the receipt folded
 * from the figures themselves. certifiedReportOf ends here, and so does a reader holding only the served document's
 * figures: the same figures give the same report back, which is how the served document is held to this code
 * (certified-readings.test, byte for byte). Only a figure's own five fields are kept.
 */
export const certifiedReportFrom = (figures: readonly Figure[]): SealedReport => {
  const own = figures.map((f): Figure => ({
    name: f.name, value: f.value, ...(f.unitText === undefined ? {} : { unitText: f.unitText }),
    measurementTechnique: f.measurementTechnique, citation: f.citation,
  }))
  return {
    slug: 'certified-readings',
    name: 'uuidna certified readings of public sources',
    description: 'Readings of public sources made from Node, each with the public certificate of every host that answered it: the SHA-256 of the certificate’s DER, its subject, issuer, serial and validity. The edge serves this statement and did not read the hosts itself; the identifier is the fold of the figures and recomputes from this document alone.',
    receipt: certifiedReceiptOf(own),
    figures: own,
  }
}

// ── DOES THE SERVED STATEMENT STILL HOLD? A served document is a statement about one day, and the hosts go on: a
// reading moves, a certificate is rotated. The check reads the same sources again and names what differs. It compares
// the receipts and the certificates only: the day is the caller's, and a citation repeats what its figure says.

/** servedSourcesOf(figures) → the sources a served document names, read from its own receipt figures, in order. */
export const servedSourcesOf = (figures: readonly ServedFigure[]): string[] =>
  figures.filter((f) => f.name.endsWith(RECEIPT_FIGURE)).map((f) => f.name.slice(0, -RECEIPT_FIGURE.length)).sort()

/** servedDayOf(figures) → the day the served document declares, or '' when it declares none. */
export const servedDayOf = (figures: readonly ServedFigure[]): string => String(figures.find((f) => f.name === DAY_FIGURE)?.value ?? '')

/**
 * movedSince(served, report) → each figure a fresh reading holds differently from the served document, named: a value
 * that changed, a figure newly read, a figure no longer read. Nothing named: the served statement still holds.
 */
export const movedSince = (served: readonly ServedFigure[], report: SealedReport): string[] => {
  const valuesOf = (figures: readonly ServedFigure[]): Map<string, string> =>
    new Map(figures.filter((f) => f.name !== DAY_FIGURE).map((f) => [f.name, String(f.value)]))
  const was = valuesOf(served)
  const now = valuesOf(report.figures)
  const moved: string[] = []
  for (const [name, value] of now) {
    const before = was.get(name)
    if (before === undefined) moved.push(`${name}: newly read as ${value}`)
    else if (before !== value) moved.push(`${name}: served ${before}, read ${value}`)
  }
  for (const [name, value] of was) if (!now.has(name)) moved.push(`${name}: served ${value}, no longer read`)
  return moved
}
