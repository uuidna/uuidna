// strip-run — A RUN OF ONE CHARACTER, TAKEN OFF AN END IN ONE WALK.
//
// `s.replace(/=+$/, '')` says the same thing and costs more than it looks: the engine tries the run from every
// position, so a long run that does not end the string is read again from each of its characters, which is
// quadratic. Code scanning named it at eight call sites (js/polynomial-redos, uuidna/uuidna#13, 2026-12-07), among
// them the base64 and base32 decoders and basename/dirname, which read text a caller supplies. The walk below reads
// each character of the run once. One definition, so the next call site does not write the regex again.

/** stripEnd(s, ch) → s without the run of ch at its end. */
export const stripEnd = (s: string, ch: string): string => {
  let end = s.length
  while (end > 0 && s[end - 1] === ch) end--
  return end === s.length ? s : s.slice(0, end)
}

/** stripStart(s, ch) → s without the run of ch at its start. */
export const stripStart = (s: string, ch: string): string => {
  let start = 0
  while (start < s.length && s[start] === ch) start++
  return start === 0 ? s : s.slice(start)
}
