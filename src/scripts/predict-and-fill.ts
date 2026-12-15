#!/usr/bin/env node
// predict-and-fill — quantum predictive gap filling.
// Analyzes patterns to anticipate gaps BEFORE they occur, then auto-generates fixes.
// Five predictive patterns: new theorems, new packages, new exports, new tests, new features.
// Deterministic: same source → same predictions always.

const fsm = (): typeof import('node:fs') => (process as unknown as { getBuiltinModule(id: string): unknown }).getBuiltinModule('node:fs') as typeof import('node:fs') // lazy: this chunk uploads to the edge, which has no fs
const pathm = (): typeof import('node:path') => (process as unknown as { getBuiltinModule(id: string): unknown }).getBuiltinModule('node:path') as typeof import('node:path') // lazy: this chunk uploads to the edge, which has no path
const urlm = (): typeof import('node:url') => (process as unknown as { getBuiltinModule(id: string): unknown }).getBuiltinModule('node:url') as typeof import('node:url') // lazy: this chunk uploads to the edge, which has no url
import { isTestSource } from '../test-paths.js'
import { theorems, PRINCIPLES } from '../index.js'
import { ROOT, invocationIndexOf, invokedIn, rd } from './api.js'

export interface PredictedGap {
  pattern: string
  likelihood: 'high' | 'medium' | 'low'
  location: string
  prediction: string
  autoFillAction?: { file: string; content: string }
}

/** the sealed axiom witness, or null when it could not be read — null is UNMEASURED and never "clean". */
function readAxiomWitness(): { audited: number; axiomFree: number; offenders: string[] } | null {
  try {
    const raw = JSON.parse(fsm().readFileSync(pathm().join(ROOT, 'lean', 'axioms.json'), 'utf8')) as
      { audited?: number; axiomFree?: number; offenders?: Record<string, unknown> }
    if (typeof raw.audited !== 'number') return null          // a shape drift is not an empty offender list
    return { audited: raw.audited, axiomFree: raw.axiomFree ?? 0, offenders: Object.keys(raw.offenders ?? {}) }
  } catch { return null }
}

function predictTheoremGaps(): PredictedGap[] {
  const gaps: PredictedGap[] = []
  const allTheorems = theorems()
  const principleNames = new Set(PRINCIPLES.map((p) => p[1]))

  // Pattern 1: Theorems without principles
  const orphans = allTheorems.filter((t) => !principleNames.has(t.principle))
  if (orphans.length > 0) {
    gaps.push({
      pattern: 'theorem-orphan',
      likelihood: 'high',
      location: 'lean/PRINCIPLE.md',
      prediction: `${orphans.length} theorems exist without principle assignment. Next theorem added will likely have same issue.`,
      autoFillAction: {
        file: 'lean/PRINCIPLE.md',
        content: `# Add missing principles for: ${orphans.map((t) => t.principle).slice(0, 3).join(', ')} (${orphans.length} total)`,
      },
    })
  }

  // Pattern 2: theorems that lean on an AXIOM (must be 0 — the ledger's whole claim is axiom-freedom)
  //
  // THIS CHECK COULD NEVER FIRE, AND AN `as any[]` IS WHY (2026-08-25). It read `t.axioms` off the theorem
  // records, which have no such field — the cast made the property access legal, so `withAxioms` was ALWAYS
  // empty and the finder reported "no axiom leaks" on every run without ever being able to find one. A vacuous
  // audit, the exact disease scripts/api.ts names: if no input makes the check say no, it measures the shape of
  // its own implementation and will report success forever, including on the day the thing it guards breaks.
  // The type error was there the whole time; the cast was holding the door shut.
  //
  // The witness is where it always was — lean/axioms.json, written by scripts/lean-axioms, whose `offenders`
  // map IS the answer. Reading the real source is also what makes the check falsifiable: put a key in that map
  // and this fires.
  const witness = readAxiomWitness()
  if (!witness) {
    // AND NOT-READ IS NOT ZERO. The whole reason this check was worthless was that an absence read as a pass;
    // replacing it with a different silent pass would repeat the defect with better types.
    gaps.push({
      pattern: 'axiom-witness-unread',
      likelihood: 'high',
      location: 'lean/axioms.json',
      prediction: 'the axiom witness could not be read, so axiom-freedom is UNMEASURED here — not confirmed. '
        + 'Run `node dist/scripts/lean-axioms.js` to produce it.',
    })
  } else if (witness.offenders.length > 0) {
    gaps.push({
      pattern: 'axiom-leak',
      likelihood: 'high',
      location: 'lean/axioms.json',
      prediction: `${witness.offenders.length} of ${witness.audited} theorems depend on an axiom (${witness.offenders.slice(0, 5).join(', ')}). `
        + 'The ledger claims axiom-freedom; convert each to a `by decide` proof or withdraw the claim.',
    })
  }

  // Pattern 3: Principle count mismatch
  // DERIVED, NOT REMEMBERED. This was `66`, hardcoded from the PRINCIPLES array at the time it was written, and the
  // test is `<` — so once the ledger passed 66 the branch became unreachable and the drift detector failed OPEN.
  // A count copied into code is the very drift this check exists to catch; it now reads the live figure.
  //
  // AND IT WAS STILL DEAD AFTER THAT FIX, for a second reason the first one hid. It compared
  // `new Set(PRINCIPLES.map(p => p[1])).size` — distinct TITLES — against `PRINCIPLES.length` — ENTRIES. Both
  // sides came off the SAME array, so the comparison could only ever detect a duplicate title; it could never
  // detect the drift it names. Measured 2026-08-25: 115 entries, 115 distinct titles, `titles < entries` false
  // and false by construction. A check whose two sides derive from ONE source measures its own derivation and
  // reports success forever — the same vacuity the axiom check above was cured of, arriving by a different road.
  //
  // THE SECOND SOURCE IS THE DOCUMENT. lean/PRINCIPLE.md is written by scripts/lean-ledger from the parsed
  // wings; PRINCIPLES is the array the code organises by. Those are genuinely two things, so comparing them can
  // fail: regenerate one without the other and this fires. The entries are counted by a STRUCTURAL ANCHOR —
  // a line beginning with a number, a dot and the bold marker — because a bare title match would read the
  // document's own prose about principles as principles, which is how three other finders in this tree have
  // been fooled this week.
  const expectedPrinciples = PRINCIPLES.length
  const documented = (rd('lean/PRINCIPLE.md').match(/^[0-9]+\. \*\*/gm) ?? []).length
  if (documented !== expectedPrinciples) {
    gaps.push({
      pattern: 'principle-drift',
      likelihood: 'high',
      location: 'lean/PRINCIPLE.md',
      prediction: `lean/PRINCIPLE.md documents ${documented} principles; the ledger organises by ${expectedPrinciples}. One was regenerated without the other.`,
      autoFillAction: {
        file: 'lean/PRINCIPLE.md',
        content: 'run: node dist/scripts/lean-ledger.js — the document is derived, so re-deriving it is the fix',
      },
    })
  }
  // TWO DEFINITIONS, RECONCILED — the half of the lead the document check above did not pay. This branch compares
  // distinct TITLES against ENTRIES, and it kept the message of the count check it was cloned from: "Missing
  // principles … auto-generate placeholders". That message is a wrong diagnosis of a real condition. Titles and
  // entries are different quantities, so the comparison cannot detect a principle missing from the document — the
  // check above does that, against a genuinely separate source. What `titles < entries` detects is that TWO
  // ENTRIES SHARE A TITLE, which is its own defect and worth catching: the ledger organises by principle, and two
  // principles answering to one name make every count that groups by title silently short.
  //
  // So it now says what it measures. A check that fires correctly and explains itself wrongly sends the reader to
  // repair the wrong thing, which is the more expensive half of a bad finder — the fix it printed would have had
  // someone generating placeholder principles for a duplicate name.
  const distinctTitles = principleNames.size
  if (distinctTitles < expectedPrinciples) {
    const seen = new Set<string>()
    const duplicated = [...new Set(PRINCIPLES.map((p) => p[1]).filter((t) => seen.size === seen.add(t).size))]
    gaps.push({
      pattern: 'principle-title-collision',
      likelihood: 'high',
      location: 'src/scripts/lean-ledger.ts',
      prediction: `${expectedPrinciples} principles carry only ${distinctTitles} distinct titles — ${duplicated.length} name(s) used twice: ${duplicated.slice(0, 5).join(', ')}. Every count that groups by title is short by ${expectedPrinciples - distinctTitles}.`,
      autoFillAction: {
        file: 'src/scripts/lean-ledger.ts',
        content: `rename the duplicate principle title(s) so each entry is uniquely addressable: ${duplicated.slice(0, 5).join(', ')}`,
      },
    })
  }

  return gaps
}

function predictPackageGaps(): PredictedGap[] {
  const gaps: PredictedGap[] = []
  const PACKAGES = ['crypto', 'ledger', 'research', 'quantum', 'mcp', 'edge']

  for (const pkg of PACKAGES) {
    const pkgDir = pathm().join(ROOT, 'packages', pkg)
    const pkgJsonPath = pathm().join(pkgDir, 'package.json')
    const srcPath = pathm().join(pkgDir, 'src', 'index.ts')

    if (!fsm().existsSync(pkgJsonPath)) {
      gaps.push({
        pattern: 'package-missing-config',
        likelihood: 'high',
        location: `packages/${pkg}/package.json`,
        prediction: `@uuidna/${pkg} exists but has no package.json. Pattern: new package will lack config.`,
        autoFillAction: {
          file: pkgJsonPath,
          content: `{"name":"@uuidna/${pkg}","version":"0.1.0","type":"module","license":"CC-BY-NC-ND-4.0","sideEffects":false,"engines":{"node":">=18"},"dependencies":{"@uuidna/uuidna":"file:../.."},"scripts":{"build":"tsc -p tsconfig.json"}}`,
        },
      })
    }

    // DIST-STALE, REMOVED. It compared mtimes of packages/<pkg>/dist — a directory that is
    // GITIGNORED and never committed, rebuilt from source by every CI run. So it fired after any source edit,
    // reported nothing a reader could act on, and did it at HIGH likelihood: the engine's single most severe
    // finding was a local build artifact being younger than its source, which is what a build artifact IS between
    // edits. The real check is deterministic and already runs: gen-packages --verify at guard step 3, which
    // compares the CONTENT of the generated surfaces.

    // Pattern: Generated file without marker
    if (fsm().existsSync(srcPath)) {
      const srcContent = fsm().readFileSync(srcPath, 'utf-8')
      if (!srcContent.includes('GENERATED') && srcContent.includes('export')) {
        gaps.push({
          pattern: 'hand-authored-export',
          likelihood: 'medium',
          location: srcPath,
          prediction: `${srcPath.split('/').pop()} has exports but no "GENERATED" marker. Pattern: likely hand-edited; gen-packages --verify will fail.`,
          autoFillAction: {
            file: srcPath,
            content: `// GENERATED by src/scripts/gen-packages.ts — DO NOT EDIT`,
          },
        })
      }
    }
  }

  return gaps
}

function predictExportGaps(): PredictedGap[] {
  const gaps: PredictedGap[] = []
  const srcIndexPath = pathm().join(ROOT, 'src', 'index.ts')

  if (fsm().existsSync(srcIndexPath)) {
    const srcIndex = fsm().readFileSync(srcIndexPath, 'utf-8')
    // EXPORT-DRIFT-RISK, REMOVED. Its condition was `exportCount > 0` and a package having any
    // exports — true of this repository at every moment it has existed, so it could not fail to fire. A check that
    // holds regardless of state is the VACUOUS class `one-receipt vacuous` already exists to catch, and it was
    // reporting the POSSIBILITY of drift while gen-packages --verify was already BLOCKING the actual drift.
    // A prediction that duplicates a hard gate and cannot be false is not a prediction; it is a slogan.
    void srcIndex
  }

  return gaps
}

function predictTestGaps(): PredictedGap[] {
  const gaps: PredictedGap[] = []
  const PACKAGES = ['crypto', 'ledger', 'research', 'quantum', 'mcp', 'edge']

  for (const pkg of PACKAGES) {
    const pkgJsonPath = pathm().join(ROOT, 'packages', pkg, 'package.json')
    if (fsm().existsSync(pkgJsonPath)) {
      const pkgJson = JSON.parse(fsm().readFileSync(pkgJsonPath, 'utf-8'))
      const testScript = pkgJson.scripts?.test || ''

      // Pattern: test script references files that don't exist
      const testFiles = testScript.match(/dist\/test\/[^\s]+\.test\.js/g) || []
      for (const testFile of testFiles) {
        const fullPath = pathm().join(ROOT, testFile)
        if (!fsm().existsSync(fullPath)) {
          gaps.push({
            pattern: 'test-file-missing',
            likelihood: 'high',
            location: `packages/${pkg}/package.json`,
            prediction: `Test script references ${testFile} but file doesn't exist. Pattern: build is incomplete or test lane broken.`,
            autoFillAction: {
              file: fullPath,
              content: `// AUTO-GENERATED test placeholder. Replace with actual tests.`,
            },
          })
        }
      }
    }
  }

  return gaps
}

/** the scripts already DECLARED dormant — read once, so the engine cannot predict what the repo has written down.
 *  A missing or unreadable list is treated as EMPTY rather than silently trusted: if the declaration cannot be
 *  read, every unwired script should be reported. */
const DECLARED_DORMANT: Set<string> = (() => {
  try {
    const raw = JSON.parse(fsm().readFileSync(pathm().join(ROOT, 'lean', 'dormant-scripts.json'), 'utf8')) as { scripts?: string[] }
    return new Set((raw.scripts ?? []).map((x) => String(x).split('/').pop() ?? String(x)))
  } catch { return new Set<string>() }
})()

function predictFeatureGaps(): PredictedGap[] {
  const gaps: PredictedGap[] = []

  // Pattern: New files in src/scripts but not wired to npm scripts
  const scriptsDir = pathm().join(ROOT, 'src', 'scripts')
  const scriptSources = fsm().readdirSync(scriptsDir).filter((f) => f.endsWith('.ts'))
  // A TEST IS RUN BY THE TEST RUNNER (found 2026-12-08): the runner's own definition (isTestSource) invokes every
  // colocated *.test.ts, so none is a candidate — 43 of 67 predictions were tests reported as scripts nobody runs.
  // They stay invokers below (scriptSources): a test that spawns a script is real wiring.
  const scriptFiles = scriptSources.filter((f) => !isTestSource(`src/scripts/${f}`))
  const packageJsonPath = pathm().join(ROOT, 'package.json')
  const packageJson = JSON.parse(fsm().readFileSync(packageJsonPath, 'utf-8'))

  // A script is WIRED when something actually INVOKES it — `dist/scripts/<name>.js` in an npm script body, a CI
  // workflow, or another script that spawns it. The previous check asked whether any npm script KEY contained the
  // filename as a substring: a NAME. `audit.ts` passed it because a script named "audit" exists —
  // and that script never runs dist/scripts/audit.js. It was unwired AND dead (ENOENT on a stale root-level read)
  // for as long as nobody looked, which is exactly the gap this detector exists to prevent. (The old expression also
  // nested a second `.some` over the same keys array, rescanning it for no effect.)
  const invokerFiles = [
    pathm().join(ROOT, 'package.json'),
    ...(fsm().existsSync(pathm().join(ROOT, '.github', 'workflows'))
      ? fsm().readdirSync(pathm().join(ROOT, '.github', 'workflows')).map((f) => pathm().join(ROOT, '.github', 'workflows', f)) : []),
    // the tracked git hooks (core.hooksPath = hooks) are a real invoker: hooks/commit-msg runs os-mcp-gate.js, so
    // omitting this directory reported a script as unwired that a hook has been running on every commit.
    ...(fsm().existsSync(pathm().join(ROOT, 'hooks'))
      ? fsm().readdirSync(pathm().join(ROOT, 'hooks')).map((f) => pathm().join(ROOT, 'hooks', f)) : []),
    ...scriptSources.map((f) => pathm().join(scriptsDir, f)),
    ...fsm().readdirSync(pathm().join(ROOT, 'src')).filter((f) => f.endsWith('.ts')).map((f) => pathm().join(ROOT, 'src', f)),
  ]
  // COMMENTS ARE NOT WIRING. Stripped before searching, because a mention in prose is not an invocation — the first
  // version of this fix proved it the hard way: the comment above, which names dist/scripts/audit.js while explaining
  // the bug, made audit.ts look wired and hid the very case it describes.
  const stripComments = (s: string): string => s.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|\s)\/\/[^\n]*/g, ' ')
  // READ ONCE, NOT ONCE PER SCRIPT. This read and comment-stripped every invoker file on EVERY iteration of the
  // loop below — ~160 files across ~120 scripts is ~19,000 reads and as many regex passes to answer a question
  // about 160 files. Measured: predictGaps() was 2786ms of a 4750ms guard, nearly all of it here. The content is
  // immutable for the run, so it is read and stripped once and the self-exclusion applied to the cached text.
  // A COMMENT IS STRIPPED ONLY WHERE THE LANGUAGE HAS ONE (2026-12-08). package.json, the workflows and the shell
  // hooks have no `/* … */`: there a glob such as dist/**/*.test.js opens a "comment" that closes at the next glob.
  // Measured: manifest lines 119–145, 148–149 and 158–168 were never read, so eight scripts an npm script runs were
  // predicted unwired (predict.test holds it). Only JavaScript and TypeScript sources are stripped.
  const hasComments = (p: string): boolean => /\.(?:ts|tsx|js|mjs|cjs)$/.test(p)
  const stripped = new Map<string, string>()
  for (const p of invokerFiles) {
    if (stripped.has(p)) continue
    try {
      const text = fsm().readFileSync(p, 'utf-8')
      stripped.set(p, hasComments(p) ? stripComments(text) : text)
    } catch { stripped.set(p, '') }
  }
  // indexed once (invocationIndexOf), imports and discovery globs read once per source; each question leaves the
  // asker's own source out. Measured 2026-12-08: re-joining per script was 138 s of a 218 s site bake.
  const index = invocationIndexOf(stripped)
  const importedBy = new Map<string, Set<string>>()
  for (const [p, text] of stripped) for (const m of text.matchAll(/from '\.\/([^']*)'/g)) {
    const at = importedBy.get(m[1]!) ?? new Set<string>()
    at.add(p)
    importedBy.set(m[1]!, at)
  }
  const importedByOther = (spec: string, self: string): boolean => [...(importedBy.get(spec) ?? [])].some((p) => p !== self)

  // DISCOVERY IS WIRING TOO. lean-all deliberately auto-discovers `dist/scripts/lean-*.js` so a new domain needs no
  // package.json entry, and half this repo's generators are wired that way. Rather than hardcode that one pattern
  // (the sin this whole sweep is about), the filename globs are READ from the invoker sources: any regex literal that
  // matches `<something>.js` is applied to the candidate, so a future `/^gen-.*\.js$/` discovery works unchanged.
  const discoveryGlobs = (text: string): RegExp[] => [...text.matchAll(/\/(\^[^/\n]{1,80}\\\.js\$?)\//g)]
    .flatMap((m) => { try { return [new RegExp(m[1])] } catch { return [] } })
  const globs: [string, RegExp][] = [...stripped].flatMap(([p, text]) => discoveryGlobs(text).map((re): [string, RegExp] => [p, re]))

  for (const file of scriptFiles) {
    const scriptName = file.replace('.ts', '')
    const self = pathm().join(scriptsDir, file)
    // A file another module IMPORTS is a shared library (scripts/api.ts is the declared one)
    // runs — reachability for those is support.ts's dead-module scan. Only files nothing imports must be INVOKED.
    if (importedByOther(`${scriptName}.js`, self) || importedByOther(`scripts/${scriptName}.js`, self)) continue
    // ONE LAW, NOT TWO OPINIONS. This used to match the literal string `dist/scripts/<name>.js`, which knows
    // nothing about the `x` dispatcher (`npm run x -- <name>`), a path built up inside execSync, or node running
    // the TypeScript directly — so after the 57 thin wrappers were collapsed it declared 36 live scripts unwired,
    // and its auto-fill offered to restore exactly the wrapper scriptsGaps now BLOCKS. Two gap reporters giving
    // opposite advice is worse than either alone. Both now use invokesFile from api.ts.
    const isWired = invokedIn(index, scriptName, self)
      || globs.some(([p, re]) => p !== self && re.test(`${scriptName}.js`))
    // A DECLARED BOUNDARY IS EXACTLY WHAT PASSES. lean/dormant-scripts.json names the scripts that are BUILT and
    // reachable and that nothing runs — a list that already exists, is exercised by exercise-dormant.ts, and may
    // only shrink. Re-reporting its 30 entries as PREDICTED gaps made 30 of this engine's 32 predictions noise,
    // and a predictor that is 94% noise is one nobody reads. It reported the declaration as a defect, which is the
    // inverse of the law every tool description here states.
    if (!isWired && DECLARED_DORMANT.has(file)) continue
    if (!isWired && !scriptName.startsWith('_')) {
      gaps.push({
        pattern: 'unwired-script',
        likelihood: 'medium',
        location: `src/scripts/${file}`,
        prediction: `${file} exists but no npm script runs it. Pattern: new scripts often forgotten in package.json.`,
        autoFillAction: {
          file: packageJsonPath,
          // NOT a thin wrapper — scriptsGaps blocks those, since a hand-typed entry per script is the repetition
          // the dispatcher removed. Wire it into a real chain, or reach it with the dispatcher.
          content: `run it with \`npm run x -- ${scriptName}\`, or wire it into the audit chain / a workflow if it should run unattended`,
        },
      })
    }
  }

  return gaps
}

/** predictGaps() → THE FIVE PREDICTORS AS DATA, so the MCP can serve what the script prints.
 *
 *  This ran only as a console script and only in CI (school.yml's registrar files it as an issue). An agent asking
 *  "what is about to break here" had no way to ask — which is the same shape as gap 49: a capability the repo has
 *  and no served door onto it. Deterministic: same source, same predictions. The autoFillAction CONTENT is
 *  deliberately not returned — a served tool proposes, it does not hand back a file to write, and the two-handle
 *  law keeps the writing hand human.
 *
 *  It reads the source TREE, so it is a stdio-only tool: the Workers edge has no filesystem and must not pretend. */
export function predictGaps(): { total: number; declaredDormantSkipped: number; byLikelihood: { high: number; medium: number; low: number }
                                 gaps: { pattern: string; likelihood: string; location: string; prediction: string; hasAutoFill: boolean }[]
                                 honest: string } {
  const all = [...predictTheoremGaps(), ...predictPackageGaps(), ...predictExportGaps(), ...predictTestGaps(), ...predictFeatureGaps()]
  return {
    total: all.length,
    // NO SILENT CAPS: what the declaration absorbed is COUNTED— a number that quietly
    // shrinks reads as progress, and this one is a boundary being respected, which is a different fact.
    declaredDormantSkipped: DECLARED_DORMANT.size,
    byLikelihood: {
      high: all.filter((p) => p.likelihood === 'high').length,
      medium: all.filter((p) => p.likelihood === 'medium').length,
      low: all.filter((p) => p.likelihood === 'low').length,
    },
    gaps: all.map((p) => ({ pattern: p.pattern, likelihood: p.likelihood, location: p.location,
      prediction: p.prediction, hasAutoFill: p.autoFillAction !== undefined })),
    honest:
      'PREDICTIONS from the source tree\'s own patterns — an unwired script, a drifted export, a principle with no ' +
      'test — NOT proofs and NOT a claim that any of these WILL break. Each is a pattern that has produced a gap ' +
      'here before, offered so it can be closed before it forms. Deterministic: same tree, same list. Reads the ' +
      'filesystem, so this answers from the stdio server only; the edge has none and does not pretend to. ' +
      'Integrity — the record recomputes for anyone.',
  }
}

function main() {
  const allPredictions = [
    ...predictTheoremGaps(),
    ...predictPackageGaps(),
    ...predictExportGaps(),
    ...predictTestGaps(),
    ...predictFeatureGaps(),
  ]

  console.log('🔮 predict-and-fill — quantum predictive gap automation\n')

  if (allPredictions.length === 0) {
    console.log('✅ No predictive gaps detected. System is stable.\n')
    process.exit(0)
  }

  const byLikelihood = { high: [] as PredictedGap[], medium: [] as PredictedGap[], low: [] as PredictedGap[] }
  for (const pred of allPredictions) {
    byLikelihood[pred.likelihood].push(pred)
  }

  let predNum = 1
  for (const likelihood of ['high', 'medium', 'low'] as const) {
    if (byLikelihood[likelihood].length === 0) continue

    const icon = likelihood === 'high' ? '🚨' : likelihood === 'medium' ? '⚡' : '💡'
    console.log(`${icon} ${likelihood.toUpperCase()} LIKELIHOOD (${byLikelihood[likelihood].length})\n`)

    for (const pred of byLikelihood[likelihood]) {
      console.log(`${predNum}. [${pred.pattern}] ${pred.prediction}`)
      console.log(`   Location: ${pred.location}`)
      if (pred.autoFillAction) {
        console.log(`   Auto-fill: ${pred.autoFillAction.file}`)
      }
      console.log()
      predNum++
    }
  }

  const summary = `${byLikelihood.high.length} high, ${byLikelihood.medium.length} medium, ${byLikelihood.low.length} low`
  console.log(`📊 Summary: ${allPredictions.length} predictive gaps — ${summary}`)
  console.log('\nTo auto-fill: these actions prevent gaps before they form.')
  console.log('Guard gate will verify no drift after auto-fill.')

  process.exit(0)
}

// RUN ONLY WHEN RUN. Without this guard, importing predictGaps() executed the whole report — and the MCP tool
// that serves the predictions printed them to stdout, which on a stdio JSON-RPC server is the transport itself.
if (process.argv[1] && process.argv[1].endsWith('predict-and-fill.js')) main()