import { test } from 'node:test'
import assert from 'node:assert/strict'
import { installClosureOf, parseIndex } from './index.js'

// A VIRTUAL DEPENDENCY RESOLVES TO ITS HIGHEST-PRIORITY PROVIDER, as apk resolves it. Alpine 3.25's main index lists
// four /bin/sh providers with provider_priority (APKINDEX k:) busybox-binsh 100, dash-binsh 60, yash-binsh 50 and
// bash-binsh 1 (read 2026-12-10). The resolver took the first in index order, bash-binsh, so the default install
// gained bash and bash-binsh and lost busybox-binsh: a closure apk never installs, and /terminal/sh vanished with it.
const INDEX = [
  'P:alpine-base\nV:3.25.0-r0\nD:alpine-baselayout openrc',
  'P:alpine-baselayout\nV:3.8.0-r0\nD:/bin/sh',
  'P:bash\nV:5.3.9-r2',
  'P:bash-binsh\nV:5.3.9-r2\nD:bash=5.3.9-r2\np:/bin/sh\nk:1',
  'P:busybox-binsh\nV:1.38.0-r9\np:/bin/sh\nk:100',
  'P:dash-binsh\nV:0.5.13.5-r0\nD:dash=0.5.13.5-r0\np:/bin/sh\nk:60',
  'P:openrc\nV:0.64.3-r1\nD:/bin/sh',
].join('\n\n')

test('a virtual dependency resolves to its highest-priority provider, never the first in index order', () => {
  const { names, depsOf } = installClosureOf(parseIndex(INDEX), 'alpine-base')
  assert.deepEqual(names, ['alpine-base', 'alpine-baselayout', 'busybox-binsh', 'openrc'])
  assert.deepEqual(depsOf('alpine-baselayout'), ['busybox-binsh'])
})

test('providers of equal priority keep index order, so the closure is deterministic', () => {
  const tied = INDEX.replace('k:100', 'k:1').replace('k:60', 'k:1')
  assert.deepEqual(installClosureOf(parseIndex(tied), 'alpine-base').depsOf('openrc'), ['bash-binsh'])
})
