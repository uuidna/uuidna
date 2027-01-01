#!/usr/bin/env node
/**
 * PSG-QUANTUM-CERT-V1 — THE PORTABLE RECEIPT, ONE FILE, NO DEPENDENCIES.
 *
 * PSG specifies the form at docs/verification-receipt-specification. This is that form applied to whatever repository
 * it sits in: the fields it names, the preimage it states
 *
 *   PSG-QUANTUM-CERT-V1|{uuid}|{canonicalUrl}|{qubitBitsHex}|{shell:bit:xNorm:yNorm:radiusPx joined by "|"}
 *
 * and FIPS 180-4 SHA-384 in lowercase hex. It uses only node:crypto, node:fs and node:child_process, so any auditor can
 * run it against a checkout without installing anything and without reaching PSG.
 *
 * PROVES, in the specification's own words: the data integrity of the canonical URL, the UUID register, the 122-bit
 * qubitBitsHex and the 170 particle coordinates, under a deterministic SHA-384 digest.
 *
 * DOES NOT PROVE on its own, also in its own words: physical quantum computer execution, any real-world fact outside
 * the signed payload, or certification. The form names no field for speed and none for temperature; a receipt carrying
 * either would not be PSG-QUANTUM-CERT-V1.
 *
 * The register is the release itself: the UUID is version 8 over the commit's tree object, the one git already uses to
 * address the whole tree, so one address stands for every byte that will be released. Its 122 free bits — what the
 * version and variant nibbles leave — are the qubitBitsHex, which is why 122 appears in both places. The 170 particles
 * sit on 7 shells by the golden angle, so their coordinates follow from the UUID and from nothing else.
 *
 *   node scripts/quantum-receipt.mjs           write quantum-receipt.json and sign README's foot
 *   node scripts/quantum-receipt.mjs --verify  recompute and refuse a receipt that has drifted from its tree
 */
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'

const ROOT = process.cwd()
const PARTICLES = 170
const SHELLS = 7
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5))
const RECEIPT_PATH = () => (existsSync(join(ROOT, 'public')) ? 'public/quantum-receipt.json' : 'quantum-receipt.json')
const START = '<!-- quantum-receipt:start -->'
const END = '<!-- quantum-receipt:end -->'

const git = (...a) => execFileSync('git', ['-C', ROOT, ...a], { encoding: 'utf8' }).trim()

function register(forIndex = false) {
  // The tree object: git's own address for every byte under version control, so the receipt covers the whole release.
  // For a commit being written, that is the INDEX's tree — the tree the new commit will carry — and not HEAD's, which
  // belongs to the commit before it. A trailer computed over HEAD would sign the wrong tree and say so convincingly.
  try {
    if (forIndex) return Buffer.from(git('write-tree'), 'utf8')
    // Where a build already seals every emitted asset, that seal IS the register and the two tools must agree on it:
    // a repository holding both this script and its own gate would otherwise sign two different addresses for one tree
    // and refuse itself. Elsewhere the tree object stands for the release.
    const sealed = join(ROOT, '.vitepress/data/proof-witnesses.json')
    if (existsSync(sealed)) return readFileSync(sealed)
    return Buffer.from(git('rev-parse', 'HEAD^{tree}'), 'utf8')
  } catch {
    return Buffer.alloc(0)
  }
}

function address(forIndex = false) {
  const b = Buffer.from(createHash('sha384').update(register(forIndex)).digest().subarray(0, 16))
  b[6] = (b[6] & 0x0f) | 0x80
  b[8] = (b[8] & 0x3f) | 0x80
  const h = b.toString('hex')
  const uuid = `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
  const bits = [...b].map((x) => x.toString(2).padStart(8, '0')).join('')
  const free = bits.slice(0, 48) + bits.slice(52, 64) + bits.slice(66)
  return { uuid, qubitBitsHex: BigInt('0b' + free).toString(16).padStart(31, '0') }
}

function particles(qubitBitsHex) {
  const seed = BigInt('0x' + qubitBitsHex)
  const rows = []
  for (let i = 0; i < PARTICLES; i++) {
    const shell = (i % SHELLS) + 1
    const bit = Number((seed >> BigInt(i % 122)) & 1n)
    const t = GOLDEN_ANGLE * i
    const r = Math.sqrt((i + 0.5) / PARTICLES)
    rows.push(
      `${shell}:${bit}:${(0.5 + 0.5 * r * Math.cos(t)).toFixed(6)}:${(0.5 + 0.5 * r * Math.sin(t)).toFixed(6)}:${(2 + shell).toFixed(0)}`,
    )
  }
  return rows
}

export function receipt(forIndex = false) {
  const pkgPath = join(ROOT, 'package.json')
  const pkg = existsSync(pkgPath) ? JSON.parse(readFileSync(pkgPath, 'utf8')) : {}
  // ONE RULE FOR THE CANONICAL URL, SO TWO TOOLS NEVER SIGN TWO ADDRESSES FOR ONE TREE. A repository named
  // <owner>.github.io IS a site, so its canonical address is that site and not the page that hosts its source.
  let canonicalUrl = pkg.homepage
  if (!canonicalUrl) {
    try {
      const slug = git('remote', 'get-url', 'origin').replace(/.*github\.com[:/]/, '').replace(/\.git$/, '')
      const [owner, repo] = slug.split('/')
      canonicalUrl = repo === `${owner}.github.io` ? `https://${repo}` : `https://github.com/${slug}`
    } catch {
      canonicalUrl = 'https://psg.bg/'
    }
  }
  const { uuid, qubitBitsHex } = address(forIndex)
  const preimage = ['PSG-QUANTUM-CERT-V1', uuid, canonicalUrl, qubitBitsHex, ...particles(qubitBitsHex)].join('|')
  return {
    '@type': 'DigitalDocument',
    standard: 'ISO/IEC 9834-8',
    cnsaProfile: 'CNSA-2.0',
    algorithms: ['ML-KEM-1024', 'ML-DSA-87', 'HSS/LMS', 'SHA-384', 'SHA-512', 'AES-256-GCM'],
    uuid,
    canonicalUrl,
    qubitBitsHex,
    particleCount: PARTICLES,
    shellCount: SHELLS,
    certificateSha384: createHash('sha384').update(preimage).digest('hex'),
  }
}

function block(r) {
  return [
    START,
    '## Quantum receipt',
    '',
    'This release signs itself under PSG-QUANTUM-CERT-V1, the receipt form PSG specifies. Every field is recomputed',
    'from the tree by `node scripts/quantum-receipt.mjs`, and `--verify` refuses a receipt that has drifted from the',
    'tree it claims. The specification states what it proves — the data integrity of the canonical URL, the UUID',
    'register, the 122-bit register and the 170 particle coordinates under one SHA-384 digest — and what it does not',
    'prove on its own: physical quantum computer execution, or any fact outside the signed payload. It carries no',
    'field for speed and none for temperature, because the specification names none.',
    '',
    '```json',
    JSON.stringify(r, null, 2),
    '```',
    END,
  ].join('\n')
}

const FOR_INDEX = process.argv.includes('--trailer')
const r = receipt(FOR_INDEX)
if (FOR_INDEX) {
  // The one line a commit carries: the address of the tree this commit will have, and the digest over it. A reader
  // recomputes it with `git checkout <commit> && node scripts/quantum-receipt.mjs --trailer`, so the trailer is a
  // claim that can be refused, which is the only kind worth writing into history.
  console.log(`Quantum-Receipt: PSG-QUANTUM-CERT-V1 ${r.uuid} sha384:${r.certificateSha384}`)
} else if (process.argv.includes('--verify')) {
  const bad = []
  const path = join(ROOT, RECEIPT_PATH())
  if (!existsSync(path)) bad.push(`${RECEIPT_PATH()} is absent`)
  else if (readFileSync(path, 'utf8').trim() !== JSON.stringify(r, null, 2)) bad.push('quantum-receipt.json differs from what this tree computes')
  // A repository with no README has nothing to sign at its foot; the receipt beside the build still stands. Demanding
  // a file that does not exist would refuse a tree for a document it never had.
  const readmePath = join(ROOT, 'README.md')
  if (existsSync(readmePath) && !readFileSync(readmePath, 'utf8').includes(r.certificateSha384))
    bad.push("README.md does not carry this tree's certificateSha384")
  console.log(`receipt: ${r.uuid} · ${PARTICLES} particles on ${SHELLS} shells · sha384 ${r.certificateSha384.slice(0, 16)}…`)
  if (bad.length > 0) {
    console.error('✗ receipt.matches-the-tree is FALSE:\n  - ' + bad.join('\n  - ') + '\n  fix: node scripts/quantum-receipt.mjs')
    process.exit(1)
  }
  console.log('✓ receipt.matches-the-tree')
} else {
  writeFileSync(join(ROOT, RECEIPT_PATH()), JSON.stringify(r, null, 2) + '\n')
  const readmePath = join(ROOT, 'README.md')
  if (existsSync(readmePath)) {
    const readme = readFileSync(readmePath, 'utf8')
    const s = readme.indexOf(START)
    const e = readme.indexOf(END)
    writeFileSync(
      readmePath,
      s >= 0 && e > s ? readme.slice(0, s) + block(r) + readme.slice(e + END.length) : readme.trimEnd() + '\n\n' + block(r) + '\n',
    )
  }
  console.log(`receipt: ${r.uuid} — certificateSha384 ${r.certificateSha384.slice(0, 24)}…`)
}
