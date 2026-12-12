// failure-report — WHAT A FAILED STEP PRINTS OF ITS OWN ERROR.
//
// A failure says why in its first lines and where in its last. Printing only the tail keeps the stack and drops the
// message: auto-improve showed the last eight lines of the docs build's error, eight frames of the bundler's stack,
// and the weekly improve workflow stayed red from 2026-08-31 with a log that never named its cause. The head is kept,
// the tail is kept, and the count of what lies between is written down rather than silently dropped.

/** failureReport(text, head, tail) → the lines to print: all of a short failure, or its first `head` and last `tail`
 *  lines around a line that counts the rest */
export const failureReport = (text: string, head = 12, tail = 8): string[] => {
  const lines = text.trim().split('\n')
  if (lines.length === 1 && lines[0] === '') return ['unknown']
  if (lines.length <= head + tail) return lines
  return [...lines.slice(0, head), `… ${lines.length - head - tail} lines left out …`, ...lines.slice(-tail)]
}
