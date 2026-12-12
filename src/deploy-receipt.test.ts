// deploy-receipt — a green deploy is read back for exactly its tree, and nothing else passes for a receipt.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DEPLOY_RECEIPTS, deployReceiptPath, isTreeId, readDeployReceipt, writeDeployReceipt, type DeployReceipt } from './deploy-receipt.js'

const T = 'c'.repeat(40)
const green = (tree = T): DeployReceipt => ({ tree, green: true, key: 'two_coins', address: '0e7a', door: 'http://127.0.0.1:8787/mcp', at: '2026-12-08T13:00:00Z' })

const scratch = (): string => mkdtempSync(join(tmpdir(), 'deploy-receipt-'))

test('a green receipt is read back for exactly its tree', () => {
  const root = scratch()
  try {
    writeDeployReceipt(root, green())
    assert.deepEqual(readDeployReceipt(root, T), green())
    assert.equal(readDeployReceipt(root, 'd'.repeat(40)), null)
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('a receipt filed under another tree, or not green, is no receipt', () => {
  const root = scratch()
  try {
    mkdirSync(join(root, DEPLOY_RECEIPTS), { recursive: true })
    writeFileSync(deployReceiptPath(root, T), JSON.stringify(green('e'.repeat(40))))
    assert.equal(readDeployReceipt(root, T), null)
    writeFileSync(deployReceiptPath(root, T), JSON.stringify({ ...green(), green: false }))
    assert.equal(readDeployReceipt(root, T), null)
    writeFileSync(deployReceiptPath(root, T), '{not json')
    assert.equal(readDeployReceipt(root, T), null)
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('only a green deploy with its proof writes', () => {
  const root = scratch()
  try {
    assert.throws(() => writeDeployReceipt(root, { ...green(), key: '' }))
    assert.throws(() => writeDeployReceipt(root, { ...green(), green: false as unknown as true }))
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('a path is made only from a git tree id: sha1 or sha256', () => {
  assert.equal(isTreeId('a'.repeat(40)), true)
  assert.equal(isTreeId('a'.repeat(64)), true)
  assert.equal(isTreeId('HEAD'), false)
  assert.equal(isTreeId('../etc'), false)
  assert.throws(() => deployReceiptPath('/r', '../../escape'))
})
