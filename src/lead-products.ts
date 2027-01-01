// lead-products — A LEAD IS FIRST ASKED WHICH CATALOG PRODUCTS IT NAMES, AND THE COMBINATION IS ITS KEY.
//
// The captain, 2026-12-21: "Fix and consolidate leads logic to check for product combinations first". A product is a name the
// tree already holds exactly (src/tests/vectors/<product>.json: its slug and its title), so a lead that names one is
// about a product that exists, and the products it names together are a combination: AES-256-GCM with SHA-384, ML-KEM-1024
// with ML-DSA-87. Matching is by the whole name, normalised (case and punctuation), never by the common words
// src/lead-cross.ts measured to match 94% of leads by coincidence. A lead naming no product is left for the word cross.
//
// NOTHING IS SETTLED HERE. A combination is a grouping and a question, never a verdict: leads-gate settles a lead only
// by the kernel's involution, and a lead naming a product that exists may still be a real lead about it.
import type { LeadRow } from './lead-cross.js'

/** a catalog product: the slug and the title its file carries */
export interface ProductRow { slug: string; title: string }

/** leads that name the same set of products */
export interface Combination { key: string; products: string[]; leads: LeadRow[] }

const normal = (s: string): string => ` ${s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()} `

/** the slugs of the catalog products the lead names, each by the whole of its slug or its title, sorted */
export function productsOf(lead: LeadRow, products: readonly ProductRow[]): string[] {
  const text = normal(`${lead.what} ${lead.owes ?? ''}`)
  return products.filter((p) => text.includes(normal(p.slug)) || text.includes(normal(p.title))).map((p) => p.slug).sort()
}

/** the leads grouped by the combination of products they name, largest first; the rest name none */
export function byCombination(leads: readonly LeadRow[], products: readonly ProductRow[]): { combinations: Combination[]; rest: LeadRow[] } {
  const groups = new Map<string, Combination>()
  const rest: LeadRow[] = []
  for (const lead of leads) {
    const named = productsOf(lead, products)
    if (named.length === 0) { rest.push(lead); continue }
    const key = named.join(' + ')
    const g = groups.get(key) ?? { key, products: named, leads: [] }
    g.leads.push(lead)
    groups.set(key, g)
  }
  return { combinations: [...groups.values()].sort((a, b) => b.leads.length - a.leads.length || a.key.localeCompare(b.key)), rest }
}
