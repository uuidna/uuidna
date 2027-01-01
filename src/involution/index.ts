// involution — A THEOREM IS A THEOREM IF IT IS STILL A THEOREM AFTER INVOLUTION.
//
// The law is one line and it is only a decision procedure once you NAME the involution. `x → 9−x` and the
// tree's own `divZero` reflection select different classes from the same ledger, so "survives involution" is
// not a property of a theorem alone — it is a property of a theorem AND a named self-inverse map. Both are
// carried here, in a table, so a survival can always be traced to the map that granted it.
//
// WHAT INVERTING 0 ACTUALLY BUYS, stated after being got wrong once. `division_by_zero` seals (1000/0 = 0) ∧
// (0/0 = 0), and that definitional choice is what gives the reflection x ↦ 10−x its fixed points at 0 and 5.
// I first reported that this admits five times more survivors than the vortex negation, and that was an
// artifact of the very bug rule 1 below records: the vortex run reflected the 9 in `% 9` to 0, wrecking those
// statements and suppressing its own count. Measured with the modulus preserved on both, THE VORTEX ADMITS MORE
// SURVIVORS AND divZero HOLDS MORE FIXED. Run `census` for the live figures — they are not restated here,
// because a count in a comment is wrong on the next landing and this file is about instruments that misreport.
//
// What the fixed point buys is FIXED POINTS, not survivors, and those are a different thing: a survivor was
// moved and still held, a fixed point was never moved at all. An involution that fixes 0 and 5 holds more of
// ℤ/9 still; it does not carry more of it through the reflection intact.
//
// TWO RULES LEARNED BY GETTING THEM WRONG, both recorded here because both looked like results at the time:
//
//   1. THE MODULUS IS NOT AN ELEMENT. Applied to every digit, the reflection turned `(3*3)%9 = 0` into
//      `(7*7)%1 = 0` — trivially true, because anything % 1 = 0. That inflated the survivor count with
//      statements that "survived" only into a structure that had been dissolved. A reflection is a map ON ℤ/9;
//      moving the 9 does not reflect the space, it replaces it. Preserving the modulus is what makes the count mean anything.
//
//   2. A BROKEN THEOREM DOES NOT PAIR WITH ITS IMAGE. An element an involution does not fix sits in a 2-cycle,
//      so each non-survivor should pair with its own reflection — and NONE do, because the image of a true
//      statement under this map is generally false and therefore never sealed. The orbit closes on STATEMENTS
//      only when the map is a symmetry of the arithmetic, and digit-reflection is not one.
//
// WHAT THE NON-SURVIVORS DO INSTEAD. Collided as ADDRESSES rather than rewritten as statements, the fragments
// fall to one root, and to the same root in any order — the receipt property this tree already proves. The
// involution tests a statement; the gravity fold tests a set; a thing can fail the first while the set it
// belongs to passes the second. Whether that root MEANS anything is a separate question, and `control` below
// is the reason it is not asserted: a digital root computed from one pile is not evidence until same-sized
// piles drawn at random are shown to do something else.
import { KNOWN_DEFS, KNOWN_ARITY, KNOWN_BIG_DEFS, simpleDefs } from '../wing-defs.js'
import { theorems } from '../theorems/index.js'
import { merkleGravity } from '../gravity/index.js'
import { UUID_HEXBITS } from '../hexbit/index.js'
import {
  BFS_ORDER, BOOT_PAGE_COUNT, INSTALL_EDGE_PAIRS, INSTALL_MEANINGS, INSTALL_NAMES, INSTALL_ROUTES,
  INV_ORDER, modelContextRows, modelTransientRows, modelUuidCountRows,
  RELEASE_ADDRESS_COUNT, ROOTFS_NIBBLE_COUNT,
} from './tables/index.js'

/** A named self-inverse map on the digits of a statement. `of` must satisfy of(of(d)) === d. */
export interface Involution { name: string; why: string; of: (digit: string) => string }

export const INVOLUTIONS: readonly Involution[] = [
  { name: 'divZero', why: 'the reflection x ↦ 10−x that (0/0 = 0) creates: 0 and 5 are fixed, and a fixed point is what lets an involution have an invariant class at all',
    of: (d) => d === '0' ? '0' : String(10 - Number(d)) },
  { name: 'vortex', why: 'x ↦ 9−x, the additive negation of ℤ/9 — no fixed point at 0. It admits MORE survivors than divZero and holds fewer statements fixed; the fixed point buys stillness, not passage',
    of: (d) => String(9 - Number(d)) },
]

/** Lean statements this instrument can decide by evaluation: numerals and arithmetic only. Everything else —
 *  foldl, List, any bound variable — is NOT reached, and is reported as unreached rather than as failing. */
/** A TYPE ASCRIPTION IS NOT ARITHMETIC. Lean writes `((2:Nat)^2 < 2^3)` where the `: Nat` tells the elaborator
 *  which numeral type to use and tells a decision procedure nothing at all. The first grammar refused every such
 *  statement, so 95 sealed propositions were UNREACHED for a reason that was purely syntactic — and unreached is
 *  a state a caller must count and report, so refusing them was costing real coverage rather than protecting it.
 *
 *  Stripped BEFORE `evaluable` is consulted, so the gate and the parser see the same string. What is deliberately
 *  NOT relaxed is the refusal: `holds()` still returns null on any trailing input, so a form this reader only
 *  half-understands comes back UNREACHED and never true. A widened grammar that started reporting `true` for what
 *  it could not fully parse would be worse than the narrow one — it would turn a countable absence into a
 *  published claim, which is the exact defect this file was written to refuse.
 *
 *  HISTORY: numeral-only `(2:Nat)` was the first gap. Compound ascriptions `(1*1 - 0*0 : Int)` and
 *  `(40 - (-70) : Int)` stayed unreached for the same reason until `: Nat` / `: Int` were stripped wherever they
 *  annotate arithmetic — still not opening the door to `List` / `fun`. */
/** Strip `: List …` (incl. `List (Int × Int)`). Trailing `\b` must not follow `)` — it would refuse the
 *  parenthesised List form and leave `(Int × Int)` as junk. `: Nat` / `: Int` are REWRITTEN to `Nat(…)` /
 *  `Int(…)` so the evaluator keeps Lean's ring (Nat saturating − vs Int true − / emod), not deleted. */
const ASCRIPTION_LIST = /\s*:\s*List(?:\s*\([^)]*\)|\s+[A-Za-z_][A-Za-z0-9_]*)?/g
export const stripAscriptions = (s: string): string => {
  let out = s.replace(ASCRIPTION_LIST, '')
  // Innermost `(expr : Nat|Int)` — expr may hold nested parens (`(40 - (-70) : Int)`).
  for (;;) {
    const re = /:\s*(Int|Nat)\s*\)/g
    let found: RegExpExecArray | null = null
    let m: RegExpExecArray | null
    while ((m = re.exec(out))) found = m
    if (!found) break
    const ty = found[1]!
    const close = found.index + found[0].length - 1
    let depth = 1
    let i = found.index - 1
    while (i >= 0 && depth > 0) {
      const ch = out[i]!
      if (ch === ')') depth++
      else if (ch === '(') depth--
      i--
    }
    if (depth !== 0) break
    const open = i + 1
    const expr = out.slice(open + 1, found.index).trim()
    // Fun binders `(a b c : Nat)` / `(x : Nat)` — drop the type only; do not wrap as `Nat(a b c)`.
    if (/^[A-Za-z_][A-Za-z0-9_]*(?:\s+[A-Za-z_][A-Za-z0-9_]*)*$/.test(expr)) {
      out = out.slice(0, found.index).replace(/\s*$/, '') + out.slice(close)
      continue
    }
    out = out.slice(0, open) + `${ty}(${expr})` + out.slice(close + 1)
  }
  return out
}
/** Numerals, arithmetic, named ledger ops, Prod `.1`/`.2`, and a BOUNDED List slice: literals `[…]` (Nat and
 *  String), `++`, `.reverse` / `.length` / `.contains` / `.sum` / `.take` / `.eraseDups` / `.Nodup`, `nth`,
 *  `List.sum` / `List.reverse` / `List.range` / `List.range'`, `rowsOf`, `preOf` (named `dz`/`dbl` only),
 *  `true`/`false`, `&&`/`||`, `if/then/else`, `.foldl`/`.foldr` (dot / fun / Nat.min·max), `.flatMap`/`.zipWith`/`.flatten`,
 *  and bounded `fun` (multi-binder) with `.all`/`.map`/`.filter`/`.any`. Sealed Legal/Audit/Command/Editor mirrors
 *  (`lp`/`flag`/`accept`/`dfold`/…) stay name-gated. Admitted names are stripped before the character gate. */
const NAMED_OP = /\b(?:Int\.toNat|Nat\.gcd|Nat\.lcm|Nat\.min|Nat\.max|Nat\.ble|Nat\.blt|Int\.ofNat|List\.foldl|List\.foldr|List\.zipWith|List\.Pairwise|List\.map|List\.sum|List\.reverse|List\.range'|List\.range|List\.replicate|List|mergeIdx|lxor|pop|wt|commission|unverified|verified|dzMin|dz|dbl|res|rowsOf|preOf|reverse|length|contains|sum|take|drop|set|eraseDups|Nodup|nthI|nth|nthI|nthR|nthS|foldl|foldr|flatMap|zipWith|flatten|scanl|headD|head|tail|countP|isEmpty|natAbs|all|map|filter|any|zip|getLastD|getLast|find|fun|true|false|if|then|else|decide|Bool|Int|Nat|let|some|divZero|ap|tour|units9|units|carries9|polar|saltConv|saltSeq|invB|sig|tau|kap|caps|agl|words|av|bv|comp|fibCycle|lp|lr|lnp|lrem|flag|accept|dfold|max|min|ble|blt|ofNat|forged|cleanAudit|claimsOf|doubleSpent|voteOk|lists|andB|orB|notB|nandB|mul9|isSub|gap|dist|fullest|orbits|seatCases|VE|n2|dd|fst|snd|Pairwise|installEdges|installNames|installRoutes|installMeanings|bfsOrder|invOrder|bootPages|rootfsNibbles|releaseAddress|modelContextRows|modelTransientRows|modelUuidCountRows|replicate|lcm|∀)\b/g
/** Drop Lean line comments so sealed theorems with `-- …` stay reachable.
 *  Mid-statement commentary stops at `∧`/`∨`/newline — or at `(` when a proposition follows (`List`, `Nat`, …). */
const stripComments = (s: string): string => {
  const PROP_AFTER_PAREN = /^(List|Nat|Int|fun|let|true|false)\b/
  const LIST_LIT = /^\[\s*\d/
  let out = ''
  let i = 0
  while (i < s.length) {
    if (s.startsWith('--', i)) {
      i += 2
      while (i < s.length) {
        const ch = s[i]!
        if (ch === '\n' || ch === '∧' || ch === '∨') break
        if (ch === '(' && PROP_AFTER_PAREN.test(s.slice(i + 1).replace(/^\s+/, ''))) break
        if (ch === '[' && LIST_LIT.test(s.slice(i).replace(/^\s+/, ''))) break
        i++
      }
      if (i < s.length && (s[i] === '∧' || s[i] === '∨')) out += ' '
      continue
    }
    out += s[i++]
  }
  return out
}
/** Drop string literal bodies so Unicode readings (bg/zh/…) do not fail the character gate. */
const stripStrings = (s: string): string => s.replace(/"(?:[^"]*)"/g, '""')
/** Strip `fun … =>` / `let r :=` binders (and their uses) so the character gate stays letter-free. */
const stripFunBinders = (s: string): string => {
  const binders: string[] = []
  const TYPEISH = new Set(['Nat', 'Int', 'List', 'Bool', 'Prod', 'Option', 'String', 'Unit'])
  let out = s.replace(/\bfun\b([\s\S]*?)=>/g, (_full, mid: string) => {
    const ids = mid.match(/\b[A-Za-z_][A-Za-z0-9_]*\b/g) || []
    for (const id of ids) if (!TYPEISH.has(id)) binders.push(id)
    return ' '
  })
  out = out.replace(/\blet\s+([A-Za-z_][A-Za-z0-9_]*)([^;=]*?):=/g, (_full, id: string, mid: string) => {
    binders.push(id)
    const paramsPart = mid.replace(/:\s*[^()]*$/, '')
    const pids = paramsPart.match(/\b[A-Za-z_][A-Za-z0-9_]*\b/g) || []
    for (const p of pids) if (!TYPEISH.has(p)) binders.push(p)
    return ' '
  })
  out = out.replace(/∀\s+([A-Za-z_][A-Za-z0-9_]*)/g, (_, id: string) => {
    binders.push(id)
    return ' '
  })
  binders.sort((a, b) => b.length - a.length)
  for (const b of binders) out = out.replace(new RegExp('\\b' + b + '\\b', 'g'), ' ')
  return out.replace(/=>/g, ' ').replace(/:=/g, ' ').replace(/==/g, ' ').replace(/!=/g, ' ').replace(/\|\|/g, ' ')
    .replace(/;/g, ' ').replace(/×/g, ' ').replace(/\b_\b/g, ' ')
}
// ── `∀ x : Fin N, P` DESUGARED TO THE ENUMERATION IT IS ────────────────────────────────────────────────────
//
// WHY THIS EXISTS. The falsifier leg is a SECOND independent implementation re-deciding a sealed statement, and
// the ceiling law is that every sealed theorem carries one. Four theorems sealed on 2026-09-05 bind a finite
// type — `∀ i : Fin 25, …` — a grammar this evaluator had never met, so it returned null, gen-falsifiers
// emitted nothing, and the ceiling dropped from 2626 to 2622 within one run. The cure is not to exempt them:
// it is to teach the second machine the notation, because a theorem the kernel decides and no independent
// implementation can re-decide is exactly the leg the ceiling exists to require.
//
// THE REWRITE IS FAITHFUL AND THAT IS THE WHOLE ARGUMENT: `∀ i : Fin N, P(i.val)` and
// `(List.range N).all (fun i => P(i))` quantify over the same N inhabitants in the same order, and the second
// is a form this evaluator already decides. Nothing is weakened — the same N cases are walked either way.
export function desugarFinForall(statement: string): string {
  let out = statement
  for (let guard = 0; guard < 8; guard++) {
    const m = /\(\s*∀\s*([A-Za-z][A-Za-z0-9_]*)\s*:\s*Fin\s+(\d+)\s*,/.exec(out)
    if (!m) break
    const open = m.index                       // the `(` that opens the binder
    // find the paren that closes the binder's own group — the body ends exactly there
    let depth = 0, close = -1
    for (let i = open; i < out.length; i++) {
      if (out[i] === '(') depth++
      else if (out[i] === ')') { depth--; if (depth === 0) { close = i; break } }
    }
    if (close < 0) break                       // unbalanced: leave it alone rather than guess
    const name = m[1]!, bound = m[2]!
    const body = out.slice(open + m[0].length, close)
    // `i.val` is the inhabitant's value; under the enumeration the binder IS the value
    const rebound = body.replace(new RegExp('\\b' + name + '\\.val\\b', 'g'), name)
    out = out.slice(0, open) + `((List.range ${bound}).all (fun ${name} => ${rebound}))` + out.slice(close + 1)
  }
  return out
}

/** the identifiers a wing defines — stripped before the character whitelist, because a name this evaluator can
 *  now RESOLVE must not be rejected for containing letters. Without this the gate refuses the statement before
 *  the environment ever gets a chance to interpret it. */
const wingNames = (wingSource: string): RegExp | null => {
  if (!wingSource) return null
  const names = new Set<string>([...Object.keys(KNOWN_DEFS), ...Object.keys(KNOWN_BIG_DEFS)])
  for (const d of simpleDefs(wingSource)) { names.add(d.name); for (const p of d.params) names.add(p) }
  const live = [...names].filter((n) => new RegExp('\\b' + n + '\\b').test(wingSource))
  if (!live.length) return null
  return new RegExp('\\b(' + live.sort((a, b) => b.length - a.length).join('|') + ')\\b', 'g')
}

export const evaluable = (statement: string, wingSource = ''): boolean =>
  /^[\s0-9()+*%/^=∧∨<>≤≥≠¬,.\[\]"\\&'|·?!;:→∈∉∣-]+$/.test(
    ((): string => {
      const base = stripFunBinders(stripStrings(stripAscriptions(stripComments(desugarFinForall(statement))))).replace(NAMED_OP, '').replace(/\+\+/g, '').replace(/\?/g, '')
      const wn = wingNames(wingSource)
      return wn ? base.replace(wn, '') : base
    })(),
  )


// A REAL EVALUATOR, NOT `eval`. Recursive descent over numerals, arithmetic, comparisons, ∧, ¬, named ledger
// ops, Prod, and the List slice above — short, total, same answer on every host.
//
// Precedence, lowest first: ∧ · ¬ · comparison · + − · * % / · ^ · ++ · postfix (.reverse/.length/…) · atoms.
type Env = Map<string, Val>
type Ring = 'Nat' | 'Int'
type Cursor = { s: string; i: number; env: Env; ring: Ring; expectBool?: boolean }
/** Tagged values: numerals, booleans, strings, right-associated Prods, finite lists, unary funs, and pending powers. */
type Pair = { readonly t: 'p'; readonly a: Val; readonly b: Val }
type Lst = { readonly t: 'l'; readonly xs: Val[] }
type Fun = { readonly t: 'f'; readonly run: (x: Val) => Val }
type Pow = { readonly t: 'pow'; readonly b: number; readonly e: number }
type Opt = { readonly t: 'o'; readonly v: Val | null }
type Val = number | bigint | boolean | string | Pair | Lst | Fun | Pow | Opt

const pair = (a: Val, b: Val): Pair => ({ t: 'p', a, b })
const lst = (xs: Val[]): Lst => ({ t: 'l', xs })
const fun = (run: (x: Val) => Val): Fun => ({ t: 'f', run })
const pow = (b: number, e: number): Pow => ({ t: 'pow', b, e })
const opt = (v: Val | null): Opt => ({ t: 'o', v })
const isPair = (v: Val): v is Pair => typeof v === 'object' && v !== null && (v as Pair).t === 'p'
const isLst = (v: Val): v is Lst => typeof v === 'object' && v !== null && (v as Lst).t === 'l'
const isFun = (v: Val): v is Fun => typeof v === 'object' && v !== null && (v as Fun).t === 'f'
const isPow = (v: Val): v is Pow => typeof v === 'object' && v !== null && (v as Pow).t === 'pow'
const isOpt = (v: Val): v is Opt => typeof v === 'object' && v !== null && (v as Opt).t === 'o'

const ws = (c: Cursor): void => { while (c.i < c.s.length && c.s[c.i] === ' ') c.i++ }
const eat = (c: Cursor, tok: string): boolean => {
  ws(c)
  if (!c.s.startsWith(tok, c.i)) return false
  // A LETTER TOKEN IS A WORD. `res` used to eat the prefix of `reassembles`, so HexSpan's Bool
  // defs decided `resFn(assembles)` and 65,536 sealed statements evaluated FALSE.
  if (/[A-Za-z0-9_]$/.test(tok)) {
    const after = c.s[c.i + tok.length]
    if (after !== undefined && /[A-Za-z0-9_]/.test(after)) return false
  }
  c.i += tok.length
  return true
}

const deepEq = (a: Val, b: Val): boolean => {
  if (isPow(a)) a = forceScalar(a)
  if (isPow(b)) b = forceScalar(b)
  if (typeof a === 'bigint' || typeof b === 'bigint') {
    const aa = typeof a === 'bigint' ? a : typeof a === 'number' ? BigInt(a) : null
    const bb = typeof b === 'bigint' ? b : typeof b === 'number' ? BigInt(b) : null
    return aa !== null && bb !== null && aa === bb
  }
  if (typeof a === 'number' || typeof a === 'boolean' || typeof a === 'string') return a === b
  if (typeof b === 'number' || typeof b === 'boolean' || typeof b === 'string') return false
  if (isFun(a) || isFun(b)) return false
  if (isOpt(a) && isOpt(b)) {
    if (a.v === null || b.v === null) return a.v === null && b.v === null
    return deepEq(a.v, b.v)
  }
  if (isPair(a) && isPair(b)) return deepEq(a.a, b.a) && deepEq(a.b, b.b)
  if (isLst(a) && isLst(b)) {
    if (a.xs.length !== b.xs.length) return false
    for (let i = 0; i < a.xs.length; i++) if (!deepEq(a.xs[i]!, b.xs[i]!)) return false
    return true
  }
  return false
}

/** Deterministic trunc/abs/min — no Math.* (harmonic-scan). */
/** Toward-zero trunc without Math.* and without `| 0` (which is Int32 and zeros 2^32). */
const trunc = (n: number): number => {
  if (n !== n || n === Infinity || n === -Infinity) throw new Error('trunc')
  const sign = n < 0 ? -1 : 1
  const [w] = (sign < 0 ? -n : n).toString().split('.')
  return sign * Number(w || '0')
}
const abs = (n: number): number => (n < 0 ? -n : n)
const min2 = (a: number, b: number): number => (a < b ? a : b)

/** Lean `a ^ e` on Nat/Int — BigInt so sealed mod-power filters do not float-corrupt. */
const evalPow = (b: number, e: number): number | bigint => {
  if (e < 0) throw new Error('pow')
  if (e === 0) return 1
  const r = BigInt(trunc(b)) ** BigInt(trunc(e))
  if (r <= BigInt(Number.MAX_SAFE_INTEGER) && r >= BigInt(Number.MIN_SAFE_INTEGER)) return Number(r)
  return r
}
/** `(a ^ e) % m` fused — the sealed nilpotent / fixed-point filters. */
const modPow = (base: number, exp: number, mod: number, ring: Ring): number => {
  if (mod === 0) return ring === 'Nat' ? base : 0
  let m = BigInt(trunc(mod))
  if (m < 0n) m = -m
  if (m === 0n) return base
  let b = BigInt(trunc(base)) % m
  if (b < 0n) b += m
  let e = BigInt(trunc(exp))
  if (e < 0n) throw new Error('pow')
  let r = 1n
  while (e > 0n) {
    if (e & 1n) r = (r * b) % m
    b = (b * b) % m
    e >>= 1n
  }
  return Number(r)
}
/** Lean Nat.mod / Int.emod — Euclidean remainder in `[0, |m|)`; `n % 0 = n` on Nat. */
const emod = (a: number, b: number, ring: Ring): number => {
  if (b === 0) return a
  if (ring === 'Nat' && a >= 0 && b > 0) return a % b
  const m = abs(b)
  return ((a % m) + m) % m
}
/** Lean Nat.sub saturates at 0; Int.sub is true minus. Default ring is Nat. */
// ADDITION AND SUBTRACTION MUST PROMOTE LIKE MULTIPLICATION DOES, and for a long time only multiplication did.
/**
 * A NUMERAL IS READ EXACTLY, whatever its size.
 *
 * THE ARITHMETIC WAS BIGINT AND THE LITERALS WERE NOT. Every operator here
 * narrows a BigInt to a Number only when it fits, precisely so a sealed
 * mod-power cannot float-corrupt — and then the numerals themselves were read
 * with `Number(...)`, exact only below 2^53. Above that a literal silently
 * became the nearest double: the numeral 100000000000000000000000 read back as
 * 99999999999999991611392, so the evaluator answered FALSE to arithmetic that
 * is true.
 *
 * FOUND BY THE LEDGER DISAGREEING WITH IT, which is the check working exactly as
 * intended. gen-falsifiers refused to emit and named two sealed theorems —
 * newtonian_gravity_is_verified_far_above_the_planck_length and
 * the_proton_outlives_the_universe_many_times_over — as propositions the kernel
 * and the evaluator decided differently. The kernel was right both times. An
 * independent check that is wrong above a magnitude is worse than no check
 * there, because it disagrees confidently; that is why a disagreement is a
 * FINDING here and not a failing test.
 *
 * Parsed as BigInt, narrowed only when it fits — the rule every operation
 * below already follows.
 */
const numeralOf = (digits: string): bigint | number => {
  const n = BigInt(digits)
  return n <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(n) : n
}

// `pow` deliberately returns a BigInt above MAX_SAFE_INTEGER so sealed mod-power filters cannot float-corrupt,
// and `mulScalar` promotes to match — so `2 ^ 32 * 2 ^ 96 == 2 ^ 128` decided, while
// `2 ^ 32 + 2 ^ 96 != 2 ^ 128` came back UNDECIDED because `asNum` throws "overflow" on a BigInt. One sealed
// theorem lost its falsifier leg to exactly that asymmetry: address_and_payload_exchange_at_one_twenty_eight,
// whose whole subject is the 32/96 split of a 128-bit address, so its statement cannot avoid these magnitudes.
// The evaluator was not wrong to refuse — an undecided answer is the honest one — but the grammar was reachable
// all along, and a leg is owed wherever it is.
const addScalar = (a: number | bigint, b: number | bigint): number | bigint => {
  if (typeof a === 'bigint' || typeof b === 'bigint') {
    const r = (typeof a === 'bigint' ? a : BigInt(a)) + (typeof b === 'bigint' ? b : BigInt(b))
    return (r <= BigInt(Number.MAX_SAFE_INTEGER) && r >= BigInt(Number.MIN_SAFE_INTEGER)) ? Number(r) : r
  }
  const r = a + b
  if (Number.isSafeInteger(r)) return r
  return BigInt(a) + BigInt(b)
}
const ringSub = (a: number | bigint, b: number | bigint, ring: Ring): number | bigint => {
  if (typeof a === 'bigint' || typeof b === 'bigint') {
    const aa = typeof a === 'bigint' ? a : BigInt(a), bb = typeof b === 'bigint' ? b : BigInt(b)
    // Nat subtraction TRUNCATES AT ZERO, and it must do so at BigInt width too or the promotion would change
    // the arithmetic it was added to preserve
    const r = ring === 'Int' || aa < 0n || bb < 0n ? aa - bb : (aa < bb ? 0n : aa - bb)
    return (r <= BigInt(Number.MAX_SAFE_INTEGER) && r >= BigInt(Number.MIN_SAFE_INTEGER)) ? Number(r) : r
  }
  if (ring === 'Int') return a - b
  if (a < 0 || b < 0) return a - b
  return a < b ? 0 : a - b
}
const forceScalar = (v: Val): number | bigint => {
  if (typeof v === 'number' || typeof v === 'bigint') return v
  if (isPow(v)) return evalPow(v.b, v.e)
  throw new Error('expected numeral')
}
const asNum = (v: Val): number => {
  const x = forceScalar(v)
  if (typeof x === 'bigint') throw new Error('overflow')
  return x
}
/** Nat/Int multiply that keeps sealed large powers (`2^80 * 2^48`) as BigInt instead of overflowing Number. */
const mulScalar = (a: number | bigint, b: number | bigint): number | bigint => {
  if (typeof a === 'bigint' || typeof b === 'bigint') {
    const r = (typeof a === 'bigint' ? a : BigInt(a)) * (typeof b === 'bigint' ? b : BigInt(b))
    return (r <= BigInt(Number.MAX_SAFE_INTEGER) && r >= BigInt(Number.MIN_SAFE_INTEGER)) ? Number(r) : r
  }
  const r = a * b
  if (Number.isSafeInteger(r)) return r
  return BigInt(a) * BigInt(b)
}
/** Lean division — BigInt powers; `n / 0 = 0`. On Int it is Lean's `/`, the Euclidean division (Int.ediv): the
 *  remainder is never negative, so (-100) / 12 = -9, where BigInt's truncating `/` gives -8. The ring was passed and
 *  ignored, and the evaluator read 98 sealed statements as false — the kernel had proved every one. */
const divScalar = (a: number | bigint, b: number | bigint, ring: Ring): number | bigint => {
  const bb = typeof b === 'bigint' ? b : BigInt(trunc(b as number))
  if (bb === 0n) return 0
  const aa = typeof a === 'bigint' ? a : BigInt(trunc(a as number))
  const t = aa / bb
  const q = ring === 'Int' && aa % bb < 0n ? (bb > 0n ? t - 1n : t + 1n) : t
  return (q <= BigInt(Number.MAX_SAFE_INTEGER) && q >= BigInt(Number.MIN_SAFE_INTEGER)) ? Number(q) : q
}
const asLst = (v: Val): Val[] => {
  if (!isLst(v)) throw new Error('expected list')
  return v.xs
}
const asFun = (v: Val): Fun => {
  if (!isFun(v)) throw new Error('expected fun')
  return v
}
const asBool = (v: Val): boolean => {
  if (typeof v !== 'boolean') throw new Error('expected bool')
  return v
}
const readIdent = (c: Cursor): string => {
  ws(c)
  const start = c.i
  if (c.i < c.s.length && /[A-Za-z_]/.test(c.s[c.i]!)) {
    c.i++
    while (c.i < c.s.length && /[A-Za-z0-9_]/.test(c.s[c.i]!)) c.i++
    while (c.i < c.s.length && c.s[c.i] === "'") c.i++
  }
  if (c.i === start) throw new Error('ident')
  return c.s.slice(start, c.i)
}
/** Skip `let x : Type :=` type ascriptions — `List (Nat × Nat)`, `Nat → Nat`, etc. */
const skipType = (c: Cursor): void => {
  ws(c)
  let depth = 0
  while (c.i < c.s.length) {
    if (depth === 0 && c.s.startsWith(':=', c.i)) return
    if (depth === 0 && c.s.startsWith('=>', c.i)) return
    if (depth === 0 && c.s[c.i] === ';') return
    const ch = c.s[c.i]!
    if (ch === '(' || ch === '[') depth++
    else if (ch === ')' || ch === ']') { if (depth === 0) return; depth-- }
    c.i++
  }
}

/**
 * Lean `mergeIdx` — fuelled structural merge of two ASCENDING Nat lists, mirroring lean/Audit.lean exactly:
 *   | 0, _, _ => [] | succ f, [], bs => bs | succ f, as, [] => as
 *   | succ f, a::as, b::bs => if a <= b then a :: mergeIdx f as (b::bs) else b :: mergeIdx f (a::as) bs
 *
 * WHY THE EVALUATOR NEEDED IT. the_axiom_index_partitions_without_remainder proves a partition by MERGING the
 * direct and reached index runs and comparing the result to the block's own `List.range'` — a merge equalling the
 * index run proves disjoint, exhaustive and ordered at once, which the old `a + b + c = d` could not. That
 * restatement escaped a recursion ceiling and silently cost the theorem its falsifier leg, because this grammar
 * had never seen `mergeIdx` and reports what it cannot decide rather than guessing. `rosetta` caught it on the
 * floor rule ("the floor may only rise") the next time the mirror was rebuilt, which is the finder working.
 *
 * THE FUEL IS PART OF THE FUNCTION, not a safety net around it. Lean's definition returns [] when the fuel runs
 * out, so an under-fuelled call is a DIFFERENT value rather than an error, and an evaluator that quietly ignored
 * the fuel would disagree with the kernel on exactly the inputs where the theorem is interesting.
 */
const mergeIdx = (fuel: number, xs: readonly number[], ys: readonly number[]): number[] => {
  if (fuel <= 0) return []
  if (xs.length === 0) return [...ys]
  if (ys.length === 0) return [...xs]
  const [a, ...as] = xs
  const [b, ...bs] = ys
  return a! <= b!
    ? [a!, ...mergeIdx(fuel - 1, as, ys)]
    : [b!, ...mergeIdx(fuel - 1, xs, bs)]
}

/** Lean `lxor` — structural XOR with 8-bit fuel (`lxorAux 8`), axiom-free. */
const lxorAux = (w: number, a: number, b: number): number => {
  if (w === 0) return 0
  const bit = a % 2 === b % 2 ? 0 : 1
  return bit + 2 * lxorAux(w - 1, (a - a % 2) / 2, (b - b % 2) / 2)
}
const lxor = (a: number, b: number): number => lxorAux(8, a, b)

/** Lean `pop` — structural popcount with 8-bit fuel (`popAux 8`). */
const popAux = (w: number, n: number): number => {
  if (w === 0) return 0
  return (n % 2) + popAux(w - 1, (n - n % 2) / 2)
}
const pop = (n: number): number => popAux(8, n)

/** Lean `Nat.gcd` — Euclidean algorithm on Nat (`gcd a 0 = a`). */
const natGcd = (a: number, b: number): number => {
  let x = a < 0 ? -a : a
  let y = b < 0 ? -b : b
  while (y !== 0) {
    const r = x % y
    x = y
    y = r
  }
  return x
}

const natDiv = (a: number, b: number): number => (b === 0 ? 0 : (a - (a % b)) / b)

const dz = (x: number): number => (x === 0 ? 0 : 10 - x)
const dbl = (d: number): number => (2 * d) % 9
const dzMin = (d: number): number => { const z = dz(d); return z < d ? z : d }
const commission = (bits: number): number => 2 * natDiv(bits, 110)
const verifiedFn = (c: number, s: number): number => c * s
const unverifiedFn = (c: number, s: number): number => 1 - verifiedFn(c, s)
const resFn = (step: number): number => {
  const r = (2 ** (step % 6)) % 9
  return r === 0 ? 9 : r
}
/** Sealed Lean mirrors — Sequence / Discover / Uuidna defs only (not invented). */
const TOUR: Val[] = [1, 2, 4, 8, 7, 5, 3, 6, 0]
const UNITS9: Val[] = [1, 2, 4, 5, 7, 8]
const divZeroFn = (x: number): number => (x === 0 ? 0 : 10 - x)
const apFn = (a: number, b: number, x: number): number => (a * x + b) % 9
const polarFn = (x: number): number => (9 - x) % 9
const saltConvFn = (c: number, _s: number): number => c % 9
const saltSeqFn = (_c: number, s: number): number => s % 9
const invBFn = (a: number): boolean => {
  for (let e = 0; e < 9; e++) if ((a * e) % 9 === 1) return true
  return false
}
const carries9Fn = (d: number, nx: number): boolean => {
  if (UNITS9.some((u) => u === d)) return nx === (2 * d) % 9
  if (d === 3 || d === 6) return nx === (d + 3) % 9
  return false
}
const asPair = (v: Val): Pair => {
  if (!isPair(v)) throw new Error('expected pair')
  return v
}
const sigFn = (p: Pair): Pair => pair(2 - asNum(p.a), -asNum(p.b))
const tauFn = (p: Pair): Pair => pair(2 - asNum(p.a), asNum(p.b))
const kapFn = (p: Pair): Pair => pair(asNum(p.a), -asNum(p.b))
const CAPS: Val[] = [2, 4, 2, 6, 2, 4, 8, 4, 6, 2, 10, 8, 6, 4, 2, 12, 10, 8, 6, 4, 2, 14]
const AGL: Val[] = [9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80]
const WORDS: Val[] = [0,75,42,97,25,82,51,120,7,76,45,102,30,85,52,127]
const avFn = (e: number): number => (e - (e % 9)) / 9
const bvFn = (e: number): number => e % 9
const compFn = (f: number, g: number): number => ((avFn(f) * avFn(g)) % 9) * 9 + ((avFn(f) * bvFn(g) + bvFn(f)) % 9)
const toNatLst = (xs: readonly number[]): Lst => lst(xs.map((n) => n))
const toStrLst = (xs: readonly string[]): Lst => lst(xs.slice())
const INSTALL_EDGES: Val[] = INSTALL_EDGE_PAIRS.map(([a, b]) => pair(a, b))
const BOOT_PAGES: Val[] = Array.from({ length: BOOT_PAGE_COUNT }, () => lst(Array(UUID_HEXBITS).fill(0)))
const ROOTFS_NIBBLES: Val[] = Array(ROOTFS_NIBBLE_COUNT).fill(0)
const RELEASE_ADDRESS: Val[] = Array(RELEASE_ADDRESS_COUNT).fill(0)
// DEFERRED FOR THE SAME CYCLE the tables file names: this module is itself inside it (quantum/models →
// quantum/os → here → involution/tables → quantum/models), so computing at module scope re-opened the dead zone
// one level up. The three readers below are the only callers and they run inside the parser, long after the
// cycle closes. Memoised: the census is still walked once per row set, never per parse.
let ctxMemo: Val[] | null = null
let tranMemo: Val[] | null = null
let uuidMemo: Val[] | null = null
const MODEL_CTX_ROWS = (): Val[] => (ctxMemo ??= modelContextRows().map((r) => toNatLst(r)))
const MODEL_TRAN_ROWS = (): Val[] => (tranMemo ??= modelTransientRows().map((r) => toNatLst(r)))
const MODEL_UUID_ROWS = (): Val[] => (uuidMemo ??= modelUuidCountRows().map((r) => toNatLst(r)))
const fibCycleFn = (m: number, f: Val[], len: number): boolean => {
  if (f.length !== len) return false
  if (f.length < 2 || asNum(f[0]!) !== 0 || asNum(f[1]!) !== 1) return false
  const ext = f.concat(f.slice(0, 2))
  for (let i = 0; i + 2 < ext.length; i++) {
    if ((asNum(ext[i]!) + asNum(ext[i + 1]!)) % m !== asNum(ext[i + 2]!)) return false
  }
  return true
}
/** Sealed Legal / Audit / Command / Editor / Subgroups mirrors — Lean defs only. */
const lpFn = (t: number, h: number, c: number): number => t * h + c - t * h * c
const lrFn = (t: number, h: number, c: number): number => t * (1 - h) * (1 - c)
const lremFn = (t: number, h: number, c: number): number => 1 - lpFn(t, h, c)
const lnpFn = (t: number, h: number, c: number): number => (1 - lpFn(t, h, c)) * (1 - lrFn(t, h, c))
const flagFn = (h: number, d: number, b: number): number => h * (1 - d) * (1 - b)
const acceptFn = (signed: number, verifies: number): number => signed * verifies
const dfoldFn = (xs: Val[]): number => {
  if (!xs.length) return 0
  return asNum(xs[0]!) + 8 * dfoldFn(xs.slice(1))
}
const UNITS: Val[] = [1, 2, 4, 5, 7, 8]
const natMin = (a: number, b: number): number => (a < b ? a : b)
const natMax = (a: number, b: number): number => (a > b ? a : b)
const forgedFn = (cited: number, sealed: number): number => (cited === sealed ? 0 : 1)
const claimsOfFn = (t: number, cs: Val[]): number => cs.filter((c) => asNum(c) === t).length
const doubleSpentFn = (t: number, cs: Val[]): boolean => claimsOfFn(t, cs) >= 2
const voteOkFn = (weight: number, coins: number): number => (weight === coins ? 1 : 0)
const cleanAuditFn = (f: number, d: number, v: number): number => (1 - f) * (1 - d) * (1 - v)
const andBFn = (a: number, b: number): number => a * b
const orBFn = (a: number, b: number): number => a + b - a * b
const notBFn = (a: number): number => 1 - a
const nandBFn = (a: number, b: number): number => 1 - a * b
const mul9Fn = (a: number, b: number): number => (a * b) % 9
const isSubFn = (s: Val[]): boolean =>
  s.some((x) => asNum(x) === 1)
  && s.every((a) => s.every((b) => s.some((c) => asNum(c) === mul9Fn(asNum(a), asNum(b)))))
  && s.every((a) => s.some((b) => mul9Fn(asNum(a), asNum(b)) === 1))
const gapFn = (a: number, b: number): number => (a > b ? a - b : b - a)
const distFn = (a: number, b: number): number => pop(lxor(a, b))
const fullestFn = (n: number, seat: number): number => trunc((n + seat - 1) / seat)
const LISTS: Val[] = [
  [1,1,1],[1,1,2],[1,1,3],[1,2,1],[1,2,2],[1,2,3],[1,3,1],[1,3,2],[1,3,3],
  [2,1,1],[2,1,2],[2,1,3],[2,2,1],[2,2,2],[2,2,3],[2,3,1],[2,3,2],[2,3,3],
  [3,1,1],[3,1,2],[3,1,3],[3,2,1],[3,2,2],[3,2,3],[3,3,1],[3,3,2],[3,3,3],
].map((xs) => lst(xs))
const ORBITS: Val[] = [
  [0,1,2,3,4,5,6,7,8,9],[0,1,3,4,5,6,7,9],[0,1,9],[0],[0,1,3,5,7,9],[0,1,5,9],
].map((xs) => lst(xs))
const SEAT_CASES: Val[] = [[11,10],[21,10],[100,9],[10,10],[9,10]].map(([a, b]) => pair(a!, b!))
const VE_LIST: Val[] = [
  [1,1,0],[1,-1,0],[-1,1,0],[-1,-1,0],[0,1,1],[0,1,-1],[0,-1,1],[0,-1,-1],[1,0,1],[1,0,-1],[-1,0,1],[-1,0,-1],
].map(([a, b, c]) => pair(a!, pair(b!, c!)))
const n2Fn = (v: Pair): number => {
  const yz = asPair(v.b)
  return asNum(v.a) * asNum(v.a) + asNum(yz.a) * asNum(yz.a) + asNum(yz.b) * asNum(yz.b)
}
const ddFn = (v: Pair, w: Pair): number => {
  const vy = asPair(v.b); const wy = asPair(w.b)
  const dx = asNum(v.a) - asNum(w.a); const dy = asNum(vy.a) - asNum(wy.a); const dzz = asNum(vy.b) - asNum(wy.b)
  return dx * dx + dy * dy + dzz * dzz
}

const listSum = (xs: Val[]): number => {
  let s = 0
  for (const x of xs) s += asNum(x)
  return s
}
const listReverse = (xs: Val[]): Val[] => xs.slice().reverse()
const listEraseDups = (xs: Val[]): Val[] => {
  const out: Val[] = []
  for (const x of xs) if (!out.some((y) => deepEq(y, x))) out.push(x)
  return out
}
const listNodup = (xs: Val[]): boolean => listEraseDups(xs).length === xs.length
const listNth = (xs: Val[], i: number): number => {
  if (i < 0 || i >= xs.length) return 0
  return asNum(xs[i]!)
}
const listNthR = (m: Val[], i: number): Val[] => {
  if (i < 0 || i >= m.length) return []
  const row = m[i]!
  return isLst(row) ? row.xs : []
}
const listNthS = (xs: Val[], i: number): string => {
  if (i < 0 || i >= xs.length) return ''
  const v = xs[i]!
  return typeof v === 'string' ? v : ''
}
const natLcm = (a: number, b: number): number => {
  const g = natGcd(a, b)
  return g === 0 ? 0 : (a / g) * b
}
const listReplicate = (n: number, x: Val): Val[] => Array(n).fill(x) as Val[]
const bitOf = (m: number, i: number): number => (m >> i) & 1
const rowsOf = (m: number): Val[] => [0, 1, 2, 3].map((i) => bitOf(m, i))
const listRange = (n: number): Val[] => {
  const xs: Val[] = []
  for (let i = 0; i < n; i++) xs.push(i)
  return xs
}
const listRangeFrom = (start: number, count: number): Val[] => {
  const xs: Val[] = []
  for (let i = 0; i < count; i++) xs.push(start + i)
  return xs
}
/** Lean `preOf f t` — count of digits in `List.range 10` that `f` sends to `t`. Only named sealed unaries. */
const preOf = (f: (n: number) => number, t: number): number =>
  listRange(10).filter((d) => f(asNum(d)) === t).length
const listFoldlAdd = (xs: Val[], init: number): number => {
  let s = init
  for (const x of xs) s += asNum(x)
  return s
}
const listFoldlMul = (xs: Val[], init: number): number => {
  let s = init
  for (const x of xs) s *= asNum(x)
  return s
}
const applyFold = (f: Fun, acc: Val, x: Val): Val => {
  const r = f.run(acc)
  return isFun(r) ? asFun(r).run(x) : r
}
/** Lean `foldr f init xs` binds the element first, then the accumulator. */
const applyFoldr = (f: Fun, x: Val, acc: Val): Val => {
  const r = f.run(x)
  return isFun(r) ? asFun(r).run(acc) : r
}
const listScanl = (f: Fun, init: Val, xs: Val[]): Lst => {
  let acc: Val = init
  const out: Val[] = [acc]
  for (const x of xs) {
    acc = applyFold(f, acc, x)
    out.push(acc)
  }
  return lst(out)
}

const readBinderName = (c: Cursor): string => {
  ws(c)
  if (eat(c, '_')) return '_'
  return readIdent(c)
}
/** Lean `fun a b =>` / `fun (a b c : Nat) =>` / `fun (t : List Nat) (c : Nat × Nat) =>`. */
const parseFunBinders = (c: Cursor): string[] => {
  const names: string[] = []
  for (;;) {
    ws(c)
    if (c.s.startsWith('=>', c.i)) break
    if (eat(c, '(')) {
      for (;;) {
        ws(c)
        if (eat(c, ')')) break
        if (eat(c, ':')) {
          let d = 1
          while (c.i < c.s.length && d > 0) {
            const ch = c.s[c.i]!
            if (ch === '(' || ch === '[') d++
            else if (ch === ')') {
              d--
              if (d === 0) break
            } else if (ch === ']') d--
            c.i++
          }
          if (!eat(c, ')')) throw new Error('binder)')
          break
        }
        names.push(readBinderName(c))
      }
      continue
    }
    if (c.i < c.s.length && (/[A-Za-z_]/.test(c.s[c.i]!) || c.s[c.i] === '_')) {
      names.push(readBinderName(c))
      ws(c)
      if (eat(c, ':')) skipType(c)
      continue
    }
    break
  }
  if (!names.length) throw new Error('fun binders')
  return names
}
const mkFun = (names: string[], body: string, parentEnv: Env, ring: Ring, bodyKind: 'bool' | 'val'): Fun => {
  const build = (idx: number, env: Env): Fun => fun((x) => {
    const e: Env = new Map(env)
    if (names[idx] !== '_') e.set(names[idx]!, x)
    if (idx + 1 < names.length) return build(idx + 1, e)
    const inner: Cursor = { s: body, i: 0, env: e, ring }
    let v: Val
    if (bodyKind === 'bool') {
      v = boolProp(inner)
      ws(inner)
      // `let s := …; (List.range n).all …; bool == bool` — boolProp stops at the first `;`-chain stmt.
      if (inner.i !== body.length) { inner.i = 0; v = junction(inner) }
    } else {
      v = junction(inner)
      ws(inner)
      if (inner.i !== body.length) { inner.i = 0; v = boolProp(inner) }
    }
    ws(inner)
    if (inner.i !== body.length) throw new Error('fun trailing')
    return v
  })
  return build(0, parentEnv)
}

const letSemiOptional = (c: Cursor): boolean => {
  ws(c)
  return c.i >= c.s.length || c.s[c.i] === ')' || c.s[c.i] === '∧' || c.s[c.i] === '∨'
    || c.s.startsWith('((List.range', c.i)
}
/** Scan bare `fun … => body` until top-level `;` or `)`. */
const scanFunBody = (s: string, bodyStart: number): number => {
  let depth = 0
  let i = bodyStart
  while (i < s.length) {
    const ch = s[i]!
    if (ch === '"') {
      i++
      while (i < s.length && s[i] !== '"') i++
      i++
      continue
    }
    if (ch === '(' || ch === '[') depth++
    else if (ch === ')' || ch === ']') {
      if (depth === 0 && ch === ')') break
      depth = depth > 0 ? depth - 1 : 0
    } else if (ch === ';' && depth === 0) break
    i++
  }
  return i
}
/** Probe where a bare `fun … => body` ends — shared by atom and parseFunArg (.all must force bool). */
const finishBareFun = (c: Cursor, names: string[], binderSlice: string, bodyStart: number, bodyKind: 'bool' | 'val'): string => {
  ws(c)
  if (c.s.slice(bodyStart).trimStart().startsWith('let')) {
    const codeEq = c.s.slice(bodyStart).match(/;\s*\(\(List\.range \d+\)\.all/)
    let end: number
    if (codeEq) {
      end = bodyStart + codeEq.index! + 1
    } else {
      const probeEnv: Env = new Map(c.env)
      for (const n of names) {
        if (n === '_') continue
        if (new RegExp('\\b' + n + '\\s*:\\s*List\\b').test(binderSlice)) probeEnv.set(n, lst([]))
        else if (new RegExp('\\b' + n + '\\s*:\\s*Nat × Nat\\b').test(binderSlice)) probeEnv.set(n, pair(0, 0))
        else if (new RegExp('\\b' + n + '\\s*:\\s*Nat →').test(binderSlice)) probeEnv.set(n, fun(() => 0))
        else probeEnv.set(n, 0)
      }
      const probe: Cursor = { s: c.s, i: bodyStart, env: probeEnv, ring: c.ring, expectBool: bodyKind === 'bool' }
      try {
        if (bodyKind === 'bool') boolProp(probe)
        else junction(probe)
      } catch { /* probe.i still marks progress */ }
      end = probe.i
    }
    c.i = end
    return c.s.slice(bodyStart, end)
  }
  const end = scanFunBody(c.s, bodyStart)
  c.i = end
  return c.s.slice(bodyStart, end)
}

/** Lean's SECTION NOTATION, `(· + ·)`, desugared to the `fun` this evaluator already reads.
 *
 *  Found by a gap, not by reading the manual: `the_pairing_cancels_the_constant` — the theorem that the three
 *  Planck exponent pairings cancel — was one of two rows in 71,035 carrying no decidable denial, and the mint
 *  gate named it. `evaluable` said true and `holds` said null, which is the evaluator admitting it cannot read
 *  the statement rather than disputing it. The unreadable part was exactly this: `List.zipWith (· + ·)`, an
 *  idiom the wing generator emits and the grammar had no rule for. Every such theorem silently lost a leg.
 *
 *  The rule Lean states is that each `·` becomes a binder of the NEAREST ENCLOSING parentheses, in
 *  left-to-right order. Nested parentheses therefore change which section a dot belongs to, so a slice
 *  containing any is REFUSED here rather than guessed at — an evaluator that returns null is honest, one that
 *  binds a dot to the wrong lambda would re-decide a theorem against a statement nobody wrote. */
const sectionAsFun = (slice: string): null | { body: string; names: string[] } => {
  if (!slice.includes('·')) return null
  if (slice.includes('(') || slice.includes(')')) return null
  const names: string[] = []
  let body = ''
  for (const ch of slice) {
    if (ch !== '·') { body += ch; continue }
    const name = `__s${names.length}`
    names.push(name)
    body += name
  }
  return { body, names }
}

/** Parse `(fun x => body)` / a `(· … ·)` section / multi-binder / a Fun atom — bodyKind selects Bool vs value. */
const parseFunArg = (c: Cursor, bodyKind: 'bool' | 'val'): Fun => {
  ws(c)
  if (c.s[c.i] === '(') {
    const open = c.i
    c.i++
    ws(c)
    // the section, before `fun`: its slice cannot contain one, having no parentheses at all.
    {
      const close = c.s.indexOf(')', c.i)
      const section = close < 0 ? null : sectionAsFun(c.s.slice(c.i, close))
      if (section) {
        c.i = close + 1
        return mkFun(section.names, section.body, c.env, c.ring, bodyKind)
      }
    }
    if (eat(c, 'fun')) {
      const names = parseFunBinders(c)
      if (!eat(c, '=>')) throw new Error('fun =>')
      const bodyStart = c.i
      let depth = 1
      let i = c.i
      while (i < c.s.length && depth > 0) {
        const ch = c.s[i]!
        if (ch === '"') {
          i++
          while (i < c.s.length && c.s[i] !== '"') i++
          i++
          continue
        }
        if (ch === '(' || ch === '[') depth++
        else if (ch === ')' || ch === ']') depth--
        if (depth === 0) break
        i++
      }
      if (depth !== 0) throw new Error('fun paren')
      const body = c.s.slice(bodyStart, i)
      c.i = i + 1
      return mkFun(names, body, c.env, c.ring, bodyKind)
    }
    c.i = open
  }
  ws(c)
  if (eat(c, 'fun')) {
    const bindersStart = c.i
    const names = parseFunBinders(c)
    if (!eat(c, '=>')) throw new Error('fun =>')
    const binderSlice = c.s.slice(bindersStart, c.i - 2)
    const body = finishBareFun(c, names, binderSlice, c.i, bodyKind)
    return mkFun(names, body, c.env, c.ring, bodyKind)
  }
  // a function named in argument position is passed, not applied: `List.zipWith f xs ys` gives f both lists
  const named = c.i
  if (/[A-Za-z_]/.test(c.s[c.i] ?? '')) {
    const v = c.env.get(readIdent(c))
    if (v !== undefined && isFun(v)) return v
    c.i = named
  }
  return asFun(atom(c))
}

/** the value of a nullary wing def the evaluator could not read; atom throws wherever it is read */
const UNREADABLE: Val = Object.freeze({ t: 'o', v: null }) as Opt

/** Postfix: Prod `.1`/`.2` and List methods. `.contains` / `.take` / fun methods take an argument. */
const postfix = (c: Cursor, v: Val): Val => {
  for (;;) {
    ws(c)
    if (isFun(v)) {
      const argSave = c.i
      let arg: Val
      try {
        // `(fun … => …)` as a curried arg — atom's paren/junction backtrack can refuse
        // when the receiver is already a partial application (multi-binder `fun f g =>`).
        arg = (ws(c), c.s.startsWith('(fun', c.i)) ? parseFunArg(c, c.expectBool ? 'bool' : 'val') : atom(c)
      } catch { c.i = argSave; return v }
      v = asFun(v).run(arg)
      continue
    }
    // every postfix below opens with `.`, and a failed eat moves nothing: ~45 tries per atom end here
    if (c.s[c.i] !== '.') return v
    if (eat(c, '.1') || eat(c, '.fst')) {
      if (!isPair(v)) throw new Error('proj')
      v = v.a
      continue
    }
    if (eat(c, '.2') || eat(c, '.snd')) {
      if (!isPair(v)) throw new Error('proj')
      v = v.b
      continue
    }
    if (eat(c, '.reverse')) { v = lst(listReverse(asLst(v))); continue }
    if (eat(c, '.eraseDups')) { v = lst(listEraseDups(asLst(v))); continue }
    if (eat(c, '.length')) { v = asLst(v).length; continue }
    if (eat(c, '.sum')) { v = listSum(asLst(v)); continue }
    if (eat(c, '.Nodup')) { v = listNodup(asLst(v)); continue }
    if (eat(c, '.take')) { v = lst(asLst(v).slice(0, asNum(atom(c)))); continue }
    // `xs.set i a` — the one-cell edit. It is here because `edits_break_recompute` was the LAST theorem in
    // 71,035 carrying no decidable denial: its statement is that changing any one address breaks the chain,
    // and the evaluator could read `chain`, `addrs` and `stored` from the wing but not the edit itself. A
    // theorem about editing that nobody could re-decide is the weakest possible place for that gap to sit.
    if (eat(c, '.set')) {
      const i = asNum(atom(c))
      const a = atom(c)
      const xs = asLst(v).slice()
      if (i >= 0 && i < xs.length) xs[i] = a
      v = lst(xs)
      continue
    }
    if (eat(c, '.contains')) {
      const needle = atom(c)
      v = asLst(v).some((x) => deepEq(x, needle))
      continue
    }
    // Lean `(xs).foldl (· + ·) init` / `(· * ·)` / `Nat.max` / `(fun s n => …)`.
    if (eat(c, '.foldl')) {
      ws(c)
      if (eat(c, '(· + ·)')) {
        v = listFoldlAdd(asLst(v), asNum(atom(c)))
        continue
      }
      if (eat(c, '(· * ·)')) {
        v = listFoldlMul(asLst(v), asNum(atom(c)))
        continue
      }
      if (eat(c, 'Nat.max') || eat(c, 'max')) {
        let acc = asNum(atom(c))
        for (const x of asLst(v)) acc = natMax(acc, asNum(x))
        v = acc
        continue
      }
      if (eat(c, 'Nat.min') || eat(c, 'min')) {
        let acc = asNum(atom(c))
        for (const x of asLst(v)) acc = natMin(acc, asNum(x))
        v = acc
        continue
      }
      if (eat(c, 'lxor')) {
        let acc = asNum(atom(c))
        for (const x of asLst(v)) acc = lxor(acc, asNum(x))
        v = acc
        continue
      }
      const f = parseFunArg(c, 'val')
      let acc: Val = atom(c)
      for (const x of asLst(v)) acc = applyFold(f, acc, x)
      v = acc
      continue
    }
    // Lean `(xs).foldr (fun d a => …) init` — element first, then accumulator, right-to-left.
    if (eat(c, '.foldr')) {
      ws(c)
      if (eat(c, '(· + ·)')) {
        v = listFoldlAdd(asLst(v), asNum(atom(c)))
        continue
      }
      if (eat(c, '(· * ·)')) {
        v = listFoldlMul(asLst(v), asNum(atom(c)))
        continue
      }
      const f = parseFunArg(c, 'val')
      const xs = asLst(v)
      let acc: Val = atom(c)
      for (let i = xs.length - 1; i >= 0; i--) acc = applyFoldr(f, xs[i]!, acc)
      v = acc
      continue
    }
    if (eat(c, '.flatMap')) {
      const f = parseFunArg(c, 'val')
      const out: Val[] = []
      for (const x of asLst(v)) out.push(...asLst(f.run(x)))
      v = lst(out)
      continue
    }
    if (eat(c, '.zipWith')) {
      const f = parseFunArg(c, 'val')
      const other = asLst(atom(c))
      const xs = asLst(v)
      const n = min2(xs.length, other.length)
      const out: Val[] = []
      for (let i = 0; i < n; i++) out.push(applyFold(f, xs[i]!, other[i]!))
      v = lst(out)
      continue
    }
    if (eat(c, '.flatten')) {
      const out: Val[] = []
      for (const x of asLst(v)) out.push(...asLst(x))
      v = lst(out)
      continue
    }
    if (eat(c, '.scanl')) {
      const f = parseFunArg(c, 'val')
      v = listScanl(f, atom(c), asLst(v))
      continue
    }
    if (eat(c, '.headD')) {
      const d = atom(c)
      const xs = asLst(v)
      v = xs.length ? xs[0]! : d
      continue
    }
    if (eat(c, '.head?')) {
      const xs = asLst(v)
      v = opt(xs.length ? xs[0]! : null)
      continue
    }
    if (eat(c, '.head!') || eat(c, '.head')) {
      const xs = asLst(v)
      if (!xs.length) throw new Error('head')
      v = xs[0]!
      continue
    }
    if (eat(c, '.tail')) { v = lst(asLst(v).slice(1)); continue }
    if (eat(c, '.countP')) {
      const f = parseFunArg(c, 'bool')
      v = asLst(v).filter((x) => asBool(f.run(x))).length
      continue
    }
    // .getLastD d — the last element, or the default when empty. The mirror of .headD just above, and the one
    // Diagonal.lean's nine_folds_to_zero_and_reflects_to_one needs: the ring closes where the diagonal ends, so the
    // statement asks for the last entry and the first, and without this the theorem carried no independent denial.
    if (eat(c, '.getLastD')) {
      const d = atom(c)
      const xs = asLst(v)
      v = xs.length ? xs[xs.length - 1]! : d
      continue
    }
    if (eat(c, '.getLast!')) {
      const xs = asLst(v)
      if (!xs.length) throw new Error('getLast!')
      v = xs[xs.length - 1]!
      continue
    }
    if (eat(c, '.all')) {
      const f = parseFunArg(c, 'bool')
      v = asLst(v).every((x) => asBool(f.run(x)))
      continue
    }
    if (eat(c, '.any')) {
      const f = parseFunArg(c, 'bool')
      v = asLst(v).some((x) => asBool(f.run(x)))
      continue
    }
    if (eat(c, '.find?')) {
      const f = parseFunArg(c, 'bool')
      const hit = asLst(v).find((x) => asBool(f.run(x)))
      v = opt(hit === undefined ? null : hit)
      continue
    }
    if (eat(c, '.filter')) {
      const f = parseFunArg(c, 'bool')
      v = lst(asLst(v).filter((x) => asBool(f.run(x))))
      continue
    }
    if (eat(c, '.map')) {
      ws(c)
      if (eat(c, 'dzMin')) { v = lst(asLst(v).map((x) => dzMin(asNum(x)))); continue }
      if (eat(c, 'dz')) { v = lst(asLst(v).map((x) => dz(asNum(x)))); continue }
      if (eat(c, 'dbl')) { v = lst(asLst(v).map((x) => dbl(asNum(x)))); continue }
      if (eat(c, 'polar')) { v = lst(asLst(v).map((x) => polarFn(asNum(x)))); continue }
      if (eat(c, 'divZero')) { v = lst(asLst(v).map((x) => divZeroFn(asNum(x)))); continue }
      if (eat(c, 'rowsOf')) { v = lst(asLst(v).map((x) => lst(rowsOf(asNum(x))))); continue }
      if (eat(c, 'res')) { v = lst(asLst(v).map((x) => resFn(asNum(x)))); continue }
      const f = parseFunArg(c, 'val')
      v = lst(asLst(v).map((x) => f.run(x)))
      continue
    }
    if (eat(c, '.zip')) {
      const other = asLst(atom(c))
      const xs = asLst(v)
      const n = min2(xs.length, other.length)
      const out: Val[] = []
      for (let i = 0; i < n; i++) out.push(pair(xs[i]!, other[i]!))
      v = lst(out)
      continue
    }
    if (eat(c, '.drop')) { v = lst(asLst(v).slice(asNum(atom(c)))); continue }
    if (eat(c, '.getLast?')) {
      const xs = asLst(v)
      v = opt(xs.length ? xs[xs.length - 1]! : null)
      continue
    }
    if (eat(c, '.isEmpty')) { v = asLst(v).length === 0; continue }
    if (eat(c, '.natAbs')) { const x = forceScalar(v); v = x < 0 ? -x : x; continue }
    return v
  }
}

const atom = (c: Cursor): Val => {
  ws(c)
  // a numeral: no token below opens with a digit (fast-paths.test), so this is the parse at atom's end, ~130 tries sooner
  if (c.s[c.i]! >= '0' && c.s[c.i]! <= '9') {
    const start = c.i
    while (c.i < c.s.length && c.s[c.i]! >= '0' && c.s[c.i]! <= '9') c.i++
    return postfix(c, numeralOf(c.s.slice(start, c.i)))
  }
  // string literal
  if (c.s[c.i] === '"') {
    c.i++
    let out = ''
    while (c.i < c.s.length && c.s[c.i] !== '"') out += c.s[c.i++]
    if (c.s[c.i] !== '"') throw new Error('unclosed string')
    c.i++
    return postfix(c, out)
  }
  // list literal
  if (eat(c, '[')) {
    const xs: Val[] = []
    ws(c)
    if (!eat(c, ']')) {
      for (;;) {
        xs.push(junction(c))
        ws(c)
        if (eat(c, ']')) break
        if (!eat(c, ',')) throw new Error('list comma')
      }
    }
    return postfix(c, lst(xs))
  }
  if (eat(c, '(')) {
    ws(c)
    if (eat(c, 'fun')) {
      const names = parseFunBinders(c)
      if (!eat(c, '=>')) throw new Error('fun =>')
      const bodyStart = c.i
      let depth = 1
      while (c.i < c.s.length && depth > 0) {
        const ch = c.s[c.i]!
        if (ch === '"') {
          c.i++
          while (c.i < c.s.length && c.s[c.i] !== '"') c.i++
          if (c.i < c.s.length) c.i++
          continue
        }
        if (ch === '(' || ch === '[') depth++
        else if (ch === ')' || ch === ']') depth--
        if (depth > 0) c.i++
      }
      if (depth !== 0) throw new Error('fun paren')
      const body = c.s.slice(bodyStart, c.i)
      c.i++
      return postfix(c, mkFun(names, body, c.env, c.ring, c.expectBool ? 'bool' : 'val'))
    }
    const saveParen = c.i
    const a = junction(c)
    ws(c)
    if (eat(c, ',')) {
      const b = junction(c)
      ws(c)
      if (eat(c, ',')) {
        const d = junction(c)
        if (!eat(c, ')')) throw new Error('unclosed')
        return postfix(c, pair(a, pair(b, d)))
      }
      if (!eat(c, ')')) throw new Error('unclosed')
      return postfix(c, pair(a, b))
    }
    // `(Nat.gcd a 9 == 1)` / `((c == 1) || (t == 1))` — junction stops before `==`/`||`/`∧`; reparse as bool.
    if (c.s.startsWith('==', c.i) || c.s.startsWith('!=', c.i) || c.s.startsWith('<=', c.i) || c.s.startsWith('>=', c.i)
      || c.s.startsWith('≠', c.i) || c.s.startsWith('≤', c.i) || c.s.startsWith('≥', c.i)
      || c.s.startsWith('<', c.i) || c.s.startsWith('>', c.i) || c.s.startsWith('=', c.i)
      || c.s.startsWith('||', c.i) || c.s.startsWith('∨', c.i) || c.s.startsWith('∧', c.i)
      || (typeof a === 'boolean' && c.s.startsWith('&&', c.i))) {
      c.i = saveParen
      const bv = boolProp(c)
      if (!eat(c, ')')) throw new Error('unclosed')
      return postfix(c, bv)
    }
    if (!eat(c, ')')) throw new Error('unclosed')
    return postfix(c, a)
  }
  if (eat(c, '-')) return postfix(c, -asNum(atom(c)))
  if (eat(c, '¬') || (c.s.startsWith('!', c.i) && !c.s.startsWith('!=', c.i) && (c.i++, true))) {
    return postfix(c, !asBool(atom(c)))
  }
  if (eat(c, 'true')) return postfix(c, true)
  if (eat(c, 'false')) return postfix(c, false)
  if (eat(c, 'if')) {
    const cond = boolProp(c)
    if (!eat(c, 'then')) throw new Error('if then')
    // Value arms (`then 1 else 0`) vs Bool arms (`then a == b else c == d`).
    const save = c.i
    const prev = c.expectBool
    c.expectBool = false
    try {
      const t = junction(c)
      if (eat(c, 'else')) {
        const e = junction(c)
        c.expectBool = prev
        return postfix(c, cond ? t : e)
      }
    } catch { /* fall through to Bool arms */ }
    c.i = save
    c.expectBool = prev
    const t = boolProp(c)
    if (!eat(c, 'else')) throw new Error('if else')
    const e = boolProp(c)
    return postfix(c, cond ? t : e)
  }
  // Named apps — longer tokens before prefixes.
  if (eat(c, 'Nat.gcd')) return postfix(c, natGcd(asNum(atom(c)), asNum(atom(c))))
  if (eat(c, 'Nat.lcm')) return postfix(c, natLcm(asNum(atom(c)), asNum(atom(c))))
  if (eat(c, 'Nat.min') || eat(c, 'min')) {
    let v: Val = fun((a) => fun((b) => natMin(asNum(a), asNum(b))))
    while (isFun(v)) {
      ws(c)
      const argSave = c.i
      try { v = asFun(v).run(atom(c)) } catch { c.i = argSave; break }
    }
    return postfix(c, v)
  }
  if (eat(c, 'Nat.max') || eat(c, 'max')) {
    let v: Val = fun((a) => fun((b) => natMax(asNum(a), asNum(b))))
    while (isFun(v)) {
      ws(c)
      const argSave = c.i
      try { v = asFun(v).run(atom(c)) } catch { c.i = argSave; break }
    }
    return postfix(c, v)
  }
  if (eat(c, 'Nat.ble')) return postfix(c, asNum(atom(c)) <= asNum(atom(c)))
  if (eat(c, 'Nat.blt') || eat(c, 'blt')) return postfix(c, asNum(atom(c)) < asNum(atom(c)))
  if (eat(c, 'Int.ofNat')) return postfix(c, forceScalar(atom(c)))
  // Int.toNat — a negative integer reads as 0, Lean's own definition
  if (eat(c, 'Int.toNat')) { const x = forceScalar(atom(c)); return postfix(c, x < 0 ? 0 : x) }
  if (eat(c, 'Nat')) {
    if (!eat(c, '(')) throw new Error('Nat')
    const save = c.ring
    c.ring = 'Nat'
    const v = junction(c)
    c.ring = save
    if (!eat(c, ')')) throw new Error('Nat)')
    return postfix(c, v)
  }
  if (eat(c, 'Int')) {
    if (!eat(c, '(')) throw new Error('Int')
    const save = c.ring
    c.ring = 'Int'
    const v = junction(c)
    c.ring = save
    if (!eat(c, ')')) throw new Error('Int)')
    return postfix(c, v)
  }
  if (eat(c, 'decide')) {
    if (!eat(c, '(')) throw new Error('decide')
    const v = boolProp(c)
    if (!eat(c, ')')) throw new Error('decide)')
    return postfix(c, v)
  }
  if (eat(c, 'List.zipWith')) {
    const f = parseFunArg(c, 'val')
    const xs = asLst(atom(c))
    const ys = asLst(atom(c))
    const n = min2(xs.length, ys.length)
    const out: Val[] = []
    for (let i = 0; i < n; i++) out.push(applyFold(f, xs[i]!, ys[i]!))
    return postfix(c, lst(out))
  }
  if (eat(c, 'List.zip')) {
    const xs = asLst(atom(c))
    const ys = asLst(atom(c))
    const n = min2(xs.length, ys.length)
    const out: Val[] = []
    for (let i = 0; i < n; i++) out.push(pair(xs[i]!, ys[i]!))
    return postfix(c, lst(out))
  }
  // nthI xs i — the axiom-free list indexer this tree uses in place of List.getD, which routes through propext.
  // Mirrors lean-gen's NTH_DEF exactly, INCLUDING the out-of-range answer: Lean's definition returns 0 for [] and
  // for an index past the end, so a reader that threw or returned undefined would disagree with the kernel on the
  // boundary rather than on the content. Recognising the name in the gate without implementing it here is what
  // left five PlanckLattice theorems evaluable-but-undecided, which is the honest half of a leg and not a leg.
  if (eat(c, 'nthI')) {
    const xs = asLst(atom(c))
    const i = asNum(atom(c))
    const v = i >= 0 && i < xs.length ? xs[i]! : 0
    return postfix(c, v)
  }
  if (eat(c, 'mergeIdx')) {
    const fuel = asNum(atom(c))
    const xs = asLst(atom(c)).map(asNum)
    const ys = asLst(atom(c)).map(asNum)
    return postfix(c, lst(mergeIdx(fuel, xs, ys)))
  }
  if (eat(c, "List.range'")) return postfix(c, lst(listRangeFrom(asNum(atom(c)), asNum(atom(c)))))
  if (eat(c, 'List.range')) return postfix(c, lst(listRange(asNum(atom(c)))))
  if (eat(c, 'List.replicate') || eat(c, 'replicate')) {
    const n = asNum(atom(c))
    return postfix(c, lst(listReplicate(n, atom(c))))
  }
  if (eat(c, 'List.foldl')) {
    const f = parseFunArg(c, 'val')
    let acc: Val = atom(c)
    for (const x of asLst(atom(c))) acc = applyFold(f, acc, x)
    return postfix(c, acc)
  }
  if (eat(c, 'List.foldr')) {
    const f = parseFunArg(c, 'val')
    let acc: Val = atom(c)
    const xs = asLst(atom(c))
    for (let i = xs.length - 1; i >= 0; i--) acc = applyFoldr(f, xs[i]!, acc)
    return postfix(c, acc)
  }
  if (eat(c, 'List.scanl')) {
    const f = parseFunArg(c, 'val')
    return postfix(c, listScanl(f, atom(c), asLst(atom(c))))
  }
  if (eat(c, 'List.Pairwise') || eat(c, 'Pairwise')) {
    ws(c)
    if (!eat(c, '(· < ·)')) throw new Error('Pairwise')
    const xs = asLst(atom(c))
    let ok = true
    for (let i = 0; i + 1 < xs.length; i++) if (!(asNum(xs[i]!) < asNum(xs[i + 1]!))) ok = false
    return postfix(c, ok)
  }
  if (eat(c, 'List.map')) {
    const f = parseFunArg(c, 'val')
    return postfix(c, lst(asLst(atom(c)).map((x) => f.run(x))))
  }
  if (eat(c, 'List.sum')) return postfix(c, listSum(asLst(atom(c))))
  if (eat(c, 'List.reverse')) return postfix(c, lst(listReverse(asLst(atom(c)))))
  if (eat(c, 'lxor')) {
    let v: Val = fun((a) => fun((b) => lxor(asNum(a), asNum(b))))
    while (isFun(v)) {
      ws(c)
      const argSave = c.i
      try { v = asFun(v).run(atom(c)) } catch { c.i = argSave; break }
    }
    return postfix(c, v)
  }
  if (eat(c, 'pop')) return postfix(c, pop(asNum(atom(c))))
  if (eat(c, 'wt')) return postfix(c, pop(asNum(atom(c))))
  if (eat(c, 'rowsOf')) return postfix(c, lst(rowsOf(asNum(atom(c)))))
  if (eat(c, 'preOf')) {
    ws(c)
    let f: ((n: number) => number) | null = null
    if (eat(c, 'dz')) f = dz
    else if (eat(c, 'dbl')) f = dbl
    else throw new Error('preOf')
    const save = c.i
    try {
      return postfix(c, preOf(f, asNum(atom(c))))
    } catch {
      c.i = save
      // Partial `preOf dz` — sealed as `.map (preOf dz)`.
      return postfix(c, fun((x) => preOf(f!, asNum(x))))
    }
  }
  if (eat(c, 'commission')) return postfix(c, commission(asNum(atom(c))))
  if (eat(c, 'unverified')) return postfix(c, unverifiedFn(asNum(atom(c)), asNum(atom(c))))
  if (eat(c, 'verified')) return postfix(c, verifiedFn(asNum(atom(c)), asNum(atom(c))))
  if (eat(c, 'dzMin')) return postfix(c, dzMin(asNum(atom(c))))
  if (eat(c, 'dz')) {
    const save = c.i
    try { return postfix(c, dz(asNum(atom(c)))) } catch { c.i = save; return postfix(c, fun((x) => dz(asNum(x)))) }
  }
  if (eat(c, 'dbl')) {
    const save = c.i
    try { return postfix(c, dbl(asNum(atom(c)))) } catch { c.i = save; return postfix(c, fun((x) => dbl(asNum(x)))) }
  }
  if (eat(c, 'divZero')) {
    const save = c.i
    try { return postfix(c, divZeroFn(asNum(atom(c)))) } catch { c.i = save; return postfix(c, fun((x) => divZeroFn(asNum(x)))) }
  }
  if (eat(c, 'polar')) {
    const save = c.i
    try { return postfix(c, polarFn(asNum(atom(c)))) } catch { c.i = save; return postfix(c, fun((x) => polarFn(asNum(x)))) }
  }
  if (eat(c, 'ap')) return postfix(c, apFn(asNum(atom(c)), asNum(atom(c)), asNum(atom(c))))
  if (eat(c, 'carries9')) return postfix(c, carries9Fn(asNum(atom(c)), asNum(atom(c))))
  if (eat(c, 'saltConv')) return postfix(c, saltConvFn(asNum(atom(c)), asNum(atom(c))))
  if (eat(c, 'saltSeq')) return postfix(c, saltSeqFn(asNum(atom(c)), asNum(atom(c))))
  if (eat(c, 'invB')) return postfix(c, invBFn(asNum(atom(c))))
  if (eat(c, 'sig')) return postfix(c, sigFn(asPair(atom(c))))
  if (eat(c, 'tau')) return postfix(c, tauFn(asPair(atom(c))))
  if (eat(c, 'kap')) return postfix(c, kapFn(asPair(atom(c))))
  if (eat(c, 'tour')) return postfix(c, lst(TOUR.slice()))
  if (eat(c, 'caps')) return postfix(c, lst(CAPS.slice()))
  if (eat(c, 'agl')) return postfix(c, lst(AGL.slice()))
  if (eat(c, 'words')) return postfix(c, lst(WORDS.slice()))
  if (eat(c, 'av')) return postfix(c, avFn(asNum(atom(c))))
  if (eat(c, 'bv')) return postfix(c, bvFn(asNum(atom(c))))
  if (eat(c, 'comp')) return postfix(c, compFn(asNum(atom(c)), asNum(atom(c))))
  if (eat(c, 'fibCycle')) return postfix(c, fibCycleFn(asNum(atom(c)), asLst(atom(c)), asNum(atom(c))))
  if (eat(c, 'units9')) return postfix(c, lst(UNITS9.slice()))
  if (eat(c, 'units')) return postfix(c, lst(UNITS.slice()))
  if (eat(c, 'lp')) return postfix(c, lpFn(asNum(atom(c)), asNum(atom(c)), asNum(atom(c))))
  if (eat(c, 'lrem')) return postfix(c, lremFn(asNum(atom(c)), asNum(atom(c)), asNum(atom(c))))
  if (eat(c, 'lnp')) return postfix(c, lnpFn(asNum(atom(c)), asNum(atom(c)), asNum(atom(c))))
  if (eat(c, 'lr')) return postfix(c, lrFn(asNum(atom(c)), asNum(atom(c)), asNum(atom(c))))
  if (eat(c, 'flag')) return postfix(c, flagFn(asNum(atom(c)), asNum(atom(c)), asNum(atom(c))))
  if (eat(c, 'accept')) return postfix(c, acceptFn(asNum(atom(c)), asNum(atom(c))))
  if (eat(c, 'dfold')) return postfix(c, dfoldFn(asLst(atom(c))))
  if (eat(c, 'forged')) return postfix(c, forgedFn(asNum(atom(c)), asNum(atom(c))))
  if (eat(c, 'claimsOf')) return postfix(c, claimsOfFn(asNum(atom(c)), asLst(atom(c))))
  if (eat(c, 'doubleSpent')) return postfix(c, doubleSpentFn(asNum(atom(c)), asLst(atom(c))))
  if (eat(c, 'voteOk')) return postfix(c, voteOkFn(asNum(atom(c)), asNum(atom(c))))
  if (eat(c, 'cleanAudit')) return postfix(c, cleanAuditFn(asNum(atom(c)), asNum(atom(c)), asNum(atom(c))))
  if (eat(c, 'lists')) return postfix(c, lst(LISTS.slice()))
  if (eat(c, 'andB')) return postfix(c, andBFn(asNum(atom(c)), asNum(atom(c))))
  if (eat(c, 'orB')) return postfix(c, orBFn(asNum(atom(c)), asNum(atom(c))))
  if (eat(c, 'notB')) return postfix(c, notBFn(asNum(atom(c))))
  if (eat(c, 'nandB')) return postfix(c, nandBFn(asNum(atom(c)), asNum(atom(c))))
  if (eat(c, 'mul9')) return postfix(c, mul9Fn(asNum(atom(c)), asNum(atom(c))))
  if (eat(c, 'isSub')) {
    const save = c.i
    try { return postfix(c, isSubFn(asLst(atom(c)))) }
    catch { c.i = save; return postfix(c, fun((x) => isSubFn(asLst(x)))) }
  }
  if (eat(c, 'gap')) return postfix(c, gapFn(asNum(atom(c)), asNum(atom(c))))
  if (eat(c, 'dist')) return postfix(c, distFn(asNum(atom(c)), asNum(atom(c))))
  if (eat(c, 'fullest')) return postfix(c, fullestFn(asNum(atom(c)), asNum(atom(c))))
  if (eat(c, 'orbits')) return postfix(c, lst(ORBITS.slice()))
  if (eat(c, 'seatCases')) return postfix(c, lst(SEAT_CASES.slice()))
  if (eat(c, 'VE')) return postfix(c, lst(VE_LIST.slice()))
  if (eat(c, 'n2')) return postfix(c, n2Fn(asPair(atom(c))))
  if (eat(c, 'dd')) return postfix(c, ddFn(asPair(atom(c)), asPair(atom(c))))
  if (eat(c, 'some')) return postfix(c, opt(atom(c)))
  if (eat(c, 'res')) return postfix(c, resFn(asNum(atom(c))))
  // nthI — the SAME operation as nth under the name the Int-lattice wings use: indexed access with 0 out of range,
  // which is exactly listNth. PlanckLattice defines it by pattern-matching recursion, so simpleDefs skips it (by
  // design — KNOWN_DEFS gives recursive helpers their meaning), and KNOWN_DEFS cannot hold it either, because its
  // signature is (number[]) => number and nthI takes a LIST and an index. It therefore fell through both roads and
  // five sealed theorems lost their falsifier leg: mint-gate refuses a deposit over any theorem whose denial nobody
  // can state, and bisecting the four PlanckLattice laws showed hbarForm, gravForm, combine, coeffs.all and nested
  // lambdas ALL executed — only nthI came back null. One missing name, five undeniable proofs.
  //
  // IT IS EATEN BEFORE `nth`, because `eat` matches a prefix and `nth` would otherwise swallow the `nthI` token and
  // leave a stray `I` — the same ordering `nthR` and `nthS` already rely on.
  if (eat(c, 'nthI')) return postfix(c, listNth(asLst(atom(c)), asNum(atom(c))))
  if (eat(c, 'nthR')) return postfix(c, lst(listNthR(asLst(atom(c)), asNum(atom(c)))))
  if (eat(c, 'nthS')) return postfix(c, listNthS(asLst(atom(c)), asNum(atom(c))))
  if (eat(c, 'nth')) return postfix(c, listNth(asLst(atom(c)), asNum(atom(c))))
  if (eat(c, 'installEdges')) return postfix(c, lst(INSTALL_EDGES))
  if (eat(c, 'installNames')) return postfix(c, toStrLst(INSTALL_NAMES))
  if (eat(c, 'installRoutes')) return postfix(c, toStrLst(INSTALL_ROUTES))
  if (eat(c, 'installMeanings')) return postfix(c, toStrLst(INSTALL_MEANINGS))
  if (eat(c, 'bfsOrder')) return postfix(c, toNatLst(BFS_ORDER))
  if (eat(c, 'invOrder')) return postfix(c, toNatLst(INV_ORDER))
  if (eat(c, 'bootPages')) return postfix(c, lst(BOOT_PAGES))
  if (eat(c, 'rootfsNibbles')) return postfix(c, lst(ROOTFS_NIBBLES))
  if (eat(c, 'releaseAddress')) return postfix(c, lst(RELEASE_ADDRESS))
  if (eat(c, 'modelContextRows')) return postfix(c, lst(MODEL_CTX_ROWS()))
  if (eat(c, 'modelTransientRows')) return postfix(c, lst(MODEL_TRAN_ROWS()))
  if (eat(c, 'modelUuidCountRows')) return postfix(c, lst(MODEL_UUID_ROWS()))
  // Bare `fun binders => body` — sealed `let fold3 := fun (a b c : Nat) => …`.
  if (eat(c, 'fun')) {
    const bindersStart = c.i
    const names = parseFunBinders(c)
    if (!eat(c, '=>')) throw new Error('fun =>')
    const binderSlice = c.s.slice(bindersStart, c.i - 2)
    const bodyStart = c.i
    const body = finishBareFun(c, names, binderSlice, bodyStart, c.expectBool ? 'bool' : 'val')
    return postfix(c, mkFun(names, body, c.env, c.ring, c.expectBool ? 'bool' : 'val'))
  }
  // Bound variable — apply curried funs by juxtaposition (`fold3 1 2 3`).
  if (c.i < c.s.length && /[A-Za-z_]/.test(c.s[c.i]!)) {
    const save = c.i
    const id = readIdent(c)
    if (c.env.has(id)) {
      let v: Val = c.env.get(id)!
      if (v === UNREADABLE) throw new Error('unreadable def ' + id)
      while (isFun(v)) {
        ws(c)
        const argSave = c.i
        try {
          // A NUMERAL ARGUMENT IS PARSED WITHOUT POSTFIX, because `f 2 [3]` is APPLICATION in Lean and postfix
          // would read the bracket as a slice ON the numeral. That is what it did: a two-parameter definition
          // whose second argument is a list — lawPow 2 [2] — swallowed the list into the first argument, threw,
          // and reported the theorem unreachable. One-argument defs and all-numeral defs were unaffected, which
          // is why it looked like a grammar gap rather than a precedence bug. A postfix on a bare numeral is
          // meaningless anyway: `.length`, `.1` and a slice all want a list or a pair.
          let arg: Val
          if (/[0-9]/.test(c.s[c.i] ?? '')) {
            const numStart = c.i
            while (c.i < c.s.length && c.s[c.i]! >= '0' && c.s[c.i]! <= '9') c.i++
            arg = numeralOf(c.s.slice(numStart, c.i))
          } else arg = atom(c)
          v = asFun(v).run(arg)
        } catch {
          c.i = argSave
          break
        }
      }
      return postfix(c, v)
    }
    c.i = save
  }
  const start = c.i
  while (c.i < c.s.length && c.s[c.i]! >= '0' && c.s[c.i]! <= '9') c.i++
  if (c.i === start) throw new Error('expected a numeral')
  return postfix(c, numeralOf(c.s.slice(start, c.i)))
}

/** `++` appends lists; `::` cons — sealed Wave census / Editor forms. */
const append = (c: Cursor): Val => {
  let v = atom(c)
  for (;;) {
    ws(c)
    if (eat(c, '++')) { v = lst(asLst(v).concat(asLst(atom(c)))); continue }
    if (eat(c, '::')) { v = lst([v, ...asLst(atom(c))]); continue }
    return v
  }
}

const power = (c: Cursor): Val => {
  const base = append(c)
  if (!eat(c, '^')) return base
  const exp = asNum(power(c))
  const b = forceScalar(base)
  if (typeof b === 'bigint') {
    const r = b ** BigInt(trunc(exp))
    return (r <= BigInt(Number.MAX_SAFE_INTEGER) && r >= BigInt(Number.MIN_SAFE_INTEGER)) ? Number(r) : r
  }
  return pow(b, exp)
}
const product = (c: Cursor): Val => {
  let v = power(c)
  for (;;) {
    ws(c)
    if (eat(c, '*')) v = mulScalar(forceScalar(v), forceScalar(power(c)))
    else if (eat(c, '%')) {
      const d = asNum(power(c))
      if (isPow(v)) { v = modPow(v.b, v.e, d, c.ring); continue }
      // A PARENTHESISED POWER ARRIVES AS A BIGINT, AND REDUCING IT IS ARITHMETIC, NOT AN OVERFLOW. `a ^ n % m`
      // keeps its Pow and takes the fused modular route; `(a ^ n) % m` does not, because leaving the paren forces
      // the power to a scalar — and asNum then refused the bigint. The refusal read as "the grammar cannot decide
      // this", and the answer was to narrow the theorem's exponent domain from 30 to 11 so the value stayed under
      // 2^53. That was shrinking a claim to fit an instrument that was already exact three lines away. The modulus
      // of a big integer is small; only the intermediate was ever large.
      const x = forceScalar(v)
      if (typeof x === 'bigint') {
        const m = BigInt(d === 0 ? 0 : d < 0 ? -d : d)
        v = m === 0n ? Number(x) : Number(((x % m) + m) % m)
      } else v = emod(x, d, c.ring)
    } else if (eat(c, '/')) {
      v = divScalar(forceScalar(isPow(v) ? forceScalar(v) : v), forceScalar(power(c)), c.ring)
    } else return isPow(v) ? forceScalar(v) : v
  }
}
function sum(c: Cursor): Val {
  let v = product(c)
  for (;;) {
    ws(c)
    if (eat(c, '+')) v = addScalar(forceScalar(v), forceScalar(product(c)))
    else if (c.s.startsWith('-', c.i)) { c.i++; v = ringSub(forceScalar(v), forceScalar(product(c)), c.ring) }
    else return v
  }
}

const parseLetBinders = (c: Cursor): string[] => {
  const names: string[] = []
  for (;;) {
    ws(c)
    if (c.s.startsWith(':=', c.i) || c.s.startsWith(':', c.i)) break
    if (eat(c, '(')) {
      for (;;) {
        ws(c)
        if (eat(c, ')')) break
        if (eat(c, ':')) {
          let d = 1
          while (c.i < c.s.length && d > 0) {
            const ch = c.s[c.i]!
            if (ch === '(' || ch === '[') d++
            else if (ch === ')') {
              d--
              if (d === 0) break
            } else if (ch === ']') d--
            c.i++
          }
          if (!eat(c, ')')) throw new Error('let binder)')
          break
        }
        names.push(readBinderName(c))
      }
      continue
    }
    if (c.i < c.s.length && /[A-Za-z_]/.test(c.s[c.i]!)) {
      names.push(readBinderName(c))
      continue
    }
    break
  }
  return names
}

const parseLetValue = (c: Cursor): Val => {
  ws(c)
  if (c.s.startsWith(':=', c.i) || c.s.startsWith(':', c.i)) {
    if (!eat(c, ':=')) {
      if (!eat(c, ':')) throw new Error('let :=')
      skipType(c)
      if (!eat(c, ':=')) throw new Error('let :=')
    }
    const saveBool = c.expectBool
    c.expectBool = false
    try { return junction(c) } finally { c.expectBool = saveBool }
  }
  const params = parseLetBinders(c)
  if (!params.length) throw new Error('let binders')
  ws(c)
  let retType = ''
  if (!c.s.startsWith(':=', c.i) && eat(c, ':')) {
    ws(c)
    const typeStart = c.i
    skipType(c)
    retType = c.s.slice(typeStart, c.i).trim()
  }
  if (!eat(c, ':=')) throw new Error('let :=')
  const isBool = retType === 'Bool'
  const fnRing: Ring = retType === 'Int' ? 'Int' : c.ring
  ws(c)
  const bodyStart = c.i
  const probeEnv: Env = new Map(c.env)
  for (const p of params) if (p !== '_') probeEnv.set(p, 0)
  const probe: Cursor = { s: c.s, i: bodyStart, env: probeEnv, ring: fnRing, expectBool: isBool }
  const atBoundary = (cur: Cursor): boolean => {
    ws(cur)
    return cur.i >= cur.s.length || cur.s[cur.i] === ';' || cur.s[cur.i] === ')'
  }
  let end = -1
  try {
    if (isBool) {
      boolProp(probe)
      if (!atBoundary(probe)) {
        probe.i = bodyStart
        probe.env = new Map(probeEnv)
        junction(probe)
      }
    } else {
      junction(probe)
    }
    if (probe.i > bodyStart && atBoundary(probe)) end = probe.i
  } catch { /* fall back to scanFunBody below */ }
  if (end < 0) end = scanFunBody(c.s, bodyStart)
  const body = c.s.slice(bodyStart, end)
  c.i = end
  return mkFun(params, body, new Map(c.env), fnRing, isBool ? 'bool' : 'val')
}

/** `&&` is Lean Bool and — sealed publish_gate_is_conjunction. */
function junction(c: Cursor): Val {
  ws(c)
  if (eat(c, 'let')) {
    const name = readIdent(c)
    const val = parseLetValue(c)
    if (!eat(c, ';') && !letSemiOptional(c)) throw new Error('let ;')
    c.env.set(name, val)
    ws(c)
    const tailSave = c.i
    const prevBool = c.expectBool
    c.expectBool = true
    try {
      const v = boolProp(c)
      ws(c)
      if (eat(c, ';')) {
        ws(c)
        if (c.i >= c.s.length || c.s.startsWith('((List.range', c.i)) {
          if (c.i < c.s.length) c.i--
          c.expectBool = prevBool
          return v
        }
        c.expectBool = prevBool
        return junction(c)
      }
      c.expectBool = prevBool
      return v
    } catch {
      c.i = tailSave
      c.expectBool = prevBool
      return junction(c)
    }
  }
  let v = sum(c)
  for (;;) {
    ws(c)
    // Value-level Bool `&&`/`||` (sealed conjunction gates). Inside `expectBool` fun/prop bodies,
    // `||`/`&&` belong to boolProp — otherwise `p || !p` is eaten here and `!` never parses.
    if (!c.expectBool && typeof v === 'boolean' && eat(c, '&&')) {
      const r = sum(c)
      if (typeof r !== 'boolean') throw new Error('&&')
      v = v && r
      continue
    }
    if (!c.expectBool && typeof v === 'boolean' && eat(c, '||')) {
      const r = sum(c)
      if (typeof r !== 'boolean') throw new Error('||')
      v = v || r
      continue
    }
    return v
  }
}

/** Lean `a ∣ b` on Nat and Int: some k with b = a * k, so `0 ∣ b` holds exactly when b = 0 */
const divides = (a: number | bigint, b: number | bigint): boolean => {
  const aa = typeof a === 'bigint' ? a : BigInt(trunc(a))
  const bb = typeof b === 'bigint' ? b : BigInt(trunc(b))
  return aa === 0n ? bb === 0n : bb % aa === 0n
}

const compare = (c: Cursor): boolean => {
  const l = junction(c); ws(c)
  const cmpNum = (op: (a: number | bigint, b: number | bigint) => boolean): boolean => {
    const r = junction(c)
    const a = forceScalar(l)
    const b = forceScalar(r)
    if (typeof a === 'bigint' || typeof b === 'bigint') {
      const aa = typeof a === 'bigint' ? a : BigInt(a)
      const bb = typeof b === 'bigint' ? b : BigInt(b)
      return op(aa, bb)
    }
    return op(a, b)
  }
  // TWO-CHARACTER OPS BEFORE THEIR PREFIXES — `<=` must win over `<`; `==`/`!=` are Lean Bool eq.
  if (eat(c, '<=')) return cmpNum((a, b) => a <= b)
  if (eat(c, '>=')) return cmpNum((a, b) => a >= b)
  if (eat(c, '≤')) return cmpNum((a, b) => a <= b)
  if (eat(c, '≥')) return cmpNum((a, b) => a >= b)
  if (eat(c, '≠')) return !deepEq(l, junction(c))
  if (eat(c, '!=')) return !deepEq(l, junction(c))
  if (eat(c, '==')) {
    if (typeof l === 'boolean') return l === boolExpr(c)
    return deepEq(l, junction(c))
  }
  // membership on a List is by equality, as Lean decides `∈` on a list of a type with decidable equality
  if (eat(c, '∈')) return asLst(junction(c)).some((x) => deepEq(l, x))
  if (eat(c, '∉')) return !asLst(junction(c)).some((x) => deepEq(l, x))
  if (eat(c, '∣')) return divides(forceScalar(l), forceScalar(junction(c)))
  if (eat(c, '<')) return cmpNum((a, b) => a < b)
  if (eat(c, '>')) return cmpNum((a, b) => a > b)
  if (eat(c, '=')) return deepEq(l, junction(c))
  // bare boolean proposition — `.Nodup`, `.contains`, `.all`, `true`, `if`
  if (typeof l === 'boolean') return l
  throw new Error('expected a comparison')
}

/** Bool `||` over comparisons — sealed Fermat / filter predicates. Always parse both sides. */
function boolExpr(c: Cursor): boolean {
  let v = compare(c)
  for (;;) {
    ws(c)
    if (!eat(c, '||')) return v
    const r = compare(c)
    v = v || r
  }
}

/** Fun-body propositions: `let`, `¬`/`!`, `∧`/`&&`/`||`, and parenthesised chains. */
const cmpContinues = (c: Cursor): boolean => {
  ws(c)
  return c.s.startsWith('==', c.i) || c.s.startsWith('!=', c.i) || c.s.startsWith('<=', c.i) || c.s.startsWith('>=', c.i)
    || c.s.startsWith('≠', c.i) || c.s.startsWith('≤', c.i) || c.s.startsWith('≥', c.i)
    || c.s.startsWith('<', c.i) || c.s.startsWith('>', c.i)
    || (c.s.startsWith('=', c.i) && !c.s.startsWith('=>', c.i))
}
function boolAtom(c: Cursor): boolean {
  ws(c)
  if (eat(c, '¬') || (c.s.startsWith('!', c.i) && !c.s.startsWith('!=', c.i) && (c.i++, true))) return !boolAtom(c)
  if (eat(c, '∀')) return forallProp(c)
  const save = c.i
  if (eat(c, '(')) {
    try {
      const v = boolProp(c)
      if (eat(c, ')')) {
        if (cmpContinues(c)) c.i = save
        else return v
      }
    } catch { /* fall through */ }
    c.i = save
  }
  return compare(c)
}
function boolProp(c: Cursor): boolean {
  const prev = c.expectBool
  c.expectBool = true
  try {
    ws(c)
    if (eat(c, 'let')) {
      const name = readIdent(c)
      const val = parseLetValue(c)
      if (!eat(c, ';') && !letSemiOptional(c)) throw new Error('let ;')
      c.env.set(name, val)
      return boolProp(c)
    }
    let v = boolAtom(c)
    for (;;) {
      ws(c)
      if (eat(c, '∧') || eat(c, '&&')) { v = boolAtom(c) && v; continue }
      if (eat(c, '∨') || eat(c, '||')) { v = boolAtom(c) || v; continue }
      return v
    }
  } finally {
    c.expectBool = prev
  }
}

/** A conjunct is either a parenthesised comparison — `(2 * 21 = 42)` — or a bare one. The parenthesis is
 *  ambiguous: `(a + b)` is arithmetic and `(a = b)` is a comparison, and only trying tells you which. The first
 *  version handled only the arithmetic reading, so every statement written as a chain of parenthesised
 *  comparisons came back UNREADABLE — 179 of them, silently moved into "unreached" where they looked like
 *  statements too complex for this instrument rather than statements it had a bug about. Backtrack instead.
 *
 *  `¬` is propositional negation (Lean ¬), tighter than ∧: `¬(1 < 1)` and `(¬ (18 >= 100))` are sealed forms
 *  that stayed unreached for one character until this reader ate them. */
/** A `∀` over a finite list, read after its `∀`: Lean's bounded binder `∀ x ∈ xs, P` or the spelled-out
 *  `∀ x [: T], x ∈ xs → P`. Both walk the same elements. Any other `∀` (over all of Nat, say) throws, so the
 *  statement stays undecided rather than being checked on a sample. */
function forallProp(c: Cursor): boolean {
  const name = readIdent(c)
  ws(c)
  let xs: Val[]
  if (eat(c, '∈')) {
    xs = asLst(atom(c))
    if (!eat(c, ',')) throw new Error('∀ ∈ ,')
  } else {
    if (eat(c, ':')) { readIdent(c); ws(c) }
    if (!eat(c, ',')) throw new Error('∀ ,')
    ws(c)
    if (c.s.startsWith(name, c.i)) c.i += name.length
    ws(c)
    if (!eat(c, '∈')) throw new Error('∀ ∈')
    xs = asLst(atom(c))
    if (!eat(c, '→')) throw new Error('∀ →')
  }
  const bodyStart = c.i
  // Parse body once to find its end, then evaluate per element from a saved slice.
  const env: Env = new Map(c.env)
  env.set(name, xs[0] ?? 0)
  const probe: Cursor = { s: c.s, i: bodyStart, env, ring: c.ring }
  boolProp(probe)
  const body = c.s.slice(bodyStart, probe.i)
  c.i = probe.i
  return xs.every((x) => {
    const env2: Env = new Map(c.env)
    env2.set(name, x)
    const inner: Cursor = { s: body, i: 0, env: env2, ring: c.ring }
    const v = boolProp(inner)
    ws(inner)
    if (inner.i !== body.length) throw new Error('∀ trailing')
    return v
  })
}

const conjunct = (c: Cursor): boolean => {
  ws(c)
  if (eat(c, '¬') || (c.s.startsWith('!', c.i) && !c.s.startsWith('!=', c.i) && (c.i++, true))) return !conjunct(c)
  if (eat(c, '∀')) return forallProp(c)
  const save = c.i
  if (eat(c, '(')) {
    ws(c)
    // `(fun … => …) arg` — value-level apply, not a parenthesised proposition.
    if (c.s.startsWith('fun', c.i)) {
      c.i = save
      return compare(c)
    }
    // a parenthesis may hold a whole conjunction — `((a = b) ∧ (c = d)) ∧ (e = f)` — so recurse, not just compare.
    // But `(invB 1) == true` is a VALUE in parens, not a finished proposition — backtrack if a comparison continues.
    try {
      const v = conjunction(c)
      if (eat(c, ')')) {
        ws(c)
        if (c.s.startsWith('==', c.i) || c.s.startsWith('!=', c.i) || c.s.startsWith('<=', c.i) || c.s.startsWith('>=', c.i)
          || c.s.startsWith('≠', c.i) || c.s.startsWith('≤', c.i) || c.s.startsWith('≥', c.i)
          || c.s.startsWith('<', c.i) || c.s.startsWith('>', c.i) || (c.s.startsWith('=', c.i) && !c.s.startsWith('=>', c.i))) {
          c.i = save
        } else return v
      }
    } catch { /* not a parenthesised boolean */ }
    c.i = save
  }
  return compare(c)
}

function conjunction(c: Cursor): boolean {
  let v = conjunct(c)
  for (;;) {
    ws(c)
    if (eat(c, '∧') || eat(c, '&&')) { v = conjunct(c) && v; continue }
    if (eat(c, '∨') || eat(c, '||')) { v = conjunct(c) || v; continue }
    return v
  }
}

/** holds(statement) → true, false, or null when it could not be decided here. Three states, never two. */
// MEMOISED ON THE STATEMENT, because the census evaluates the SAME statement once per involution and the cost
// is not spread evenly enough for that to be a rounding error. Measured 2026-09-01 over the whole ledger: the
// median theorem decides in 0.086 ms and the MEAN is 29.65 ms — the distribution is that skewed. Ten statements
// carry 72.9% of a 64 s census, and one of them, four_wire_sorting_needs_five_comparators, costs 14.5 s by
// itself: they are exhaustive combinatorial searches (sorting networks, S4 permutations, Post classes), so they
// are expensive for a legitimate reason and re-deciding them is pure waste.
//
// A pure function of an immutable string, so the memo is sound by construction — same input, same verdict, and
// a statement is never mutated in place. It stores the null verdict too: "this does not evaluate" is an answer
// that costs a parse to reach, and the second caller deserves it as cheaply as the first.
//
// THIS IS THE CROSS-INVOLUTION SAVING, and it is the one the census's own memo leaves unmade. That memo is keyed on
// the involution, so it correctly returns a held answer for a repeat of the SAME census and does nothing at all
// for the next one — yet every census asks holds(t.statement) for every sealed theorem before it asks anything
// about its involution. The statements are the shared work; the involution only decides what happens after.
/** a content digest for the memo key — pure, integer-only, no clock and no Math.*; two different sources
 *  collide only by hash accident, where LENGTH collided by construction */
function digestOf(s: string): string {
  let h = 5381
  for (let i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) >>> 0
  return h.toString(16)
}

const HOLDS = new Map<string, boolean | null>()

// A PERSISTED CACHE IS A RECEIPT ONLY IF ITS KEY IS THE INPUT (2026-09-12). The memo above already keys on
// statement + the wing's digest — the right content address — but it dies with the process, so every
// certification re-decided all 5,367 sealed propositions (a 2 s stack sample sat 100% inside that loop; the
// ledger grew 27x this week and the loop with it). These four exports let gen-falsifiers persist the verdicts it
// computes anyway, keyed identically plus the evaluator's own digest, and let the test seed them back and still
// re-decide a sample for real. Prove once at reconcile; verify at certification; the sample keeps it falsifiable.
/** the memo key, exported so a persisted cache is keyed exactly as the memo is: statement + the WING'S digest */
export const holdsKey = (statement: string, wingSource = ''): string =>
  wingSource ? statement + '\u0000' + digestOf(wingSource) : statement
/** the evaluator's own identity: a cache keyed on this invalidates when these rules change */
export const evaluatorDigestOf = (source: string): string => digestOf(source)
let uncached = 0
/** verdicts COMPUTED rather than served from the memo since process start — the control a cache test needs */
export const holdsUncachedCount = (): number => uncached
/** seed the memo from a persisted cache; a verdict already held is never overwritten. Returns entries taken. */
export function seedHolds(verdicts: Readonly<Record<string, boolean | null>>): number {
  let n = 0
  for (const [k, v] of Object.entries(verdicts)) if (!HOLDS.has(k)) { HOLDS.set(k, v); n += 1 }
  return n
}
/** decide WITHOUT the memo — the sample that keeps a cache honest re-decides for real */
export const reDecide = (statement: string, wingSource = ''): boolean | null => holdsUncached(statement, wingSource)

export function holds(statement: string, wingSource = ''): boolean | null {
  // THE KEY NAMES ITS INPUT (lead 159). This folded the wing source to its LENGTH, so two different wings of
  // equal length shared a verdict and the answer depended on WHICH WAS ASKED FIRST. Measured, both arms:
  // holds('k 1 = 2', 'def k (x : Nat) : Nat := x + 1') is true and correct; the same statement with `x + 9` —
  // identical length — returned TRUE when asked second and FALSE when asked first in a fresh process. A memo
  // whose key paraphrases its input is the same fault as a failure log that does not carry the HEAD it was
  // produced against: it cannot be known stale, only suspected, and it will not be suspected.
  //
  // IT WAS NOT THE BLINDNESS, IT WAS THE DETERMINISM. Fixing this alone changes no coverage. What it changes is
  // that the census stops depending on how it is iterated: with the length key, counting with `.filter` (which
  // evaluates every case) and `.some` (which short-circuits) gave 21 and 18 on identical input, because calling
  // holds more often left the memo in a different state. With this key both give 18. At the unfixed baseline
  // both gave 6 — agreement between two instruments that were equally blind, which is no evidence at all.
  const key = wingSource ? statement + '\u0000' + digestOf(wingSource) : statement
  const memo = HOLDS.get(key)
  if (memo !== undefined || HOLDS.has(key)) return memo as boolean | null
  uncached += 1
  const verdict = holdsUncached(statement, wingSource)
  HOLDS.set(key, verdict)
  return verdict
}

/** the wing's own definitions, as an environment this evaluator can use.
 *
 *  A theorem stated through `pmod` or `lawPow` was unreachable not because the grammar was missing but because
 *  the MEANING was: those definitions live in the wing, and the evaluator only ever saw the statement. Reading
 *  them in is what lets the second implementation recompute the same proposition — which is the whole point of
 *  the leg. Simple defs are evaluated by this same parser; the recursive helpers are given their mathematical
 *  meaning instead of having their recursion parsed, so the wing's algorithm and this one agree by computing the
 *  same function two different ways rather than by sharing an implementation. */
function wingEnv(wingSource: string, ring: Ring): Env {
  const env: Env = new Map()
  if (!wingSource) return env
  for (const [name, fn] of Object.entries(KNOWN_DEFS)) {
    const curried = (got: number[]): Val => ({ t: 'f', run: (x: Val): Val => {
      const n = typeof x === 'bigint' ? Number(x) : x
      if (typeof n !== 'number') throw new Error('non-numeric argument')
      const next = [...got, n]
      const want = KNOWN_ARITY[name] ?? 3
      if (next.length < want) return curried(next)
      const v = fn(next)
      if (v === null) throw new Error('undefined at these arguments')
      return v
    } })
    if (new RegExp('\\b' + name + '\\b').test(wingSource)) env.set(name, curried([]))
  }
  // the BigInt helpers take their arguments whole: a 1,000-bit modulus read as a Number would lose its low digits
  for (const [name, fn] of Object.entries(KNOWN_BIG_DEFS)) {
    const curried = (got: bigint[]): Val => ({ t: 'f', run: (x: Val): Val => {
      const s = forceScalar(x)
      const next = [...got, typeof s === 'bigint' ? s : BigInt(s)]
      if (next.length < (KNOWN_ARITY[name] ?? 3)) return curried(next)
      const v = fn(next)
      if (v === null) throw new Error('undefined at these arguments')
      return v >= BigInt(Number.MIN_SAFE_INTEGER) && v <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(v) : v
    } })
    if (new RegExp('\\bdef ' + name + '\\b').test(wingSource)) env.set(name, curried([]))
  }
  for (const d of simpleDefs(wingSource)) {
    if (env.has(d.name)) continue
    // THE BODY IS EVALUATED IN THE RING THE WING DECLARED FOR IT. This read the OUTER statement's ring, so
    // `def chi (g : Int) : Int := 2 - 2 * g` ran over ℕ, where subtraction saturates: chi 2 came out 0 instead of
    // −2, and `chi 1 - chi 2 = 2` evaluated FALSE on a theorem the kernel had proved. A false verdict on a sealed
    // statement is not a missing leg, it is this evaluator accusing the ledger — and gen-falsifiers treats it that
    // way, refusing to write and blocking the landing. Lean scopes a definition's arithmetic by its own signature;
    // so does this now. WIDENING ONLY: an Int declaration forces Int, and a Nat declaration inherits the caller's
    // ring rather than narrowing it, so nothing among the 4,696 already-reachable propositions moves.
    const bodyRing: Ring = d.ring === 'Int' ? 'Int' : ring
    const evalBody = (src: string, inner: Env): Val => {
      // a Prop body (`∀ g ∈ xs, …`, `a ∣ b`, Bool `||` over `==`) throws as a value and is read as a proposition
      try {
        const c: Cursor = { s: src, i: 0, env: inner, ring: bodyRing }
        const v = junction(c)
        ws(c)
        if (c.i === src.length) return v
      } catch { /* read as a proposition below */ }
      // junction stops before `==`/`=` — Bool defs (`reassembles n := (nibbles n).foldr … == n`) are propositions.
      return boolProp({ s: src, i: 0, env: inner, ring: bodyRing })
    }
    const build = (got: Val[]): Val => ({ t: 'f', run: (x: Val): Val => {
      const next = [...got, x]
      if (next.length < d.params.length) return build(next)
      const inner: Env = new Map(env)
      d.params.forEach((pname, k) => inner.set(pname, next[k]!))
      return evalBody(stripAscriptions(stripComments(d.body)), inner)
    } })
    // A NULLARY DEF IS A VALUE, NOT A FUNCTION (lead 159). Both arms of this ternary were IDENTICAL — the
    // nullary case was plainly meant to differ and did not, so `def agl : List Nat := [9,10,…]` was bound as a
    // function and every theorem stated through it read a stale shape. Measured: mutating agl's list to create a
    // duplicate left `agl.eraseDups.length = 54` TRUE, while the same mutation as a bare literal was caught
    // (54 → 53). This is the blindness: 6 of 89 used def→theorem pairs caught a body mutation before, 18 after.
    if (d.params.length > 0) { env.set(d.name, build([])); continue }
    // a nullary def is evaluated here, so one that cannot be read binds UNREADABLE, which throws where it is
    // read: only the statements that name it stay undecided, never the whole wing
    let value: Val
    try { value = evalBody(stripAscriptions(stripComments(d.body)), env) } catch { value = UNREADABLE }
    env.set(d.name, value)
  }
  return env
}

function holdsUncached(statement: string, wingSource = ''): boolean | null {
  const cleaned = desugarFinForall(stripComments(statement))
  if (!evaluable(cleaned, wingSource)) return null
  const src = stripAscriptions(cleaned)
  // Lean elaborates the whole chain as Int once any `: Int` ascription appears (expected type); Nat otherwise.
  // THE RING IS WHAT THE OPERANDS ARE, NOT WHAT THE TEXT SAYS. This asked only whether the word `Int` appeared in
  // the statement — so a statement whose every value is Int-valued, reached through wing defs, read as Nat and its
  // subtraction saturated. Measured: a_combination_exists_exactly_when_its_exponents_share_parity names hbarForm,
  // gravForm and nthI (all declared `: Int` in PlanckLattice) and never the word Int, so `(h - g) % 2` computed
  // 0 - 3 = 0 instead of −3, and 0 % 2 = 0 instead of Lean's Int.emod −3 % 2 = 1. The parity flipped and the
  // evaluator called a kernel-proved theorem FALSE — the same defect as the `chi` ring, one level up: that fix
  // carried a def's declared ring into its BODY, and this carries it into the STATEMENT that calls the def.
  //
  // DERIVED FROM THE WING'S OWN SIGNATURES, never from a list: simpleDefs already reads each def's declared return
  // ring, so a statement naming any Int-declared def it can see is evaluated in ℤ. Widening only — Nat stays the
  // default, so nothing already decidable narrows.
  const intDefs = wingSource
    ? simpleDefs(wingSource).filter((d) => d.ring === 'Int').map((d) => d.name)
    : []
  const namesAnIntDef = intDefs.some((n) => new RegExp('\\b' + n + '\\b').test(statement))
  const ring: Ring = /\bInt\b/.test(statement) || namesAnIntDef ? 'Int' : 'Nat'
  try {
    const c: Cursor = { s: src, i: 0, env: wingEnv(wingSource, ring), ring }
    const v = conjunction(c)
    ws(c)
    if (c.i === src.length) return v
    // Bare `(fun … => …) arg` or `let …; …` with no top-level ∧ — still a decidable Bool.
    c.i = 0
    c.env = wingEnv(wingSource, ring)
    const j = junction(c)
    ws(c)
    if (c.i === src.length && typeof j === 'boolean') return j
    return null
  } catch (e) {
    // THE SWALLOWED THROW IS WHY FOUR BUGS LOOKED LIKE A GRAMMAR GAP. A statement that fails to PARSE and one the
    // grammar genuinely cannot express both arrive here as null, and null is reported to the operator as "the
    // evaluator's grammar cannot decide these". Four separate defects — the wrong return-type call, a body scan
    // that ate a doc comment, a fold given a bare function name, and a missing wing environment — each wore that
    // sentence while being an ordinary bug three lines away. The diagnostic stays, behind a flag, because the
    // next one will wear it too.
    // @non-harmonic: reads an environment flag. It gates PRINTING only — the returned verdict is null either
    // way, so no theorem's decision depends on the host. Without it a parse failure and a genuine grammar
    // limit are indistinguishable from outside, which is exactly how four bugs hid behind one honest-
    // sounding sentence in a single session.
    if (process.env.UUIDNA_HOLDS_DEBUG) console.error('holds threw: ' + String(e))
    return null
  }
}

/** Apply an involution to the ELEMENTS of a statement, never to a modulus and never inside a multi-digit
 *  numeral. See rule 1 in the header — this guard is the difference between 86 survivors and 102 false ones. */
export function applyToElements(statement: string, inv: Involution): string {
  let out = ''
  for (let i = 0; i < statement.length; i++) {
    const c = statement[i]!
    if (!/[0-9]/.test(c)) { out += c; continue }
    const before = statement.slice(0, i).replace(/\s+$/, '')
    const isModulus = before.endsWith('%')
    const midNumeral = (i > 0 && /[0-9]/.test(statement[i - 1]!)) || /[0-9]/.test(statement[i + 1] ?? '')
    out += (isModulus || midNumeral) ? c : inv.of(c)
  }
  return out
}

export type Survival = 'survives' | 'fixed' | 'breaks' | 'unreached' | 'not-an-involution'

/** THE LAW, as a decision. `fixed` is called out separately from `survives` because a statement the map does
 *  not move was never tested by it — counting the two together would let an involution take credit for the
 *  theorems it happens to ignore. */
export function involutionSurvives(statement: string, inv: Involution): Survival {
  if (holds(statement) !== true) return 'unreached'
  const image = applyToElements(statement, inv)
  if (applyToElements(image, inv) !== statement) return 'not-an-involution'
  if (image === statement) return 'fixed'
  return holds(image) === true ? 'survives' : 'breaks'
}

export interface Census {
  involution: string
  survives: string[]; fixed: string[]; breaks: string[]
  unreached: number; ofLedger: number
  /** the collided root of each class — order-invariant, so the pile has an identity no member carries */
  rootOfSurvivors: string; rootOfBreakers: string
}

/** census(inv) → the whole ledger judged by one named involution, with the unreached counted rather than
 *  dropped. A filter that reported only what it kept would be a reading with no denominator. */
// MEMOISED, because it is a pure function of an immutable pair and was recomputed for every caller. census walks
// every sealed theorem and EVALUATES each statement under the involution; the test file alone asks for it six
// times over two involutions, so five of those walks recomputed an answer already in hand — the largest single
// cost in the suite.
//
// KEYED ON THE INVOLUTION AND THE LEDGER SIZE, and the first draft of this got it wrong in an instructive way.
// It keyed on the theorems() ARRAY IDENTITY, copying the fix the catalogue's name index needed the same day —
// but theorems() BUILDS A NEW ARRAY on every call, so the identity never matched, the cache cleared itself every
// time, and the memo was dead code that looked like an optimisation. Measured before believing it.
//
// The size guard is sound HERE for a reason that does not hold there: the ledger is a static import with no
// prime path, so it is fixed within a process. The catalogue can — primeCatalogue installs a different one
// at runtime, possibly of the same size — which is exactly why that index is keyed on identity and this is not.
const CENSUS = new Map<string, Census>()
let CENSUS_SIZE = -1

export function census(inv: Involution): Census {
  const T = theorems()
  if (CENSUS_SIZE !== T.length) { CENSUS.clear(); CENSUS_SIZE = T.length }
  const memo = CENSUS.get(inv.name)
  if (memo) return memo
  const survives: string[] = [], fixed: string[] = [], breaks: string[] = []
  const addrS: string[] = [], addrB: string[] = []
  let unreached = 0
  for (const t of T) {
    switch (involutionSurvives(t.statement, inv)) {
      case 'survives': survives.push(t.key); addrS.push(t.address); break
      case 'fixed': fixed.push(t.key); break
      case 'breaks': breaks.push(t.key); addrB.push(t.address); break
      default: unreached++
    }
  }
  const out: Census = {
    involution: inv.name, survives, fixed, breaks, unreached, ofLedger: T.length,
    rootOfSurvivors: addrS.length ? merkleGravity(addrS) : '',
    rootOfBreakers: addrB.length ? merkleGravity(addrB) : '',
  }
  CENSUS.set(inv.name, out)
  return out
}

/** The ℤ/9 digital root of an address — the tree's own residue, over the hex digits. */
export const digitalRootOf = (address: string): number => {
  let sum = 0
  for (const c of address.replace(/-/g, '')) sum += parseInt(c, 16)
  return ((sum - 1) % 9) + 1
}

/** THE CONTROL, and the reason no meaning is claimed for a root. A digital root computed from one pile is not
 *  evidence until same-sized piles drawn deterministically from the same ledger are shown to do something else.
 *  `distinct` counts how many different roots the control piles produce: if they scatter, the observed root
 *  says something; if they all land on the same digit, it says only that this is what a pile of that size does. */
export function control(size: number, samples = 9): { roots: number[]; distinct: number } {
  const T = theorems()
  const roots: number[] = []
  for (let s = 0; s < samples; s++) {
    const picked: string[] = []
    // deterministic stride, so the control is recomputable by anyone and carries no clock and no randomness
    for (let i = 0; i < size; i++) picked.push(T[(i * (s + 2) + s) % T.length]!.address)
    roots.push(digitalRootOf(merkleGravity(picked)))
  }
  return { roots, distinct: new Set(roots).size }
}
