// involution fast paths · two early exits in the parser, each exact only while the token chain after it keeps one shape.
// Measured 2026-12-08: gen-school-lessons spent 114 s of 165 s in eat and ws, ~130 failed keyword tries per numeral in
// atom and ~45 per atom in postfix. These tests read the chains, so a token that breaks an exit fails here.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from '../boundary.js'
import { holds } from './index.js'

const SRC = readFileSync(join(ROOT, 'src', 'involution', 'index.ts'), 'utf8')
/** the body of a top-level `const <name> = ` arrow, up to the next top-level declaration */
const bodyOf = (name: string): string => {
  const at = SRC.indexOf(`\nconst ${name} = `)
  assert.ok(at >= 0, `${name} is declared`)
  const next = SRC.slice(at + 1).search(/\n(?:const|function|export|let) /)
  return SRC.slice(at + 1, at + 1 + next)
}
const tokensOf = (body: string): string[] => [...body.matchAll(/eat\(c, (['"])(.*?)\1\)/g)].map((m) => m[2]!)

test('atom: no token opens with a digit, so a numeral may skip the chain', () => {
  const tokens = tokensOf(bodyOf('atom'))
  assert.ok(tokens.length > 100, `the chain is read (${tokens.length} tokens)`)
  assert.deepEqual(tokens.filter((t) => /^[0-9]/.test(t)), [])
})

test('postfix: every branch after the guard opens with `.`, so any other character ends the loop', () => {
  const body = bodyOf('postfix')
  const after = body.slice(body.indexOf("if (c.s[c.i] !== '.') return v"))
  assert.ok(after.length < body.length, 'the guard is in postfix')
  const heads = [...after.matchAll(/^ {4}if \(eat\(c, '([^']*)'\)/gm)].map((m) => m[1]!)
  assert.ok(heads.length > 30, `the branches are read (${heads.length})`)
  assert.deepEqual(heads.filter((t) => !t.startsWith('.')), [])
  assert.doesNotMatch(after.split('\n').filter((l) => /^ {4}if /.test(l) && !/^ {4}if \(eat\(c, '\./.test(l)).join('\n'), /\S/,
    'no other top-level test sits between the guard and the end of the loop')
})

test('numerals and postfix read as before', () => {
  assert.equal(holds('2 + 2 = 4'), true)
  assert.equal(holds('[1, 2, 3].length = 3'), true)
  assert.equal(holds('(List.range 5).sum = 10'), true)
  assert.equal(holds('(List.range 5).map (fun n => n * n) = [0, 1, 4, 9, 16]'), true)
  assert.equal(holds('10 - 3 = 8'), false)
})
