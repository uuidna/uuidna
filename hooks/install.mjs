#!/usr/bin/env node
// install — the clone's git setup, in one place. `npm install` runs it as `prepare`, and `npm run setup:git` and
// `npm run hooks:install` name it too, so the three never drift apart. It makes the tracked hooks/ git's hook path,
// so the courts and the push chain run on every commit and push (the captain, 2026-12-08: "push comes after deploy via
// hook and not manually"; issue #22), keeps LF line endings, and declares the derived-layer merge driver. Plain
// JavaScript, because it runs before anything is built.
// A CI runner keeps its workflow's own git: its commits are the workflow's, and the chain belongs to a desk. A tree
// that is not a git clone (a packed tarball) has no git to set up.
import { execFileSync } from 'node:child_process'

if (process.env.CI) process.exit(0)
try { execFileSync('git', ['rev-parse', '--git-dir'], { stdio: 'ignore' }) } catch { process.exit(0) }

const SETUP = [
  ['core.hooksPath', 'hooks'],
  ['core.autocrlf', 'input'],
  ['merge.derived.driver', 'true'],
  ['merge.derived.name', 'derived layer — keep one side; reconcile recomputes the truth'],
]
for (const [key, value] of SETUP) execFileSync('git', ['config', key, value], { stdio: 'inherit' })
console.log('✓ git configured: core.hooksPath = hooks (the courts and the push chain), LF line endings, the derived merge driver')
