/**
 * THE FUSION COST'S LOGARITHM TAKES ITS WIDTH BY TILE, AND ITS BITS DID NOT MOVE.
 *
 * fusion.ts computes log₂(1/ε) without the host's logarithm, so every host scores the same bits. Its whole part is a
 * width, and until 2026-12-07 the module took that width one bit at a time, which the hexbit finder reports: the unit in
 * src/hexbit is the one place a width is taken. The first test holds the finder at nothing. The second holds the value:
 * the bit-at-a-time loop is kept here as the reference, and the cost must agree with it exactly, on every input class the
 * loop had a branch for.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cost } from './quantum/processing/unit/fusion/index.js'
import { hexbitGaps } from './scripts/one-receipt.js'

/** The logarithm as fusion.ts carried it: halve into [1, 2), double into [1, 2), then one fraction bit per squaring. */
const referenceLog2 = (x: number): number => {
  if (!(x > 0) || x === Infinity) return NaN
  let whole = 0
  let y = x
  while (y >= 2) { y /= 2; whole += 1 }
  while (y < 1) { y *= 2; whole -= 1 }
  let frac = 0
  let bit = 0.5
  for (let i = 0; i < 52; i += 1) {
    y *= y
    if (y >= 2) { y /= 2; frac += bit }
    bit /= 2
  }
  return whole + frac
}

/** C with one rotation and nothing else is (0.56·log₂(1/ε) + 5.3) / 4, the same operations in the same order. */
const wantOf = (epsilon: number): number => (0.56 * referenceLog2(1 / epsilon) + 5.3) / 4
const gotOf = (epsilon: number): number => cost({ Q: 1, toffoli: 0, T: 0, rotations: 1, epsilon }).C

test('no module takes a width one bit at a time', () => {
  assert.deepEqual(hexbitGaps(), [])
})

test('the fusion cost keeps the logarithm it had, bit for bit', () => {
  const named = [
    1, 0.5, 0.25, 1 / 3, 0.1, 1e-3, 1e-6, 1e-9, 1e-15, 1e-30, 1e-100, 1e-300,   // 1/ε above one: the benchmark's range
    2 ** -52, 2 ** -1022, 5e-324,                                               // the smallest ε a double holds
    1 / 15, 1 / 16, 1 / 17, 1 / 255, 1 / 256, 1 / 257, 1 / 4095, 1 / 4096,      // either side of a tile boundary
    3, 16, 17, 255, 256, 1e10, 1e300, 1.7e308, 2 ** 1023,                       // 1/ε below one, down to the subnormals
    0, -1, Infinity, NaN,                                                       // outside the domain: no logarithm
  ]
  for (const epsilon of named) assert.equal(gotOf(epsilon), wantOf(epsilon), `ε = ${epsilon}`)
})

test('the logarithm agrees with the reference across every exponent a double has', () => {
  // A FIXED WALK, not a random one: 2^e · m for every tenth exponent and five mantissas, so a failure names its input.
  const mantissas = [1, 1.0000000000000002, 1.5, 1.9999999999999998, 1.2345678901234567]
  let checked = 0
  for (let e = -1020; e <= 1020; e += 10) {
    for (const m of mantissas) {
      const epsilon = m * 2 ** e
      assert.equal(gotOf(epsilon), wantOf(epsilon), `ε = ${m} · 2^${e}`)
      checked += 1
    }
  }
  assert.equal(checked, 205 * mantissas.length)
})
