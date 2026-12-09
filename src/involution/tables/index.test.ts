// The evaluator's install tables are derived from the committed mirror, and one of them was not: BOOT_PAGE_COUNT
// was the literal 26, right for Alpine 3.24.4 (25 packages and the port's own page) and for no other release. When
// latest-stable moved to 3.25.0 the Lean generator restated the_os_is_bootable_quantum for 30 pages from the mirror,
// the evaluator still held 26, gen-falsifiers found the sealed statement false, and wave.yml and port.yml stayed red
// from 2026-12-04.
import { test } from 'node:test'
import assert from 'node:assert/strict'
// the evaluator first: it and these tables import each other through quantum/os, and entered from the tables' side
// the evaluator's body runs before the tables are initialised (the cycle the tables' own comment describes)
import '../index.js'
import { INSTALLS_MIRROR } from '../../quantum/os/mirror/index.js'
import { BOOT_PAGE_COUNT, bootPageCount } from './index.js'

test('involution tables: the boot image holds one page for each package of the mirror and one for the port, whatever release the mirror holds', () => {
  const mirrorOf = (packages: number): { packages: unknown[] } => ({ packages: Array.from({ length: packages }, () => ({})) })
  assert.equal(bootPageCount(mirrorOf(25)), 26, 'Alpine 3.24.4: 25 packages')
  assert.equal(bootPageCount(mirrorOf(29)), 30, 'Alpine 3.25.0: 29 packages')
  assert.equal(BOOT_PAGE_COUNT, bootPageCount(INSTALLS_MIRROR), 'the count the evaluator holds is the one the committed mirror gives')
})
