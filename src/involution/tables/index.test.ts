import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
// quantum/os first, the way the tree reaches the tables: entering at './index.js' opens the tables → quantum/os →
// involution → tables cycle with the tables still in their temporal dead zone (the file's own note on cycles)
import { defaultInstalls } from '../../quantum/os/index.js'
import { INSTALLS_MIRROR } from '../../quantum/os/mirror/index.js'
import { BOOT_PAGE_COUNT, ROOTFS_NIBBLE_COUNT, RELEASE_ADDRESS_COUNT } from './index.js'
import { compileToHexbits, UUID_HEXBITS } from '../../hexbit/index.js'
import { ROOT } from '../../boundary.js'

// THE EVALUATOR'S SHAPES COME FROM THE MIRROR THE WING IS GENERATED FROM (found 2026-12-09). BOOT_PAGE_COUNT was the
// literal 26 while lean-installs writes bootPages from the port, one page per spec plus the receipt's closing page.
// When reconcile re-pinned Alpine upstream to 30 pages, the sealed the_os_is_bootable_quantum stated
// `bootPages.length = 30` and gen-falsifiers found it FALSE against 26 zeros: every upstream-tracking reconcile failed.

test('BOOT_PAGE_COUNT is the port\'s boot image in pages: one per spec in build order, and the receipt\'s', () => {
  const port = defaultInstalls()
  assert.equal(BOOT_PAGE_COUNT, port.specs.length + 1)
  assert.equal(BOOT_PAGE_COUNT * UUID_HEXBITS, port.boot.count, 'the boot image is UUID_HEXBITS states a page')
})

test('the sealed Installs wing holds exactly BOOT_PAGE_COUNT boot pages', () => {
  const wing = readFileSync(join(ROOT, 'lean', 'Installs.lean'), 'utf8')
  const line = wing.split('\n').find((l) => l.startsWith('def bootPages '))
  assert.ok(line, 'lean/Installs.lean defines bootPages')
  assert.equal(line.match(/\[[0-9, ]*\]/g)?.length, BOOT_PAGE_COUNT)
})

test('ROOTFS_NIBBLE_COUNT and RELEASE_ADDRESS_COUNT are read the way the wing compiles them', () => {
  assert.equal(ROOTFS_NIBBLE_COUNT, compileToHexbits(INSTALLS_MIRROR.release.rootfsSha256).length)
  assert.equal(RELEASE_ADDRESS_COUNT, UUID_HEXBITS)
})
