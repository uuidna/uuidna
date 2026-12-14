// vector-catalog — EVERY PUBLISHED VECTOR IS A VARIANT OF A PRODUCT (the owner on uuidna/uuidna#26: "hybrid approach to
// find all fast and port natively all the tools as products to be tested via variants"; the captain, 2026-12-08: the
// template is payloadcms/payload templates/ecommerce, its product catalog).
//
// THE TEMPLATE'S SHAPE, KEPT: the ecommerce plugin's collections are categories, products, variantTypes, variantOptions
// and variants — a product enables variants over the variant types it names, and each variant is one combination of
// options. Here a product is a tool (SHA-256, HMAC-SHA256, X25519 …), a variant is one published vector, and its options
// say where the vector comes from and which case it is. One catalog file per product under src/tests/vectors/ holds
// the category, the product and its variants — the vectors' single source; the tests read it, and the Lean product
// (src/vector-lean.ts) is generated from it. variantTypes and variantOptions are DERIVED from the variants, never
// typed beside them ("If you are typing a figure twice, derive it").
//
// FIND ALL FAST: inlineVectorsOf is the finder for a vector still typed inside a test. A hex literal of 32 digits or
// more, inside a test whose title or body cites a standard (FIPS, RFC, NIST, ACVP, CAVP, SP 800), is a published
// vector; when no catalog file holds it, the gate refuses until it moves. Pure: the host half reads the files.

/** a category, as the template's categories collection holds it */
export interface Category { slug: string; title: string }
/** a product: the template's products collection, plus the name of its Lean port */
export interface Product { slug: string; title: string; enableVariants: true; variantTypes: string[]; lean: string }
/** a variant: one vector — its options (one value per variant type), its input fields as hex, its expected output */
export interface Variant { options: Record<string, string>; input: Record<string, string>; output: string }
/** one catalog file: src/tests/vectors/<product>.json */
export interface CatalogFile { file: string; category: Category; product: Product; variants: Variant[] }

/** the directory the catalog files live in, from the repository root */
export const CATALOG_DIR = 'src/tests/vectors'

/** catalogFileOf(file, text) → the parsed catalog file, or an error naming what is missing */
export function catalogFileOf(file: string, text: string): CatalogFile {
  const v = JSON.parse(text) as Partial<CatalogFile>
  const p = v.product
  if (!v.category?.slug || !p?.slug || !p.lean || !Array.isArray(p.variantTypes) || !Array.isArray(v.variants)) {
    throw new Error(`${file}: a catalog file holds { category: {slug,title}, product: {slug,title,enableVariants,variantTypes,lean}, variants: [...] }`)
  }
  for (const [i, x] of v.variants.entries()) {
    for (const t of p.variantTypes) if (typeof x.options?.[t] !== 'string') throw new Error(`${file}: variant ${i} has no "${t}" option`)
    if (typeof x.output !== 'string' || !/^[0-9a-f]*$/.test(x.output)) throw new Error(`${file}: variant ${i} output is not lower-case hex`)
    for (const [k, h] of Object.entries(x.input ?? {})) if (!/^[0-9a-f]*$/.test(h)) throw new Error(`${file}: variant ${i} input "${k}" is not lower-case hex`)
  }
  const names = new Map<string, number>()
  for (const [i, x] of v.variants.entries()) {
    const t = theoremOf(x as Variant)
    if (names.has(t)) throw new Error(`${file}: variants ${names.get(t)} and ${i} are both ${t} — give their cases names that differ in letters or digits`)
    names.set(t, i)
  }
  return { file, category: v.category, product: p, variants: v.variants } as CatalogFile
}

/** theoremOf(variant) → the Lean theorem the variant is proved by: v_ and its case, reduced to an identifier */
export function theoremOf(v: Variant): string {
  const c = (v.options.case ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '')
  return `v_${c || 'case'}`
}

/** variantId(product, variant) → the vector's id across the catalog: <product>/<theorem> */
export const variantId = (p: Product, v: Variant): string => `${p.slug}/${theoremOf(v)}`

/** a variant type with its options, as the template's variantTypes and variantOptions collections hold them */
export interface VariantType { name: string; label: string; options: { value: string; label: string }[] }

/** variantTypesOf(files) → every variant type the products name, each with the options its variants take — derived */
export function variantTypesOf(files: readonly CatalogFile[]): VariantType[] {
  const seen = new Map<string, Set<string>>()
  for (const f of files) for (const t of f.product.variantTypes) {
    const s = seen.get(t) ?? new Set<string>()
    for (const v of f.variants) s.add(v.options[t]!)
    seen.set(t, s)
  }
  return [...seen].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([name, s]) => ({
    name, label: name[0]!.toUpperCase() + name.slice(1),
    options: [...s].sort().map((value) => ({ value, label: value })),
  }))
}

/** cataloguedHex(files) → every hex value a variant carries, input or output — what a test may name without a hit */
export function cataloguedHex(files: readonly CatalogFile[]): Set<string> {
  const out = new Set<string>()
  for (const f of files) for (const v of f.variants) {
    out.add(v.output)
    for (const h of Object.values(v.input)) out.add(h)
  }
  return out
}

/** the one opener's name: catalogProduct in src/scripts/vector-host.ts, which reads src/tests/vectors/<slug>.json. This
 *  module is pure, so it names the host's opener rather than importing it; vector-host.test pins the two together
 *  (uuidna/uuidna#34). */
export const OPENER = 'catalogProduct'

/** opens(test, file) → whether a test's source opens a catalog file: by calling the one opener on the file's slug, in any
 *  quote. An opener a test defines for itself, or a comment that only names the path, opens nothing. */
const opens = (test: string, file: string): boolean => {
  const slug = file.slice(file.lastIndexOf('/') + 1).replace(/\.json$/, '')
  return ["'", '"', '`'].some((q) => test.includes(`${OPENER}(${q}${slug}${q})`))
}

/** katMissingOf(anchors, tests, catalog) → the label of every standard anchor no test asserts. A test asserts a vector
 *  when it types it, or when it opens a catalog file whose variant outputs hold it: since uuidna/uuidna#26 the catalog
 *  is the vectors' one source, read by the tests and proved by the Lean products, so a vector moved there is still
 *  asserted. A catalog file no test opens asserts nothing, and an anchor held nowhere is missing. */
export function katMissingOf(anchors: readonly (readonly [string, string])[], tests: readonly string[],
  catalog: readonly CatalogFile[]): string[] {
  const outputs = catalog.filter((f) => tests.some((t) => opens(t, f.file))).flatMap((f) => f.variants.map((v) => v.output))
  const asserted = (vector: string): boolean => tests.some((t) => t.includes(vector)) || outputs.some((o) => o.includes(vector))
  return anchors.filter(([, vector]) => !asserted(vector)).map(([label]) => label)
}

/** a standard a test cites, or its own words that a table is published vectors — what makes a literal inside it a
 *  PUBLISHED vector rather than a pinned value */
export const CITES = /\b(FIPS|RFC\s?\d{3,5}|NIST|ACVP|CAVP|SP\s?800)|\bpublished\b[^\n]*\bvectors?\b/i
/** a test titled after the vector it checks ("… matches noble MLKEM768X25519 vector 0", "… known-answer test") cites
 *  that vector as surely as a standard would — the shape the finder missed in pqc-hybrid.test (2026-12-08) */
export const NAMES_VECTOR = /\b(?:test|it|describe)\(\s*(['"`])(?:(?!\1).)*\b(?:vectors?|known[- ]answers?|KATs?)\b/i
const HEX_LITERAL = /['"`]([0-9a-fA-F]{32,})['"`]/g
/** a comment that cites a standard and names its vectors opens a run of assertions whose expected values are vectors */
const VECTOR_RUN = /^\s*\/\/.*\bvectors?\b/i
const ASSERT_EQUAL = /\bassert\.(?:strict)?(?:equal|deepEqual|strictEqual|deepStrictEqual)\(/

/** an inline vector: where it sits and what it is */
export interface InlineHit { file: string; line: number; literal: string }

/** expectedOf(line) → the second argument of the assertion on the line when it is one quoted string, else null */
function expectedOf(line: string): string | null {
  const m = ASSERT_EQUAL.exec(line)
  if (!m) return null
  let depth = 0, quote = ''
  for (let i = m.index + m[0].length; i < line.length; i++) {
    const ch = line[i]!
    if (quote) { if (ch === '\\') i++; else if (ch === quote) quote = ''; continue }
    if (ch === "'" || ch === '"' || ch === '`') quote = ch
    else if (ch === '(' || ch === '[' || ch === '{') depth++
    else if (ch === ')' || ch === ']' || ch === '}') { if (depth === 0) return null; depth-- }
    else if (ch === ',' && depth === 0) {
      const lit = /^\s*(['"`])((?:\\.|(?!\1).)*)\1\s*[,)]/.exec(line.slice(i + 1))
      return lit ? lit[2]! : null
    }
  }
  return null
}

/** hexOf(literal) → the literal as the catalog holds it: hex as it stands, any other text as the hex of its UTF-8 */
const hexOf = (lit: string): string => (/^[0-9a-fA-F]+$/.test(lit) && lit.length % 2 === 0 ? lit.toLowerCase()
  : [...new TextEncoder().encode(lit)].map((b) => b.toString(16).padStart(2, '0')).join(''))

/** inlineVectorsOf(file, text, catalogued) → every published vector typed in a test file that no catalog file holds.
 *  A file that cites a standard anywhere — its header, a table, a test — makes every hex literal of 32 digits or more
 *  in it a vector, inside a test or not; and a comment citing a standard that names its vectors makes the expected
 *  value of each assertion right after it a vector, whatever its alphabet. A file citing no standard pins values, not
 *  vectors. Values a catalog file holds pass, whole or as a part (a test may assert a truncation). */
export function inlineVectorsOf(file: string, text: string, catalogued: ReadonlySet<string>): InlineHit[] {
  const lines = text.split('\n')
  if (!lines.some((l) => CITES.test(l) || NAMES_VECTOR.test(l))) return []
  const held = (lit: string): boolean => {
    if (catalogued.has(lit)) return true
    for (const c of catalogued) if (c.length > lit.length && c.includes(lit)) return true
    return false
  }
  const hits: InlineHit[] = []
  const seen = new Set<string>()
  const hit = (line: number, lit: string): void => {
    const key = `${line}:${lit}`
    if (!seen.has(key) && !held(lit)) { seen.add(key); hits.push({ file, line, literal: lit }) }
  }
  let run = false
  lines.forEach((l, i) => {
    for (const m of l.matchAll(HEX_LITERAL)) hit(i + 1, m[1]!.toLowerCase())
    if (VECTOR_RUN.test(l) && CITES.test(l)) { run = true; return }
    if (run) {
      if (!ASSERT_EQUAL.test(l)) { run = false; return }
      const e = expectedOf(l)
      if (e !== null && e !== '') hit(i + 1, hexOf(e))
    }
  })
  return hits.sort((a, b) => a.line - b.line)
}
