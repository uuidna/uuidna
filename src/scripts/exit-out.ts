// @non-harmonic: writes a file at process exit — the host half of src/exit-record.ts.
//
// exit-out — recordExit(kind, meta) arms the write of a script's exit record: when the caller handed a path in
// UUIDNA_EXIT_OUT, whichever exit the process takes writes { kind, ok, code, ...meta } there, with meta as the script
// left it. The script mutates the returned object as it establishes things, so a red exit still says how far it got.
// With no path handed, nothing is written. A record that fails to write is read by its caller as red, by absence.
import { writeFileSync } from 'node:fs'
import { EXIT_OUT } from '../exit-record.js'

export function recordExit<T extends Record<string, unknown>>(kind: string, meta: T): T {
  const out = process.env[EXIT_OUT]
  if (out) process.on('exit', (code) => {
    try { writeFileSync(out, JSON.stringify({ ...meta, kind, ok: code === 0, code }) + '\n') } catch { /* red by absence */ }
  })
  return meta
}
