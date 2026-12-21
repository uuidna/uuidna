// data-certificates — THE DATA DOOR'S ONE SEAL NAMES WHO ANSWERED.
//
// Every source of the `data` door is sealed at one line (qpu-fused readOf), and since 2026-12-08 that line runs the
// source inside a certificate scope: the reading carries the public certificate of each host that answered it, and
// the receipt folds their addresses. This file holds that seal WITHOUT a network: `proof` is computed here and asks
// nobody, so its list is present and empty — a reading that names its certificates as none, never one that is silent
// about them. Measured live the same day through the same seal: `funding` carried four (data.europa.eu,
// search.worldbank.org, api.apis.guru and the API it walked), `cern` and `nist` one each, every one verified.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import './families/index.js'
import { dataOf } from './qpufused/index.js'

test('a data reading names the certificates it was read under — a source that asks nobody names none, as a list', async (t) => {
  const r = (await dataOf('proof')) as { kind?: string; warning?: string; certificates?: unknown; receipt?: string }
  // the door skips its network work for a minute after the network was out of reach: that skip is not a reading
  if (r.warning === 'offline') return t.skip('the door is skipping network work after an outage; no reading was sealed')
  assert.equal(r.kind, 'data')
  assert.deepEqual(r.certificates, [], 'computed here, nobody asked: the list is present and empty')
  assert.equal(typeof r.receipt, 'string')
})
