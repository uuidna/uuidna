import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { signCommit, gateCommitMessage, refusalOf } from './sign.js'
import { runCourtCli } from './quantum/os/court/index.js'
import { LAND_DRAIN_MESSAGE, LAND_RECEIPT_MESSAGE, RECONCILE_MESSAGE } from './land-messages.js'

/**
 * A COMMIT SAYS WHAT BACKS IT, OR SAYS THAT NOTHING DOES. The gate signed a message "backed" when it named a sealed
 * key, whatever that key's statement decides, so a change no theorem reaches was given one to pass: land typed
 * "Backed by theorem two_coins" (110 − 108 = 2) into every drain and receipt commit. A line `No Lean meaning: <why>`
 * now records the absence and is signed as exactly that; naming a theorem beside it is refused, since one of the two
 * is false; and a citation is reported as what the gate checks, a sealed NAME, not a statement that reaches the change.
 */
const msgFile = (text: string): string => {
  const f = join(mkdtempSync(join(tmpdir(), 'sign-test-')), 'COMMIT_EDITMSG')
  writeFileSync(f, text)
  return f
}

test('a declared absence of Lean meaning is signed as exactly that, and refused beside a citation', () => {
  const declared = signCommit('Open stacked pull requests against their base.\n\nNo Lean meaning: tooling; no theorem decides which branch a pull request targets.')
  assert.equal(declared.declared, 'tooling; no theorem decides which branch a pull request targets.')
  assert.deepEqual(declared.cited, [])
  assert.equal(declared.signed, false, 'a declaration is not a backing')
  assert.match(declared.reason, /^DECLARED — no Lean meaning: tooling/)
  assert.equal(refusalOf(declared), null)
  assert.equal(gateCommitMessage('Open stacked pull requests.\n\nNo Lean meaning: tooling.').ok, true)

  assert.equal(signCommit('x\n\nNo Lean meaning:   \n').declared, null, 'an empty reason declares nothing')
  assert.equal(signCommit('x. no lean meaning: lower case is prose').declared, null, 'only the line form declares')

  const both = signCommit('x\n\nNo Lean meaning: tooling.\nBacked by theorem two_coins')
  assert.deepEqual(both.cited, ['two_coins'])
  assert.match(refusalOf(both) ?? '', /declares no Lean meaning and cites two_coins/)
  assert.equal(gateCommitMessage('x\n\nNo Lean meaning: tooling.\nBacked by theorem two_coins').ok, false)
})

test('a citation is reported as a sealed name, not as a statement that reaches the change', () => {
  const cited = signCommit('Backed by theorem two_coins')
  assert.equal(cited.signed, true)
  assert.doesNotMatch(cited.reason, /backed by/i)
  assert.match(cited.reason, /^SIGNED — cites 1 sealed theorem\(s\) by name: two_coins; whether a cited statement reaches this change is not checked/)
  assert.doesNotMatch(cited.honest, /BACKED by a sealed proof/)
})

test('the court writes the declaration trailer, and refuses a declaration beside a citation', () => {
  const ok = msgFile('Open stacked pull requests against their base.\n\nNo Lean meaning: tooling.\n')
  assert.equal(runCourtCli(['--msg', ok]), 0)
  const written = readFileSync(ok, 'utf8')
  assert.match(written, /\nNo-Lean-Meaning: [0-9a-f]{8}-[0-9a-f]{4}-/)
  assert.doesNotMatch(written, /Trial-Receipt:/)
  assert.equal(runCourtCli(['--msg', msgFile('x\n\nNo Lean meaning: tooling.\nBacked by theorem two_coins\n')]), 1)
})

test('no automated commit types a theorem citation into its message', () => {
  const root = join(import.meta.dirname, '..')
  const files = [
    ...readdirSync(join(root, '.github', 'workflows')).filter((f) => /\.ya?ml$/.test(f)).map((f) => join('.github', 'workflows', f)),
    ...readdirSync(join(root, 'src', 'scripts')).filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts')).map((f) => join('src', 'scripts', f)),
  ]
  const typed = files.flatMap((f) => readFileSync(join(root, f), 'utf8').split('\n')
    .map((l, i) => ({ at: `${f}:${i + 1}`, l }))
    .filter(({ l }) => /backed by theorem [a-z]/i.test(l) && !/^\s*(\/\/|\*|#)/.test(l)))
  assert.deepEqual(typed.map((t) => t.at), [], 'a typed citation names a theorem whatever its statement decides')
})

test("land's and reconcile's own commits declare their absence of Lean meaning and cite no theorem", () => {
  for (const paragraphs of [LAND_DRAIN_MESSAGE, LAND_RECEIPT_MESSAGE, RECONCILE_MESSAGE]) {
    const text = paragraphs.join('\n\n')
    const g = gateCommitMessage(text)
    assert.equal(g.ok, true, text)
    assert.deepEqual(g.sig.cited, [], text)
    assert.ok(g.sig.declared, text)
    assert.doesNotMatch(text, /two_coins/)
  }
})
