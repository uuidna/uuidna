// vector-lean — EACH PRODUCT IS PORTED NATIVELY TO LEAN, EACH VARIANT IS A THEOREM (uuidna/uuidna#26).
//
// A product's Lean source is generated from its catalog file (src/vector-catalog.ts) and nothing else: the port of the
// tool in core Lean (no Mathlib, no imports — qpu's `lean` tool checks one self-contained source), then one theorem per
// variant stating that the port maps the vector's input to its published output. Every source opens with the chain
// line `-- after <the previous source's receipt>` ("receipts passed to each other"), so a source cannot be checked
// before the one before it, and changing one re-chains every source after it.
//
// THE TACTIC IS CHOSEN, AND THE CHOICE IS PINNED, NOT HIDDEN (lean-lang.org/doc/api/tactics.html): `decide +kernel`
// has the kernel itself evaluate the statement — its only axiom is propext — wherever the port's cost for that
// variant fits KERNEL_BUDGET; above it `native_decide` compiles the decision, which Lean v4.33 records as an axiom of
// its own per theorem (`<thm>._native.native_decide.ax_1_1`). Each theorem's axioms are asserted in the source with
// `#guard_msgs (whitespace := lax) in #print axioms` (lax: Lean wraps a long axiom list at 100 columns), because qpu's `lean` tool returns messages only when it rejects: an assertion is the
// only way the receipt can carry which theorems the kernel checked and which the compiler did.
//
// MEASURED 2026-12-08 on qpu.uuidna.com (leanprover/lean4:v4.33.0): SHA-256 of "abc" by `decide +kernel` in 1131 ms;
// "abc", "" and the 896-bit two-block message together in 3608 ms — about a second per compression. MEASURED 2026-12-09:
// the kernel evaluates lazily, so a loop that never forces its state carries ever-deeper unevaluated terms (32 lazy
// compressions overflow its stack; a lazy byte-level PBKDF2 of 256 iterations is killed for memory). The SHA-2 ports
// below decide each new word before the next is asked for, and 512 SHA-256 compressions then take 47 s. A port's cost
// is in seconds of kernel time, measured. Pure: the chained ports' walks compute midstates, which Lean checks.
import { createHash, createHmac } from 'node:crypto'
import { theoremOf, type CatalogFile, type Variant } from './vector-catalog.js'
import { VECTOR_JOB } from './vector-job.js'
import { signStates, verifyStates, PREP_STEPS, STAGES_PER_ATTEMPT, VERIFY_STEPS } from './pqc/mldsa/sign-walk.js'

/** the most source text qpu's `lean` tool accepts in one call (qpu PROVER_LIMITS.source) */
export const SOURCE_LIMIT = 65536
/** seconds one source may be estimated to cost: a third of the prover's 300 s, because a source took three times as long
 *  while other callers shared the prover (MEASURED 2026-12-09: 256 PBKDF2 iterations, 47 s alone and 144 s shared) */
export const SOURCE_SECONDS = 100
/** the most seconds of kernel time one theorem may cost and be checked whole: a source's worth. A variant above it is
 *  chained (Port.chain) into steps that fit, or it is not verified */
export const KERNEL_BUDGET = SOURCE_SECONDS
/** seconds one step of a chain may be estimated to cost: a quarter of a source. A vector's cost is its own, but a step's
 *  size is the generator's choice, so a step takes the margin a whole vector cannot (MEASURED 2026-12-09 on the shared
 *  prover: a PBKDF2 step estimated at 49 s took 165 s and 268 s, and one was SIGKILLed at about 115 s) */
export const STEP_SECONDS = SOURCE_SECONDS / 4
/** the most kernel seconds one variant may cost in all, its chain included: the limit the kernel chain's job runs
 *  under (src/vector-job.ts), read and never typed again. A variant above it could not be proved within one run of
 *  that job, so it is owed to Lean as a lead and never entered: no source and no step of it is generated, and the
 *  gate refuses it in the catalog (uuidna/uuidna#35) */
export const CHAIN_BUDGET = VECTOR_JOB.minutes * 60
/** a cost is in kernel seconds already; native evaluation is MEASURED 2026-12-08 at about 1/2000 of the kernel's (PBKDF2
 *  c=4096 dk=32 and dk=40 together in 42,033 ms) */
const SECONDS_PER = { kernel: 1, native: 0.0005 } as const

/** a port: its Lean definitions, the statement a variant asserts, and that variant's cost in primitive evaluations.
 *  axioms, when given, are the standard axioms (propext, Classical.choice, Quot.sound) a variant's theorem depends on
 *  besides any native_decide axiom, as Lean's `#print axioms` names them — default [propext]. The list is a pin that
 *  Lean re-checks in every source (#guard_msgs), so a wrong one makes qpu reject the source; it never passes one.
 *
 *  chain and step, when given, split a variant too large for one source into steps, each a source of its own (the
 *  owner on uuidna/uuidna#26, 2026-12-08: "Split, chain receipts"). For example, SLH-DSA has one FORS step and one step
 *  per hypertree layer; an ACVP SHA-2 large-data hash has its segments of compressions. chain(v) names how many steps
 *  the variant takes, the value its first step starts from and the value its last must reach, or null for a variant
 *  that fits one check. step(v, s) is the statement that step s takes s.from to s.to. Splitting is sound only when the
 *  steps compose to the variant's claim, which is the port's to keep. */
export interface Port {
  defs: string; statement: (v: Variant) => string; cost: (v: Variant) => number; axioms?: (v: Variant) => string[]
  chain?: (v: Variant) => Chain | null; step?: (v: Variant, s: Step) => string
  /** the states a chained variant passes through, chain.start first and chain.end last: a proposal each step's theorem
   *  checks, never trusted by itself; and the kernel seconds its largest step is estimated to cost */
  walk?: (v: Variant) => string[]; stepSeconds?: (v: Variant) => number
  /** a step's source carries only the definitions its statement reaches (pruneDefs): the prover's edge refuses a request
   *  body past 64 KiB, and a step holds literals of several kilobytes already */
  prune?: boolean
}
/** a chained variant's shape: its step count, where the first step starts, and where the last must end (for SLH-DSA,
 *  the public key's root) */
export interface Chain { steps: number; start: string; end: string }
/** one step of a chained variant: step index (from 0) of `of`, which Lean proves takes `from` to `to` */
export interface Step { index: number; of: number; from: string; to: string }

const lit = (hex: string): string => (hex.length ? `0x${hex}` : '0')
const bytes = (hex: string): number => hex.length / 2
/** ⌊a / b⌋ and ⌈a / b⌉ over non-negative integers, exact — no float rounding (uuidna/no-float-math) */
const div = (a: number, b: number): number => (a - (a % b)) / b
const divUp = (a: number, b: number): number => div(a + b - 1, b)
/** the lesser of two integers, compared, not float arithmetic */
const least = (a: number, b: number): number => (a < b ? a : b)
/** a Lean list of numbers, as a step's state writes it */
const listOf = (ns: readonly (number | bigint)[]): string => `[${ns.map((x) => `0x${x.toString(16)}`).join(', ')}]`

// ── THE SHA-2 CONSTANTS ARE DERIVED, NOT TYPED (FIPS 180-4 §4.2, §5.3): the round constants are the first 32 or 64 bits
// of the fractional parts of the cube roots of the first 64 or 80 primes; the initial hash values are those of the
// square roots — of the first eight primes for SHA-256 and SHA-512, of the ninth to sixteenth for SHA-384, whose second
// 32 bits are SHA-224's. A wrong constant is not a typo here: the Lean vectors would reject it.
const primes = (n: number): number[] => { const out: number[] = []; for (let k = 2; out.length < n; k++) if (out.every((q) => k % q)) out.push(k); return out }
/** iroot(x, k) -> ⌊x^(1/k)⌋ by Newton's method from above */
function iroot(x: bigint, k: bigint): bigint {
  if (x < 2n) return x
  let r = 1n << (BigInt(x.toString(2).length) / k + 1n)
  for (;;) { const n = ((k - 1n) * r + x / r ** (k - 1n)) / k; if (n >= r) return r; r = n }
}
/** frac64(p, k) -> the first 64 bits of the fractional part of p^(1/k) */
const frac64 = (p: number, k: number): bigint => iroot(BigInt(p) << BigInt(64 * k), BigInt(k)) & ((1n << 64n) - 1n)
const P80 = primes(80)
const hexList = (ws: readonly bigint[], width: number): string =>
  `[${ws.map((w, i) => `${i && i % 8 === 0 ? '\n  ' : ''}0x${w.toString(16).padStart(width, '0')}`).join(', ')}]`
const K512N = P80.map((p) => frac64(p, 3))
const H512N = P80.slice(0, 8).map((p) => frac64(p, 2))
const H384N = P80.slice(8, 16).map((p) => frac64(p, 2))
const K256N = P80.slice(0, 64).map((p) => frac64(p, 3) >> 32n)
const H256 = hexList(P80.slice(0, 8).map((p) => frac64(p, 2) >> 32n), 8)
const H224 = hexList(P80.slice(8, 16).map((p) => frac64(p, 2) & 0xffffffffn), 8)
const H512 = hexList(H512N, 16)
const H384 = hexList(H384N, 16)

/** bytes as Nat lists: the big-endian bytes of a number, a byte list read back as one number, fixed-size chunks, xor.
 *  A fold decides its accumulator at every element (foldS) and bytesOf reads each byte off the number by its position,
 *  so neither leaves the kernel a term as deep as the list is long (MEASURED: the old right-nested bytesOf of 2,039 bytes
 *  overflowed the kernel's stack) */
const BYTES_DEFS = `/-- the left fold of g over a list, its accumulator decided before the next element -/
def foldS (g : Nat -> Nat -> Nat) : Nat -> List Nat -> Nat
  | acc, [] => acc
  | acc, x :: xs => let a := g acc x; cond (Nat.beq a a) (foldS g a xs) acc
def bytesOf (k n : Nat) : List Nat := (List.range k).map (fun i => Nat.mod (Nat.shiftRight n (8 * (k - 1 - i))) 256)
def word (b : List Nat) : Nat := foldS (fun acc x => acc * 256 + x) 0 b
def chunk (k : Nat) : Nat -> List Nat -> List (List Nat)
  | 0, _ => []
  | f + 1, l => if l.isEmpty then [] else l.take k :: chunk k f (l.drop k)
def xorL (a b : List Nat) : List Nat := (a.zip b).map (fun p => p.1 ^^^ p.2)`

const ST8 = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']
/** the SHA-2 compression shaped for the kernel (FIPS 180-4 §6.2.2 and §6.4.2), written out: the schedule's words past the
 *  sixteenth and every round are a `let` of their own inside one definition, the rounds over a structure of the eight
 *  working variables, each round's constant a literal from kn. No recursion over the constants or the schedule: the
 *  kernel evaluates each word and each round once, through the let it is bound by. MEASURED 2026-12-09 (the #22 session,
 *  qpu): 0.074 s per SHA-512 compression this way, against 0.25 s for a recursive list round. sfx names SHA-512's copy
 *  apart; per is a word's bytes */
const compressionDefs = (sfx: string, o: { add: string; ssig0: string; ssig1: string; bsig0: string; bsig1: string; ch: string; maj: string }, kn: readonly bigint[], per: number): string => {
  const words = kn.length
  const ws = Array.from({ length: words }, (_, t) => `w${t}`)
  const hs = ST8.map((_, i) => `h${i}`)
  return `/-- the working variables a ... h of one compression -/
structure St${sfx} where
${ST8.map((x) => `  ${x} : Nat`).join('\n')}
/-- one round: T1 and T2 from the working variables, the round's constant k and its schedule word w -/
def rnd${sfx} (k w : Nat) (s : St${sfx}) : St${sfx} :=
  let t1 := ${o.add} (${o.add} (${o.add} (${o.add} s.h (${o.bsig1} s.e)) (${o.ch} s.e s.f s.g)) k) w
  let t2 := ${o.add} (${o.bsig0} s.a) (${o.maj} s.a s.b s.c)
  St${sfx}.mk (${o.add} t1 t2) s.a s.b s.c (${o.add} s.d t1) s.e s.f s.g
/-- the compression of one block of sixteen words: the schedule, the rounds, then the sum with the state it started from -/
def compressW${sfx} (hs ws : List Nat) : List Nat :=
  match hs, ws with
  | [${hs.join(', ')}], [${ws.slice(0, 16).join(', ')}] =>
${ws.slice(16).map((_, j) => {
    const t = j + 16
    return `    let w${t} := ${o.add} (${o.add} (${o.add} (${o.ssig1} w${t - 2}) w${t - 7}) (${o.ssig0} w${t - 15})) w${t - 16}`
  }).join('\n')}
    let s0 : St${sfx} := St${sfx}.mk ${hs.join(' ')}
${kn.map((k, t) => `    let s${t + 1} := rnd${sfx} 0x${k.toString(16)} w${t} s${t}`).join('\n')}
    [${ST8.map((x, i) => `${o.add} h${i} s${words}.${x}`).join(', ')}]
  | hs, _ => hs
def compress${sfx} (h block : List Nat) : List Nat := compressW${sfx} h ((chunk ${per} 16 block).map word)`
}

/** SHA-256, FIPS 180-4 §6.2, over Nat words: every operation is one of the kernel's GMP-backed Nat functions, called
 *  directly */
const SHA256_DEFS = `def M32 : Nat := 0xFFFFFFFF
def add (a b : Nat) : Nat := Nat.mod (Nat.add a b) 0x100000000
def rotr (x n : Nat) : Nat := Nat.land (Nat.lor (Nat.shiftRight x n) (Nat.shiftLeft x (Nat.sub 32 n))) M32
def bsig0 (x : Nat) : Nat := Nat.xor (Nat.xor (rotr x 2) (rotr x 13)) (rotr x 22)
def bsig1 (x : Nat) : Nat := Nat.xor (Nat.xor (rotr x 6) (rotr x 11)) (rotr x 25)
def ssig0 (x : Nat) : Nat := Nat.xor (Nat.xor (rotr x 7) (rotr x 18)) (Nat.shiftRight x 3)
def ssig1 (x : Nat) : Nat := Nat.xor (Nat.xor (rotr x 17) (rotr x 19)) (Nat.shiftRight x 10)
def ch (x y z : Nat) : Nat := Nat.xor (Nat.land x y) (Nat.land (Nat.sub M32 x) z)
def maj (x y z : Nat) : Nat := Nat.xor (Nat.xor (Nat.land x y) (Nat.land x z)) (Nat.land y z)
def H0 : List Nat := ${H256}
def pad (m : List Nat) : List Nat :=
  m ++ [0x80] ++ List.replicate ((119 - m.length % 64) % 64) 0 ++ bytesOf 8 (m.length * 8)
${compressionDefs('', { add: 'add', ssig0: 'ssig0', ssig1: 'ssig1', bsig0: 'bsig0', bsig1: 'bsig1', ch: 'ch', maj: 'maj' }, K256N, 4)}
def digest (m : List Nat) : List Nat :=
  (chunk 64 ((pad m).length / 64) (pad m)).foldl compress H0 |>.flatMap (bytesOf 4)
/-- the SHA-256 digest of the len-byte big-endian message n, as one number -/
def sha256 (len n : Nat) : Nat := word (digest (bytesOf len n))`

/** SHA-224, FIPS 180-4 §6.3: SHA-256's compression from its own initial value, the digest cut to 28 bytes */
const SHA224_DEFS = `def H224 : List Nat := ${H224}
/-- the first olen bytes of the SHA-224 digest of the mlen-byte message m, as one number -/
def sha224T (mlen m olen : Nat) : Nat :=
  word ((((chunk 64 ((pad (bytesOf mlen m)).length / 64) (pad (bytesOf mlen m))).foldl compress H224).flatMap (bytesOf 4)).take olen)`

/** SHA-512 and SHA-384, FIPS 180-4 §6.4–6.5: 64-bit words, 80 rounds, 128-byte blocks, a 16-byte length */
const SHA512_DEFS = `def M64 : Nat := 0xFFFFFFFFFFFFFFFF
def add64 (a b : Nat) : Nat := Nat.mod (Nat.add a b) 0x10000000000000000
def rotr64 (x n : Nat) : Nat := Nat.land (Nat.lor (Nat.shiftRight x n) (Nat.shiftLeft x (Nat.sub 64 n))) M64
def bsig0' (x : Nat) : Nat := Nat.xor (Nat.xor (rotr64 x 28) (rotr64 x 34)) (rotr64 x 39)
def bsig1' (x : Nat) : Nat := Nat.xor (Nat.xor (rotr64 x 14) (rotr64 x 18)) (rotr64 x 41)
def ssig0' (x : Nat) : Nat := Nat.xor (Nat.xor (rotr64 x 1) (rotr64 x 8)) (Nat.shiftRight x 7)
def ssig1' (x : Nat) : Nat := Nat.xor (Nat.xor (rotr64 x 19) (rotr64 x 61)) (Nat.shiftRight x 6)
def ch' (x y z : Nat) : Nat := Nat.xor (Nat.land x y) (Nat.land (Nat.sub M64 x) z)
def maj' (x y z : Nat) : Nat := Nat.xor (Nat.xor (Nat.land x y) (Nat.land x z)) (Nat.land y z)
def H512 : List Nat := ${H512}
def H384 : List Nat := ${H384}
def pad512 (m : List Nat) : List Nat :=
  m ++ [0x80] ++ List.replicate ((239 - m.length % 128) % 128) 0 ++ bytesOf 16 (m.length * 8)
${compressionDefs('512', { add: 'add64', ssig0: "ssig0'", ssig1: "ssig1'", bsig0: "bsig0'", bsig1: "bsig1'", ch: "ch'", maj: "maj'" }, K512N, 8)}
def digest512 (h0 m : List Nat) : List Nat :=
  let p := pad512 m
  ((chunk 128 (p.length / 128) p).foldl compress512 h0).flatMap (bytesOf 8)
/-- byte t of the message m of mlen bytes repeated: the message read as a function of the position -/
def mbyte (mlen m t : Nat) : Nat := Nat.mod (Nat.shiftRight m (8 * (mlen - 1 - t % mlen))) 256
/-- the 128-byte block j of the repeated message, as sixteen 64-bit words -/
def blockAt (mlen m j : Nat) : List Nat :=
  (List.range 16).map (fun q => word ((List.range 8).map (fun t => mbyte mlen m (128 * j + 8 * q + t))))
/-- n full blocks from (block j, state h), each state decided before the next block -/
def go512 (mlen m : Nat) : Nat -> Prod Nat (List Nat) -> Prod Nat (List Nat)
  | 0, st => st
  | n + 1, (j, h) => let h' := compressW512 h (blockAt mlen m j); if h' = h' then go512 mlen m n (j + 1, h') else (j, h)
/-- after the full blocks: the message's last total mod 128 bytes, its padding (sec. 5.1.2), and the digest cut to olen bytes -/
def fin512 (mlen m total olen : Nat) (st : Prod Nat (List Nat)) : Nat :=
  let tail := (List.range (total % 128)).map (fun t => mbyte mlen m (total - total % 128 + t))
  let p := tail ++ [0x80] ++ List.replicate ((239 - tail.length) % 128) 0 ++ bytesOf 16 (total * 8)
  word ((((chunk 128 (p.length / 128) p).foldl compress512 st.2).flatMap (bytesOf 8)).take olen)
/-- n full blocks when the repeated unit divides the block size: then every full block is block 0 (its byte t is m's byte
t mod mlen), and the kernel evaluates that one block's schedule once and shares it -/
def goC512 (blk : List Nat) : Nat -> Prod Nat (List Nat) -> Prod Nat (List Nat)
  | 0, st => st
  | n + 1, (j, h) => let h' := compressW512 h blk; if h' = h' then goC512 blk n (j + 1, h') else (j, h)
/-- the first olen bytes of the SHA-512-family digest from h0 of the mlen-byte message m repeated r times, as one number -/
def sha512T (h0 : List Nat) (mlen m r olen : Nat) : Nat :=
  fin512 mlen m (mlen * r) olen
    (if 0 < mlen /\\ 128 % mlen = 0 then goC512 (blockAt mlen m 0) (mlen * r / 128) (0, h0) else go512 mlen m (mlen * r / 128) (0, h0))`

/** HMAC-SHA256, RFC 2104 / FIPS 198-1, over the SHA-256 port; the output is truncated to the vector's length (RFC 4231 §4.6) */
const HMAC_DEFS = `def hmac (k m : List Nat) : List Nat :=
  let k0 := if k.length > 64 then digest k else k
  let kp := k0 ++ List.replicate (64 - k0.length) 0
  digest (kp.map (fun x => x ^^^ 0x5c) ++ digest (kp.map (fun x => x ^^^ 0x36) ++ m))
/-- the first olen bytes of HMAC-SHA256 of the klen-byte key k over the mlen-byte message m, as one number -/
def hmacT (klen k mlen m olen : Nat) : Nat := word ((hmac (bytesOf klen k) (bytesOf mlen m)).take olen)`

/** PBKDF2 with HMAC-SHA256, RFC 8018 §5.2, as a machine of units: one iteration U ← PRF(P, U), acc ← acc ⊕ U, or, when
 *  block i has no iteration left, Tᵢ = acc done and block i + 1 begun. Each iteration's HMAC runs over words from the
 *  key's two compressed blocks, which RFC 2104 §4 says may be computed once */
const PBKDF2_DEFS = `def wordsOf (b : List Nat) : List Nat := (chunk 4 (b.length / 4) b).map word
def bytesOfWords (w : List Nat) : List Nat := w.flatMap (bytesOf 4)
/-- RFC 2104 sec. 4: the compression of the key block xored with ipad (x = 0x36363636) or opad (0x5c5c5c5c) -/
def keyState (k : List Nat) (x : Nat) : List Nat :=
  let k0 := if k.length > 64 then digest k else k
  compressW H0 ((wordsOf (k0 ++ List.replicate (64 - k0.length) 0)).map (Nat.xor x))
/-- a 32-byte message after the 64-byte key block: 0x80, zeros, and the 768-bit length -/
def PAD8 : List Nat := [0x80000000, 0, 0, 0, 0, 0, 0, 768]
/-- HMAC-SHA256 of the 32-byte message u (eight words), from the key states -/
def hmac32 (ist ost u : List Nat) : List Nat := compressW ost (compressW ist (u ++ PAD8) ++ PAD8)
/-- U1 of block i: PRF(P, S || INT(i)), as words -/
def u1 (p s : List Nat) (i : Nat) : List Nat := wordsOf (hmac p (s ++ bytesOf 4 i))
/-- the state between units: the blocks T1 ... done (words), the block i, its iterations left, U, and acc -/
abbrev PbSt := Prod (List Nat) (Prod Nat (Prod Nat (Prod (List Nat) (List Nat))))
def pbIni (p s : List Nat) (c : Nat) : PbSt := ([], 1, c - 1, u1 p s 1, u1 p s 1)
def pbUnit (p s : List Nat) (c : Nat) : PbSt -> PbSt
  | (t, i, 0, _, acc) => (t ++ acc, i + 1, c - 1, u1 p s (i + 1), u1 p s (i + 1))
  | (t, i, r + 1, u, acc) =>
    let u' := hmac32 (keyState p 0x36363636) (keyState p 0x5c5c5c5c) u
    (t, i, r, u', List.zipWith Nat.xor acc u')
/-- n units, each state decided before the next -/
def pbGo (p s : List Nat) (c : Nat) : Nat -> PbSt -> PbSt
  | 0, st => st
  | n + 1, st => let st' := pbUnit p s c st; if st' = st' then pbGo p s c n st' else st
def pbFin (dk : Nat) (st : PbSt) : Nat := word ((bytesOfWords st.1).take dk)
/-- PBKDF2-HMAC-SHA256 of the plen-byte password p and slen-byte salt s, c iterations, dk bytes, as one number:
ceil(dk/32) blocks of c units each, c - 1 iterations and the unit that closes the block -/
def pbkdf2 (plen p slen s c dk : Nat) : Nat :=
  pbFin dk (pbGo (bytesOf plen p) (bytesOf slen s) c ((dk + 31) / 32 * c) (pbIni (bytesOf plen p) (bytesOf slen s) c))`

/** ChaCha20, RFC 8439 §2.3–2.4: 32-bit little-endian words, 20 rounds */
const CHACHA_DEFS = `def add (a b : Nat) : Nat := (a + b) % 0x100000000
def rotl (x n : Nat) : Nat := ((x <<< n) ||| (x >>> (32 - n))) &&& 0xFFFFFFFF
def le (b : List Nat) : Nat := b.foldr (fun x acc => acc * 256 + x) 0
def leBytes : Nat -> Nat -> List Nat
  | 0, _ => []
  | k + 1, n => (n % 256) :: leBytes k (n / 256)
def qr (s : List Nat) (a b c d : Nat) : List Nat :=
  let a1 := add (s.getD a 0) (s.getD b 0)
  let d1 := rotl ((s.getD d 0) ^^^ a1) 16
  let c1 := add (s.getD c 0) d1
  let b1 := rotl ((s.getD b 0) ^^^ c1) 12
  let a2 := add a1 b1
  let d2 := rotl (d1 ^^^ a2) 8
  let c2 := add c1 d2
  (((s.set a a2).set b (rotl (b1 ^^^ c2) 7)).set c c2).set d d2
def dround (s : List Nat) : List Nat :=
  qr (qr (qr (qr (qr (qr (qr (qr s 0 4 8 12) 1 5 9 13) 2 6 10 14) 3 7 11 15) 0 5 10 15) 1 6 11 12) 2 7 8 13) 3 4 9 14
def rounds : Nat -> List Nat -> List Nat
  | 0, s => s
  | n + 1, s => rounds n (dround s)
def blockFn (key : List Nat) (ctr : Nat) (nonce : List Nat) : List Nat :=
  let s := [0x61707865, 0x3320646e, 0x79622d32, 0x6b206574] ++ (chunk 4 8 key).map le ++ [ctr] ++ (chunk 4 3 nonce).map le
  ((rounds 10 s).zip s).flatMap (fun p => leBytes 4 (add p.1 p.2))
def keystream (key : List Nat) (ctr : Nat) (nonce : List Nat) : Nat -> List Nat
  | 0 => []
  | n + 1 => keystream key ctr nonce n ++ blockFn key (ctr + n) nonce
def chacha (key : List Nat) (ctr : Nat) (nonce m : List Nat) : List Nat :=
  xorL m (keystream key ctr nonce ((m.length + 63) / 64))
/-- the first olen bytes of ChaCha20 under key k, counter ctr, nonce n over the mlen-byte message m, as one number -/
def chachaT (k ctr n mlen m olen : Nat) : Nat := word ((chacha (bytesOf 32 k) ctr (bytesOf 12 n) (bytesOf mlen m)).take olen)`

/** Poly1305, RFC 8439 §2.5: the clamped r, the 130-bit accumulator modulo 2^130 − 5, s added modulo 2^128 */
const POLY_DEFS = `def lePoly (b : List Nat) : Nat := b.foldr (fun x acc => acc * 256 + x) 0
def leBytesPoly : Nat -> Nat -> List Nat
  | 0, _ => []
  | k + 1, n => (n % 256) :: leBytesPoly k (n / 256)
def poly1305 (key m : List Nat) : List Nat :=
  let r := lePoly (key.take 16) &&& 0x0ffffffc0ffffffc0ffffffc0fffffff
  let acc := (chunk 16 ((m.length + 15) / 16) m).foldl
    (fun a blk => ((a + lePoly blk + 256 ^ blk.length) * r) % 0x3fffffffffffffffffffffffffffffffb) 0
  leBytesPoly 16 ((acc + lePoly (key.drop 16)) % 0x100000000000000000000000000000000)
/-- the Poly1305 tag under the 32-byte key k over the mlen-byte message m, as one number -/
def polyT (k mlen m : Nat) : Nat := word (poly1305 (bytesOf 32 k) (bytesOf mlen m))`

/** ChaCha20-Poly1305, RFC 8439 §2.8: the one-time key from block 0, the ciphertext from counter 1, the tag over
 *  aad ‖ pad16 ‖ ciphertext ‖ pad16 ‖ le64 lengths */
const AEAD_DEFS = `def pad16 (x : List Nat) : List Nat := List.replicate ((16 - x.length % 16) % 16) 0
def aeadCt (key nonce pt : List Nat) : List Nat := chacha key 1 nonce pt
def aeadTag (key nonce aad pt : List Nat) : List Nat :=
  let ct := aeadCt key nonce pt
  poly1305 ((blockFn key 0 nonce).take 32) (aad ++ pad16 aad ++ ct ++ pad16 ct ++ leBytes 8 aad.length ++ leBytes 8 ct.length)
/-- the first olen bytes of the ciphertext under key k, nonce n, over the plen-byte plaintext p, as one number -/
def ctT (k n plen p olen : Nat) : Nat := word ((aeadCt (bytesOf 32 k) (bytesOf 12 n) (bytesOf plen p)).take olen)
/-- the tag under key k, nonce n, the alen-byte associated data a, over the plen-byte plaintext p, as one number -/
def tagT (k n alen a plen p : Nat) : Nat := word (aeadTag (bytesOf 32 k) (bytesOf 12 n) (bytesOf alen a) (bytesOf plen p))`

/** the AES S-box, FIPS 197 §5.1.1, computed here from its definition (the multiplicative inverse in GF(2^8) over
 *  x^8 + x^4 + x^3 + x + 1, then the affine map) and never typed: the Lean table below is this list, printed */
const AES_SBOX: readonly number[] = (() => {
  const mul = (a: number, b: number): number => { let r = 0; for (; b; b >>= 1) { if (b & 1) r ^= a; a = (a << 1) ^ (a & 0x80 ? 0x11b : 0) } return r & 0xff }
  const inv = (a: number): number => { if (!a) return 0; for (let x = 1; x < 256; x++) if (mul(a, x) === 1) return x; return 0 }
  const rot = (x: number, n: number): number => ((x << n) | (x >> (8 - n))) & 0xff
  return Array.from({ length: 256 }, (_, a) => { const x = inv(a); return x ^ rot(x, 1) ^ rot(x, 2) ^ rot(x, 3) ^ rot(x, 4) ^ 0x63 })
})()

/** AES-256-GCM with a 96-bit nonce, FIPS 197 and NIST SP 800-38D: the cipher over a state held as one number (so the
 *  rounds fold through foldS), the key schedule as a list of words, GHASH over GF(2^128) bit by bit from the polynomial's
 *  own definition, the counter blocks from 2, the tag from J0 = nonce ‖ 1 */
const AESGCM_DEFS = `def sbox : List Nat := [${AES_SBOX.join(', ')}]
def sub (x : Nat) : Nat := sbox.getD x 0
def xtime (a : Nat) : Nat := if a * 2 < 256 then a * 2 else (a * 2) ^^^ 0x11b
def rconOf : Nat -> Nat
  | 0 => 1
  | k + 1 => xtime (rconOf k)
def subW (w : List Nat) : List Nat := w.map sub
def expandKey : Nat -> List (List Nat) -> List (List Nat)
  | 0, w => w
  | n + 1, w =>
    let i := w.length
    let t := w.getD (i - 1) []
    let t2 := if i % 8 = 0 then xorL (subW (t.drop 1 ++ t.take 1)) [rconOf (i / 8 - 1), 0, 0, 0] else if i % 8 = 4 then subW t else t
    expandKey n (w ++ [xorL (w.getD (i - 8) []) t2])
/-- the fifteen round keys of the 32-byte key, as bytes -/
def roundKeys (key : List Nat) : List (List Nat) := chunk 16 15 ((expandKey 52 (chunk 4 8 key)).flatten)
def shiftRows (s : List Nat) : List Nat := (List.range 16).map (fun i => s.getD (4 * ((i / 4 + i % 4) % 4) + i % 4) 0)
def mixCol : List Nat -> List Nat
  | [a, b, c, d] => [xtime a ^^^ (xtime b ^^^ b) ^^^ c ^^^ d, a ^^^ xtime b ^^^ (xtime c ^^^ c) ^^^ d, a ^^^ b ^^^ xtime c ^^^ (xtime d ^^^ d), (xtime a ^^^ a) ^^^ b ^^^ c ^^^ xtime d]
  | l => l
def mixColumns (s : List Nat) : List Nat := (chunk 4 4 s).flatMap mixCol
def aesRound (rks : List (List Nat)) (acc r : Nat) : Nat := word (xorL (mixColumns (shiftRows ((bytesOf 16 acc).map sub))) (rks.getD (r + 1) []))
/-- one block through AES-256: the first round key, thirteen full rounds, the last without MixColumns -/
def encBlock (rks : List (List Nat)) (b : List Nat) : List Nat :=
  let s := foldS (aesRound rks) (word (xorL b (rks.getD 0 []))) (List.range 13)
  xorL (shiftRows ((bytesOf 16 s).map sub)) (rks.getD 14 [])
/-- the product of x and y in GF(2^128), SP 800-38D section 6.3: the bits of x from the top, V halving with the reduction 0xe1 << 120 -/
def gmulGo : Nat -> Nat -> Nat -> Nat -> Nat
  | 0, _, z, _ => z
  | i + 1, x, z, v =>
    gmulGo i x (cond (Nat.testBit x i) (z ^^^ v) z) (cond (Nat.testBit v 0) ((v >>> 1) ^^^ (0xe1 <<< 120)) (v >>> 1))
def gmul (x y : Nat) : Nat := gmulGo 128 x 0 y
def blocksOf (l : List Nat) : List Nat := (chunk 16 ((l.length + 15) / 16) l).map (fun c => word (c ++ List.replicate (16 - c.length) 0))
def ghash (h : Nat) (blks : List Nat) : Nat := foldS (fun y b => gmul (y ^^^ b) h) 0 blks
def gcmCt (key iv pt : List Nat) : List Nat :=
  let rks := roundKeys key
  (List.range ((pt.length + 15) / 16)).flatMap (fun j => xorL (encBlock rks (iv ++ bytesOf 4 (j + 2))) ((pt.drop (16 * j)).take 16))
def gcmTag (key iv aad pt : List Nat) : List Nat :=
  let rks := roundKeys key
  let ct := gcmCt key iv pt
  let h := word (encBlock rks (List.replicate 16 0))
  let s := ghash h (blocksOf aad ++ blocksOf ct ++ [word (bytesOf 8 (aad.length * 8) ++ bytesOf 8 (ct.length * 8))])
  xorL (encBlock rks (iv ++ [0, 0, 0, 1])) (bytesOf 16 s)
/-- the first olen bytes of the ciphertext under key k, nonce n, over the plen-byte plaintext p, as one number -/
def ctT (k n plen p olen : Nat) : Nat := word ((gcmCt (bytesOf 32 k) (bytesOf 12 n) (bytesOf plen p)).take olen)
/-- the tag under key k, nonce n, the alen-byte associated data a, over the plen-byte plaintext p, as one number -/
def tagT (k n alen a plen p : Nat) : Nat := word (gcmTag (bytesOf 32 k) (bytesOf 12 n) (bytesOf alen a) (bytesOf plen p))`

/** HKDF with HMAC-SHA256, RFC 5869 §2: extract under the salt (HashLen zeros when it is empty), expand T(1) ‖ T(2) ‖ … */
const HKDF_DEFS = `def expandT (prk info : List Nat) : Nat -> Nat -> List Nat -> List Nat
  | 0, _, _ => []
  | n + 1, i, prev => let t := hmac prk (prev ++ info ++ [i]); t ++ expandT prk info n (i + 1) t
/-- the l-byte HKDF-SHA256 output of the ilen-byte ikm, slen-byte salt and nlen-byte info, as one number -/
def hkdfT (ilen ikm slen salt nlen info l : Nat) : Nat :=
  let s := bytesOf slen salt
  let prk := hmac (if s.isEmpty then List.replicate 32 0 else s) (bytesOf ilen ikm)
  word ((expandT prk (bytesOf nlen info) ((l + 31) / 32) 1 []).take l)`

/** BASE64 and BASE32, RFC 4648 §4 and §6: the output is the ASCII of the encoding, padding included */
const BASE64_DEFS = `def b64 (n : Nat) : Nat :=
  if n < 26 then 65 + n else if n < 52 then 71 + n else if n < 62 then n - 4 else if n = 62 then 43 else 47
def enc64 : Nat -> List Nat -> List Nat
  | 0, _ => []
  | f + 1, l => match l with
    | [] => []
    | [a] => [b64 (a >>> 2), b64 ((a % 4) <<< 4), 61, 61]
    | [a, b] => [b64 (a >>> 2), b64 (((a % 4) <<< 4) ||| (b >>> 4)), b64 ((b % 16) <<< 2), 61]
    | a :: b :: c :: rest =>
      [b64 (a >>> 2), b64 (((a % 4) <<< 4) ||| (b >>> 4)), b64 (((b % 16) <<< 2) ||| (c >>> 6)), b64 (c % 64)] ++ enc64 f rest
/-- the ASCII of the BASE64 encoding of the len-byte message n, as one number -/
def base64T (len n : Nat) : Nat := word (enc64 len (bytesOf len n))`
const BASE32_DEFS = `def b32 (n : Nat) : Nat := if n < 26 then 65 + n else 24 + n
def enc32 : Nat -> List Nat -> List Nat
  | 0, _ => []
  | f + 1, l => if l.isEmpty then [] else
    let g := l.take 5
    let v := word (g ++ List.replicate (5 - g.length) 0)
    let k := [0, 2, 4, 5, 7, 8].getD g.length 8
    ((List.range 8).map (fun i => b32 ((v >>> (35 - 5 * i)) % 32))).take k ++ List.replicate (8 - k) 61 ++ enc32 f (l.drop 5)
/-- the ASCII of the BASE32 encoding of the len-byte message n, as one number -/
def base32T (len n : Nat) : Nat := word (enc32 len (bytesOf len n))`

/** the field of curve25519, RFC 7748 §4.1 / RFC 8032 §5.1: p = 2^255 − 19, little-endian 32-byte encodings */
const FIELD25519_DEFS = `def P : Nat := 2 ^ 255 - 19
def leN (b : List Nat) : Nat := foldS (fun acc x => acc * 256 + x) 0 b.reverse
def leOut : Nat -> Nat -> List Nat
  | 0, _ => []
  | k + 1, n => (n % 256) :: leOut k (n / 256)
def fadd (a b : Nat) : Nat := (a + b) % P
def fsub (a b : Nat) : Nat := (a + P - b) % P
def fmul (a b : Nat) : Nat := a * b % P
def fpow : Nat -> Nat -> Nat -> Nat
  | 0, _, _ => 1
  | f + 1, b, e => if e = 0 then 1 else
    let r := fpow f (fmul b b) (e / 2)
    if e % 2 = 1 then fmul r b else r
def finv (a : Nat) : Nat := fpow 256 a (P - 2)
def clamp (k : Nat) : Nat := (k &&& (2 ^ 255 - 8)) ||| 2 ^ 254`

/** X25519, RFC 7748 §5: the Montgomery ladder over bits 254 … 0 of the clamped scalar, a24 = 121665 */
const X25519_DEFS = `def dbl (x z : Nat) : Prod Nat Nat :=
  let aa := fmul (fadd x z) (fadd x z)
  let bb := fmul (fsub x z) (fsub x z)
  let e := fsub aa bb
  (fmul aa bb, fmul e (fadd aa (fmul 121665 e)))
def addx (u x2 z2 x3 z3 : Nat) : Prod Nat Nat :=
  let da := fmul (fsub x3 z3) (fadd x2 z2)
  let cb := fmul (fadd x3 z3) (fsub x2 z2)
  (fmul (fadd da cb) (fadd da cb), fmul u (fmul (fsub da cb) (fsub da cb)))
def ladder (k u : Nat) : Nat -> Prod (Prod Nat Nat) (Prod Nat Nat) -> Prod (Prod Nat Nat) (Prod Nat Nat)
  | 0, s => s
  | n + 1, ((x2, z2), (x3, z3)) =>
    ladder k u n (if (k >>> n) % 2 = 1 then (addx u x2 z2 x3 z3, dbl x3 z3) else (dbl x2 z2, addx u x2 z2 x3 z3))
def x25519 (k u : List Nat) : List Nat :=
  let un := (leN u % 2 ^ 255) % P
  match ladder (clamp (leN k)) un 255 ((1, 0), (un, 1)) with
  | ((x, z), _) => leOut 32 (fmul x (finv z))
/-- X25519 of the 32-byte scalar k and u-coordinate u, as one number -/
def x25519T (k u : Nat) : Nat := word (x25519 (bytesOf 32 k) (bytesOf 32 u))`

/** Ed25519, RFC 8032 §5.1: d, the base point and √−1 derived from their definitions; extended coordinates; L is the
 *  group order RFC 8032 §6 names (q = 2^252 + 27742317777372353535851937790883648493) */
const ED25519_DEFS = `def D : Nat := fmul (P - 121665) (finv 121666)
def sqrtM1 : Nat := fpow 256 2 ((P - 1) / 4)
def recoverX (y sign : Nat) : Nat :=
  let x2 := fmul (fsub (fmul y y) 1) (finv (fadd (fmul D (fmul y y)) 1))
  let x0 := fpow 256 x2 ((P + 3) / 8)
  let x := if fmul x0 x0 = x2 then x0 else fmul x0 sqrtM1
  if x % 2 = sign then x else P - x
def By : Nat := fmul 4 (finv 5)
def Bx : Nat := recoverX By 0
def L : Nat := 2 ^ 252 + 27742317777372353535851937790883648493
def padd (p q : Prod Nat (Prod Nat (Prod Nat Nat))) : Prod Nat (Prod Nat (Prod Nat Nat)) :=
  match p, q with
  | (x1, y1, z1, t1), (x2, y2, z2, t2) =>
    let a := fmul (fsub y1 x1) (fsub y2 x2)
    let b := fmul (fadd y1 x1) (fadd y2 x2)
    let c := fmul (fmul t1 (fmul 2 D)) t2
    let d := fmul (fmul z1 2) z2
    (fmul (fsub b a) (fsub d c), fmul (fadd d c) (fadd b a), fmul (fsub d c) (fadd d c), fmul (fsub b a) (fadd b a))
def smul : Nat -> Nat -> Prod Nat (Prod Nat (Prod Nat Nat)) -> Prod Nat (Prod Nat (Prod Nat Nat)) -> Prod Nat (Prod Nat (Prod Nat Nat))
  | 0, _, _, acc => acc
  | f + 1, s, q, acc => smul f (s / 2) (padd q q) (if s % 2 = 1 then padd acc q else acc)
def encode (p : Prod Nat (Prod Nat (Prod Nat Nat))) : List Nat :=
  match p with
  | (x, y, z, _) => leOut 32 (fmul y (finv z) ||| ((fmul x (finv z) % 2) <<< 255))
def base : Prod Nat (Prod Nat (Prod Nat Nat)) := (Bx, By, 1, fmul Bx By)
def zero : Prod Nat (Prod Nat (Prod Nat Nat)) := (0, 1, 1, 0)
def pubkey (seed : List Nat) : List Nat := encode (smul 256 (clamp (leN ((digest512 H512 seed).take 32))) base zero)
def sign (seed m : List Nat) : List Nat :=
  let h := digest512 H512 seed
  let s := clamp (leN (h.take 32))
  let a := encode (smul 256 s base zero)
  let r := leN (digest512 H512 (h.drop 32 ++ m)) % L
  let rr := encode (smul 256 r base zero)
  let k := leN (digest512 H512 (rr ++ a ++ m)) % L
  rr ++ leOut 32 ((r + k * s) % L)
/-- the Ed25519 public key of the 32-byte seed k, as one number -/
def pkT (k : Nat) : Nat := word (pubkey (bytesOf 32 k))
/-- the Ed25519 signature under the 32-byte seed k of the mlen-byte message m, as one number -/
def sigT (k mlen m : Nat) : Nat := word (sign (bytesOf 32 k) (bytesOf mlen m))`

// ── KECCAK'S OFFSETS AND CONSTANTS ARE DERIVED, NOT TYPED (FIPS 202): ρ's offset of lane x + 5y is (t+1)(t+2)/2 mod 64 at
// the step t the walk (x, y) ← (y, 2x + 3y mod 5) from (1, 0) reaches it (§3.2.2); π moves lane (x, y) to (y, 2x + 3y)
// (§3.2.3); round ir's constant has bit 2^j − 1 set to rc(j + 7·ir), rc(t) the low bit of the LFSR x^8 + x^6 + x^5 + x^4 + 1
// after t mod 255 steps from 1 (Algorithms 5 and 6). A wrong offset is not a typo here: the X-Wing vectors would reject it.
const RHO: number[] = (() => {
  const r = new Array<number>(25).fill(0)
  let [x, y] = [1, 0]
  for (let t = 0; t < 24; t++) { r[x + 5 * y] = div((t + 1) * (t + 2), 2) % 64; [x, y] = [y, (2 * x + 3 * y) % 5] }
  return r
})()
/** the lane π brings to destination i = X + 5Y: (x, y) = ((X + 3Y) mod 5, X) */
const PI_SRC = Array.from({ length: 25 }, (_, i) => ((i % 5) + 3 * div(i, 5)) % 5 + 5 * (i % 5))
const RC_N: bigint[] = (() => {
  const rc = (t: number): number => { let r = 1; for (let k = 0; k < t % 255; k++) r = ((r << 1) ^ ((r >> 7) * 0x71)) & 0xff; return r & 1 }
  return Array.from({ length: 24 }, (_, ir) => Array.from({ length: 7 }, (_, j) => BigInt(rc(j + 7 * ir)) << BigInt(2 ** j - 1)).reduce((a, b) => a | b, 0n))
})()
const A25 = Array.from({ length: 25 }, (_, i) => `a${i}`)
const xor = (...xs: string[]): string => xs.reduce((a, b) => `Nat.xor ${a.includes(' ') ? `(${a})` : a} ${b.includes(' ') ? `(${b})` : b}`)
const KROUND = [
  ...Array.from({ length: 5 }, (_, x) => `    let c${x} := ${xor(...[0, 1, 2, 3, 4].map((y) => `a${x + 5 * y}`))}`),
  ...Array.from({ length: 5 }, (_, x) => `    let d${x} := Nat.xor c${(x + 4) % 5} (rotl64 c${(x + 1) % 5} 1)`),
  ...Array.from({ length: 25 }, (_, i) => {
    const src = PI_SRC[i]!, lane = `Nat.xor a${src} d${src % 5}`
    return `    let b${i} := ${RHO[src] ? `rotl64 (${lane}) ${RHO[src]}` : lane}`
  }),
  `    [${Array.from({ length: 25 }, (_, i) => {
    const [x, y] = [i % 5, div(i, 5)]
    const chi = `Nat.xor b${i} (Nat.land (Nat.xor b${5 * y + (x + 1) % 5} M64) b${5 * y + (x + 2) % 5})`
    return i === 0 ? `Nat.xor (${chi}) rc` : chi
  }).join(',\n     ')}]`,
].join('\n')

/** Keccak-f[1600] and its sponges, FIPS 202, for the kernel: the state is 25 Nat lanes at x + 5y, each round written out
 *  from the offsets above and decided before the next round. SHA3-256, SHA3-512 (domain bits 01, pad 0x06) and SHAKE256
 *  (1111, pad 0x1F) are the sponge at rates 136, 72 and 136 bytes, SHAKE128 at 168 */
const KECCAK_DEFS = `def M64 : Nat := 0xFFFFFFFFFFFFFFFF
def rotl64 (x n : Nat) : Nat := Nat.land (Nat.lor (Nat.shiftLeft x n) (Nat.shiftRight x (Nat.sub 64 n))) M64
/-- one round: theta, rho and pi, chi, and iota with the round constant rc -/
def kround (rc : Nat) : List Nat -> List Nat
  | [${A25.join(', ')}] =>
${KROUND}
  | s => s
def RC : List Nat := ${listOf(RC_N)}
/-- true once the kernel has reduced every lane to a numeral; a loop asks it before its next turn -/
def settled : List Nat -> Bool
  | [] => true
  | x :: xs => Nat.beq x x && settled xs
def kperm : List Nat -> List Nat -> List Nat
  | rc :: rcs, s => let s' := kround rc s; cond (settled s') (kperm rcs s') s
  | [], s => s
def keccakF (s : List Nat) : List Nat := kperm RC s
def le64 (b : List Nat) : Nat := b.foldr (fun x acc => acc * 256 + x) 0
def absorb (rate : Nat) : List Nat -> List (List Nat) -> List Nat
  | s, [] => s
  | s, b :: bs => absorb rate (keccakF (List.zipWith Nat.xor s ((chunk 8 (rate / 8) b).map le64 ++ List.replicate (25 - rate / 8) 0))) bs
/-- pad10*1 after the domain bits, which share the first pad byte -/
def padK (rate dom : Nat) (m : List Nat) : List Nat :=
  let q := rate - m.length % rate
  if q = 1 then m ++ [dom ||| 0x80] else m ++ [dom] ++ List.replicate (q - 2) 0 ++ [0x80]
def zeroState : List Nat := List.replicate 25 0
def absorbed (rate dom : Nat) (m : List Nat) : List Nat :=
  let p := padK rate dom m
  absorb rate zeroState (chunk rate (p.length / rate) p)
def block (rate : Nat) (s : List Nat) : List Nat := (s.take (rate / 8)).flatMap (leOut 8)
def squeeze (rate : Nat) : Nat -> List Nat -> List Nat
  | 0, _ => []
  | 1, s => block rate s
  | k + 2, s => block rate s ++ squeeze rate (k + 1) (keccakF s)
def sponge (rate dom : Nat) (m : List Nat) (n : Nat) : List Nat := (squeeze rate ((n + rate - 1) / rate) (absorbed rate dom m)).take n
def sha3_256 (m : List Nat) : List Nat := sponge 136 0x06 m 32
def sha3_512 (m : List Nat) : List Nat := sponge 72 0x06 m 64
def shake256 (m : List Nat) (n : Nat) : List Nat := sponge 136 0x1F m n`

/** ML-KEM-768, FIPS 203: q = 3329, ζ = 17, k = 3, η1 = η2 = 2, du = 10, dv = 4. The NTT zetas and base-case gammas are
 *  derived from ζ and BitRev7 (§4.3), never typed. Algorithms 7–14 and 16–17, in the spec's own order; only what X-Wing
 *  reaches is ported: key generation's encapsulation key and encapsulation (X-Wing's decapsulation key is its seed).
 *  Polynomials are lists of 256 coefficients: each NTT layer pairs a block's two halves by zipping them, in place of the
 *  indexed updates the spec writes, which the kernel would walk a list for on every access */
const MLKEM768_DEFS = `def sumL (l : List Nat) : Nat := l.foldl (fun a b => a + b) 0
def zeroP : List Nat := List.replicate 256 0
def polyAdd (a b : List Nat) : List Nat := List.zipWith (fun x y => (x + y) % 3329) a b
def brv7 (i : Nat) : Nat := (List.range 7).foldl (fun acc j => acc * 2 + (i >>> j) % 2) 0
def ZETA : List Nat := (List.range 128).map (fun i => 17 ^ brv7 i % 3329)
def GAMMA : List Nat := (List.range 128).map (fun i => 17 ^ (2 * brv7 i + 1) % 3329)
/-- Algorithm 7, SampleNTT: SHAKE128 of the 34-byte input, read three bytes at a time into two 12-bit candidates below q -/
def parse3 : List Nat -> List Nat
  | c0 :: c1 :: c2 :: rest =>
    let d1 := c0 + 256 * (c1 % 16)
    let d2 := c1 / 16 + 16 * c2
    (if d1 < 3329 then [d1] else []) ++ (if d2 < 3329 then [d2] else []) ++ parse3 rest
  | _ => []
def sampleLoop : Nat -> List Nat -> List Nat -> List Nat
  | 0, _, acc => acc
  | f + 1, s, acc =>
    let acc' := acc ++ parse3 (block 168 s)
    if 256 <= acc'.length then acc' else sampleLoop f (keccakF s) acc'
def sampleNTT (b : List Nat) : List Nat := (sampleLoop 32 (absorbed 168 0x1F b) []).take 256
/-- Algorithm 8, SamplePolyCBD: coefficient i is the sum of eta bits less the sum of the next eta -/
def bitsLE (b : List Nat) : List Nat := b.foldr (fun x acc => (List.range 8).map (fun j => (x >>> j) % 2) ++ acc) []
def cbd (eta : Nat) (b : List Nat) : List Nat :=
  (chunk (2 * eta) 256 (bitsLE b)).map (fun g => (sumL (g.take eta) + 3329 - sumL (g.drop eta)) % 3329)
/-- sec. 4.1: PRF_eta(s, b) = SHAKE256(s || b, 64 eta bytes) -/
def prf (eta : Nat) (s : List Nat) (n : Nat) : List Nat := shake256 (s ++ [n]) (64 * eta)
/-- Algorithm 9's butterflies on one block: f[j] + zeta*f[j + len] and f[j] - zeta*f[j + len], over the block's two halves -/
def bfly (z : Nat) : List Nat -> List Nat -> Prod (List Nat) (List Nat)
  | a :: as, b :: bs =>
    let t := z * b % 3329
    match bfly z as bs with
    | (l, h) => ((a + t) % 3329 :: l, (a + 3329 - t) % 3329 :: h)
  | _, _ => ([], [])
/-- one layer: the blocks of 2*len coefficients in order, each with the next zeta -/
def nttLayer (len : Nat) : List Nat -> List Nat -> List Nat
  | z :: zs, f =>
    match bfly z (f.take len) ((f.drop len).take len) with
    | (l, h) => l ++ h ++ nttLayer len zs (f.drop (2 * len))
  | [], _ => []
/-- Algorithm 9, NTT: the layer of half-length len takes the zetas zeta^BitRev7(i) for i = 128/len ... 256/len - 1 -/
def ntt (f : List Nat) : List Nat :=
  [128, 64, 32, 16, 8, 4, 2].foldl (fun f len => nttLayer len ((ZETA.drop (128 / len)).take (128 / len)) f) f
/-- Algorithm 10's butterflies: f[j] + f[j + len] and zeta*(f[j + len] - f[j]) -/
def ibfly (z : Nat) : List Nat -> List Nat -> Prod (List Nat) (List Nat)
  | a :: as, b :: bs =>
    match ibfly z as bs with
    | (l, h) => ((a + b) % 3329 :: l, z * ((b + 3329 - a) % 3329) % 3329 :: h)
  | _, _ => ([], [])
def invLayer (len : Nat) : List Nat -> List Nat -> List Nat
  | z :: zs, f =>
    match ibfly z (f.take len) ((f.drop len).take len) with
    | (l, h) => l ++ h ++ invLayer len zs (f.drop (2 * len))
  | [], _ => []
/-- Algorithm 10, NTT^-1: the layer of half-length len takes i = 256/len - 1 down to 128/len; then the factor 128^-1 = 3303 -/
def invNtt (f : List Nat) : List Nat :=
  ([2, 4, 8, 16, 32, 64, 128].foldl (fun f len => invLayer len ((ZETA.drop (128 / len)).take (128 / len)).reverse f) f).map (fun x => x * 3303 % 3329)
/-- Algorithms 11 and 12, MultiplyNTTs and BaseCaseMultiply: coefficient pairs with gamma = zeta^(2*BitRev7(i)+1) -/
def mulPairs : List Nat -> List Nat -> List Nat -> List Nat
  | gm :: gms, a0 :: a1 :: as, b0 :: b1 :: bs =>
    (a0 * b0 + a1 * b1 % 3329 * gm) % 3329 :: (a0 * b1 + a1 * b0) % 3329 :: mulPairs gms as bs
  | _, _, _ => []
def mulNtt (f g : List Nat) : List Nat := mulPairs GAMMA f g
/-- Algorithms 5 and 6, ByteEncode_d and ByteDecode_12; sec. 4.2.1 Compress_d -/
def encodeD (d : Nat) (f : List Nat) : List Nat := leOut (32 * d) (foldS (fun acc x => acc * 2 ^ d + x) 0 f.reverse)
def encodeV (d : Nat) (v : List (List Nat)) : List Nat := v.foldr (fun p acc => encodeD d p ++ acc) []
def decode12 (b : List Nat) : List Nat :=
  let n := leN b
  (List.range 256).map (fun i => (n >>> (12 * i)) % 4096 % 3329)
def compress (d x : Nat) : Nat := (2 ^ (d + 1) * x + 3329) / 6658 % 2 ^ d
/-- Algorithm 13, K-PKE.KeyGen: (ek, dk_PKE) -/
def kpkeKeygen (d : List Nat) : Prod (List Nat) (List Nat) :=
  let g := sha3_512 (d ++ [3])
  let rho := g.take 32
  let sigma := g.drop 32
  let s := (List.range 3).map (fun i => ntt (cbd 2 (prf 2 sigma i)))
  let t := (List.range 3).map (fun i =>
    polyAdd ((List.range 3).foldl (fun acc j => polyAdd acc (mulNtt (sampleNTT (rho ++ [j, i])) (s.getD j zeroP))) zeroP)
      (ntt (cbd 2 (prf 2 sigma (3 + i)))))
  (encodeV 12 t ++ rho, encodeV 12 s)
/-- Algorithm 14, K-PKE.Encrypt -/
def kpkeEncrypt (ek m r : List Nat) : List Nat :=
  let t := (List.range 3).map (fun i => decode12 ((ek.drop (384 * i)).take 384))
  let rho := ek.drop 1152
  let y := (List.range 3).map (fun i => ntt (cbd 2 (prf 2 r i)))
  let u := (List.range 3).map (fun i =>
    polyAdd (invNtt ((List.range 3).foldl (fun acc j => polyAdd acc (mulNtt (sampleNTT (rho ++ [i, j])) (y.getD j zeroP))) zeroP))
      (cbd 2 (prf 2 r (3 + i))))
  let mu := (List.range 256).map (fun k => (leN m >>> k) % 2 * 1665)
  let v := polyAdd (polyAdd (invNtt ((List.range 3).foldl (fun acc i => polyAdd acc (mulNtt (t.getD i zeroP) (y.getD i zeroP))) zeroP))
    (cbd 2 (prf 2 r 6))) mu
  encodeV 10 (u.map (fun p => p.map (compress 10))) ++ encodeD 4 (v.map (compress 4))
/-- Algorithm 17, ML-KEM.Encaps_internal: (K, c) -/
def mlkemEncaps (ek m : List Nat) : Prod (List Nat) (List Nat) :=
  let g := sha3_512 (m ++ sha3_256 ek)
  (g.take 32, kpkeEncrypt ek m (g.drop 32))`

/** X-Wing, draft-connolly-cfrg-xwing-kem, as noble's ml_kem768_x25519 composes it: the 32-byte seed is the decapsulation
 *  key; SHAKE256 expands it to ML-KEM-768's d ‖ z and X25519's secret; the public key is ek_M ‖ X25519(sk_X, 9); the
 *  64-byte encapsulation randomness is ML-KEM's m ‖ X25519's ephemeral secret; the shared secret is
 *  SHA3-256(ss_M ‖ ss_X ‖ ct_X ‖ pk_X ‖ label), the label written as the draft writes it */
const XWING_DEFS = `def label : List Nat := "\\\\.//^\\\\".toList.map Char.toNat
def base9 : List Nat := 9 :: List.replicate 31 0
def xwingPk (seed : List Nat) : List Nat :=
  let e := shake256 seed 96
  (kpkeKeygen (e.take 32)).1 ++ x25519 (e.drop 64) base9
/-- (shared secret, ciphertext) -/
def xwingEncaps (pk eseed : List Nat) : Prod (List Nat) (List Nat) :=
  let pkX := pk.drop 1184
  let ekX := eseed.drop 32
  let ctX := x25519 ekX base9
  match mlkemEncaps (pk.take 1184) (eseed.take 32) with
  | (ssM, ctM) => (sha3_256 (ssM ++ x25519 ekX pkX ++ ctX ++ pkX ++ label), ctM ++ ctX)
/-- the X-Wing public key of the 32-byte seed, as one number -/
def pkT (seed : Nat) : Nat := word (xwingPk (bytesOf 32 seed))
/-- the X-Wing secret key of the 32-byte seed: the seed itself, as one number -/
def skT (seed : Nat) : Nat := word (bytesOf 32 seed)
/-- the X-Wing ciphertext to the seed's public key under the 64-byte randomness, as one number -/
def ctT (seed eseed : Nat) : Nat := word (xwingEncaps (xwingPk (bytesOf 32 seed)) (bytesOf 64 eseed)).2
/-- the X-Wing shared secret to the seed's public key under the 64-byte randomness, as one number -/
def ssT (seed eseed : Nat) : Nat := word (xwingEncaps (xwingPk (bytesOf 32 seed)) (bytesOf 64 eseed)).1`


// ── ML-KEM-1024 (FIPS 203): the 768 core (NTT, sampling, encodings) over k = 4, du = 11, dv = 5, eta1 = eta2 = 2 ──────────
const MLKEM_CORE = MLKEM768_DEFS.slice(0, MLKEM768_DEFS.indexOf('/-- Algorithm 13'))
const MLKEM1024_DEFS = `${MLKEM_CORE}def decodeD (d : Nat) (b : List Nat) : List Nat :=
  let n := leN b
  (List.range 256).map (fun i => (n >>> (d * i)) % 2 ^ d)
/-- sec. 4.2.1 Decompress_d: round(q y / 2^d), halves up -/
def decompress (d y : Nat) : Nat := (3329 * y + 2 ^ (d - 1)) / 2 ^ d
def polySub (a b : List Nat) : List Nat := List.zipWith (fun x y => (x + 3329 - y) % 3329) a b
/-- the NTT-domain dot product of two vectors of four polynomials -/
def dot4 (a b : List (List Nat)) : List Nat :=
  (List.range 4).foldl (fun acc j => polyAdd acc (mulNtt (a.getD j zeroP) (b.getD j zeroP))) zeroP
/-- the row i of A times s, in the NTT domain: A[i][j] = SampleNTT(rho || j || i) -/
def rowS (rho : List Nat) (s : List (List Nat)) (i : Nat) : List Nat :=
  (List.range 4).foldl (fun acc j => polyAdd acc (mulNtt (sampleNTT (rho ++ [j, i])) (s.getD j zeroP))) zeroP
/-- the column i of A transposed times y: A[j][i] = SampleNTT(rho || i || j) -/
def colY (rho : List Nat) (y : List (List Nat)) (i : Nat) : List Nat :=
  (List.range 4).foldl (fun acc j => polyAdd acc (mulNtt (sampleNTT (rho ++ [i, j])) (y.getD j zeroP))) zeroP
def secretS (sigma : List Nat) : List (List Nat) := (List.range 4).map (fun i => ntt (cbd 2 (prf 2 sigma i)))
def tPoly (rho sigma : List Nat) (s : List (List Nat)) (i : Nat) : List Nat :=
  polyAdd (rowS rho s i) (ntt (cbd 2 (prf 2 sigma (4 + i))))
/-- Algorithm 13, K-PKE.KeyGen: (ek, dk_PKE) -/
def kpkeKeygen4 (d : List Nat) : Prod (List Nat) (List Nat) :=
  let g := sha3_512 (d ++ [4])
  let rho := g.take 32
  let sigma := g.drop 32
  let s := secretS sigma
  ((encodeV 12 ((List.range 4).map (tPoly rho sigma s))) ++ rho, encodeV 12 s)
/-- Algorithm 16, ML-KEM.KeyGen_internal: (ek, dk) -/
def mlkemKeyGen (d z : List Nat) : Prod (List Nat) (List Nat) :=
  match kpkeKeygen4 d with
  | (ek, dkp) => (ek, dkp ++ ek ++ sha3_256 ek ++ z)
def yVec (r : List Nat) : List (List Nat) := (List.range 4).map (fun i => ntt (cbd 2 (prf 2 r i)))
def uPoly (rho r : List Nat) (y : List (List Nat)) (i : Nat) : List Nat :=
  polyAdd (invNtt (colY rho y i)) (cbd 2 (prf 2 r (4 + i)))
def vPoly (ek m r : List Nat) (y : List (List Nat)) : List Nat :=
  let t := (List.range 4).map (fun i => decode12 ((ek.drop (384 * i)).take 384))
  let mu := (List.range 256).map (fun k => (leN m >>> k) % 2 * 1665)
  polyAdd (polyAdd (invNtt (dot4 t y)) (cbd 2 (prf 2 r 8))) mu
/-- Algorithm 14, K-PKE.Encrypt -/
def kpkeEncrypt4 (ek m r : List Nat) : List Nat :=
  let rho := ek.drop 1536
  let y := yVec r
  encodeV 11 (((List.range 4).map (uPoly rho r y)).map (fun p => p.map (compress 11))) ++ encodeD 5 ((vPoly ek m r y).map (compress 5))
/-- Algorithm 17, ML-KEM.Encaps_internal: (K, c) -/
def mlkemEncaps4 (ek m : List Nat) : Prod (List Nat) (List Nat) :=
  let g := sha3_512 (m ++ sha3_256 ek)
  (g.take 32, kpkeEncrypt4 ek m (g.drop 32))
/-- Algorithm 15, K-PKE.Decrypt -/
def kpkeDecrypt4 (dkp c : List Nat) : List Nat :=
  let u := (List.range 4).map (fun i => (decodeD 11 ((c.drop (352 * i)).take 352)).map (decompress 11))
  let v := (decodeD 5 (c.drop 1408)).map (decompress 5)
  let s := (List.range 4).map (fun i => decode12 ((dkp.drop (384 * i)).take 384))
  encodeD 1 ((polySub v (invNtt (dot4 s (u.map ntt)))).map (compress 1))
/-- Algorithm 18, ML-KEM.Decaps_internal, with the implicit rejection key J(z || c) -/
def mlkemDecaps4 (dk c : List Nat) : List Nat :=
  let m := kpkeDecrypt4 (dk.take 1536) c
  let g := sha3_512 (m ++ (dk.drop 3104).take 32)
  if c = kpkeEncrypt4 ((dk.drop 1536).take 1568) m (g.drop 32) then g.take 32 else shake256 ((dk.drop 3136) ++ c) 32
/-- FIPS 203 sec. 7.2 (the modulus check): the encapsulation key has 1568 bytes and ByteEncode_12(ByteDecode_12(.)) gives each block back -/
def ekValid (ek : List Nat) : Bool :=
  ek.length = 1568 && (List.range 4).all (fun i => (encodeD 12 (decode12 ((ek.drop (384 * i)).take 384))) = (ek.drop (384 * i)).take 384)
/-- FIPS 203 sec. 7.3: the decapsulation key has 3168 bytes, its stored hash is H(ek), and its ek is valid -/
def dkValid (dk : List Nat) : Bool :=
  dk.length = 3168 && sha3_256 ((dk.drop 1536).take 1568) = (dk.drop 3104).take 32 && ekValid ((dk.drop 1536).take 1568)
def ekT (d z : Nat) : Nat := word (mlkemKeyGen (bytesOf 32 d) (bytesOf 32 z)).1
def dkT (d z : Nat) : Nat := word (mlkemKeyGen (bytesOf 32 d) (bytesOf 32 z)).2
def encCtT (ek m : Nat) : Nat := word (mlkemEncaps4 (bytesOf 1568 ek) (bytesOf 32 m)).2
def encKT (ek m : Nat) : Nat := word (mlkemEncaps4 (bytesOf 1568 ek) (bytesOf 32 m)).1
def decKT (dk c : Nat) : Nat := word (mlkemDecaps4 (bytesOf 3168 dk) (bytesOf 1568 c))
def ekOkT (ek : Nat) : Nat := if ekValid (bytesOf 1568 ek) then 1 else 0
def dkOkT (dk : Nat) : Nat := if dkValid (bytesOf 3168 dk) then 1 else 0`

// ── ML-DSA-87 (FIPS 204): q = 8380417, zeta = 1753, (k, l) = (8, 7), eta = 2, gamma1 = 2^19, gamma2 = (q-1)/32, tau = 60 ──────
/** the polynomial arithmetic, sampling, encodings and key generation; the zetas are derived from 1753 and BitRev8, never typed */
const MLDSA87_DEFS = `def zD : List Nat := List.replicate 256 0
def brv8 (i : Nat) : Nat := (List.range 8).foldl (fun acc j => acc * 2 + (i >>> j) % 2) 0
def ZD : List Nat := (List.range 256).map (fun i => 1753 ^ brv8 i % 8380417)
def addD (a b : List Nat) : List Nat := List.zipWith (fun x y => (x + y) % 8380417) a b
def subD (a b : List Nat) : List Nat := List.zipWith (fun x y => (x + 8380417 - y) % 8380417) a b
def mulD (a b : List Nat) : List Nat := List.zipWith (fun x y => x * y % 8380417) a b
/-- Algorithm 41's butterflies on one block: f[j] + zeta*f[j + len] and f[j] - zeta*f[j + len] -/
def bflyD (z : Nat) : List Nat -> List Nat -> Prod (List Nat) (List Nat)
  | a :: as, b :: bs =>
    let t := z * b % 8380417
    match bflyD z as bs with
    | (l, h) => ((a + t) % 8380417 :: l, (a + 8380417 - t) % 8380417 :: h)
  | _, _ => ([], [])
def nttLayerD (len : Nat) : List Nat -> List Nat -> List Nat
  | z :: zs, f =>
    match bflyD z (f.take len) ((f.drop len).take len) with
    | (l, h) => l ++ h ++ nttLayerD len zs (f.drop (2 * len))
  | [], _ => []
/-- Algorithm 41, NTT: the layer of half-length len takes the zetas ZETA[m] for m = 128/len ... 256/len - 1 -/
def nttD (f : List Nat) : List Nat :=
  [128, 64, 32, 16, 8, 4, 2, 1].foldl (fun f len => nttLayerD len ((ZD.drop (128 / len)).take (128 / len)) f) f
/-- Algorithm 42's butterflies: f[j] + f[j + len] and zeta*(f[j + len] - f[j]) (the spec's -ZETA[m] * (f[j] - f[j + len])) -/
def ibflyD (z : Nat) : List Nat -> List Nat -> Prod (List Nat) (List Nat)
  | a :: as, b :: bs =>
    match ibflyD z as bs with
    | (l, h) => ((a + b) % 8380417 :: l, z * ((b + 8380417 - a) % 8380417) % 8380417 :: h)
  | _, _ => ([], [])
def invLayerD (len : Nat) : List Nat -> List Nat -> List Nat
  | z :: zs, f =>
    match ibflyD z (f.take len) ((f.drop len).take len) with
    | (l, h) => l ++ h ++ invLayerD len zs (f.drop (2 * len))
  | [], _ => []
/-- Algorithm 42, NTT^-1: the zetas in the reverse order, then the factor 256^-1 = 8347681 -/
def invNttD (f : List Nat) : List Nat :=
  ([1, 2, 4, 8, 16, 32, 64, 128].foldl (fun f len => invLayerD len ((ZD.drop (128 / len)).take (128 / len)).reverse f) f).map (fun x => x * 8347681 % 8380417)
/-- the candidates of Algorithm 14, CoeffFromThreeBytes: 23 bits below q -/
def parseD : List Nat -> List Nat
  | c0 :: c1 :: c2 :: rest =>
    let z := c0 + 256 * c1 + 65536 * (c2 % 128)
    (if z < 8380417 then [z] else []) ++ parseD rest
  | _ => []
/-- the candidates of Algorithm 15, CoeffFromHalfByte for eta = 2: a nibble below 15 gives 2 - (nibble mod 5) -/
def parseE : List Nat -> List Nat
  | z :: rest =>
    (if z % 16 < 15 then [(8380417 + 2 - z % 16 % 5) % 8380417] else []) ++ (if z / 16 < 15 then [(8380417 + 2 - z / 16 % 5) % 8380417] else []) ++ parseE rest
  | [] => []
def loopD (rate : Nat) (parse : List Nat -> List Nat) (need : Nat) : Nat -> List Nat -> List Nat -> List Nat
  | 0, _, acc => acc
  | f + 1, s, acc =>
    let acc' := acc ++ parse (block rate s)
    if need <= acc'.length then acc' else loopD rate parse need f (keccakF s) acc'
/-- Algorithm 30, RejNTTPoly: SHAKE128 of rho || s || r -/
def rejNtt (b : List Nat) : List Nat := (loopD 168 parseD 256 8 (absorbed 168 0x1F b) []).take 256
/-- Algorithm 31, RejBoundedPoly: SHAKE256 of rho' || r (two bytes, low first) -/
def rejBounded (b : List Nat) : List Nat := (loopD 136 parseE 256 8 (absorbed 136 0x1F b) []).take 256
/-- row r of A (ExpandA: A[r][s] = RejNTTPoly(rho || s || r)) times the NTT-domain vector v -/
def rowA (rho : List Nat) (v : List (List Nat)) (r : Nat) : List Nat :=
  (List.range 7).foldl (fun acc s => addD acc (mulD (rejNtt (rho ++ [s, r])) (v.getD s zD))) zD
/-- Algorithm 33, ExpandS: cnt polynomials from index off on -/
def sVec (rp : List Nat) (off cnt : Nat) : List (List Nat) :=
  (List.range cnt).map (fun r => rejBounded (rp ++ [(off + r) % 256, (off + r) / 256]))
/-- SimpleBitPack and BitPack: the d-bit little-endian coefficients of a polynomial -/
def encP (d : Nat) (f : List Nat) : List Nat := leOut (32 * d) (foldS (fun acc x => acc * 2 ^ d + x) 0 f.reverse)
def encV (d : Nat) (v : List (List Nat)) : List Nat := v.foldr (fun p acc => encP d p ++ acc) []
/-- Power2Round's high part (d = 13): the centered remainder is at most 4096 -/
def p2r1 (r : Nat) : Nat := (r + 4095) / 8192
/-- BitPack(s, 2, 2): the value 2 - s of a coefficient held mod q -/
def sPack (c : Nat) : Nat := if c <= 2 then 2 - c else 2 + (8380417 - c)
/-- Algorithm 6, ML-DSA.KeyGen_internal: (pk, sk) -/
def settledV : List (List Nat) -> Bool
  | [] => true
  | p :: ps => settled p && settledV ps
/-- Algorithm 6, ML-DSA.KeyGen_internal: (pk, sk). Each value used more than once is decided first (settled), so the
kernel evaluates it once: without that, s1h is rebuilt for every term of A * s1 -/
def dsaKeyGen (xi : List Nat) : Prod (List Nat) (List Nat) :=
  let e := shake256 (xi ++ [8, 7]) 128
  if settled e then
  let rho := e.take 32
  let rp := (e.drop 32).take 64
  let kk := e.drop 96
  let s1 := sVec rp 0 7
  let s2 := sVec rp 7 8
  if settledV s1 && settledV s2 then
  let s1h := s1.map nttD
  if settledV s1h then
  let t := (List.range 8).map (fun r => addD (invNttD (rowA rho s1h r)) (s2.getD r zD))
  if settledV t then
  let t1 := t.map (fun p => p.map p2r1)
  let t0 := (t.zip t1).map (fun q => (q.1.zip q.2).map (fun x => 4096 + 8192 * x.2 - x.1))
  let pk := rho ++ encV 10 t1
  (pk, rho ++ kk ++ shake256 pk 64 ++ encV 3 (s1.map (fun p => p.map sPack)) ++ encV 3 (s2.map (fun p => p.map sPack)) ++ encV 13 t0)
  else ([], []) else ([], []) else ([], []) else ([], [])
def dsaPkT (seed : Nat) : Nat := word (dsaKeyGen (bytesOf 32 seed)).1
def dsaSkT (seed : Nat) : Nat := word (dsaKeyGen (bytesOf 32 seed)).2
/-- BitUnpack / SimpleBitUnpack: the d-bit little-endian coefficients of a polynomial -/
def decB (d : Nat) (b : List Nat) : List Nat :=
  let n := leN b
  (List.range 256).map (fun i => (n >>> (d * i)) % 2 ^ d)
/-- Decompose with gamma2 = 261888 (sec. 7.4): the raw high part, 16 when r - r0 = q - 1 (then HighBits is 0, r0 one less) -/
def hiRaw (r : Nat) : Nat := if r % 523776 > 261888 then r / 523776 + 1 else r / 523776
def high (r : Nat) : Nat := let h := hiRaw r; if h = 16 then 0 else h
/-- |LowBits(r)|: the centered remainder mod 2*gamma2, with the special case r - r0 = q - 1 reading r - q -/
def lowAbs (r : Nat) : Nat :=
  let m := r % 523776
  if hiRaw r = 16 then 8380417 - r else if m > 261888 then 523776 - m else m
/-- r0 > 0 in Decompose -/
def lowPos (r : Nat) : Bool := hiRaw r != 16 && 0 < r % 523776 && r % 523776 <= 261888
/-- Algorithm 40, UseHint -/
def useHint (h r : Nat) : Nat :=
  if h = 1 then (if lowPos r then (high r + 1) % 16 else (high r + 15) % 16) else high r
/-- the coefficient c mod q has absolute value (its centered representative) below bound -/
def normOk (bound : Nat) (p : List Nat) : Bool := p.all (fun c => Nat.min c (8380417 - c) < bound)
def normOkV (bound : Nat) : List (List Nat) -> Bool
  | [] => true
  | p :: ps => normOk bound p && normOkV bound ps
def findPos (s : List Nat) (i : Nat) : Nat -> Nat -> Nat
  | 0, pos => pos
  | f + 1, pos => if s.getD pos 255 <= i then pos else findPos s i f (pos + 1)
def ballStep (s : List Nat) (signs : Nat) (st : Prod (List Nat) Nat) (k : Nat) : Prod (List Nat) Nat :=
  let i := 196 + k
  let pos := findPos s i 400 st.2
  let j := s.getD pos 0
  let c1 := st.1.set i (st.1.getD j 0)
  (c1.set j (if (signs >>> k) % 2 = 1 then 8380416 else 1), pos + 1)
/-- Algorithm 29, SampleInBall, tau = 60: a polynomial of 60 coefficients +-1 -/
def sampleInBall (rho : List Nat) : List Nat :=
  let s := shake256 rho 408
  ((List.range 60).foldl (ballStep (s.drop 8) (leN (s.take 8))) (zD, 0)).1
def sinc : List Nat -> Bool
  | a :: b :: r => a < b && sinc (b :: r)
  | _ => true
/-- Algorithm 21's row i: the indices y[index .. y[75 + i] - 1], in strictly increasing order, with the limits checked -/
def hintStep (y : List Nat) (i idx : Nat) : Option (Prod Nat (List Nat)) :=
  let lim := y.getD (75 + i) 0
  if lim < idx || 75 < lim then none else
  let idxs := (y.drop idx).take (lim - idx)
  if sinc idxs then some (lim, (List.range 256).map (fun j => if idxs.contains j then 1 else 0)) else none
def hintGo (y : List Nat) : Nat -> Nat -> List (List Nat) -> Option (Prod Nat (List (List Nat)))
  | 0, idx, acc => some (idx, acc)
  | n + 1, idx, acc =>
    match hintStep y (7 - n) idx with
    | none => none
    | some (idx', row) => hintGo y n idx' (acc ++ [row])
/-- Algorithm 21, HintBitUnpack: the eight rows, or none for a malformed hint (a nonzero byte past the last index too) -/
def hintRows (y : List Nat) : Option (List (List Nat)) :=
  match hintGo y 8 0 [] with
  | none => none
  | some (idx, rows) => if ((y.take 75).drop idx).all (fun b => b = 0) then some rows else none
/-- Algorithm 20, HintBitPack -/
def hintPack (h : List (List Nat)) : List Nat :=
  let idxs := h.map (fun row => (List.range 256).filter (fun j => row.getD j 0 = 1))
  let flat := idxs.flatMap (fun l => l)
  flat ++ List.replicate (75 - flat.length) 0 ++ (List.range 8).map (fun i => ((idxs.take (i + 1)).map (fun l => l.length)).foldl (fun a b => a + b) 0)
/-- Algorithm 8, ML-DSA.Verify_internal on M' = 0 || |ctx| || ctx || M -/
def dsaVerify (pk msg ctx sig : List Nat) : Bool :=
  let rho := pk.take 32
  let t1h := (List.range 8).map (fun i => nttD ((decB 10 ((pk.drop (32 + 320 * i)).take 320)).map (fun x => x * 8192 % 8380417)))
  let ct := sig.take 64
  let z := (List.range 7).map (fun i => (decB 20 ((sig.drop (64 + 640 * i)).take 640)).map (fun x => (524288 + 8380417 - x) % 8380417))
  match hintRows (sig.drop 4544) with
  | none => false
  | some h =>
    let mu := shake256 (shake256 pk 64 ++ [0, ctx.length] ++ ctx ++ msg) 64
    let ch := nttD (sampleInBall ct)
    let zh := z.map nttD
    if settledV t1h && settledV zh && settled ch then
    let wr := (List.range 8).map (fun r => invNttD (subD (rowA rho zh r) (mulD ch (t1h.getD r zD))))
    if settledV wr then
    let w1 := (wr.zip h).map (fun q => (q.1.zip q.2).map (fun x => useHint x.2 x.1))
    normOkV 524168 z && ct = shake256 (mu ++ encV 4 w1) 64
    else false else false
def dsaVerifyT (pkl pk ml m cl c sl sg : Nat) : Nat := if dsaVerify (bytesOf pkl pk) (bytesOf ml m) (bytesOf cl c) (bytesOf sl sg) then 1 else 0
def settledM : List (List (List Nat)) -> Bool
  | [] => true
  | r :: rs => settledV r && settledM rs
/-- Algorithm 32, ExpandA: A[r][s] = RejNTTPoly(rho || s || r), decided once for all the attempts of a signature -/
def expandA (rho : List Nat) : List (List (List Nat)) :=
  (List.range 8).map (fun r => (List.range 7).map (fun s => rejNtt (rho ++ [s, r])))
def rowM (a : List (List (List Nat))) (v : List (List Nat)) (r : Nat) : List Nat :=
  (List.range 7).foldl (fun acc s => addD acc (mulD ((a.getD r []).getD s zD) (v.getD s zD))) zD
/-- Algorithm 7, ML-DSA.Sign_internal, one attempt at kappa: the signature, or none when a check rejects it -/
def dsaAttempt (a : List (List (List Nat))) (mu rpp : List Nat) (s1h s2h t0h : List (List Nat)) (kappa : Nat) : Option (List Nat) :=
  let y := (List.range 7).map (fun r => (decB 20 (shake256 (rpp ++ [(kappa + r) % 256, (kappa + r) / 256]) 640)).map (fun x => (524288 + 8380417 - x) % 8380417))
  if settledV y then
  let yh := y.map nttD
  if settledV yh then
  let w := (List.range 8).map (fun r => invNttD (rowM a yh r))
  if settledV w then
  let ct := shake256 (mu ++ encV 4 (w.map (fun p => p.map high))) 64
  let ch := nttD (sampleInBall ct)
  if settled ch then
  let cs1 := s1h.map (fun s => invNttD (mulD ch s))
  let cs2 := s2h.map (fun s => invNttD (mulD ch s))
  let ct0 := t0h.map (fun s => invNttD (mulD ch s))
  if settledV cs1 && settledV cs2 && settledV ct0 then
  let z := (y.zip cs1).map (fun q => addD q.1 q.2)
  let r := (w.zip cs2).map (fun q => subD q.1 q.2)
  let hh := (r.zip ct0).map (fun q => (q.1.zip q.2).map (fun x => if high ((x.1 + x.2) % 8380417) != high x.1 then 1 else 0))
  if normOkV 524168 z && (r.all (fun p => p.all (fun c => lowAbs c < 261768))) && normOkV 261888 ct0 && (hh.map (fun p => p.foldl (fun a b => a + b) 0)).foldl (fun a b => a + b) 0 <= 75 then
    some (ct ++ encV 20 (z.map (fun p => p.map (fun c => (524288 + 8380417 - c) % 8380417))) ++ hintPack hh)
  else none
  else none else none else none else none else none
def dsaLoop (a : List (List (List Nat))) (mu rpp : List Nat) (s1h s2h t0h : List (List Nat)) : Nat -> Nat -> List Nat
  | 0, _ => []
  | f + 1, kappa =>
    match dsaAttempt a mu rpp s1h s2h t0h kappa with
    | some sg => sg
    | none => dsaLoop a mu rpp s1h s2h t0h f (kappa + 7)
/-- Algorithm 7 on the secret key sk, the message M' = 0 || |ctx| || ctx || M and the 32 bytes rnd -/
def dsaSign (sk msg ctx rnd : List Nat) : List Nat :=
  let rho := sk.take 32
  let mu := shake256 ((sk.drop 64).take 64 ++ [0, ctx.length] ++ ctx ++ msg) 64
  let rpp := shake256 ((sk.drop 32).take 32 ++ rnd ++ mu) 64
  let s1h := (List.range 7).map (fun i => nttD ((decB 3 ((sk.drop (128 + 96 * i)).take 96)).map (fun x => (8380417 + 2 - x) % 8380417)))
  let s2h := (List.range 8).map (fun i => nttD ((decB 3 ((sk.drop (800 + 96 * i)).take 96)).map (fun x => (8380417 + 2 - x) % 8380417)))
  let t0h := (List.range 8).map (fun i => nttD ((decB 13 ((sk.drop (1568 + 416 * i)).take 416)).map (fun x => (8380417 + 4096 - x) % 8380417)))
  let a := expandA rho
  if settledM a && settledV s1h && settledV s2h && settledV t0h then dsaLoop a mu rpp s1h s2h t0h 64 0 else []
def dsaSignT (kl sk ml m cl c rnd : Nat) : Nat := word (dsaSign (bytesOf kl sk) (bytesOf ml m) (bytesOf cl c) (bytesOf 32 rnd))`


/** ML-DSA-87 signing in stages (src/pqc/mldsa/sign-walk.ts names the states): a state is a list of numbers, and a vector
 *  of polynomials is ONE number, each coefficient in three bytes, so that a step's literals stay small. Every stage takes the
 *  state before it and gives the state after: 0 mu, 1 rho'', 2 s1, 3 s2, 4 t0, 5 kappa, then the attempt's own 6 y, 7 NTT(y),
 *  8-11 w in four pairs of rows, 12 c-tilde, 13 NTT(c), 14 c*s1, 15 c*s2, 16 c*t0 */
const MLDSA87_STAGES = `def p3 (p : List Nat) : List Nat := p.flatMap (fun c => [c / 65536, c / 256 % 256, c % 256])
def pv (v : List (List Nat)) : Nat := word (v.flatMap p3)
def uv (k n : Nat) : List (List Nat) :=
  (chunk 768 k (bytesOf (768 * k) n)).map (fun b => (chunk 3 256 b).map (fun t => t.getD 0 0 * 65536 + t.getD 1 0 * 256 + t.getD 2 0))
def sMu (sk msg ctx : List Nat) : List Nat := shake256 ((sk.drop 64).take 64 ++ [0, ctx.length] ++ ctx ++ msg) 64
def sRpp (sk msg ctx rnd : List Nat) : List Nat := shake256 ((sk.drop 32).take 32 ++ rnd ++ sMu sk msg ctx) 64
def s1hOf (sk : List Nat) : List (List Nat) := (List.range 7).map (fun i => nttD ((decB 3 ((sk.drop (128 + 96 * i)).take 96)).map (fun x => (8380417 + 2 - x) % 8380417)))
def s2hOf (sk : List Nat) : List (List Nat) := (List.range 8).map (fun i => nttD ((decB 3 ((sk.drop (800 + 96 * i)).take 96)).map (fun x => (8380417 + 2 - x) % 8380417)))
def t0hOf (sk : List Nat) : List (List Nat) := (List.range 8).map (fun i => nttD ((decB 13 ((sk.drop (1568 + 416 * i)).take 416)).map (fun x => (8380417 + 4096 - x) % 8380417)))
def stP1 (sk msg ctx rnd : List Nat) : List Nat := [word (sMu sk msg ctx), word (sRpp sk msg ctx rnd), pv (s1hOf sk)]
def stP2 (sk st : List Nat) : List Nat := st ++ [pv (s2hOf sk)]
def stP3 (sk st : List Nat) : List Nat := st ++ [pv (t0hOf sk), 0]
def stY (st : List Nat) : List Nat :=
  let rpp := bytesOf 64 (st.getD 1 0)
  let k := st.getD 5 0
  let y := (List.range 7).map (fun r => (decB 20 (shake256 (rpp ++ [(k + r) % 256, (k + r) / 256]) 640)).map (fun x => (524288 + 8380417 - x) % 8380417))
  if settledV y then
  let yh := y.map nttD
  if settledV yh then st.take 6 ++ [pv y, pv yh] else st else st
def stW (rho : List Nat) (g : Nat) (st : List Nat) : List Nat :=
  let yh := uv 7 (st.getD 7 0)
  if settledV yh then
  let rows := (List.range 2).map (fun i => invNttD ((List.range 7).foldl (fun acc s => addD acc (mulD (rejNtt (rho ++ [s, 2 * g + i])) (yh.getD s zD))) zD))
  if settledV rows then st ++ [pv rows] else st else st
def wOf (st : List Nat) : List (List Nat) := uv 2 (st.getD 8 0) ++ uv 2 (st.getD 9 0) ++ uv 2 (st.getD 10 0) ++ uv 2 (st.getD 11 0)
def stC1 (st : List Nat) : List Nat :=
  let w := wOf st
  if settledV w then
  let ct := shake256 (bytesOf 64 (st.getD 0 0) ++ encV 4 (w.map (fun p => p.map high))) 64
  let ch := nttD (sampleInBall ct)
  if settled ch then
  let s1h := uv 7 (st.getD 2 0)
  if settledV s1h then
  let cs1 := s1h.map (fun s => invNttD (mulD ch s))
  if settledV cs1 then st ++ [word ct, pv [ch], pv cs1] else st else st else st else st
def stC2 (st : List Nat) : List Nat :=
  let ch := (uv 1 (st.getD 13 0)).getD 0 zD
  let s2h := uv 8 (st.getD 3 0)
  if settled ch && settledV s2h then
  let cs2 := s2h.map (fun s => invNttD (mulD ch s))
  if settledV cs2 then st ++ [pv cs2] else st else st
def stC3 (st : List Nat) : List Nat :=
  let ch := (uv 1 (st.getD 13 0)).getD 0 zD
  let t0h := uv 8 (st.getD 4 0)
  if settled ch && settledV t0h then
  let ct0 := t0h.map (fun s => invNttD (mulD ch s))
  if settledV ct0 then st ++ [pv ct0] else st else st
def stH (st : List Nat) : List Nat :=
  let w := wOf st
  let cs2 := uv 8 (st.getD 15 0)
  let ct0 := uv 8 (st.getD 16 0)
  if settledV w && settledV cs2 && settledV ct0 then
  let r := (w.zip cs2).map (fun q => subD q.1 q.2)
  let hh := (r.zip ct0).map (fun q => (q.1.zip q.2).map (fun x => if high ((x.1 + x.2) % 8380417) != high x.1 then 1 else 0))
  if (r.all (fun p => p.all (fun c => lowAbs c < 261768))) && normOkV 261888 ct0 && (hh.map (fun p => p.foldl (fun a b => a + b) 0)).foldl (fun a b => a + b) 0 <= 75 then
    st ++ [word (hintPack hh) + 1]
  else st ++ [0]
  else st
def stF (st : List Nat) : List Nat :=
  let y := uv 7 (st.getD 6 0)
  let cs1 := uv 7 (st.getD 14 0)
  let ct := bytesOf 64 (st.getD 12 0)
  let hs := st.getD 17 0
  if settledV y && settledV cs1 then
  let z := (y.zip cs1).map (fun q => addD q.1 q.2)
  if normOkV 524168 z && hs != 0 then
    [word (ct ++ encV 20 (z.map (fun p => p.map (fun c => (524288 + 8380417 - c) % 8380417))) ++ bytesOf 83 (hs - 1))]
  else st.take 5 ++ [st.getD 5 0 + 7]
  else st
def zOf (sig : List Nat) : List (List Nat) := (List.range 7).map (fun i => (decB 20 ((sig.drop (64 + 640 * i)).take 640)).map (fun x => (524288 + 8380417 - x) % 8380417))
def stV1 (pk : List Nat) : List Nat := [pv ((List.range 8).map (fun i => nttD ((decB 10 ((pk.drop (32 + 320 * i)).take 320)).map (fun x => x * 8192 % 8380417))))]
def stV2 (sig st : List Nat) : List Nat :=
  let zh := (zOf sig).map nttD
  if settledV zh then
  let ch := nttD (sampleInBall (sig.take 64))
  if settled ch then st ++ [pv zh, pv [ch]] else st else st
def stV3 (rho : List Nat) (g : Nat) (st : List Nat) : List Nat :=
  let zh := uv 7 (st.getD 1 0)
  let ch := (uv 1 (st.getD 2 0)).getD 0 zD
  let t1h := uv 8 (st.getD 0 0)
  if settledV zh && settled ch && settledV t1h then
  let rows := (List.range 2).map (fun i => invNttD (subD ((List.range 7).foldl (fun acc s => addD acc (mulD (rejNtt (rho ++ [s, 2 * g + i])) (zh.getD s zD))) zD) (mulD ch (t1h.getD (2 * g + i) zD))))
  if settledV rows then st ++ [pv rows] else st else st
def stVF (pk msg ctx sig st : List Nat) : List Nat :=
  match hintRows (sig.drop 4544) with
  | none => [0]
  | some h =>
    let wr := uv 2 (st.getD 3 0) ++ uv 2 (st.getD 4 0) ++ uv 2 (st.getD 5 0) ++ uv 2 (st.getD 6 0)
    if settledV wr then
    let w1 := (wr.zip h).map (fun q => (q.1.zip q.2).map (fun x => useHint x.2 x.1))
    let mu := shake256 (shake256 pk 64 ++ [0, ctx.length] ++ ctx ++ msg) 64
    if normOkV 524168 (zOf sig) && sig.take 64 = shake256 (mu ++ encV 4 w1) 64 then [1] else [0]
    else [0]`


/** compressions SHA-512 and SHA-384 spend on a message of len bytes */
const sha512Blocks = (len: number): number => div(len + 16, 128) + 1
/** compressions SHA-256 spends on a message of len bytes */
const sha256Blocks = (len: number): number => div(len + 8, 64) + 1

/** the ports, by the name a product's `lean` field gives */
const num = (hex: string | undefined): number => parseInt(hex || '0', 16)
const f = (v: Variant, k: string): string => v.input[k] ?? ''
/** the length-and-number pair a byte field is written as in a statement */
const field = (v: Variant, k: string): string => `${bytes(f(v, k))} ${lit(f(v, k))}`
/** compressions one HMAC-SHA256 spends on a klen-byte key and an mlen-byte message */
const hmacBlocks = (klen: number, mlen: number): number => (klen > 64 ? sha256Blocks(klen) : 0) + sha256Blocks(64 + mlen) + sha256Blocks(64 + 32)

/** MEASURED 2026-12-09 on qpu, decide +kernel, in milliseconds per compression rounded up. Over byte lists: 32 PBKDF2
 *  iterations (128 SHA-256 compressions and their byte handling) in 18,153 ms, with the recursive rounds. Over words from
 *  the key states, written out (compressionDefs): 131 iterations (262 compressions) in 12,822 ms on a shared prover,
 *  where the recursive rounds took 56,761 ms for the same step */
const SHA256_MS = 150
const SHA256_WORDS_MS = 49
/** MEASURED 2026-12-09: 256 SHA-512 blocks of a repeated message, each block built from the message, in 115,313 ms */
const SHA512_MS = 450
/** MEASURED 2026-12-09: 277 SHA-512 compressions of one shared block (goC512), written out, in 15,729 ms on a shared
 *  prover, where the recursive rounds took 22,356 ms */
const SHA512_SHARED_MS = 57
/** the kernel seconds n compressions at ms milliseconds each cost, rounded up */
const seconds = (n: number, ms: number): number => divUp(n * ms, 1000)
/** a step's starting state as one argument: a term is parenthesized, a tuple already is */
const arg = (state: string): string => (state.startsWith('(') ? state : `(${state})`)
/** the big-endian 32-bit words of bytes */
const words32 = (b: Uint8Array): number[] => Array.from({ length: b.length / 4 }, (_, i) => ((b[4 * i]! << 24) | (b[4 * i + 1]! << 16) | (b[4 * i + 2]! << 8) | b[4 * i + 3]!) >>> 0)

// ── PBKDF2's chain: units of one iteration (or one block's close), PB_UNITS to a step ──────────────────────────────────
/** units to a step: as many iterations, two SHA-256 compressions over words each, as STEP_SECONDS holds */
export const PB_UNITS = div(STEP_SECONDS * 1000, 2 * SHA256_WORDS_MS)
const pbArgs = (v: Variant): string => `(bytesOf ${field(v, 'password')}) (bytesOf ${field(v, 'salt')}) ${num(f(v, 'iterations'))}`
const pbUnits = (v: Variant): number => divUp(bytes(v.output), 32) * num(f(v, 'iterations'))
const pbCost = (v: Variant): number => {
  const blocks = divUp(bytes(v.output), 32), c = num(f(v, 'iterations'))
  return seconds(blocks * 2 * (c - 1) + 2, SHA256_WORDS_MS) + seconds((blocks + 1) * hmacBlocks(bytes(f(v, 'password')), bytes(f(v, 'salt')) + 4), SHA256_MS)
}
/** pbWalk(variant) -> the PbSt after every PB_UNITS units, from pbIni to the published output; HMAC by node:crypto */
function pbWalk(v: Variant): string[] {
  const p = Buffer.from(f(v, 'password'), 'hex'), s = Buffer.from(f(v, 'salt'), 'hex')
  const c = num(f(v, 'iterations')), dk = bytes(v.output), total = pbUnits(v)
  const prf = (m: Uint8Array): Buffer => createHmac('sha256', p).update(m).digest()
  const u1 = (i: number): Buffer => prf(Buffer.concat([s, Buffer.from([i >>> 24, (i >>> 16) & 255, (i >>> 8) & 255, i & 255])]))
  let t = Buffer.alloc(0), i = 1, r = c - 1, u = u1(1), acc = Buffer.from(u)
  const states = [`pbIni ${pbArgs(v)}`]
  for (let done = 0; done < total;) {
    for (const end = least(done + PB_UNITS, total); done < end; done++) {
      if (r === 0) { t = Buffer.concat([t, acc]); i++; r = c - 1; u = u1(i); acc = Buffer.from(u) }
      else { u = prf(u); acc = Buffer.from(acc.map((x, j) => x ^ u[j]!)); r-- }
    }
    states.push(done === total ? lit(v.output) : `(${listOf(words32(t))}, ${i}, ${r}, ${listOf(words32(u))}, ${listOf(words32(acc))})`)
  }
  if (t.subarray(0, dk).toString('hex') !== v.output) throw new Error(`PBKDF2 ${v.options.case}: the walk ends at ${t.subarray(0, dk).toString('hex')}, not the published output`)
  return states
}

// ── SHA-512's chain over a repeated message: full blocks, SHA512_UNITS to a step ─────────────────────────────────────────
/** full blocks to a step, as many as STEP_SECONDS holds: built from the message (go512), or one shared block (goC512) */
const SHA512_UNITS = div(STEP_SECONDS * 1000, SHA512_MS)
export const SHA512_SHARED_UNITS = div(STEP_SECONDS * 1000, SHA512_SHARED_MS)
const M64N = (1n << 64n) - 1n
const r64 = (x: bigint, n: number): bigint => ((x >> BigInt(n)) | (x << BigInt(64 - n))) & M64N
/** one SHA-512 compression (FIPS 180-4 §6.4.2), proposing the midstates Lean checks */
function compress512(h: readonly bigint[], w0: readonly bigint[]): bigint[] {
  const w = [...w0]
  for (let i = 16; i < 80; i++) w.push((w[i - 16]! + (r64(w[i - 15]!, 1) ^ r64(w[i - 15]!, 8) ^ (w[i - 15]! >> 7n)) + w[i - 7]! + (r64(w[i - 2]!, 19) ^ r64(w[i - 2]!, 61) ^ (w[i - 2]! >> 6n))) & M64N)
  let [a, b, c, d, e, f, g, hh] = h as [bigint, bigint, bigint, bigint, bigint, bigint, bigint, bigint]
  for (let i = 0; i < 80; i++) {
    const t1 = (hh + (r64(e, 14) ^ r64(e, 18) ^ r64(e, 41)) + ((e & f) ^ (~e & M64N & g)) + K512N[i]! + w[i]!) & M64N
    const t2 = ((r64(a, 28) ^ r64(a, 34) ^ r64(a, 39)) + ((a & b) ^ (a & c) ^ (b & c))) & M64N
    hh = g; g = f; f = e; e = (d + t1) & M64N; d = c; c = b; b = a; a = (t1 + t2) & M64N
  }
  return [a, b, c, d, e, f, g, hh].map((x, i) => (x + h[i]!) & M64N)
}
const repeatOf = (v: Variant): number => num(f(v, 'repeat')) || 1
const sha512Total = (v: Variant): number => bytes(f(v, 'message')) * repeatOf(v)
const sha512Args = (v: Variant): string => `${field(v, 'message')}`
/** a SHA-512-family port over the initial value h0 (named in Lean, and its words) */
function sha512Port(h0: 'H384' | 'H512', h0N: readonly bigint[]): Port {
  /** the repeated unit divides the block size: every full block is block 0 (goC512) */
  const shared = (v: Variant): boolean => bytes(f(v, 'message')) > 0 && 128 % bytes(f(v, 'message')) === 0
  const units = (v: Variant): number => (shared(v) ? SHA512_SHARED_UNITS : SHA512_UNITS)
  const cost = (v: Variant): number => seconds(sha512Blocks(sha512Total(v)), shared(v) ? SHA512_SHARED_MS : SHA512_MS)
  const full = (v: Variant): number => div(sha512Total(v), 128)
  const goOf = (v: Variant): string => (shared(v) ? `goC512 (blockAt ${sha512Args(v)} 0)` : `go512 ${sha512Args(v)}`)
  const mbyteOf = (v: Variant): ((t: number) => number) => {
    const m = Buffer.from(f(v, 'message'), 'hex')
    return (t) => m[t % m.length]!
  }
  return {
    defs: [BYTES_DEFS, SHA512_DEFS].join('\n'),
    statement: (v) => `sha512T ${h0} ${sha512Args(v)} ${repeatOf(v)} ${bytes(v.output)} = ${lit(v.output)}`,
    cost,
    chain: (v) => (cost(v) > KERNEL_BUDGET ? { steps: divUp(full(v), units(v)), start: `(0, ${h0})`, end: lit(v.output) } : null),
    step: (v, s) => {
      const go = `${goOf(v)} ${least(units(v), full(v) - s.index * units(v))} ${arg(s.from)}`
      return s.index === s.of - 1 ? `fin512 ${sha512Args(v)} ${sha512Total(v)} ${bytes(v.output)} (${go}) = ${s.to}` : `${go} = ${s.to}`
    },
    walk: (v) => {
      const mb = mbyteOf(v), n = full(v), total = sha512Total(v)
      const block = (j: number): bigint[] => Array.from({ length: 16 }, (_, q) => {
        let w = 0n
        for (let t = 0; t < 8; t++) w = (w << 8n) | BigInt(mb(128 * j + 8 * q + t))
        return w
      })
      let h = [...h0N]
      const states = [`(0, ${h0})`]
      for (let j = 0; j < n;) {
        for (const end = least(j + units(v), n); j < end; j++) h = compress512(h, block(j))
        states.push(j === n ? lit(v.output) : `(${j}, ${listOf(h)})`)
      }
      // the last step's tail, in JS too, so a wrong midstate is caught here rather than by a rejected step
      const tail = Array.from({ length: total % 128 }, (_, t) => mb(total - (total % 128) + t))
      const p = [...tail, 0x80, ...new Array<number>((239 - tail.length) % 128).fill(0), ...Buffer.from((BigInt(total) * 8n).toString(16).padStart(32, '0'), 'hex')]
      for (let o = 0; o < p.length; o += 128) h = compress512(h, Array.from({ length: 16 }, (_, q) => BigInt(`0x${Buffer.from(p.slice(o + 8 * q, o + 8 * q + 8)).toString('hex')}`)))
      const got = h.map((x) => x.toString(16).padStart(16, '0')).join('').slice(0, 2 * bytes(v.output))
      if (got !== v.output) throw new Error(`SHA-512 family ${v.options.case}: the walk ends at ${got}, not the published output`)
      return states
    },
    stepSeconds: (v) => (shared(v) ? seconds(SHA512_SHARED_UNITS, SHA512_SHARED_MS) : seconds(SHA512_UNITS, SHA512_MS)),
  }
}

// ── SHA-384's Monte Carlo test (SHAVS): MD0 = MD1 = MD2 = seed, MDi = SHA(MDi-3 || MDi-2 || MDi-1), a checkpoint every 1000 ──
/** the state is the last three digests; one iteration hashes their 144 bytes and shifts */
const MCT384_DEFS = `def mctStep (st : Prod Nat (Prod Nat Nat)) : Prod Nat (Prod Nat Nat) :=
  (st.2.1, st.2.2, sha512T H384 144 (st.1 * 2 ^ 768 + st.2.1 * 2 ^ 384 + st.2.2) 1 48)
/-- n iterations from the state, each decided before the next -/
def mctGo : Nat -> Prod Nat (Prod Nat Nat) -> Prod Nat (Prod Nat Nat)
  | 0, st => st
  | n + 1, st => let st' := mctStep st; if st' = st' then mctGo n st' else st`
/** iterations to a checkpoint (the standard's 1000), two compressions each (144 bytes and its padding) */
const MCT_ITERS = 1000
const MCT_UNITS = div(STEP_SECONDS * 1000, 2 * SHA512_MS)
const mctTriple = (a: string, b: string, c: string): string => `(${lit(a)}, ${lit(b)}, ${lit(c)})`
const mctCost = (): number => seconds(2 * MCT_ITERS, SHA512_MS)
const mctPort: Port = {
  defs: [BYTES_DEFS, SHA512_DEFS, MCT384_DEFS].join('\n'),
  statement: (v) => `(mctGo ${MCT_ITERS} ${mctTriple(f(v, 'seed'), f(v, 'seed'), f(v, 'seed'))}).2.2 = ${lit(v.output)}`,
  cost: () => mctCost(),
  chain: (v) => (mctCost() > KERNEL_BUDGET ? { steps: divUp(MCT_ITERS, MCT_UNITS), start: mctTriple(f(v, 'seed'), f(v, 'seed'), f(v, 'seed')), end: lit(v.output) } : null),
  step: (v, s) => {
    const go = `mctGo ${least(MCT_UNITS, MCT_ITERS - s.index * MCT_UNITS)} ${arg(s.from)}`
    return s.index === s.of - 1 ? `(${go}).2.2 = ${s.to}` : `${go} = ${s.to}`
  },
  walk: (v) => {
    const seed = f(v, 'seed')
    let [a, b, c] = [seed, seed, seed]
    const states = [mctTriple(a, b, c)]
    for (let i = 0; i < MCT_ITERS;) {
      for (const end = least(i + MCT_UNITS, MCT_ITERS); i < end; i++) {
        ;[a, b, c] = [b, c, createHash('sha384').update(Buffer.from(a + b + c, 'hex')).digest('hex')]
      }
      states.push(i === MCT_ITERS ? lit(v.output) : mctTriple(a, b, c))
    }
    // the last digest, in JS too, so a wrong iteration is caught here rather than by a rejected step
    if (c !== v.output) throw new Error(`SHA-384 Monte Carlo ${v.options.case}: the walk ends at ${c}, not the published checkpoint`)
    return states
  },
  stepSeconds: () => seconds(MCT_UNITS * 2, SHA512_MS),
}

/** the walk of one ML-DSA-87 signature, computed once per variant (the whole of Algorithm 7 in JS, src/pqc/mldsa/sign-walk.ts) */
const dsaWalks = new Map<string, { states: string[]; attempts: number }>()
const hexBytes = (h: string): number[] => [...Buffer.from(h, 'hex')]
const dsaWalk = (v: Variant): { states: string[]; attempts: number } => {
  const verifying = v.options.part === 'verification'
  const key = verifying ? `V|${f(v, 'pk')}|${f(v, 'message')}|${f(v, 'context')}|${f(v, 'signature')}` : `S|${f(v, 'sk')}|${f(v, 'message')}|${f(v, 'context')}|${f(v, 'rnd')}`
  let w = dsaWalks.get(key)
  if (!w) {
    w = verifying
      ? { states: verifyStates(hexBytes(f(v, 'pk')), hexBytes(f(v, 'message')), hexBytes(f(v, 'context')), hexBytes(f(v, 'signature'))).states, attempts: 0 }
      : signStates(hexBytes(f(v, 'sk')), hexBytes(f(v, 'message')), hexBytes(f(v, 'context')), hexBytes(f(v, 'rnd')))
    dsaWalks.set(key, w)
  }
  return w
}
/** listParts(list) -> the elements of a Lean list literal `[a, b, c]`, split at the commas outside any bracket */
const listParts = (list: string): string[] => {
  const inner = list.trim().replace(/^\[/, '').replace(/\]$/, '')
  const out: string[] = []
  let depth = 0, cur = ''
  for (const ch of inner) {
    if (ch === '(' || ch === '[') depth++
    if (ch === ')' || ch === ']') depth--
    if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = '' } else cur += ch
  }
  if (cur.trim()) out.push(cur.trim())
  return out
}
/** stageReads(name) -> the state slots a stage reads: every `st.getD n` in its definition and in the definitions it names,
 *  read from MLDSA87_STAGES itself so a slot added to a stage is handed to it the day it is read */
const stageReads = (name: string, seen: Set<string> = new Set()): Set<number> => {
  const out = new Set<number>()
  if (seen.has(name)) return out
  seen.add(name)
  const m = new RegExp(`^def ${name}\\b[\\s\\S]*?(?=\\ndef |(?![\\s\\S]))`, 'm').exec(MLDSA87_STAGES)
  if (!m) return out
  for (const g of m[0].matchAll(/\bst\.getD (\d+)/g)) out.add(Number(g[1]))
  for (const id of new Set(m[0].match(/[A-Za-z_][A-Za-z0-9_']*/g) ?? [])) if (id !== name && /^(?:wOf|zOf|[a-z]\w*Of)$/.test(id)) for (const n of stageReads(id, seen)) out.add(n)
  return out
}
/** the steps of a signature (the preparation, then every attempt, the rejected ones and the accepted one, in full) or of a verification */
const dsaSteps = (v: Variant): number => (v.options.part === 'verification' ? VERIFY_STEPS : PREP_STEPS + STAGES_PER_ATTEMPT * dsaWalk(v).attempts)
/** kernel seconds one signing stage is held to: MEASURED 2026-12-21, local Lean 4.33 decide +kernel, the 33 steps of both
 *  signatures took 5 to 25 s each, the last stage of an attempt (the checks and the packing) the longest */
const DSA_STEP_SECONDS = 25

export const PORTS: Readonly<Record<string, Port>> = {
  Sha256: {
    defs: [BYTES_DEFS, SHA256_DEFS].join('\n'),
    statement: (v) => `sha256 ${field(v, 'message')} = ${lit(v.output)}`,
    cost: (v) => seconds(sha256Blocks(bytes(f(v, 'message'))), SHA256_MS),
  },
  Sha224: {
    defs: [BYTES_DEFS, SHA256_DEFS, SHA224_DEFS].join('\n'),
    statement: (v) => `sha224T ${field(v, 'message')} ${bytes(v.output)} = ${lit(v.output)}`,
    cost: (v) => seconds(sha256Blocks(bytes(f(v, 'message'))), SHA256_MS),
  },
  Sha384: sha512Port('H384', H384N),
  Sha384Mct: mctPort,
  Sha512: sha512Port('H512', H512N),
  HkdfSha256: {
    defs: [BYTES_DEFS, SHA256_DEFS, HMAC_DEFS, HKDF_DEFS].join('\n'),
    statement: (v) => `hkdfT ${field(v, 'ikm')} ${field(v, 'salt')} ${field(v, 'info')} ${bytes(v.output)} = ${lit(v.output)}`,
    cost: (v) => seconds(hmacBlocks(bytes(f(v, 'salt')), bytes(f(v, 'ikm'))) + divUp(bytes(v.output), 32) * hmacBlocks(32, 32 + bytes(f(v, 'info')) + 1), SHA256_MS),
  },
  Base64: { defs: [BYTES_DEFS, BASE64_DEFS].join('\n'), statement: (v) => `base64T ${field(v, 'message')} = ${lit(v.output)}`, cost: () => 1 },
  Base32: { defs: [BYTES_DEFS, BASE32_DEFS].join('\n'), statement: (v) => `base32T ${field(v, 'message')} = ${lit(v.output)}`, cost: () => 1 },
  X25519: {
    defs: [BYTES_DEFS, FIELD25519_DEFS, X25519_DEFS].join('\n'),
    statement: (v) => `x25519T ${lit(f(v, 'scalar'))} ${lit(f(v, 'u'))} = ${lit(v.output)}`,
    cost: () => 4,
  },
  Ed25519: {
    defs: [BYTES_DEFS, SHA512_DEFS, FIELD25519_DEFS, ED25519_DEFS].join('\n'),
    statement: (v) => v.options.part === 'signature'
      ? `sigT ${lit(f(v, 'seed'))} ${field(v, 'message')} = ${lit(v.output)}`
      : `pkT ${lit(f(v, 'seed'))} = ${lit(v.output)}`,
    cost: (v) => (v.options.part === 'signature' ? 14 : 7),
  },
  HmacSha256: {
    defs: [BYTES_DEFS, SHA256_DEFS, HMAC_DEFS].join('\n'),
    statement: (v) => `hmacT ${field(v, 'key')} ${field(v, 'message')} ${bytes(v.output)} = ${lit(v.output)}`,
    cost: (v) => seconds(hmacBlocks(bytes(f(v, 'key')), bytes(f(v, 'message'))), SHA256_MS),
  },
  Pbkdf2HmacSha256: {
    defs: [BYTES_DEFS, SHA256_DEFS, HMAC_DEFS, PBKDF2_DEFS].join('\n'),
    statement: (v) => `pbkdf2 ${field(v, 'password')} ${field(v, 'salt')} ${num(f(v, 'iterations'))} ${bytes(v.output)} = ${lit(v.output)}`,
    // each block: U₁ by the byte-level HMAC over salt ‖ INT(i), then c − 1 iterations of two compressions over words
    cost: pbCost,
    chain: (v) => (pbCost(v) > KERNEL_BUDGET ? { steps: divUp(pbUnits(v), PB_UNITS), start: `pbIni ${pbArgs(v)}`, end: lit(v.output) } : null),
    step: (v, s) => {
      const go = `pbGo ${pbArgs(v)} ${least(PB_UNITS, pbUnits(v) - s.index * PB_UNITS)} ${arg(s.from)}`
      return s.index === s.of - 1 ? `pbFin ${bytes(v.output)} (${go}) = ${s.to}` : `${go} = ${s.to}`
    },
    walk: pbWalk,
    stepSeconds: () => seconds(2 * PB_UNITS, SHA256_WORDS_MS),
  },
  ChaCha20: {
    defs: [BYTES_DEFS, CHACHA_DEFS].join('\n'),
    statement: (v) => `chachaT ${lit(f(v, 'key'))} ${num(f(v, 'counter'))} ${lit(f(v, 'nonce'))} ${field(v, 'message')} ${bytes(v.output)} = ${lit(v.output)}`,
    cost: (v) => divUp(bytes(f(v, 'message')), 64),
  },
  Poly1305: {
    defs: [BYTES_DEFS, POLY_DEFS].join('\n'),
    statement: (v) => `polyT ${lit(f(v, 'key'))} ${field(v, 'message')} = ${lit(v.output)}`,
    cost: (v) => divUp(bytes(f(v, 'message')), 128),
  },
  ChaCha20Poly1305: {
    defs: [BYTES_DEFS, CHACHA_DEFS, POLY_DEFS, AEAD_DEFS].join('\n'),
    statement: (v) => v.options.part === 'tag'
      ? `tagT ${lit(f(v, 'key'))} ${lit(f(v, 'nonce'))} ${field(v, 'aad')} ${field(v, 'plaintext')} = ${lit(v.output)}`
      : `ctT ${lit(f(v, 'key'))} ${lit(f(v, 'nonce'))} ${field(v, 'plaintext')} ${bytes(v.output)} = ${lit(v.output)}`,
    cost: (v) => divUp(bytes(f(v, 'plaintext')), 64) * (v.options.part === 'tag' ? 2 : 1) + 1,
  },
  Aes256Gcm: {
    defs: [BYTES_DEFS, AESGCM_DEFS].join('\n'),
    // part 'forged': a decryption case whose tag does not authenticate. The ciphertext opens to the plaintext the
    // keystream gives, and the tag GCM computes over that ciphertext is not the tag the case carries (output).
    statement: (v) => v.options.part === 'tag'
      ? `tagT ${lit(f(v, 'key'))} ${lit(f(v, 'nonce'))} ${field(v, 'aad')} ${field(v, 'plaintext')} = ${lit(v.output)}`
      : v.options.part === 'forged'
        ? `(tagT ${lit(f(v, 'key'))} ${lit(f(v, 'nonce'))} ${field(v, 'aad')} ${bytes(f(v, 'ciphertext'))} (ctT ${lit(f(v, 'key'))} ${lit(f(v, 'nonce'))} ${field(v, 'ciphertext')} ${bytes(f(v, 'ciphertext'))}) == ${lit(v.output)}) = false`
        : `ctT ${lit(f(v, 'key'))} ${lit(f(v, 'nonce'))} ${field(v, 'plaintext')} ${bytes(v.output)} = ${lit(v.output)}`,
    cost: (v) => (divUp(bytes(f(v, v.options.part === 'forged' ? 'ciphertext' : 'plaintext')), 16) + 1) * (v.options.part === 'ciphertext' ? 1 : v.options.part === 'forged' ? 3 : 2) + 2,
  },
  MlKem1024: {
    defs: [BYTES_DEFS, FIELD25519_DEFS, KECCAK_DEFS, MLKEM1024_DEFS].join('\n'),
    statement: (v) => {
      const lhs = {
        'encapsulation-key': `ekT ${lit(f(v, 'd'))} ${lit(f(v, 'z'))}`,
        'decapsulation-key': `dkT ${lit(f(v, 'd'))} ${lit(f(v, 'z'))}`,
        ciphertext: `encCtT ${lit(f(v, 'ek'))} ${lit(f(v, 'm'))}`,
        'shared-secret': `encKT ${lit(f(v, 'ek'))} ${lit(f(v, 'm'))}`,
        decapsulation: `decKT ${lit(f(v, 'dk'))} ${lit(f(v, 'c'))}`,
        'encapsulation-key-check': `ekOkT ${lit(f(v, 'ek'))}`,
        'decapsulation-key-check': `dkOkT ${lit(f(v, 'dk'))}`,
      }[v.options.part ?? '']
      if (!lhs) throw new Error(`ML-KEM-1024 has no part "${v.options.part}"`)
      return `${lhs} = ${lit(v.output)}`
    },
    // MEASURED 2026-12-21, local Lean 4.33 decide +kernel, vector 0: the encapsulation key in 14 s, the decapsulation key in
    // 16 s, the shared secret in 2 s (it needs no more than the hash of m and H(ek)), the key checks in 3 s; the ciphertext
    // in 17 s, and the decapsulation in 19 s and 21 s (the two cases)
    cost: (v) => ({ 'encapsulation-key': 15, 'decapsulation-key': 17, ciphertext: 20, 'shared-secret': 3, decapsulation: 25, 'encapsulation-key-check': 3, 'decapsulation-key-check': 4 }[v.options.part ?? ''] ?? 25),
    axioms: (v) => ({ 'encapsulation-key-check': [], 'decapsulation-key-check': ['propext'] }[v.options.part ?? ''] ?? ['propext']),
  },
  MlDsa87: {
    defs: [BYTES_DEFS, FIELD25519_DEFS, KECCAK_DEFS, MLDSA87_DEFS, MLDSA87_STAGES].join('\n'),
    statement: (v) => {
      const lhs = {
        'public-key': `dsaPkT ${lit(f(v, 'seed'))}`,
        'secret-key': `dsaSkT ${lit(f(v, 'seed'))}`,
        signature: `dsaSignT ${field(v, 'sk')} ${field(v, 'message')} ${field(v, 'context')} ${lit(f(v, 'rnd'))}`,
        verification: `dsaVerifyT ${field(v, 'pk')} ${field(v, 'message')} ${field(v, 'context')} ${field(v, 'signature')}`,
      }[v.options.part ?? '']
      if (!lhs) throw new Error(`ML-DSA-87 has no part "${v.options.part}"`)
      return `${lhs} = ${lit(v.output)}`
    },
    // MEASURED 2026-12-21, local Lean 4.33 decide +kernel: key generation 49 s alone; a signature or a verification in one source
    // 100 s or more and 12 GB, so those two are chained (below) and cost their steps
    cost: (v) => (v.options.part === 'signature' || v.options.part === 'verification' ? dsaSteps(v) * DSA_STEP_SECONDS : ({ 'public-key': 50, 'secret-key': 50 }[v.options.part ?? ''] ?? 100)),
    axioms: () => ['propext'],
    // A SIGNATURE AND A VERIFICATION ARE CHAINED: one attempt alone costs about 40 kernel seconds, the matrix and the secret
    // vectors about 100 more, and a verification peaked at 12 GB of memory in one source (qpu's prover killed it), so each is cut
    // into stages, every one from the literal state before it
    chain: (v) => (v.options.part === 'signature' || v.options.part === 'verification' ? { steps: dsaSteps(v), start: '[]', end: `[${lit(v.output)}]` } : null),
    walk: (v) => dsaWalk(v).states,
    step: (v, s) => {
      const b = (k: string): string => `(bytesOf ${bytes(f(v, k))} ${lit(f(v, k))})`
      // the first 32 bytes of a key are what a stage that takes `rho` reads: written as those bytes, not the whole key to cut
      const head32 = (k: string): string => `(bytesOf 32 ${lit(f(v, k).slice(0, 64))})`
      const verifying = v.options.part === 'verification'
      const name = ((): string => {
        if (verifying) return s.index === 0 ? 'stV1' : s.index === 1 ? 'stV2' : s.index <= 5 ? 'stV3' : 'stVF'
        if (s.index < PREP_STEPS) return ['stP1', 'stP2', 'stP3'][s.index]!
        const stage = (s.index - PREP_STEPS) % STAGES_PER_ATTEMPT
        return stage === 0 ? 'stY' : stage <= 4 ? 'stW' : ['stC1', 'stC2', 'stC3', 'stH', 'stF'][stage - 5]!
      })()
      // THE STAGE IS HANDED ONLY THE SLOTS IT READS (the rest are 0), and the statement states only what the stage adds: the
      // prover's edge refuses a request body past 64 KiB, and a state carries a dozen vectors of 10 KB each. The reads come
      // from the stage's own definition (stageReads); a slot it reads that is missing makes its answer differ, and the kernel says so.
      const from = listParts(s.from), to = listParts(s.to)
      const reads = stageReads(name)
      const given = `[${from.map((e, i) => (reads.has(i) ? e : '0')).join(', ')}]`
      const go = ((): string => {
        if (verifying) {
          if (name === 'stV1') return `stV1 ${b('pk')}`
          if (name === 'stV2') return `stV2 ${b('signature')} ${arg(given)}`
          if (name === 'stV3') return `stV3 ${head32('pk')} ${s.index - 2} ${arg(given)}`
          return `stVF ${b('pk')} ${b('message')} ${b('context')} ${b('signature')} ${arg(given)}`
        }
        const sk = b('sk'), rnd = `(bytesOf 32 ${lit(f(v, 'rnd'))})`
        if (name === 'stP1') return `stP1 ${sk} ${b('message')} ${b('context')} ${rnd}`
        if (name === 'stP2' || name === 'stP3') return `${name} ${sk} ${arg(given)}`
        const stage = (s.index - PREP_STEPS) % STAGES_PER_ATTEMPT
        if (name === 'stW') return `stW ${head32('sk')} ${stage - 1} ${arg(given)}`
        return `${name} ${arg(given)}`
      })()
      // the kept prefix (what the stage passes on unchanged) is not restated: the statement is what follows it
      let kept = 0
      while (kept < from.length && kept < to.length && from[kept] === to[kept]) kept++
      return kept === 0 ? `${go} = ${s.to}` : `(${go}).drop ${kept} = [${to.slice(kept).join(', ')}]`
    },
    prune: true,
    stepSeconds: () => DSA_STEP_SECONDS,
  },
  XWing: {
    defs: [BYTES_DEFS, FIELD25519_DEFS, X25519_DEFS, KECCAK_DEFS, MLKEM768_DEFS, XWING_DEFS].join('\n'),
    statement: (v) => {
      const lhs = {
        'public-key': `pkT ${lit(f(v, 'seed'))}`,
        'secret-key': `skT ${lit(f(v, 'seed'))}`,
        ciphertext: `ctT ${lit(f(v, 'seed'))} ${lit(f(v, 'randomness'))}`,
        'shared-secret': `ssT ${lit(f(v, 'seed'))} ${lit(f(v, 'randomness'))}`,
      }[v.options.part ?? '']
      if (!lhs) throw new Error(`X-Wing has no part "${v.options.part}" (public-key, secret-key, ciphertext, shared-secret)`)
      return `${lhs} = ${lit(v.output)}`
    },
    // MEASURED 2026-12-09 on qpu, decide +kernel, vector 0 alone: the public key in 35,515 ms, the ciphertext in 87,214 ms,
    // the shared secret in 43,339 ms (it needs ML-KEM's K, not its ciphertext, and the kernel evaluates no more than it
    // needs); seconds rounded up by a tenth. The secret key is the seed itself
    cost: (v) => ({ 'secret-key': 1, 'public-key': 40, 'shared-secret': 50 }[v.options.part ?? ''] ?? 95),
    // Lean's own #print axioms answer for vector 0, decide +kernel (qpu, 2026-12-09): the secret key needs no axiom, key
    // generation propext, encapsulation (its ciphertext and its shared secret) Classical.choice and Quot.sound too
    axioms: (v) => ({ 'secret-key': [], 'public-key': ['propext'] }[v.options.part ?? ''] ?? ['propext', 'Classical.choice', 'Quot.sound']),
  },
}

/** how a variant is proved: by the kernel, or by compiled evaluation */
export type Proof = 'kernel' | 'native'
/** proofOf(port, variant) -> kernel where the cost fits KERNEL_BUDGET, else native */
export const proofOf = (port: Port, v: Variant): Proof => (port.cost(v) <= KERNEL_BUDGET ? 'kernel' : 'native')

/** overBudgetOf(port, variant) -> whether the variant costs more kernel time than CHAIN_BUDGET. Such a vector is owed to
 *  Lean, not verified: a vector the kernel has not decided is never counted as verified (the PSG conductor, 2026-12-13) */
export const overBudgetOf = (port: Port, v: Variant): boolean => port.cost(v) > CHAIN_BUDGET

/** one source of a product: its file and the variants it proves, or the one step of a chained variant it proves */
export interface Part { file: string; variants: Variant[]; step?: Step }

/** catalog text as it goes into a comment: each character above U+007F written as \u{hex}. qpu's prover decodes the
 *  request per network chunk, so a multi-byte character split across chunks reaches Lean as U+FFFD (asciiOnly) */
const asciiText = (t: string): string => t.replace(/[^\x00-\x7f]/gu, (ch) => `\\u{${ch.codePointAt(0)!.toString(16)}}`)
const docOf = (v: Variant): string => asciiText(Object.entries(v.options).map(([k, x]) => `${k}: ${x}`).join(' | ')).replace(/-\//g, '- /')

/** stepTheoremOf(variant, step) -> the theorem that proves one step of a chained variant: its theorem, then _step_<n> */
export const stepTheoremOf = (v: Variant, s: Step): string => `${theoremOf(v)}_step_${s.index + 1}`
/** stepFileOf(catalog, variant, index) -> the source of one step of a chained variant */
export const stepFileOf = (c: CatalogFile, v: Variant, index: number): string => `lean/vectors/${c.product.lean}/${theoremOf(v)}/step-${index + 1}.lean`

/** stepsOf(catalog, variant, ports) -> a chained variant's steps, each from the state the one before it reached (the port's
 *  walk proposes the states; each step's theorem is what checks one), or [] for a variant that fits one theorem or is
 *  over its job's budget */
export function stepsOf(c: CatalogFile, v: Variant, ports: Readonly<Record<string, Port>> = PORTS): Step[] {
  const port = ports[c.product.lean]
  const chain = port?.chain?.(v)
  if (!port || !chain || overBudgetOf(port, v)) return []
  const states = port.walk?.(v) ?? []
  if (states.length !== chain.steps + 1 || states[0] !== chain.start || states.at(-1) !== chain.end) {
    throw new Error(`${c.product.slug}: ${theoremOf(v)}: the port's walk does not run from the chain's start to its end in ${chain.steps} steps`)
  }
  return states.slice(0, -1).map((from, index) => ({ index, of: chain.steps, from, to: states[index + 1]! }))
}
/** stepPartsOf(catalog, ports) -> one source per step of each chained variant, in catalog and step order */
export const stepPartsOf = (c: CatalogFile, ports: Readonly<Record<string, Port>> = PORTS): Part[] =>
  c.variants.flatMap((v) => stepsOf(c, v, ports).map((step) => ({ file: stepFileOf(c, v, step.index), variants: [v], step })))

/** declarationsOf(defs) -> the definitions text cut into blocks: each declaration with the comments just before it and the
 *  indented lines after it, and the lines that declare nothing (open, set_option) as blocks of their own with no name */
function declarationsOf(defs: string): { name: string | null; text: string }[] {
  const DECL = /^(?:@\[[^\]]*\]\s*)?(?:(?:private|protected|partial|noncomputable|unsafe)\s+)*(?:def|abbrev|theorem|instance|structure|inductive|opaque|example)\b\s*([^\s:({\[]*)/
  const out: { name: string | null; lines: string[] }[] = []
  let pending: string[] = [], inDoc = false
  for (const line of defs.split('\n')) {
    if (inDoc) { pending.push(line); if (line.includes('-/')) inDoc = false; continue }
    if (line.startsWith('/-')) { pending.push(line); if (!line.includes('-/')) inDoc = true; continue }
    if (line.startsWith('--')) { pending.push(line); continue }
    const d = DECL.exec(line)
    if (d) { out.push({ name: d[1] || null, lines: [...pending, line] }); pending = []; continue }
    if (/^\S/.test(line)) { out.push({ name: null, lines: [...pending, line] }); pending = []; continue }
    if (out.length && !pending.length) out[out.length - 1]!.lines.push(line)
    else pending.push(line)
  }
  return out.map((b) => ({ name: b.name, text: b.lines.join('\n') }))
}
const identsOf = (text: string): string[] => text.split('\n').filter((l) => !/^\s*(?:\/-|--)/.test(l)).join('\n').match(/[A-Za-z_][A-Za-z0-9_']*/g) ?? []
/** pruneDefs(defs, roots) -> the definitions a text reaches, in their order: every declaration whose name (or its last
 *  segment, for a dotted name) the text names, and then every one those name, to a fixed point. Declarations with no name
 *  stay. The reach is read from the text, so a definition added to the port is carried the day a statement uses it. */
export function pruneDefs(defs: string, roots: string): string {
  const blocks = declarationsOf(defs)
  const names = new Map<string, number[]>()
  blocks.forEach((b, i) => { if (b.name) for (const n of new Set([b.name, b.name.split('.').at(-1)!])) names.set(n, [...(names.get(n) ?? []), i]) })
  const keep = new Set<number>(blocks.flatMap((b, i) => (b.name ? [] : [i])))
  const queue: string[] = [...identsOf(roots)]
  keep.forEach((i) => queue.push(...identsOf(blocks[i]!.text)))
  const seen = new Set<string>()
  while (queue.length) {
    const id = queue.pop()!
    if (seen.has(id)) continue
    seen.add(id)
    for (const i of names.get(id) ?? []) if (!keep.has(i)) { keep.add(i); queue.push(...identsOf(blocks[i]!.text)) }
  }
  return blocks.filter((_, i) => keep.has(i)).map((b) => b.text).join('\n')
}

/** sourceOf(catalog, part, after, ports) -> the Lean source of one part, opening with the chain line */
export function sourceOf(c: CatalogFile, part: Part, after: string, ports: Readonly<Record<string, Port>> = PORTS): string {
  const port = ports[c.product.lean]
  if (!port) throw new Error(`${c.product.slug}: no Lean port named ${c.product.lean} in src/vector-lean.ts`)
  const ns = `Vectors.${c.product.lean}`
  // the documents of the vectors Lean proves here: a vector over its job's budget is not one of them
  const sources = [...new Set(c.variants.filter((v) => !overBudgetOf(port, v)).map((v) => v.options.source).filter(Boolean))].join(', ')
  const { step } = part
  if (step && !port.step) throw new Error(`${c.product.slug}: the port ${c.product.lean} has no step statement`)
  // a step is proved by the kernel: it exists to cut a variant too large for one kernel check into checks that fit, and
  // only the kernel counts (the owner, 2026-12-09: "No, kernel only")
  const proofFor = (v: Variant): Proof => (step ? 'kernel' : proofOf(port, v))
  const nameOf = (v: Variant): string => (step ? stepTheoremOf(v, step) : theoremOf(v))
  const theorems = part.variants.map((v) => {
    const doc = step ? `${docOf(v)} | step ${step.index + 1} of ${step.of}` : docOf(v)
    const statement = step ? port.step!(v, step) : port.statement(v)
    return `/-- ${doc} -/\ntheorem ${nameOf(v)} : ${statement} := by ${proofFor(v) === 'kernel' ? 'decide +kernel' : 'native_decide'}`
  })
  const guards = part.variants.map((v) => {
    const name = `${ns}.${nameOf(v)}`
    const standard = port.axioms?.(v) ?? ['propext']
    const axioms = proofFor(v) === 'kernel' ? standard : [...standard, `${name}._native.native_decide.ax_1_1`]
    const said = axioms.length ? `depends on axioms: [${axioms.join(', ')}]` : 'does not depend on any axioms'
    return `/-- info: '${name}' ${said} -/\n#guard_msgs (whitespace := lax) in #print axioms ${name}`
  })
  return asciiOnly(part.file, [
    `-- after ${after}`,
    `-- vectors: ${asciiText(c.product.title)} | ${asciiText(c.file)} | ${asciiText(sources)}`,
    '-- generated by src/scripts/vector-receipts.ts; never edited by hand',
    `namespace ${ns}`,
    step && port.prune ? pruneDefs(port.defs, theorems.join('\n')) : port.defs,
    ...theorems,
    `end ${ns}`,
    ...guards,
    '',
  ].join('\n'))
}

/** asciiOnly(file, source) -> the source, or a throw naming its first character above U+007F: the generator never sends
 *  the prover one. MEASURED 2026-12-09: the SHA-224 source, sent eight times unchanged, was misread four times at its
 *  first anonymous-constructor bracket; in ASCII it was accepted eight times of eight (asciiText) */
function asciiOnly(file: string, source: string): string {
  const at = source.search(/[^\x00-\x7f]/u)
  if (at < 0) return source
  const line = source.slice(0, at).split('\n').length
  throw new Error(`${file || 'a vector source'}: line ${line} holds U+${source.codePointAt(at)!.toString(16).toUpperCase().padStart(4, '0')}, which the prover can misread; the generator writes ASCII only`)
}

/** secondsOf(port, variant) -> the estimated prover time of the variant's theorem */
export const secondsOf = (port: Port, v: Variant): number => port.cost(v) * SECONDS_PER[proofOf(port, v)]

/** a receipt address's length — what `after` takes once the chain has started, used to size a part */
const AFTER = 'x'.repeat(36)

/** partsOf(catalog, ports) -> the product's single-check sources: as many variants to a source as fit SOURCE_LIMIT and
 *  SOURCE_SECONDS, in catalog order. A chained variant is never among them: each of its steps is a source of its own
 *  (stepFileOf). */
export function partsOf(c: CatalogFile, ports: Readonly<Record<string, Port>> = PORTS): Part[] {
  const fileOf = (i: number): string => `lean/vectors/${c.product.lean}${i ? i + 1 : ''}.lean`
  const port = ports[c.product.lean]!
  const parts: Part[] = []
  let cur: Variant[] = []
  for (const v of c.variants.filter((x) => !port.chain?.(x) && !overBudgetOf(port, x))) {
    const next = [...cur, v]
    const seconds = next.reduce((t, x) => t + secondsOf(port, x), 0)
    if (cur.length && (sourceOf(c, { file: '', variants: next }, AFTER, ports).length > SOURCE_LIMIT || seconds > SOURCE_SECONDS)) {
      parts.push({ file: fileOf(parts.length), variants: cur })
      cur = [v]
    } else cur = next
  }
  if (cur.length) parts.push({ file: fileOf(parts.length), variants: cur })
  return parts
}
