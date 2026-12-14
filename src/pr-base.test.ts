import { test } from 'node:test'
import assert from 'node:assert/strict'
import { prBaseOf } from './pr-base.js'

/**
 * A STACKED BRANCH OPENS AGAINST THE BRANCH IT WAS CUT FROM. open-pr typed `--base main`, so a branch cut from
 * hook-chain (uuidna/uuidna#30) opened a pull request that carried all of #30's commits beside its own. The branch
 * already records where it was cut from: `git worktree add --track -b X … origin/hook-chain` sets branch.X.merge to
 * refs/heads/hook-chain, and hook-chain itself tracks refs/heads/main. The base is read from there.
 */
test('a pull request targets the branch its head tracks, and main when it tracks nothing else', () => {
  assert.equal(prBaseOf('refs/heads/hook-chain', 'seal-check-objects'), 'hook-chain', 'a branch cut from hook-chain stacks on it')
  assert.equal(prBaseOf('refs/heads/main', 'hook-chain'), 'main', 'hook-chain itself still opens against main')
  assert.equal(prBaseOf('', 'loose'), 'main', 'a branch that tracks nothing opens against main')
  assert.equal(prBaseOf('refs/heads/loose', 'loose'), 'main', 'a branch tracking its own remote copy is not stacked on anything')
  assert.equal(prBaseOf('refs/heads/team/a-b', 'c'), 'team/a-b', 'a base name keeps its slashes')
  assert.equal(prBaseOf('refs/heads/hook-chain\n', 'x'), 'hook-chain', 'git config prints a trailing newline')
})
