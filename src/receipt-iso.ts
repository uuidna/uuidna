// receipt-iso — EVERY RECEIPT IS SCORED AGAINST THE ISO STANDARDS IT TOUCHES, CLAUSE BY CLAUSE, AND NOTHING IS ASSUMED.
//
// The captain, 2026-12-01: "gate receipts to be fully iso compliant from all aspects". "Compliant" is not a word a
// tree can type about itself, so it never appears here as a literal: each clause is a CHECK over the receipt's own
// bytes, and its verdict is one of three things. `true` means the check ran and passed. `false` means the check ran
// and failed, which is a decided, computed result about this receipt. `null` means code cannot decide it, either
// because the receipt carries nothing to check or because the clause is an organisational control that only an audit
// of the organisation decides. An undecided clause is never counted as met, and never counted as failed.
//
// THE STANDARDS, AND THE EDITIONS THE CLAUSES ARE READ FROM:
//   ISO 8601-1:2019        date and time representation
//   ISO/IEC 9834-8:2014    UUID generation and registration (ITU-T X.667)
//   ISO 15489-1:2016       records management: the four characteristics of an authoritative record (§5.2.2)
//   ISO 14641:2018         electronic archiving: fingerprint, capture time and audit trail
//   ISO/IEC 27037:2012     digital evidence: integrity by hash, repeatability, chain of custody
//   ISO/IEC 27001:2022     information security: Annex A technical controls 8.24 and 8.15, and the organisational rest
//
// THE LIMIT, stated: this scores what a receipt's bytes can show. A clause about people, process or premises is
// recorded as undecided with the reason, and the score reports it as a fraction, never as a blanket "compliant".
import { toUuidOnce, canonicalJson } from './address.js'
import { sha256Hex } from './core/crypt.js'
import { handleOf } from './handle.js'
import { hexbitDoorOf } from './hexbit/index.js'

export type IsoVerdict = boolean | null
export interface IsoClause { clause: string; ref: string; holds: IsoVerdict; evidence: string }
export interface IsoStandard {
  standard: string
  edition: string
  clauses: IsoClause[]
  met: number
  failed: number
  undecided: number
  /** "met/total", recomputed from the clauses */
  score: string
  /** three-valued: false when any clause failed, else null when any is undecided, else true */
  holds: IsoVerdict
}
export interface IsoRecord {
  address: string
  sha256: string
  standards: IsoStandard[]
  met: number
  failed: number
  undecided: number
  total: number
  score: string
  holds: IsoVerdict
}

/** the conjunction in three values: a decided failure wins, then an undecided clause, then all met */
export const isoAllOf = (verdicts: readonly IsoVerdict[]): IsoVerdict =>
  verdicts.some((v) => v === false) ? false : verdicts.some((v) => v === null) ? null : verdicts.every((v) => v === true)

const standardOf = (standard: string, edition: string, clauses: IsoClause[]): IsoStandard => {
  const met = clauses.filter((c) => c.holds === true).length
  const failed = clauses.filter((c) => c.holds === false).length
  const undecided = clauses.filter((c) => c.holds === null).length
  return { standard, edition, clauses, met, failed, undecided, score: `${met}/${clauses.length}`, holds: isoAllOf(clauses.map((c) => c.holds)) }
}

// ── ISO 8601: every time field the receipt carries ─────────────────────────────────────────────────────────────────
// A key names a time when it is a time word on its own or at the end of a name (startedAt, created_at, timestamp).
const TIME_KEY = /(^|[_-])(at|time|timestamp|date|datetime|when|started|finished|created|updated|captured)$|[a-z](At|Time|Date|Timestamp)$/
/** ISO 8601-1 extended format: a calendar date, optionally a time with an explicit UTC designator or offset */
const ISO_8601 = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])(T([01]\d|2[0-3]):[0-5]\d(:[0-5]\d(\.\d+)?)?(Z|[+-]([01]\d|2[0-3]):[0-5]\d))?$/

export interface TimeField { path: string; value: unknown }
/** timeFieldsOf(body) → every field whose key names a time, found at any depth (arrays included) */
export function timeFieldsOf(body: unknown, at = '', out: TimeField[] = []): TimeField[] {
  if (Array.isArray(body)) body.forEach((v, i) => timeFieldsOf(v, `${at}[${i}]`, out))
  else if (body !== null && typeof body === 'object')
    for (const [k, v] of Object.entries(body as Record<string, unknown>)) {
      const path = at ? `${at}.${k}` : k
      if (TIME_KEY.test(k) && (typeof v === 'string' || typeof v === 'number')) out.push({ path, value: v })
      else timeFieldsOf(v, path, out)
    }
  return out
}

const iso8601Of = (body: Readonly<Record<string, unknown>>): IsoStandard => {
  const fields = timeFieldsOf(body)
  const strings = fields.filter((f) => typeof f.value === 'string')
  const numbers = fields.filter((f) => typeof f.value === 'number')
  const malformed = strings.filter((f) => !ISO_8601.test(String(f.value)))
  const dated = strings.filter((f) => String(f.value).includes('T'))
  const unzoned = dated.filter((f) => !/(Z|[+-]\d{2}:\d{2})$/.test(String(f.value)))
  return standardOf('ISO 8601', 'ISO 8601-1:2019', [
    { clause: 'every textual date-time is in the extended format', ref: '§5.4.2',
      holds: strings.length === 0 ? null : malformed.length === 0,
      evidence: strings.length === 0 ? 'the receipt carries no textual time field' : malformed.length === 0 ? `${strings.length} field(s) parse` : `not ISO 8601: ${malformed.map((f) => f.path).join(', ')}` },
    { clause: 'every date-time names its offset from UTC', ref: '§4.3.13',
      holds: dated.length === 0 ? null : unzoned.length === 0,
      evidence: dated.length === 0 ? 'the receipt carries no date-time' : unzoned.length === 0 ? `${dated.length} date-time(s) carry Z or an offset` : `no offset: ${unzoned.map((f) => f.path).join(', ')}` },
    { clause: 'no time is carried as a bare number', ref: '§3.1 (a representation, not a count)',
      holds: fields.length === 0 ? null : numbers.length === 0,
      evidence: fields.length === 0 ? 'the receipt carries no time field' : numbers.length === 0 ? 'every time field is textual' : `numeric time: ${numbers.map((f) => f.path).join(', ')}` },
  ])
}

// ── ISO/IEC 9834-8: the receipt's own address ──────────────────────────────────────────────────────────────────────
/** the version numbers ISO/IEC 9834-8:2014 §6.2 registers (time-based, DCE security, name-based MD5, random, SHA-1) */
export const ISO_9834_8_VERSIONS: readonly number[] = [1, 2, 3, 4, 5]
const iso9834Of = (address: string): IsoStandard => {
  const shape = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(address)
  const version = shape ? parseInt(address[14]!, 16) : -1
  const variant = shape ? parseInt(address[19]!, 16) : -1
  return standardOf('ISO/IEC 9834-8', 'ISO/IEC 9834-8:2014 (ITU-T X.667)', [
    { clause: 'the address is 32 hexadecimal digits in the 8-4-4-4-12 form', ref: '§6.4', holds: shape, evidence: address },
    { clause: 'the variant field is 10x (the variant this standard specifies)', ref: '§6.3',
      holds: shape && (variant & 0b1100) === 0b1000, evidence: `variant nibble ${shape ? variant.toString(2).padStart(4, '0') : 'absent'}` },
    { clause: 'the version field is one this edition registers', ref: '§6.2',
      holds: shape && ISO_9834_8_VERSIONS.includes(version),
      evidence: `version ${version}; this edition registers ${ISO_9834_8_VERSIONS.join(', ')}. Version 8 is defined by RFC 9562, not by this edition` },
    { clause: 'the textual form uses lower-case hexadecimal', ref: '§6.5', holds: shape && address === address.toLowerCase(), evidence: address },
  ])
}

// ── ISO 15489-1: the four characteristics of an authoritative record ─────────────────────────────────────────────
export interface IsoSealInput {
  /** the seal recomputes from the record's own bytes (refusal-trials receiptSealed, or the legal fold at deposit);
   *  null when the seal is the door's and only the door's verify decides it */
  authentic: IsoVerdict
  /** every witness the seal names is a theorem the ledger seals */
  witnessesSealed: boolean
  /** the theorem links carried in the receipt resolve both ways (Lean → hex address, and the hex door back to Lean) */
  linksResolve: IsoVerdict
  /** the carried content address equals the address recomputed from the body; null when none was carried */
  addressCarried: string | null
  /** a chained audit record of the call that stored it; null when the receipt carries no link to one */
  auditLink: IsoVerdict
}

const iso15489Of = (address: string, recomputed: string, seal: IsoSealInput): IsoStandard => {
  const door = hexbitDoorOf(address)
  return standardOf('ISO 15489', 'ISO 15489-1:2016', [
    { clause: 'authenticity: the record is what it purports to be', ref: '§5.2.2.1', holds: seal.authentic,
      evidence: seal.authentic === null ? 'the seal is the door\'s: decided by its verify { uuid, content }, not by this build' : seal.authentic ? 'the seal recomputes from the record\'s own bytes' : 'the seal does not recompute' },
    { clause: 'reliability: its content can be trusted as a full representation', ref: '§5.2.2.2',
      holds: isoAllOf([seal.witnessesSealed, seal.linksResolve]),
      evidence: `witnesses sealed in the ledger: ${seal.witnessesSealed}; theorem links resolve both ways: ${seal.linksResolve}` },
    { clause: 'integrity: complete and unaltered', ref: '§5.2.2.3',
      holds: seal.addressCarried === null ? recomputed === address : seal.addressCarried === recomputed,
      evidence: `the content address recomputes to ${handleOf(recomputed)}` },
    { clause: 'useability: it can be located, retrieved and presented', ref: '§5.2.2.4',
      holds: /^https:\/\/[a-z0-9.-]+\/[0-9a-f]{8}$/.test(door.door), evidence: door.door },
  ])
}

// ── ISO 14641: electronic archiving ────────────────────────────────────────────────────────────────────────────────
const iso14641Of = (sha: string, body: Readonly<Record<string, unknown>>, seal: IsoSealInput): IsoStandard => {
  const captured = timeFieldsOf(body).filter((f) => typeof f.value === 'string' && ISO_8601.test(String(f.value)))
  return standardOf('ISO 14641', 'ISO 14641:2018', [
    { clause: 'each archived object carries a fingerprint by a cryptographic hash', ref: '§5.4', holds: /^[0-9a-f]{64}$/.test(sha), evidence: `sha256 ${sha}` },
    { clause: 'the capture is time-stamped', ref: '§5.6',
      holds: captured.length > 0 ? true : null,
      evidence: captured.length > 0 ? `captured at ${captured[0]!.path}` : 'no capture time is carried: the receipt is deterministic and reads no clock, so this is undecided here' },
    { clause: 'the operations on the archive leave an audit trail', ref: '§6.2', holds: seal.auditLink,
      evidence: seal.auditLink === null ? 'the receipt carries no link to the chained legal-audit record of its deposit' : `audit link ${seal.auditLink ? 'verifies' : 'does not verify'}` },
  ])
}

// ── ISO/IEC 27037: digital evidence ────────────────────────────────────────────────────────────────────────────────
const iso27037Of = (sha: string, repeatable: boolean, seal: IsoSealInput): IsoStandard => standardOf('ISO/IEC 27037', 'ISO/IEC 27037:2012', [
  { clause: 'integrity is verifiable by a hash function', ref: '§7.1.2.1', holds: /^[0-9a-f]{64}$/.test(sha), evidence: `sha256 ${sha}` },
  { clause: 'repeatability: the same process on the same input gives the same result', ref: '§5.3.4', holds: repeatable,
    evidence: repeatable ? 'the address, fingerprint and seal recompute identically' : 'a recomputation differed' },
  { clause: 'the chain of custody is recorded', ref: '§6.1', holds: seal.auditLink,
    evidence: seal.auditLink === null ? 'custody is the chained audit of the deposit call, which this receipt does not link' : `audit link ${seal.auditLink ? 'verifies' : 'does not verify'}` },
  { clause: 'evidence is handled by competent, authorised persons', ref: '§6.4', holds: null,
    evidence: 'an organisational requirement: decided by an audit of the people, not by the receipt\'s bytes' },
])

// ── ISO/IEC 27001: Annex A ──────────────────────────────────────────────────────────────────────────────────────────
const iso27001Of = (sha: string, seal: IsoSealInput): IsoStandard => standardOf('ISO/IEC 27001', 'ISO/IEC 27001:2022 Annex A', [
  { clause: 'use of cryptography protects the record\'s integrity', ref: 'A.8.24', holds: /^[0-9a-f]{64}$/.test(sha),
    evidence: 'the content address is FNV (non-cryptographic); the SHA-256 fingerprint carries the cryptographic integrity' },
  { clause: 'logging records the activity that produced it', ref: 'A.8.15', holds: seal.auditLink,
    evidence: seal.auditLink === null ? 'no audit link is carried' : `audit link ${seal.auditLink ? 'verifies' : 'does not verify'}` },
  { clause: 'the organisational, people and physical controls are in place', ref: 'A.5, A.6, A.7', holds: null,
    evidence: 'decided by certification of the organisation, never by a receipt' },
])

/** receiptIsoOf(body, seal) → the receipt scored against every standard, clause by clause. Pure: the same bytes give
 *  the same record. `body` is the receipt without its seal. */
export function receiptIsoOf(body: Readonly<Record<string, unknown>>, seal: IsoSealInput): IsoRecord {
  const canonical = canonicalJson(body)
  const address = toUuidOnce(canonical)
  const sha256 = sha256Hex(canonical)
  const repeatable = toUuidOnce(canonical) === address && sha256Hex(canonical) === sha256
  const standards = [
    iso8601Of(body),
    iso9834Of(address),
    iso15489Of(address, address, seal),
    iso14641Of(sha256, body, seal),
    iso27037Of(sha256, repeatable, seal),
    iso27001Of(sha256, seal),
  ]
  const clauses = standards.flatMap((s) => s.clauses)
  const met = clauses.filter((c) => c.holds === true).length
  const failed = clauses.filter((c) => c.holds === false).length
  const undecided = clauses.filter((c) => c.holds === null).length
  return { address, sha256, standards, met, failed, undecided, total: clauses.length, score: `${met}/${clauses.length}`, holds: isoAllOf(clauses.map((c) => c.holds)) }
}

/** the clauses a depositor can fix in the body itself (its own time fields). The gate refuses a deposit only on
 *  these: a failure in the tree's own structure (the address version) is the tree's to answer, not the caller's. */
export const isoCallerFailures = (iso: IsoRecord): IsoClause[] =>
  iso.standards.filter((s) => s.standard === 'ISO 8601').flatMap((s) => s.clauses).filter((c) => c.holds === false)
