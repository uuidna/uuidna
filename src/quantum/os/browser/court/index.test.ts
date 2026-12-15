import { test } from 'node:test'
import assert from 'node:assert/strict'
import { formatCourtFuseHint } from './index.js'

test('formatCourtFuseHint — a green hosted court prints its receipt and offers no switch to export', () => {
  // it printed `export UUIDNA_OS_MCP=…` for a human to paste, which skipped this machine's hooks on the word of a
  // court that judged the hosted tree; the hooks now fuse only on a receipt filed for their own tree
  const line = formatCourtFuseHint({
    ok: true,
    receipt: 'abcd1234-0000-4000-8000-000000000000',
    detail: '',
  })
  assert.match(line, /abcd1234/)
  assert.doesNotMatch(line, /export|UUIDNA_OS_MCP/)
  assert.match(line, /hooks sit their own court/)
})

test('formatCourtFuseHint — blocked court reports detail', () => {
  assert.match(formatCourtFuseHint({ ok: false, receipt: null, detail: 'treason' }), /treason/)
})
