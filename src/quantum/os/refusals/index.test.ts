import { test } from 'node:test'
import assert from 'node:assert/strict'
import { REFUSAL_FAMILIES, refusalOf, refusedNames, appletAccounting, versionlessOf } from './index.js'
import { shellCoverage, shellCommandUniverse, catalogueCommandUniverse } from '../shellapi/index.js'
import { APPLETS } from '../exec/index.js'

test('the domain is FULLY accounted: every command is ported or refused, none is both', () => {
  const universe = [...shellCommandUniverse()].sort()
  const acct = appletAccounting(universe, shellCoverage().implemented)
  assert.equal(acct.unaccounted.length, 0, `unaccounted: ${acct.unaccounted.slice(0, 10).join(', ')}`)
  assert.equal(acct.ported.length + acct.refused.length, acct.universe, 'the two verdicts must partition the domain')
  const both = shellCoverage().implemented.filter((c) => refusedNames().has(c))
  assert.deepEqual(both, [], 'a ported applet with a standing refusal is a false reason nobody re-checks')
})

// THE CONTROL. appletAccounting returning an empty remainder is the same reading whether the register covers
// the domain or the universe arrived empty, so the remainder is shown MOVING: one invented command must land in
// unaccounted, and one real refusal must not.
test('the accounting FIRES on a command no family covers, and stays quiet on one that is covered', () => {
  const a = appletAccounting(['zzz-not-a-real-command', 'xz', 'wc'], ['wc'])
  assert.deepEqual(a.unaccounted, ['zzz-not-a-real-command'], 'an uncovered command must surface')
  assert.deepEqual(a.refused, ['xz'], 'a covered one must not')
  assert.deepEqual(a.ported, ['wc'])
})

test('every family names a cause, its kind, and at least one member', () => {
  assert.ok(REFUSAL_FAMILIES.length > 0)
  for (const f of REFUSAL_FAMILIES) {
    assert.ok(f.members.length > 0, `a family with no members: ${f.cause}`)
    assert.ok(f.cause.length >= 40, `a cause too short to be a reason: ${JSON.stringify(f.cause)}`)
    assert.ok(['law', 'subject', 'scope'].includes(f.kind), `${f.kind} is not one of the three reasons`)
  }
})

test('no command is refused by two families — one cause each, or the register contradicts itself', () => {
  const seen = new Map<string, string>()
  for (const f of REFUSAL_FAMILIES) {
    for (const m of f.members) {
      const prior = seen.get(m)
      assert.equal(prior, undefined, `${m} is refused twice: ${JSON.stringify(prior)} and ${JSON.stringify(f.cause)}`)
      seen.set(m, f.cause)
    }
  }
})

test('refusalOf answers with the family that carries the name, and null for a ported applet', () => {
  assert.match(refusalOf('date')!.cause, /clock/)
  assert.equal(refusalOf('date')!.kind, 'law')
  assert.match(refusalOf('vim')!.cause, /INTERACTIVE/)
  // gzip was in this family until it was ported on 2026-09-05; xz stays, because no platform codec ships it
  assert.match(refusalOf('xz')!.cause, /COMPRESSION CODEC/)
  assert.equal(refusalOf('gzip'), null, 'a ported applet carries no refusal')
  for (const a of APPLETS) assert.equal(refusalOf(a), null, `${a} is ported; it can carry no refusal`)
})

test('the three kinds are all in use — a register with one kind has stopped distinguishing', () => {
  const kinds = new Set(REFUSAL_FAMILIES.map((f) => f.kind))
  assert.deepEqual([...kinds].sort(), ['law', 'scope', 'subject'], 'law, missing subject and scope are different refusals')
})

// a version alias is accounted by its base command, derived, so a machine's upgrade needs no typed member.
test('a versioned alias is refused with its base command', () => {
  assert.equal(versionlessOf('screen-5.0.3'), 'screen')
  assert.equal(versionlessOf('gcc-14'), 'gcc-14')
  assert.deepEqual(appletAccounting(['screen-9.9.9'], []).unaccounted, [])
})

// A TYPED VERSION ALIAS GOES STALE THE DAY ITS PACKAGE MOVES. screen-5.0.2 was typed into its family, the catalogue
// moved to screen-5.0.3, and the register refused a name no package provides (the accounting finder, 2026-12-07).
// The alias is derived from its base command above, so typing it adds nothing except a date on which it is wrong.
test('every refused name is one an Alpine package provides', () => {
  const provided = catalogueCommandUniverse()
  assert.deepEqual([...refusedNames()].filter((n) => !provided.has(n)), [])
})

test('no family types a version alias, because its base command already carries it', () => {
  assert.deepEqual([...refusedNames()].filter((n) => versionlessOf(n) !== n), [])
  for (const alias of ['screen-5.0.3', 'zsh-5.9', 'gawk-5.3.2']) assert.equal(refusalOf(alias), refusalOf(versionlessOf(alias)), alias)
  assert.match(refusalOf('gawk-5.3.2')!.cause, /INTERPRETER/)
})
