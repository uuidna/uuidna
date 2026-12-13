// exit-record — EVERY EXIT PASSES ITS METADATA TO THE NEXT COMMAND (the captain, 2026-12-08: "continue autonomously
// fixing every exit to pass metadata to next command"). One convention for every house script a pipeline runs: the
// caller hands a path in UUIDNA_EXIT_OUT, and the script writes there, at whichever exit it takes, one JSON record —
// { kind, ok, code, ...what it established by then }. The caller reads that record, never the script's prose: a regex
// over stdout is a second, unwritten contract that breaks the day a message is reworded. Pure; the host half that
// registers the write on exit is scripts/exit-out.ts.

/** the variable a caller sets to the path the script's exit record goes to */
export const EXIT_OUT = 'UUIDNA_EXIT_OUT'

/** one exit: the script's kind, its verdict, its exit code, and whatever it established */
export interface ExitRecord { kind: string; ok: boolean; code: number; [field: string]: unknown }

/** exitRecordOf(text, kind) → the record, or null when the text is not a record of that kind whose verdict agrees with
 *  its exit code (green is code 0, and only code 0). Pure. */
export function exitRecordOf(text: string, kind: string): ExitRecord | null {
  let v: unknown
  try { v = JSON.parse(text) } catch { return null }
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return null
  const o = v as Record<string, unknown>
  if (o.kind !== kind || typeof o.ok !== 'boolean' || typeof o.code !== 'number' || !Number.isInteger(o.code)) return null
  if (o.ok !== (o.code === 0)) return null
  return o as ExitRecord
}
