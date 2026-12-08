// certified-readings — WHAT THE EDGE SERVES IS WHAT A NODE READER SAW.
//
// The report is built by a pure function from readings that already arrived, so nothing here asks a network: the
// certificates are ones Node itself ships (tls.rootCertificates), recorded as a real reading records them. The last
// test reads the document the tree serves and recomputes its identifier from its own figures, which is the check
// any reader of https://uuidna.com/certified-readings.jsonld can make.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { X509Certificate } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { rootCertificates } from 'node:tls'
import { ROOT } from './boundary.js'
import { certificateRecordOf, type PublicCertificate } from './certificate.js'
import { CERTIFICATE_UNIT, certifiedReceiptOf, certifiedReportFrom, certifiedReportOf, movedSince, servedDayOf, servedSourcesOf, type CertifiedReading } from './certified-readings.js'
import { reportDataset } from './microdata.js'
import { auditJsonLd } from './schema-org-vocab.js'

const cert = (i: number, origin: string): PublicCertificate => certificateRecordOf(new X509Certificate(rootCertificates[i]!), origin)
const DAY = '2026-12-08'
const funding: CertifiedReading = {
  source: 'funding', url: 'https://data.europa.test + https://search.worldbank.test', receipt: '5b3f62ac-c50a-4f68-9403-ab7d95e333bd',
  certificates: [cert(0, 'https://data.europa.test'), cert(1, 'https://search.worldbank.test')],
}
const cern: CertifiedReading = { source: 'cern', url: 'https://opendata.cern.test', receipt: 'ff45004a-6c92-276b-a9a8-971668f54776', certificates: [cert(2, 'https://opendata.cern.test')] }

test('every certificate a reading was made under is a figure of its own: its address, whose it is, who signed it, until when', () => {
  const report = certifiedReportOf([funding], DAY)
  assert.equal(report.slug, 'certified-readings')
  for (const c of funding.certificates as PublicCertificate[]) {
    const figure = report.figures.find((f) => f.value === c.sha256)
    assert.ok(figure, `the certificate of ${c.origin} is a figure`)
    assert.ok(figure.name.includes('funding') && figure.name.includes(c.origin), 'named by its source and the origin that presented it')
    assert.equal(figure.unitText, CERTIFICATE_UNIT)
    assert.equal(figure.measurementTechnique, 'measured')
    for (const part of [c.subject, c.issuer, c.serial, c.notBefore, c.notAfter, DAY]) assert.ok(figure.citation.includes(part), `the citation carries ${part}`)
  }
  assert.ok(report.figures.some((f) => f.value === funding.receipt && f.name.includes('funding')), 'the reading’s own receipt rides with its certificates')
  assert.ok(report.figures.some((f) => f.value === DAY && f.measurementTechnique === 'declared'), 'the date is declared: it is the caller’s, and says so')
})

test('the report’s receipt recomputes from its figures alone, and moves with a certificate, a reading or the date', () => {
  const report = certifiedReportOf([funding, cern], DAY)
  assert.equal(report.receipt, certifiedReceiptOf(report.figures))
  assert.equal(certifiedReportOf([cern, funding], DAY).receipt, report.receipt, 'the order the sources were read in is not a fact of the report')
  assert.notEqual(certifiedReportOf([{ ...funding, certificates: [cert(3, 'https://data.europa.test')] }, cern], DAY).receipt, report.receipt, 'another certificate')
  assert.notEqual(certifiedReportOf([{ ...funding, receipt: cern.receipt }, cern], DAY).receipt, report.receipt, 'another reading')
  assert.notEqual(certifiedReportOf([funding, cern], '2026-12-09').receipt, report.receipt, 'another day')
})

test('a host read without a certificate is a figure that says so, with its reason: it is not dropped', () => {
  const why = 'http://plain.test is not asked over TLS, so no certificate is presented'
  const report = certifiedReportOf([{ ...funding, certificates: [cert(0, 'https://data.europa.test'), { read: false, why }] }], DAY)
  const figure = report.figures.find((f) => f.value === 'none')
  assert.ok(figure)
  assert.equal(figure.citation, why)
  assert.ok(figure.name.includes('funding'))
})

test('no date in ISO 8601, or nothing read, and there is no report', () => {
  assert.throws(() => certifiedReportOf([funding], '8 Dec 2026'), /ISO 8601/)
  assert.throws(() => certifiedReportOf([funding], ''), /ISO 8601/)
  assert.throws(() => certifiedReportOf([], DAY), /no reading/)
})

test('the document is a schema.org Dataset in the vetted vocabulary, at its own address on the edge', () => {
  const dataset = reportDataset(certifiedReportOf([funding, cern], DAY))
  const failures: string[] = []
  auditJsonLd(dataset, 'certified-readings.jsonld', failures)
  assert.deepEqual(failures, [])
  assert.equal(dataset.url, 'https://uuidna.com/certified-readings.jsonld')
  assert.equal(dataset.identifier, certifiedReceiptOf(dataset.variableMeasured), 'the identifier recomputes from the served figures')
})

test('a served statement that still holds names nothing moved; a moved reading, a rotated certificate, a host gone or new is each named', () => {
  const served = certifiedReportOf([funding, cern], DAY).figures
  assert.deepEqual(movedSince(served, certifiedReportOf([cern, funding], '2026-12-31')), [], 'the day is the caller’s: the same facts read later moved nothing')
  const reading = movedSince(served, certifiedReportOf([{ ...funding, receipt: cern.receipt }, cern], DAY))
  assert.equal(reading.length, 1)
  assert.ok(reading[0]!.includes('funding — receipt of the reading') && reading[0]!.includes(funding.receipt) && reading[0]!.includes(cern.receipt), reading[0])
  const rotated = movedSince(served, certifiedReportOf([{ ...funding, certificates: [cert(3, 'https://data.europa.test'), cert(1, 'https://search.worldbank.test')] }, cern], DAY))
  assert.equal(rotated.length, 1)
  assert.ok(rotated[0]!.includes('certificate of https://data.europa.test') && rotated[0]!.includes(cert(3, 'x').sha256), rotated[0])
  const gone = movedSince(served, certifiedReportOf([{ ...funding, certificates: [cert(0, 'https://data.europa.test')] }, cern], DAY))
  assert.equal(gone.length, 1)
  assert.match(gone[0]!, /search\.worldbank\.test.*no longer read/)
  const fresh = movedSince(served, certifiedReportOf([{ ...funding, certificates: [...funding.certificates, cert(4, 'https://new.test')] }, cern], DAY))
  assert.equal(fresh.length, 1)
  assert.match(fresh[0]!, /new\.test.*newly read/)
})

test('the sources a served document names are read from its own figures, so the check asks what the document claims', () => {
  assert.deepEqual(servedSourcesOf(certifiedReportOf([funding, cern], DAY).figures), ['cern', 'funding'])
  assert.equal(servedDayOf(certifiedReportOf([funding], DAY).figures), DAY)
  assert.deepEqual(servedSourcesOf([]), [])
  assert.equal(servedDayOf([]), '')
})

test('the served document is the generator’s: its identifier recomputes from its own figures, every certificate a full address', () => {
  const served = JSON.parse(readFileSync(join(ROOT, 'docs', 'public', 'certified-readings.jsonld'), 'utf8')) as ReturnType<typeof reportDataset>
  assert.equal(served.identifier, certifiedReceiptOf(served.variableMeasured), 'a figure edited by hand no longer folds to the identifier')
  const certificates = served.variableMeasured.filter((f) => f.unitText === CERTIFICATE_UNIT)
  assert.ok(certificates.length > 0, 'at least one reading was made under a certificate')
  for (const f of certificates) assert.match(String(f.value), /^[0-9a-f]{64}$/)
  assert.ok(served.variableMeasured.some((f) => f.measurementTechnique === 'declared' && /^\d{4}-\d\d-\d\d$/.test(String(f.value))), 'the day of the readings is stated')
  assert.ok(served.variableMeasured.some((f) => f.name.startsWith('funding')), 'the grants source is among the readings')
})

// THE SERVED DOCUMENT IS WHAT THE CODE RENDERS FROM ITS OWN FIGURES, BYTE FOR BYTE (2026-12-08). The reading that wrote
// it asks hosts, so it stays out of the recomputable chain, and nothing in that chain would notice this document's shape
// falling behind the renderer every served report passes through. Held here: a renderer that moved, a description that
// changed, or a figure edited by hand fails this, and a fresh reading (scripts/certify-readings) writes it anew.
test('the served document is byte for byte what the code renders from its own figures', () => {
  const text = readFileSync(join(ROOT, 'docs', 'public', 'certified-readings.jsonld'), 'utf8')
  const served = JSON.parse(text) as ReturnType<typeof reportDataset>
  assert.equal(JSON.stringify(reportDataset(certifiedReportFrom(served.variableMeasured)), null, 2) + '\n', text)
  const report = certifiedReportOf([funding, cern], DAY)
  assert.deepEqual(certifiedReportFrom(reportDataset(report).variableMeasured), report, 'the figures of a rendered report give the report back')
})
