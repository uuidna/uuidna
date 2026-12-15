// green-said · what green's tests arm runs and what a failing arm quotes (green-said.test.ts holds both).
// Terms: Node.js test runner (--test, --test-isolation, --test-reporter) · POSIX stdout/stderr.

/** The suite command: test-receipt prints every failure in full and the counts, and folds the passes. */
export const testRunCommand = (files: readonly string[]): string =>
  `node --max-old-space-size=8192 --test --test-reporter=./dist/scripts/test-receipt.js --test-isolation=none ${files.join(' ')}`

/** The last n lines of a failing step, stderr first and stdout last: the reporter's failures and counts are on stdout. */
export const failureTail = (stdout: string, stderr: string, n: number): string =>
  [stderr.trimEnd(), stdout.trimEnd()].filter((s) => s !== '').join('\n').split('\n').slice(-n).join('\n')
