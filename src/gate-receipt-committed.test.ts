// gate-receipt over the COMMITTED tree (lead 235): committedManifest() digests exactly what a commit holds under src/
// and lean/, read from git's object store, deterministically — and, the control, it parts from a directory the moment
// an uncommitted byte lands in a covered file. Held on a repository of its own so the shared tree's live edits are
// never the fixture.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync, mkdirSync } from 'node:fs'
import { execFileSync, execSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { committedManifest, coversOf, treeCovers, fileManifest } from './gate-receipt-index.js'

const git = (cwd: string, ...args: string[]): string => execFileSync('git', args, { cwd, encoding: 'utf8' })

const repo = (): string => {
  const root = mkdtempSync(join(tmpdir(), 'uuidna-committed-'))
  git(root, 'init', '-q')
  git(root, 'config', 'user.email', 'test@uuidna.local')
  git(root, 'config', 'user.name', 'test')
  git(root, 'config', 'core.autocrlf', 'false')
  return root
}

test('committedManifest digests HEAD\'s covered files, deterministically, and an open edit parts the directory from it', () => {
  const root = repo()
  mkdirSync(join(root, 'src')); mkdirSync(join(root, 'lean'))
  writeFileSync(join(root, 'src', 'a.ts'), 'export const a = 1\n')
  writeFileSync(join(root, 'lean', 'A.lean'), 'theorem a : 1 = 1 := by decide\n')
  git(root, 'add', '.'); git(root, 'commit', '-q', '-m', 'seed')
  const committed = committedManifest('HEAD', root)
  assert.deepEqual(Object.keys(committed), ['lean/A.lean', 'src/a.ts'], 'the commit carries both covered directories')
  assert.deepEqual(committed, fileManifest(root), 'a clean directory and its commit hold the same bytes')
  assert.deepEqual(coversOf(committed), treeCovers(root), 'and cover the same digests')
  assert.equal(committedManifest('HEAD', root), committed, 'one read per commit per process')
  // CONTROL — the defect this fold exists for: a private edit that the directory reports and the commit does not.
  // The manifest is captured BEFORE the edit and compared across it; the first draft compared an expression to
  // itself after the edit (a peer read it dead — it could not fail), which is the vacuous shape this tree hunts.
  const before = committed['src/a.ts']
  writeFileSync(join(root, 'src', 'a.ts'), 'export const a = 2\n')
  assert.notDeepEqual(treeCovers(root), coversOf(committedManifest('HEAD', root)), 'the directory moved; the commit did not')
  assert.equal(committedManifest('HEAD', root)['src/a.ts'], before, 'the committed manifest is unmoved by a directory edit')
  assert.notEqual(fileManifest(root)['src/a.ts'], before, 'while the directory\'s manifest did move — the two answers must part')
  // and a commit is read again: the cache is keyed by the commit a ref names, not by the ref's spelling
  git(root, 'commit', '-q', '-am', 'move')
  assert.notEqual(committedManifest('HEAD', root)['src/a.ts'], before, 'HEAD moved, so its manifest did')
  assert.deepEqual(committedManifest('HEAD', root), fileManifest(root))
})

/**
 * THE OBJECT STORE ANSWERS WHAT THE EXTRACTION ANSWERED. committedTree() wrote `git archive <ref> src lean` to disk
 * and walked it: 77,828 files and ~2 minutes per call on this repository (2026-12-13), three calls a push. The
 * object store holds the same bytes. This pins the new instrument to the old one, under this repository's own
 * attributes, on the cases where they could part: a file committed with CRLF (normalised on the way in), binary
 * bytes, an empty file, nesting, and the payloads both exclude.
 */
test('committedManifest is what git archive extracts, payloads excluded and line endings as checked out', () => {
  const root = repo()
  writeFileSync(join(root, '.gitattributes'), '* text=auto eol=lf\n')
  mkdirSync(join(root, 'src', 'deep', 'er'), { recursive: true }); mkdirSync(join(root, 'lean'))
  mkdirSync(join(root, 'src', 'chunks')); mkdirSync(join(root, 'src', 'seeds'))
  writeFileSync(join(root, 'src', 'crlf.ts'), 'export const b = 1\r\nexport const c = 2\r\n')
  writeFileSync(join(root, 'src', 'deep', 'er', 'bin.dat'), Buffer.from([0, 1, 2, 13, 10, 255, 0]))
  writeFileSync(join(root, 'src', 'empty.ts'), '')
  writeFileSync(join(root, 'lean', 'B.lean'), 'theorem b : 2 = 2 := by decide\n')
  writeFileSync(join(root, 'src', 'chunks', 'x.json'), '{}\n')
  writeFileSync(join(root, 'src', 'seeds', 'y.json'), '{}\n')
  writeFileSync(join(root, 'outside.ts'), 'not covered\n')
  git(root, 'add', '.'); git(root, 'commit', '-q', '-m', 'seed')
  const out = mkdtempSync(join(tmpdir(), 'uuidna-archive-'))
  execSync(`git archive HEAD -- src lean ':!:src/chunks' ':!:src/seeds' | tar -x -C ${JSON.stringify(out)}`, { cwd: root })
  const archived = fileManifest(out)
  assert.deepEqual(Object.keys(archived), ['lean/B.lean', 'src/crlf.ts', 'src/deep/er/bin.dat', 'src/empty.ts'], 'positive control: the archive holds the covered files and no payload')
  assert.deepEqual(committedManifest('HEAD', root), archived)
  assert.deepEqual(coversOf(committedManifest('HEAD', root)), treeCovers(out))
})
