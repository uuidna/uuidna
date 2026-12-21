// css — THE ONE DESIGN MATRIX, computed and served. Colour and type are the same arithmetic: the ℤ/9 sequence
// anchored on its fixed point (5 → green, the heart the diamond reflection holds) sets every hue, and the vortex
// orbit sets every rung of the type ladder. Nothing here is authored — no hex literal, no pixel value — so the
// site, the design system and any MCP client read ONE standard, so they stay in step by construction. Emitted as CSS
// custom properties under `:root`, folded to a receipt: two surfaces rendering the same matrix compute the same
// receipt, or they are not the same matrix. Exact integer arithmetic; no host intrinsics, no wall-clock.
import { toUuid, vortexOrbit, digitalRoot, BASE, TRINITY, A432_STEP } from './address.js'
import { seedOf, handleOf } from './handle.js'   // THE one address→integer derivation — see handle.ts
import { DIAMOND_FIXED } from './diamond.js'
import { typeScaleVars } from './typography.js'
import { coins } from './captain/billing/index.js'
import { CORNERS, VALENCES, AROUSALS, trinity } from './affect-trinity.js'

const fdiv = (a: number, b: number): number => (a - (a % b)) / b
const milli = (num: number, den: number): string => {
  const m = fdiv(num * 1000, den)
  const whole = fdiv(m, 1000)
  return whole + '.' + String(m - whole * 1000 + 1000).slice(1)
}

/** the palette — ONE hue law with the aura: the A432 step (432/12 = 36° per digit), saturation the trinity's
 *  complement ((9−3)/9), lightness the diamond's fixed point over the base (5/9 — the heart as a fraction).
 *  Nothing chosen: every number is a constant the ledger already exports. */
function wheel(): { HEART: number; ANCHOR: number; sat: number; light: number } {
  const HEART = DIAMOND_FIXED[0] ?? 5                       // 5 — the fixed point of dz(x) = 10−x
  const ORBIT = [...new Set(vortexOrbit())].length          // 6 — the order of 2 in ℤ/9* (order_of_two_is_six)
  const SECTOR = fdiv(360, ORBIT)                           // 60° — the colour wheel's own sector, and the orbit's
  const ANCHOR = coins() * SECTOR                           // 120° — GREEN: the two coins, one sector each
  const sat = fdiv((BASE - TRINITY) * 100, BASE)            // (9−3)/9 → 66%
  const light = fdiv(HEART * 100, BASE)                     // 5/9 → 55%
  return { HEART, ANCHOR, sat, light }
}

export function sequenceVars(): Record<string, string> {
  const { HEART, ANCHOR, sat, light } = wheel()
  // THE ANCHOR IS THE ACCOUNTING that was missing: a bare d·A432 hue is anchored at zero, which lands green on
  // the trinity digit 3 and leaves the fixed point adrift. The strip turns AROUND its heart, so the hue does too:
  // the heart takes the anchor (green at 120° = coins × sector) and every other digit steps from it by A432.
  // Then 2 → 0° (red) and its dz-mirror 8 → 240° (blue): the poles of the strand, on the poles of the wheel.
  const hue = (d: number) => ((ANCHOR + (d - HEART) * A432_STEP) % 360 + 360) % 360
  const vars: Record<string, string> = {}
  for (let d = 1; d <= BASE; d++) vars['--seq-' + d] = 'hsl(' + hue(d) + ' ' + sat + '% ' + light + '%)'
  vars['--seq-center'] = 'hsl(' + hue(HEART) + ' ' + sat + '% ' + fdiv(light * (BASE - 1), BASE) + '%)'
  vars['--seq-light'] = 'hsl(' + hue(HEART) + ' ' + fdiv(sat, 2) + '% ' + fdiv(light * 3, 2) + '%)'
  vars['--seq-dark'] = 'hsl(' + hue(HEART) + ' ' + sat + '% ' + fdiv(light * 2, 3) + '%)'
  vars['--seq-last'] = 'hsl(' + hue(BASE - HEART) + ' ' + sat + '% ' + fdiv(light * 5, 4) + '%)'
  return vars
}

/** THE BRAND — qpu's a432 coin hue, derived and not typed. The key is the A432 step times the twelve of its name
 *  (36 × (9 + 3) = 432); the hue is the key's remainder on the turn (432 mod 360 = 72), the same hue qpu's css door
 *  names `--a432-hue` and its coin colour. Saturation and lightness are the palette's own (wheel()).
 *  CONTRAST IS COMPUTED, NOT HOPED FOR. A hue of 72 is a yellow-green, bright at the palette's lightness: text on white
 *  at 30% measures 4.49:1, just under AA's 4.5, and the palette's 55% is far lower. So the ink steps are the
 *  palette's lightness times (base − heart)/base = 4/9 (24%: 6.39:1 on white, and white text on it the same) and
 *  times trinity/base = 3/9 (18%: 9.27:1, the hover). The dark theme is the night lobe: the hue a half turn on (see
 *  below). Measured 2026-12-21 with the WCAG 2.x relative-luminance ratio.
 *  The soft tint is a share of the base: 1/(base − coins) on light (14%) and 1/(base − trinity) on dark (16%). */
export function brandVars(): Record<string, string> {
  const { HEART, sat, light } = wheel()
  const hue = (A432_STEP * (BASE + TRINITY)) % 360
  const hsl = (l: number, alpha = ''): string => 'hsl(' + hue + ' ' + sat + '% ' + l + '%' + alpha + ')'
  const ink = fdiv(light * (BASE - HEART), BASE)
  const hover = fdiv(light * TRINITY, BASE)
  // DAY AND NIGHT ARE THE TWO LOBES: the night hue is the day hue a half turn on (360 / coins = 180°), 72 + 180 = 252, a
  // blue-violet. Applied twice it is the day again (an involution). Blue is dark to the eye at any lightness, so the
  // night's text cannot take the palette's 55% (2.63:1 on #1b1b1f): it takes the turn less the day ink, 100 − 24 = 76%
  // (about 7:1), and the button keeps the day ink's 24% under white text (15.28:1). Measured with the WCAG 2.x ratio.
  const night = (hue + fdiv(360, coins())) % 360
  const hslNight = (l: number, alpha = ''): string => 'hsl(' + night + ' ' + sat + '% ' + l + '%' + alpha + ')'
  const nightInk = 100 - ink
  return {
    '--brand-hue': String(hue),
    '--brand-night-hue': String(night),
    '--brand-1': hsl(ink),
    '--brand-2': hsl(hover),
    '--brand-3': hsl(ink),
    '--brand-soft': hsl(light, ' / ' + fdiv(100, BASE - coins()) + '%'),
    '--brand-dark-1': hslNight(nightInk),
    '--brand-dark-2': hslNight(nightInk),
    '--brand-dark-3': hslNight(ink),
    '--brand-dark-soft': hslNight(nightInk, ' / ' + fdiv(100, BASE - TRINITY) + '%'),
  }
}

/** THE DESIGN SYSTEM'S PALETTE, DERIVED. Each family is a ten-step scale (50, 100 … 900) on one matrix hue: the digit's
 *  hue (hue(d), the sequence's own law), the palette's saturation, and a lightness that falls by the base (9) a step from
 *  the turn less the heart (100 − 5 = 95): 95, 86, 77, 68, 59, 50, 41, 32, 23, 14. The families sit on the digits their
 *  names already point at: primary 7 (192°, cyan-blue), secondary 5 (120°, green: the heart), tertiary 3 (48°, amber),
 *  false 2 (12°, red: the strand's pole). The neutral keeps the primary's hue at the saturation's ninth (66/9 = 7%), and
 *  its 0 is the turn itself (100%). Replaces forty-five authored hex literals; the same arithmetic as sequenceVars. */
export function paletteScales(): {
  primary: Record<number, string>; secondary: Record<number, string>; tertiary: Record<number, string>
  neutral: Record<number, string>; status: { true: string; false: string; pending: string; unknown: string }
} {
  const { HEART, ANCHOR, sat, light } = wheel()
  const hue = (d: number) => ((ANCHOR + (d - HEART) * A432_STEP) % 360 + 360) % 360
  const steps = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900]
  const lightAt = (i: number) => 100 - HEART - BASE * i
  const scale = (digit: number, s: number): Record<number, string> => {
    const out: Record<number, string> = {}
    steps.forEach((step, i) => { out[step] = 'hsl(' + hue(digit) + ' ' + s + '% ' + lightAt(i) + '%)' })
    return out
  }
  const neutral = scale(BASE - coins(), fdiv(sat, BASE))
  neutral[0] = 'hsl(0 0% 100%)'
  const green = scale(HEART, sat), amber = scale(TRINITY, sat), red = scale(coins(), sat)
  return {
    primary: scale(BASE - coins(), sat),
    secondary: green,
    tertiary: amber,
    neutral,
    status: { true: green[500] ?? '', false: red[500] ?? '', pending: amber[500] ?? '', unknown: neutral[500] ?? '' },
  }
}

/** every variable of the matrix — colour and type in one map, the whole standard */
export function matrixVars(): Record<string, string> {
  return { ...sequenceVars(), ...brandVars(), ...typeScaleVars(), ...durationVars(), ...trinityVars() }
}

// THE DURATION LADDER — the same vortex, read as time: the orbit digit d gives d/9 of a second (111ms, 222ms,
// 444ms, …), so motion is timed by the matrix exactly as colour and type are. The SPEED LAW is engineering, not
// arithmetic, and is named as such: the effects animate ONLY `transform` and `opacity`, the two properties a
// browser compositor can run without returning to layout or paint — everything else (box-shadow, filter,
// background-position, width) is held static. No effect animates a property that forces the pipeline.
export function durationVars(): Record<string, string> {
  const vars: Record<string, string> = {}
  for (const d of [...new Set(vortexOrbit())].sort((a, b) => a - b)) {
    const ms = fdiv(d * 1000, 9) // exact: d/9 of a second
    vars['--dur-' + d] = ms + 'ms'
  }
  return vars
}

// THE AFFECT TRINITY — feeling, thought and emotion drawn from src/affect-trinity.ts, the module lean/AffectTrinity.lean
// is generated from. The angle between corners is a full turn over the turn's order (affect_turn_closes), the hue a
// valence flip moves through is a full turn over the flip's order (affect_flip_involution), and corner k sits at the
// anchor plus k steps, so the colours stand as far apart on the wheel as the corners do on the page. Lightness is a
// variable of its own because the dark theme raises it by the trinity's share of the base.
export function trinityVars(): Record<string, string> {
  const T = trinity()
  const { ANCHOR, sat, light } = wheel()
  const vars: Record<string, string> = {
    '--trinity-step': T.step + 'deg',
    '--trinity-valence-turn': T.valenceTurn + 'deg',
    '--trinity-sat': sat + '%',
    '--trinity-light': light + '%',
  }
  CORNERS.forEach((corner, k) => {
    const hue = (ANCHOR + k * T.step) % 360
    VALENCES.forEach((valence, v) => {
      vars['--trinity-' + corner + '-' + valence] = 'hsl(' + ((hue + v * T.valenceTurn) % 360) + ' var(--trinity-sat) var(--trinity-light))'
    })
  })
  return vars
}

/** the trinity's rules: the corners placed a step apart around the axis, a marker that turns through them in exactly
 *  as many discrete steps as the turn's order and lands back where it began, and a valence flip that crossfades every
 *  corner at once. Transform and opacity only, as the speed law requires. */
export function trinityEffects(): string {
  const T = trinity()
  const { light } = wheel()
  const rungs = [...new Set(vortexOrbit())].sort((a, b) => a - b)
  const last = rungs[rungs.length - 1]
  const darkLight = fdiv(light * (BASE + TRINITY), BASE)      // 55% · 12/9 → 73%: lighter by the trinity's share
  const weight = milli(1, TRINITY)                            // a corner's resting fill: one part in three
  const [PLEASANT, UNPLEASANT] = VALENCES
  const [, CHARGED] = AROUSALS
  const charged = milli(coins(), TRINITY)                     // two parts in three: the charged signal, a coin per part
  const corners = CORNERS.map((corner, k) => `.q-trinity-${corner} { --k: ${k}; }
.q-trinity-${corner}::before { background: var(--trinity-${corner}-${PLEASANT}); }
.q-trinity-${corner}::after  { background: var(--trinity-${corner}-${UNPLEASANT}); }`).join('\n')
  return `
/* q-trinity — THE AFFECT TRINITY (lean/AffectTrinity.lean): ${T.corners} corners ${T.step}deg apart around an axis that
   is no corner (affect_turn_fixes_no_corner) but the one point the turn fixes (affect_observer_fixed_point). The wheel spans the base (${BASE}em); each corner sits a trinity
   (${TRINITY}em) from the axis. */
.q-trinity { display: grid; justify-items: center; gap: var(--type-1); }
.q-trinity-wheel { position: relative; inline-size: ${BASE}em; block-size: ${BASE}em; max-inline-size: 100%; }
.q-trinity-axis, .q-trinity-corner, .q-trinity-marker {
  position: absolute; inset-inline-start: 50%; inset-block-start: 50%;
}
.q-trinity-axis { transform: translate(-50%, -50%); opacity: ${weight}; }
.q-trinity-corner {
  isolation: isolate; padding: 0 ${milli(1, coins())}em; border-radius: ${TRINITY}em; white-space: nowrap;
  transform: translate(-50%, -50%) rotate(calc(var(--k) * var(--trinity-step))) translateY(-${TRINITY}em) rotate(calc(var(--k) * var(--trinity-step) * -1));
}
.q-trinity-corner::before, .q-trinity-corner::after {
  content: ''; position: absolute; inset: 0; z-index: -1; border-radius: inherit;
  transition: opacity var(--dur-${rungs[2] ?? rungs[0]}) linear; will-change: opacity;
}
.q-trinity-corner::before { opacity: ${weight}; }
.q-trinity-corner::after  { opacity: 0; }
${corners}

/* q-trinity-turn — ρ: the marker visits the corners in ${T.turnOrder} discrete steps and the last lands
   where it began (affect_turn_closes), so the loop closes rather than drifting. TRANSFORM only. */
.q-trinity-marker {
  inline-size: ${TRINITY * 2}em; block-size: ${TRINITY * 2}em; margin: -${TRINITY}em 0 0 -${TRINITY}em;
  border-radius: ${fdiv(100, coins())}%; border-block-start: ${coins()}px solid var(--seq-center);
  animation: q-trinity-turn calc(var(--dur-${last}) * ${T.turnOrder}) steps(${T.turnOrder}, end) infinite;
  will-change: transform;
}
@keyframes q-trinity-turn { to { transform: rotate(${T.step * T.turnOrder}deg); } }
.q-trinity[data-direction="back"] .q-trinity-marker { animation-direction: reverse; }

/* q-trinity-valence — σ: one flip crossfades EVERY corner at once to its hue a half turn on (${T.valenceTurn}deg),
   leaving every corner in place, so it commutes with the turn (affect_flip_commutes_turn). OPACITY only. */
.q-trinity:has(.q-trinity-valence:checked) .q-trinity-corner::before,
.q-trinity[data-valence="${UNPLEASANT}"] .q-trinity-corner::before { opacity: 0; }
.q-trinity:has(.q-trinity-valence:checked) .q-trinity-corner::after,
.q-trinity[data-valence="${UNPLEASANT}"] .q-trinity-corner::after { opacity: ${weight}; }

/* q-trinity-arousal — the feel's other half (affect_feel_defined): a calm feeling fills each corner one part in
   ${TRINITY}, a charged one ${coins()} parts, and the turn carries it unchanged to every corner (affect_feel_carried). OPACITY only. */
.q-trinity[data-arousal="${CHARGED}"] .q-trinity-corner::before { opacity: ${charged}; }
.q-trinity[data-arousal="${CHARGED}"][data-valence="${UNPLEASANT}"] .q-trinity-corner::before { opacity: 0; }
.q-trinity[data-arousal="${CHARGED}"][data-valence="${UNPLEASANT}"] .q-trinity-corner::after { opacity: ${charged}; }

/* the dark theme: the same hues, lighter by the trinity's share of the base */
.dark { --trinity-light: ${darkLight}%; }

@media (prefers-reduced-motion: reduce) {
  .q-trinity-marker, .q-trinity-corner::before, .q-trinity-corner::after { animation: none; transition: none; }
}
:root[data-dim-motion="simple"] .q-trinity-marker,
:root[data-dim-motion="simple"] .q-trinity-corner::before,
:root[data-dim-motion="simple"] .q-trinity-corner::after { animation: none; transition: none; }
`
}

/** THE EFFECTS — every value DERIVED, none chosen: the dz involution picks the pairs, the two coins set the
 *  weights and the half turn, the vortex sets the durations, the trinity sets the layers. Named for what the
 *  arithmetic does, never for physics. */
export function matrixEffects(): string {
  const C = coins()                                   // 2 — the conserved measure (two_coins)
  const halfTurn = fdiv(360, C)                       // 180deg — a turn divided by the coins (the involution)
  const weight = milli(1, C)                          // 0.500 — each of C equal states (captain_theorem)
  const mid = fdiv(100, C)                            // 50% — the keyframe midpoint, the same halving
  const rungs = [...new Set(vortexOrbit())].sort((a, b) => a - b)
  // the dz mirror pairs (d, 10−d) with d below its mirror — the involution chooses them
  const pairs: Array<[number, number]> = []
  for (let d = 1; d <= BASE; d++) { const m = 10 - d; if (d < m && m <= BASE) pairs.push([d, m]) }

  const superposed = pairs.map(([a, b]) => `.q-superposition-${a}::before { background: var(--seq-${a}); }
.q-superposition-${a}::after  { background: var(--seq-${b}); }`).join('\n')
  const ladder = rungs.map((d) => `.q-rung-${d} { transition-duration: var(--dur-${d}); }`).join('\n')

  return `
/* THE SPEED LAW (engineering— named as such): every effect below animates ONLY \`transform\`
   and \`opacity\`, the two properties a compositor runs without returning to layout or paint. Nothing here
   animates a property that forces the pipeline, and every timing function is linear — no invented curve. */

/* q-superposition — C = ${C} STATES HELD AT ONCE, each at weight 1/${C} = ${weight}: a digit and its dz-mirror
   (10−d) layered. One rule per mirror pair; the involution chose the pairs. */
.q-superposition { position: relative; isolation: isolate; }
.q-superposition::before,
.q-superposition::after {
  content: ''; position: absolute; inset: 0; z-index: -1; border-radius: inherit;
  opacity: ${weight};
  transition: opacity var(--dur-${rungs[2] ?? rungs[0]}) linear;
  will-change: opacity;
}
${superposed}

/* q-collapse — THE MEASUREMENT: hover or focus resolves the superposition to ONE state (weight 1, the other 0).
   Opacity only, so the collapse costs the compositor and nothing else. */
.q-superposition:hover::before, .q-superposition:focus-within::before { opacity: 1; }
.q-superposition:hover::after,  .q-superposition:focus-within::after  { opacity: 0; }

/* q-entangled — elements carrying the same digit read the SAME computed hue: no animation, no message passed,
   no correlation beyond sharing one source. The address announces; nothing signals. Width = the coins. */
.q-entangled { border-inline-start: ${C}px solid var(--seq-center); }

/* q-fold — the involution made visible: a turn of 360/${C} = ${halfTurn}deg at the ${mid}% midpoint, and back.
   Applied twice it is the identity, which is the whole claim. TRANSFORM only. */
@keyframes q-fold { ${mid}% { transform: rotateY(${halfTurn}deg); } }
.q-fold { animation: q-fold var(--dur-${rungs[rungs.length - 1]}) linear; transform-style: preserve-3d; will-change: transform; }

/* q-rung — the type ladder read as time: each rung carries its own duration from the vortex. */
${ladder}

/* THE HUMAN CLAUSE — the reader's own setting outranks every effect above, and so does the site's ◈ fold. */
@media (prefers-reduced-motion: reduce) {
  .q-superposition::before, .q-superposition::after, .q-fold { transition: none; animation: none; }
}
:root[data-dim-motion="simple"] .q-superposition::before,
:root[data-dim-motion="simple"] .q-superposition::after,
:root[data-dim-motion="simple"] .q-fold { transition: none; animation: none; }
`
}

/** THE BACKGROUND IS THE LEDGER, COMPUTING LIVE — the field is folded from the ledger's own receipt and count,
 *  so it is not decoration applied to the theorems but the theorems rendered: the hue is the receipt's digital
 *  root stepped by A432, the lobes sit on the vortex digits, the drift takes one second per orbit digit, and
 *  the whole field re-derives the moment a theorem lands and moves the receipt. Artistic, and exact. */
export function matrixBackground(receipt: string, theorems: number): string {
  const root = digitalRoot(theorems)                    // the ledger's own digit — moves as the ledger grows
  const seed = digitalRoot(seedOf(toUuid(receipt)))   // was a BigInt route computing this same number
  const hue = (seed * A432_STEP) % 360                  // the same A432 law as every other hue
  const mirror = (10 - seed) % BASE
  const rungs = [...new Set(vortexOrbit())].sort((a, b) => a - b)
  const drift = rungs[rungs.length - 1] * BASE          // seconds: the last rung, one turn per orbit digit
  const opacity = milli(1, BASE * TRINITY)              // 1/27 — the trinity of the base, a whisper
  return `
/* the field: folded from receipt ${handleOf(toUuid(receipt))} over ${theorems} sealed theorems — it moves when they do */
body::before {
  content: ''; position: fixed; inset: 0; z-index: -1; pointer-events: none;
  background:
    radial-gradient(closest-side, hsl(${hue} 70% 55% / ${opacity}), transparent ${100 - BASE * TRINITY}%) ${root * BASE}% ${mirror * BASE}% / ${BASE * TRINITY * 2}% ${BASE * TRINITY * 2}% no-repeat,
    radial-gradient(closest-side, hsl(${(hue + 180) % 360} 70% 55% / ${opacity}), transparent ${100 - BASE * TRINITY}%) ${100 - root * BASE}% ${100 - mirror * BASE}% / ${BASE * TRINITY * 2}% ${BASE * TRINITY * 2}% no-repeat;
  animation: q-drift ${drift}s linear infinite;
  will-change: transform;
}
@keyframes q-drift { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { body::before { animation: none; } }
:root[data-dim-motion="simple"] body::before { animation: none; }
`
}

export interface MatrixCss { css: string; vars: number; receipt: string; honest: string }

/** the matrix as a stylesheet — the served standard, with the receipt that proves two surfaces share it */
export function matrixCss(): MatrixCss {
  const vars = matrixVars()
  const keys = Object.keys(vars).sort()
  const body = keys.map((k) => '  ' + k + ': ' + vars[k] + ';').join('\n')
  const css = ':root {\n' + body + '\n}\n' + matrixEffects() + trinityEffects()
  return {
    css,
    vars: keys.length,
    receipt: toUuid(css),
    honest: 'computed from the ℤ/9 sequence and the vortex orbit — no hex literal, no pixel value is authored; a surface that renders a different receipt is rendering a different matrix',
  }
}
