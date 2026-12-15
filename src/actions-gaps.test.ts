import { test } from 'node:test'
import assert from 'node:assert/strict'
import { actionsGapsOf, actionsGaps } from './scripts/one-receipt.js'

const SHA = '3d3c42e5aac5ba805825da76410c181273ba90b1'
const OTHER = '8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce'
const flow = (name: string, ...lines: string[]): { name: string; text: string } => ({ name, text: lines.join('\n') })

test('an action pinned by a tag is a gap: a tag can be moved after review, a commit cannot', () => {
  const gaps = actionsGapsOf([flow('a.yml', 'steps:', '      - uses: actions/checkout@v7')])
  assert.equal(gaps.length, 1)
  assert.match(gaps[0]!.what, /a\.yml:2/)
  assert.match(gaps[0]!.what, /actions\/checkout@v7/)
  assert.match(gaps[0]!.fix, /commit/)
})

test('an action pinned by its commit, with the version beside it, passes', () => {
  assert.deepEqual(actionsGapsOf([flow('a.yml', `      - uses: actions/checkout@${SHA} # v7.0.1`, `        uses: actions/cache/restore@${OTHER} # v4.3.0`)]), [])
})

test('a commit pin with no version beside it is a gap: the one-major law has nothing to read', () => {
  const gaps = actionsGapsOf([flow('a.yml', `      - uses: actions/checkout@${SHA}`)])
  assert.equal(gaps.length, 1)
  assert.match(gaps[0]!.what, /a\.yml:1/)
  assert.match(gaps[0]!.fix, /# v/)
})

test('the one-major law holds over commit pins: the older major is the finding', () => {
  const gaps = actionsGapsOf([
    flow('new.yml', `      - uses: actions/checkout@${SHA} # v7.0.1`),
    flow('old.yml', `      - uses: actions/checkout@${OTHER} # v4.2.2`),
  ])
  assert.equal(gaps.length, 1)
  assert.match(gaps[0]!.what, /old\.yml:1/)
  assert.match(gaps[0]!.what, /v4/)
  assert.match(gaps[0]!.what, /v7/)
})

test('a commented example pins nothing, and a typed node version is still the finding', () => {
  assert.deepEqual(actionsGapsOf([flow('a.yml', '    #   uses: actions/setup-example@v1')]), [])
  const gaps = actionsGapsOf([flow('a.yml', "          node-version: '22'")])
  assert.equal(gaps.length, 1)
  assert.match(gaps[0]!.fix, /node-version-file/)
})

test('this tree pins every action by its commit, at one major', () => {
  assert.deepEqual(actionsGaps(), [])
})
