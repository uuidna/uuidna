// pin-cnsa-acvp — pin the CNSA 2.0 subset of NIST's own test vectors into src/tests/vectors-cnsa-acvp.json, for
// pqc-cnsa-acvp.test.ts. The source is a directory of byte-identical NIST files with a manifest (uuidna/qpu's
// vectors/nist: acvp.json lists each file's upstream URL, byte count and SHA-256); every file read is checked against
// that manifest before one case is taken from it, and every pinned case keeps its NIST identifier (tcId or Count), so
// each one traces back to the upstream byte range it was copied from. Nothing here is typed by hand.
//
//   node dist/scripts/pin-cnsa-acvp.js <dir holding acvp.json and the NIST files>
//
// Taken: AES-256-GCM with a 96-bit IV and a 128-bit tag (NIST CAVP gcmtestvectors, the ACVP sample file has no 256-bit
// key); SHA-384 byte-oriented AFT cases and the first Monte Carlo checkpoints; ML-KEM-1024 keyGen, encapsulation,
// decapsulation and both key checks; ML-DSA-87 keyGen, pure external sigGen (deterministic and hedged) and sigVer.
// Where a group holds more cases than are pinned, the shortest are taken, so the fixture stays small.
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { inflateRawSync } from 'node:zlib'
import { sha256 } from '../sha256.js'
import { hex } from '../sha512.js'

const dir = process.argv[2]
if (!dir) throw new Error('pin-cnsa-acvp: name the directory holding acvp.json and the NIST files')
const OUT = join(process.cwd(), 'src', 'tests', 'vectors-cnsa-acvp.json')

interface Pin { source: string; bytes: number; sha256: string; file: string }
const manifest = JSON.parse(readFileSync(join(dir, 'acvp.json'), 'utf8')) as { retrieved: string; files: Record<string, Pin> }

const used: Record<string, Pin> = {}
/** read(name) → the file's bytes, refused unless its length and SHA-256 are the manifest's */
const read = (name: string): Buffer => {
  const pin = manifest.files[name]
  if (!pin) throw new Error(`pin-cnsa-acvp: ${name} is not in the manifest`)
  const bytes = readFileSync(join(dir, pin.file))
  if (bytes.length !== pin.bytes || hex(sha256(bytes)) !== pin.sha256)
    throw new Error(`pin-cnsa-acvp: ${pin.file} is not the manifest's bytes`)
  used[name] = pin
  return bytes
}

type Test = Record<string, unknown> & { tcId: number }
interface Group { tgId: number; tests: Test[]; [k: string]: unknown }
const acvp = (name: string): Group[] => (JSON.parse(read(name).toString('utf8')) as { testGroups: Group[] }).testGroups
const group = (groups: Group[], where: Record<string, unknown>): Group => {
  const g = groups.find((x) => Object.entries(where).every(([k, v]) => x[k] === v))
  if (!g) throw new Error(`pin-cnsa-acvp: no group ${JSON.stringify(where)}`)
  return g
}
const size = (t: Test, fields: string[]): number => fields.reduce((s, f) => s + String(t[f] ?? '').length, 0)
/** shortest(tests, n, fields) → the n cases with the fewest hex digits in fields, ties to the lower tcId */
const shortest = (tests: Test[], n: number, fields: string[]): Test[] =>
  [...tests].sort((a, b) => size(a, fields) - size(b, fields) || a.tcId - b.tcId).slice(0, n)
/** bothVerdicts(tests, n, fields) → the n shortest cases ACVP marks passed and the n shortest it marks failed */
const bothVerdicts = (tests: Test[], n: number, fields: string[]): Test[] =>
  [true, false].flatMap((verdict) => shortest(tests.filter((t) => t['testPassed'] === verdict), n, fields))
const pick = (t: Test, fields: string[]): Record<string, unknown> =>
  Object.fromEntries([['tcId', t.tcId], ...fields.filter((f) => t[f] !== undefined).map((f) => [f, t[f]])])

// ── AES-256-GCM: NIST CAVP gcmtestvectors.zip (SP 800-38D) ───────────────────────────────────────────────────────────
const unzip = (zip: Buffer): Map<string, Buffer> => {
  const files = new Map<string, Buffer>()
  let end = zip.length - 22
  while (zip.readUInt32LE(end) !== 0x06054b50) end--
  let p = zip.readUInt32LE(end + 16)
  for (let n = zip.readUInt16LE(end + 10); n > 0; n--) {
    const method = zip.readUInt16LE(p + 10), packed = zip.readUInt32LE(p + 20), unpacked = zip.readUInt32LE(p + 24)
    const nameLength = zip.readUInt16LE(p + 28), extra = zip.readUInt16LE(p + 30), comment = zip.readUInt16LE(p + 32)
    const local = zip.readUInt32LE(p + 42)
    const start = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28)
    const raw = zip.subarray(start, start + packed)
    const data = method === 0 ? raw : inflateRawSync(raw)
    if (data.length !== unpacked) throw new Error('pin-cnsa-acvp: a zip entry does not inflate to its size')
    files.set(zip.toString('latin1', p + 46, p + 46 + nameLength), data)
    p += 46 + nameLength + extra + comment
  }
  return files
}

/** rsp(text, file) → every case with its bracketed section parameters (Keylen, IVlen, PTlen, AADlen, Taglen) */
const rsp = (text: string, file: string): Record<string, string>[] => {
  const out: Record<string, string>[] = []
  let section: Record<string, string> = {}, inSection = false
  for (const block of text.split(/\r?\n\r?\n/)) {
    const brackets = [...block.matchAll(/^\[(\w+) = (\d+)\]$/gm)]
    if (brackets.length) {
      if (!inSection) section = {}
      inSection = true
      for (const m of brackets) section[m[1]!] = m[2]!
    }
    if (!/^Count = /m.test(block)) continue
    inSection = false
    const v: Record<string, string> = { file, ...section }
    for (const m of block.matchAll(/^(\w+) = ?(.*)$/gm)) v[m[1]!] = m[2]!.trim()
    if (/^FAIL$/m.test(block)) v['FAIL'] = 'true'
    out.push(v)
  }
  return out
}

const gcm = unzip(read('gcmtestvectors'))
const cnsaGcm = (file: string): Record<string, string>[] =>
  rsp(gcm.get(file)!.toString('latin1'), file).filter((c) => c['Keylen'] === '256' && c['IVlen'] === '96' && c['Taglen'] === '128')
/** the first `per` cases of every (PTlen, AADlen) section */
const perSection = (cases: Record<string, string>[], per: number): Record<string, string>[] => {
  const seen = new Map<string, number>()
  return cases.filter((c) => {
    const k = `${c['PTlen']}|${c['AADlen']}`, n = seen.get(k) ?? 0
    seen.set(k, n + 1)
    return n < per
  })
}
const gcmCase = (c: Record<string, string>): Record<string, unknown> => ({
  file: c['file'], count: Number(c['Count']), ptLen: Number(c['PTlen']), aadLen: Number(c['AADlen']),
  key: c['Key'], iv: c['IV'], aad: c['AAD'], ct: c['CT'], tag: c['Tag'], pt: c['FAIL'] ? null : c['PT'],
})
const decryptCases = cnsaGcm('gcmDecrypt256.rsp')
const aesGcm256 = {
  encrypt: perSection(cnsaGcm('gcmEncryptExtIV256.rsp'), 1).map(gcmCase),
  // every section's first authentic case and its first forged one
  decrypt: [
    ...perSection(decryptCases.filter((c) => !c['FAIL']), 1),
    ...perSection(decryptCases.filter((c) => c['FAIL']), 1),
  ].map(gcmCase),
}

// ── SHA-384: ACVP SHA2-384-1.0 (FIPS 180-4) ──────────────────────────────────────────────────────────────────────────
const sha = acvp('SHA2-384-1.0')
const aft = group(sha, { testType: 'AFT' }).tests.filter((t) => (t['len'] as number) % 8 === 0 && (t['len'] as number) <= 2048)
const mct = group(sha, { testType: 'MCT' }).tests[0]!
const sha384 = {
  aft: aft.map((t) => ({ tcId: t.tcId, len: t['len'], msg: t['msg'], md: t['md'] })),
  // the standard Monte Carlo test: each checkpoint is a thousand chained hashes from the one before
  mct: { tcId: mct.tcId, seed: mct['msg'], checkpoints: (mct['resultsArray'] as { md: string }[]).slice(0, 3).map((r) => r.md) },
}

// ── ML-KEM-1024: ACVP FIPS 203 ───────────────────────────────────────────────────────────────────────────────────────
const kemKeyGen = acvp('ML-KEM-keyGen-FIPS203'), kemED = acvp('ML-KEM-encapDecap-FIPS203')
const K = 'ML-KEM-1024'
const mlKem1024 = {
  keyGen: shortest(group(kemKeyGen, { parameterSet: K }).tests, 2, []).map((t) => pick(t, ['d', 'z', 'ek', 'dk'])),
  encapsulation: shortest(group(kemED, { parameterSet: K, function: 'encapsulation' }).tests, 2, []).map((t) => pick(t, ['ek', 'm', 'c', 'k'])),
  // decapsulation VAL cases: a valid ciphertext gives the shared key, a modified one the implicit-rejection key
  decapsulation: bothVerdicts(group(kemED, { parameterSet: K, function: 'decapsulation' }).tests, 1, []).map((t) => pick(t, ['dk', 'c', 'k', 'testPassed', 'reason'])),
  encapsulationKeyCheck: bothVerdicts(group(kemED, { parameterSet: K, function: 'encapsulationKeyCheck' }).tests, 1, []).map((t) => pick(t, ['ek', 'testPassed', 'reason'])),
  decapsulationKeyCheck: bothVerdicts(group(kemED, { parameterSet: K, function: 'decapsulationKeyCheck' }).tests, 1, []).map((t) => pick(t, ['dk', 'testPassed', 'reason'])),
}

// ── ML-DSA-87: ACVP FIPS 204, the pure external interface (what dsa87Sign and dsa87Verify serve) ────────────────────
const dsaKeyGen = acvp('ML-DSA-keyGen-FIPS204'), dsaGen = acvp('ML-DSA-sigGen-FIPS204'), dsaVer = acvp('ML-DSA-sigVer-FIPS204')
const D = 'ML-DSA-87', pure = { parameterSet: D, signatureInterface: 'external', preHash: 'pure' }
const lean = ['message', 'context']
const mlDsa87 = {
  keyGen: shortest(group(dsaKeyGen, { parameterSet: D }).tests, 2, []).map((t) => pick(t, ['seed', 'pk', 'sk'])),
  sigGen: [
    ...shortest(group(dsaGen, { ...pure, deterministic: true, cornerCase: 'none' }).tests, 1, lean).map((t) => ({ ...pick(t, ['sk', 'message', 'context', 'signature']), deterministic: true })),
    ...shortest(group(dsaGen, { ...pure, deterministic: false, cornerCase: 'none' }).tests, 1, lean).map((t) => ({ ...pick(t, ['sk', 'message', 'context', 'rnd', 'signature']), deterministic: false })),
  ],
  // the shortest valid and the shortest invalid signatures, so both verdicts are pinned
  sigVer: bothVerdicts(group(dsaVer, pure).tests, 2, lean).map((t) => pick(t, ['pk', 'message', 'context', 'signature', 'testPassed', 'reason'])),
}

const fixture = {
  note: 'the CNSA 2.0 subset of NIST ACVP/CAVP vectors, copied case by case from the files below by src/scripts/pin-cnsa-acvp.ts; each case keeps its NIST tcId or Count',
  retrieved: manifest.retrieved,
  sources: used,
  aesGcm256,
  sha384,
  mlKem1024,
  mlDsa87,
}
writeFileSync(OUT, JSON.stringify(fixture, null, 1) + '\n')
const count = (o: Record<string, unknown[]>): number => Object.values(o).reduce((s, a) => s + a.length, 0)
console.log(`pin-cnsa-acvp: ${count(aesGcm256)} AES-256-GCM, ${sha384.aft.length} + ${sha384.mct.checkpoints.length} SHA-384, ${count(mlKem1024)} ML-KEM-1024, ${count(mlDsa87)} ML-DSA-87 cases → ${OUT}`)
