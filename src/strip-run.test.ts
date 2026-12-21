import { test } from 'node:test'
import assert from 'node:assert/strict'
import { stripEnd, stripStart } from './strip-run.js'
import { applyUpdate } from './quantum/processing/unit/docdb/index.js'
import { hostIs } from './release-live.js'

// stripEnd and stripStart answer what `s.replace(/=+$/, '')` and `s.replace(/^=+/, '')` answer, in one walk. The
// trailing form of the regex retries its run from every position and is quadratic on a long run that does not end
// the string (code scanning, js/polynomial-redos, uuidna/uuidna#13); the walk reads each character once.
const SAMPLES = ['', '=', '===', 'a', 'a=', 'a===', '=a', '==a==', 'a=b', 'a=b==', "'key'", "key''", "''", 'dir/', 'dir///', '/', '///', 'a/b/']

test('stripEnd agrees with the trailing-run regex on every sample, for each character the callers strip', () => {
  for (const [ch, re] of [['=', /=+$/], ['/', /\/+$/], ["'", /'+$/]] as const)
    for (const s of SAMPLES) assert.equal(stripEnd(s, ch), s.replace(re, ''), `${JSON.stringify(s)} without trailing ${ch}`)
})

test('stripStart agrees with the leading-run regex on every sample', () => {
  for (const [ch, re] of [['=', /^=+/], ['/', /^\/+/], ["'", /^'+/]] as const)
    for (const s of SAMPLES) assert.equal(stripStart(s, ch), s.replace(re, ''), `${JSON.stringify(s)} without leading ${ch}`)
})

test('stripEnd reads a long run that does not end the string once: a hundred thousand of them return at once, unchanged', () => {
  const s = '='.repeat(100_000) + 'x'
  assert.equal(stripEnd(s, '='), s)
  assert.equal(stripEnd('x' + '='.repeat(100_000), '='), 'x')
})

// A DOCUMENT PATH NEVER WALKS THE PROTOTYPE (code scanning, js/prototype-pollution-utility, uuidna/uuidna#13).
// setPath followed any dotted path, so `$set: { '__proto__.polluted': 1 }` wrote a field onto Object.prototype
// and every object in the isolate then carried it.
test('an update whose path names the prototype chain is refused, and Object.prototype stays as it was', () => {
  for (const path of ['__proto__.polluted', 'constructor.prototype.polluted', 'a.__proto__.polluted']) {
    assert.throws(() => applyUpdate({ _id: 'x' }, { $set: { [path]: 1 } }), /prototype/, path)
    assert.equal(({} as Record<string, unknown>).polluted, undefined, `${path} wrote nothing onto Object.prototype`)
  }
  assert.throws(() => applyUpdate({ _id: 'x', a: 1 }, { $rename: { a: '__proto__.polluted' } }), /prototype/)
  assert.deepEqual(applyUpdate({ _id: 'x' }, { $set: { 'a.b': 1 } }), { _id: 'x', a: { b: 1 } }, 'an ordinary path still sets')
})

// THE HOST IS READ FROM THE PARSED URL (code scanning, js/incomplete-url-substring-sanitization, uuidna/uuidna#13).
// The release check asked whether a resolved DOI's address CONTAINED zenodo.org, and a path can contain anything.
test('hostIs reads the hostname: the host and its subdomains pass, a path or a look-alike host does not', () => {
  assert.equal(hostIs('https://zenodo.org/records/22256731', 'zenodo.org'), true)
  assert.equal(hostIs('https://sandbox.zenodo.org/records/1', 'zenodo.org'), true)
  assert.equal(hostIs('https://elsewhere.example/zenodo.org', 'zenodo.org'), false, 'zenodo.org in the path names another host')
  assert.equal(hostIs('https://zenodo.org.elsewhere.example/', 'zenodo.org'), false, 'a prefix of another host')
  assert.equal(hostIs('https://notzenodo.org/', 'zenodo.org'), false)
  assert.equal(hostIs('', 'zenodo.org'), false, 'no address, no host')
})
