// rosetta · the wing note above each theorem, read in one pass over a wing's lines.
// Measured 2026-12-08: noteByKey ran commentAbove's whole-file search once per theorem, 56 s of a 91 s run, most of it
// over the sixteen 4,096-station HexSpan wings.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from '../boundary.js'
import { commentAbove, commentsAboveOf } from './rosetta.js'

const SRC = [
  'theorem first : 1 = 1 := rfl',
  '-- a line comment',
  '-- and its second line',
  '',
  'theorem foo : 2 = 2 := rfl',
  '/-- a doc block',
  '    over two lines -/',
  'theorem foo_bar : 3 = 3 := rfl',
  '-- stray',
  '',
  '-- kept: blank lines before the first comment line are skipped',
  '',
  'theorem foo.sub : 4 = 4 := rfl',
  '/-- the second foo_bar: the note is the first one\'s -/',
  'theorem foo_bar : 5 = 5 := rfl',
  'def x := 1',
  'theorem after_code : 6 = 6 := rfl',
].join('\n')

test('one pass gives each theorem the note commentAbove finds for it, first occurrence first', () => {
  const index = commentsAboveOf(SRC)
  for (const m of SRC.matchAll(/^theorem\s+([A-Za-z0-9_]+)/gm)) assert.equal(index.get(m[1]!), commentAbove(SRC, m[1]!), m[1]!)
  assert.equal(index.get('foo_bar'), '/-- a doc block\n    over two lines -/')
  assert.equal(index.get('foo'), '-- a line comment\n-- and its second line', 'the note above `foo.sub` is not foo\'s')
  assert.equal(index.get('first'), '')
  assert.equal(index.get('after_code'), '')
})

test('an unterminated doc opener keeps what was gathered, as commentAbove does', () => {
  const src = 'stray -/\n-- line\ntheorem t : 1 = 1 := rfl'
  assert.equal(commentsAboveOf(src).get('t'), commentAbove(src, 't'))
})

test('every theorem of every non-span wing gets the note commentAbove finds', () => {
  const leanDir = join(ROOT, 'lean')
  for (const wing of readdirSync(leanDir).filter((f) => f.endsWith('.lean') && !/^HexSpan/.test(f))) {
    const src = readFileSync(join(leanDir, wing), 'utf8')
    const index = commentsAboveOf(src)
    for (const m of src.matchAll(/^theorem\s+([A-Za-z0-9_]+)/gm)) assert.equal(index.get(m[1]!), commentAbove(src, m[1]!), `${wing} ${m[1]}`)
  }
})
