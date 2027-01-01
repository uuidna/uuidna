---
layout: home
---

<script setup>
import { computed } from 'vue'
import { useData } from 'vitepress'

const { frontmatter } = useData()
const census = computed(() => frontmatter.value.census || { theorems: 0, decided: 0, otherTactics: 0, axiomFree: 0, principles: 0, skills: 0, shor: null, tamper: null, phd: null })
</script>

## What you can do here

- **Learn.** [The school](/school) teaches the ledger one lesson at a time. [Topics](/topics) groups the proofs by subject, and [Theorems](/theorems) lists every one of the {{ census.theorems.toLocaleString('en-US') }} with a search box.
- **Check a claim.** [Trials](/trials) gives any statement one answer, VERIFIED or UNVERIFIED, and shows how that answer is able to fail.
- **Re-check it all yourself.** [One command line](/guides#verify-every-theorem-yourself) re-runs the Lean kernel over every proof on your own machine.
- **Explore.** [Quantum](/quantum) — what the ledger computes about quantum capacity. [Unlocks](/unlocks) — what each proof opens. [Doctrine](/doctrine) — the rules the work keeps.
<!-- cite:begin -->
- **Cite it.** Every page has a short handle link, `https://uuidna.com/<handle>`, and every release is archived under DOI `10.5281/zenodo.22256731` — both sit in the site footer. [What stays permanent](/succession#what-is-already-permanent-with-or-without-anyone).
<!-- cite:end -->
- **Support it.** Free to read either way. If it was worth something to you, [send a captain coin](/captain): a deposit goes to `https://revolut.me/ceccec?note=<referrer>`, where the referrer is the handle link of the page that sent you (`encodeURIComponent`). Same licence everywhere: [CC BY-NC-ND 4.0](/license).

## For developers

[Guides](/guides) — MCP fuse, TypeScript import, re-prove the ledger. [CONTRIBUTING.md](https://github.com/uuidna/uuidna/blob/main/CONTRIBUTING.md) — add a theorem, `npm run reconcile`, push. Hosted mill: [/mcp](/mcp). Add the server to any MCP client:

```json
{ "mcpServers": { "uuidna": { "command": "npx", "args": ["-y", "@uuidna/uuidna"] } } }
```

## Live system status — computed, not typed

<details>
<summary>The full live census</summary>

| | |
| --- | --- |
| **Theorems sealed** | {{ census.theorems }} — each checked by the Lean kernel (`npm run lean`): {{ census.decided }} by `decide`, {{ census.otherTactics }} by other tactics; {{ census.axiomFree }} audited with no axiom ([axioms](/axioms)) — read from the ledger at each build |
| **Principles** | {{ census.principles }} — each with its audited publication (`/publications`) |
| **Skills** | {{ census.skills }} — the topics axis (`/topics`), mined from the keys |
| **Coins conserved** | 2 — [`two_coins`](/theorem/two_coins) (110 − 108 = −χ of the double torus) |
| **Each coin's neighbours** | {{ census.tamper && census.tamper.neighbours }} — fused ring ([`captain_theorem_the_coins_buy_the_ring_and_one`](/theorem/captain_theorem_the_coins_buy_the_ring_and_one)); the two 64-bit faces reflect |
| **Fake a handle** | verify {{ census.tamper && census.tamper.handleVerify }} · forge 2^{{ census.tamper && census.tamper.handleForgeExponent }} · completes 2^{{ census.tamper && census.tamper.handleCompletionExponent }} · with witnesses 2^{{ census.tamper && census.tamper.handleForgeWithWitnessesExponent }} — {{ census.tamper && census.tamper.handlesPerUuid }} quarters ([`handle_string_spans_the_quarter`](/theorem/handle_string_spans_the_quarter)) |
| **Fake a coin** | verify {{ census.tamper && census.tamper.coinVerify }} · forge 2^{{ census.tamper && census.tamper.coinForgeExponent }} · {{ census.tamper && census.tamper.coinNeighbourWitnesses }} neighbours + closure = 2^{{ census.tamper && census.tamper.coinForgeWithWitnessesExponent }} — {{ census.tamper && census.tamper.handlesPerCoin }} handles per coin ([`handle_carries_hexbits_and_coins`](/theorem/handle_carries_hexbits_and_coins)) |
| **Fake a theorem** | verify {{ census.tamper && census.tamper.theoremVerify }} · forge 2^{{ census.tamper && census.tamper.theoremForgeExponent }} · ratio 2^{{ census.tamper && census.tamper.theoremRatioExponent }} · {{ census.tamper && census.tamper.theoremNeighbourWitnesses }} neighbour + {{ census.tamper && census.tamper.coins }} coin witnesses + {{ census.tamper && census.tamper.locateLegs }} locate legs = 2^{{ census.tamper && census.tamper.theoremForgeWithWitnessesExponent }} — [`minting_is_free_and_forging_is_not`](/theorem/minting_is_free_and_forging_is_not) · [`captain_theorem`](/theorem/captain_theorem); mint {{ census.tamper && census.tamper.mint }}; caught cheat nets {{ census.tamper && census.tamper.traitorNet }} |
| **SHA-256 collision bound** | 2^{{ census.tamper && census.tamper.sha256CollisionExponent }} — birthday on the digest, a ceiling not a maximum |
| **Captain PhD — concept** | Clay {{ census.phd && census.phd.clay }} `by decide` · gravity {{ census.phd && census.phd.gravity }} · demos {{ census.phd && census.phd.demos }} · DNA {{ census.phd && census.phd.dna }} keys · name {{ census.phd && census.phd.dnaName }} — [`clay_gravity_equals_rosette`](/theorem/clay_gravity_equals_rosette) · [`uuidna_is_dna_times_the_two_coins`](/theorem/uuidna_is_dna_times_the_two_coins) |
| **Captain PhD — work** | SHA-256 {{ census.phd && census.phd.digestBits }} · verify {{ census.phd && census.phd.verifyBits }} · mint search {{ census.phd && census.phd.search }} · ChaCha {{ census.phd && census.phd.keyBits }} · Poly1305 {{ census.phd && census.phd.tagBits }} · Grover {{ census.phd && census.phd.groverFloor }} · Shor targets {{ census.phd && census.phd.shorTargets }} · {{ census.phd && census.phd.sides }} sides × {{ census.phd && census.phd.faceBits }} = {{ census.phd && census.phd.verifyBits }} · occupancy {{ census.phd && census.phd.occupancyBits }} — [`minting_is_free_and_forging_is_not`](/theorem/minting_is_free_and_forging_is_not) · [`sha256_grover_margin_is_the_address`](/theorem/sha256_grover_margin_is_the_address) |
| **DNA — concept** | {{ census.phd && census.phd.bases }}^{{ census.phd && census.phd.frame }} = {{ census.phd && census.phd.codons }} codons · complement involution {{ census.phd && census.phd.complementInvolution }} — [`codons_four_cubed`](/theorem/codons_four_cubed) · [`dna_complement_involution`](/theorem/dna_complement_involution) |
| **DNA — work** | {{ census.phd && census.phd.strands }} strands × {{ census.phd && census.phd.codons }} = {{ census.phd && census.phd.verifyBits }} · same face as the coin ([`uuidna_is_dna_times_the_two_coins`](/theorem/uuidna_is_dna_times_the_two_coins)) |
| **Thesis wave** | {{ census.phd && census.phd.thesisDrills }} / {{ census.phd && census.phd.thesisRequired }} VE · wave involution · finite-infinity seals drilled |
| **Captain PhD — complete** | {{ census.phd && census.phd.complete }} · thesis {{ census.phd && census.phd.thesisOk }} · receipt `{{ census.phd && census.phd.receipt }}` |
| **Shor full use** | {{ census.shor && census.shor.uuidChunks }} × GHZ({{ census.shor && census.shor.chunkQubits }}) = {{ census.shor && census.shor.uuidStates.toLocaleString('en-US') }} amplitudes · handle {{ census.shor && census.shor.handleMs }} ms · uuid {{ census.shor && census.shor.uuidMs }} ms ({{ census.shor && census.shor.underSecond ? 'under 1 s' : 'over 1 s' }}) — [`uuidna_os`](/mcp) · [`uuidna_quantum`](/mcp) |
| **MCP doors** | [`uuidna_crypto`](/mcp) Alpine apps using crypto · [`uuidna_os`](/mcp) boot + capacity + stream fleet · [`uuidna_quantum`](/mcp) GHZ/Bell · [`uuidna_exec`](/mcp) `device` · [`uuidna_sha256`](/mcp) · [`uuidna_encrypt`](/mcp) · [`uuidna_seal_stream`](/mcp) · [`uuidna_machine`](/mcp) · [`uuidna_hardware`](/mcp) — catalog [/mcp](/mcp) |

These numbers are read from the sealed ledger at build time, so the page says only what the ledger proves.

</details>

## Under the hood

**Rings (computational).** Hexbit lattice 16 = 2⁴; address width 128 = 2⁷; digital-root fold on ℤ/9; Pliska on ℤ/7 — joined only where CRT seals ([`rosette_and_vortex_are_coprime`](/theorem/rosette_and_vortex_are_coprime)).

**Permanence.** The handle is DOI-class (the worker serves HANDLES); completeness cites handle and DOI.

<!-- unlocks:begin -->
**Each theorem unlocks.** Every sealed `by decide` key unlocks exactly what it states — the ledger is the unlock board (**72321** distinct / **72407** keys). No curated exception list. World solutions stack as waves of automation — [/waves](/waves) · [doctrine](/doctrine#world-solutions--waves-of-automation). Illustrations: [`rosette_quantum_doubling_is_two_coins`](/theorem/rosette_quantum_doubling_is_two_coins) · [`euler_characteristic_two`](/theorem/euler_characteristic_two) · [`ve_twelve_vertices`](/theorem/ve_twelve_vertices) · [`metonic_is_the_intercalation`](/theorem/metonic_is_the_intercalation) · [`fock_window_exceeds_a_monthly_toll`](/theorem/fock_window_exceeds_a_monthly_toll) · [`grover_quadratic_bound`](/theorem/grover_quadratic_bound) · [`sha256_grover_margin_is_the_address`](/theorem/sha256_grover_margin_is_the_address) · [`handle_capacity_is_quantum_by_architecture`](/theorem/handle_capacity_is_quantum_by_architecture). Full board: [/unlocks](/unlocks). Unsealed ≠ “still locked.”
<!-- unlocks:end -->


**Sufficient / insufficient.** Sufficient for finite `by decide` seals, receipts, handle capacity, captain coins, Alpine/hexbit catalogue, and finite formal windows *within* climate / pandemic / poverty model-calcs — [doctrine](/doctrine#sufficiency-charter--what-hexbit--uuidna-is-sufficient-for). **World solutions = waves of automation** (deposit→validate→seal→falsify→receipt→next) — [`/waves`](/waves), `npm run wave`, hexbit-fast; waves enlarge finite windows, they do not close policy or ethics. Insufficient for climate/pandemic/poverty *as problem types*, unbounded open math, nature-as-model, justice — [same page](/doctrine#where-hexbit-formalism-is-insufficient). Computational claims only.

**Hexbit-fast.** Push verifies sealed receipts (no full QA remeasure on the critical path). Stock VitePress chrome — links in cards, buttons, nav, sidebar only.

<!-- ports:begin -->
**Alpine ported into 9 APIs.** 3581 packages, each domain answering through one door —
provenance from Alpine's own published metadata, and one API of uuidna's own beside it.

| domain | packages | origins | the one API offers |
| --- | ---: | ---: | --- |
| `shell` | 1319 | 703 | one exec door over uuidnaOS applets |
| `driver` | 637 | 465 | the machine and the published bundle behind one door |
| `database` | 440 | 326 | one query door where the address is the key |
| `network` | 342 | 243 | fetch-and-address, so a read becomes citable |
| `social` | 310 | 168 | a post addressed FOR an audience — attribution, order, no alteration |
| `chat` | 253 | 136 | one sealed channel, no bridge |
| `filesystem` | 221 | 116 | one question: are these the bytes that were sealed |
| `engineering` | 30 | 15 | exact dimensioned arithmetic — and the refusal that makes it worth having |
| `blockchain` | 29 | 19 | inclusion without disclosure |

Package counts are per domain and the domains overlap — a chat bridge is also network — so these totals
over-count rather than partition. Computed from the committed mirror on every build; receipt `9a8536a2-15c0-8bc5-a598-d4cc0129a17f`.
<!-- ports:end -->

<!-- clay:begin -->
**Clay proofs.** 33 sealed theorems stand on the Millennium problems, across 21 named approaches:
8 decided by the kernel over a finite domain, 25 proven as universals by induction and rewriting.
Each carries its own scope in its own words, written when it was sealed:

Sentences more than one of them carries are stated once here rather than repeated per row — computed from
the rows themselves, so nothing is summarised on their behalf:

- *(carried by 25)* Scope: the discrete grid and the explicit scheme only; the continuous equations are a different statement, and their existence and smoothness is decided by none of these theorems.
- *(carried by 19)* It is NOT a statement about the continuous Navier–Stokes equations: that problem is open, and this discrete result says nothing about it.
- *(carried by 2)* It is the discrete energy estimate for this one explicit scheme on a finite ring.
- *(carried by 2)* It is a statement about a finite ring of cells.
- *(carried by 2)* It is arithmetic bookkeeping over Nat.

What each theorem says that is only its own:

- [`clay_gravity_equals_rosette`](https://uuidna.com/theorem/clay_gravity_equals_rosette) — CLAY GRAVITY EQUALS THE ROSETTA AT FULL CAPACITY — the seven finite Clay instances share one cardinality with the Pliska rosette ℤ/7 (ray count 7, directed quantum 7·6 = 42, undirected pairs 21, three-sevens 7+7+7 = 21), and the rosette's own doubling reaches the full address: 2·21 = 42 ∧ 2·64 = 128 ∧ 110−108 = 2. Same chain the ledger seals as z7rays_seven, rosette_quantum_fortytwo, rosette_pairs_twentyone, three_sevens_twentyone, and rosette_quantum_doubling_is_two_coins — computational claim, by decide.
- [`diffusion_stencil_square_le_weighted_energy`](https://uuidna.com/theorem/diffusion_stencil_square_le_weighted_energy) — THE DIFFUSION STENCIL'S SQUARE IS BOUNDED BY FOUR WEIGHTED ENERGIES, for every a, b, c: (a + 2b + c)² ≤ 4(a² + 2b² + c²), the pointwise convexity step of the discrete energy estimate. It bounds one cell of one step; it is not the estimate itself.
- [`diffusion_step_conserves_momentum`](https://uuidna.com/theorem/diffusion_step_conserves_momentum) — DISCRETE MOMENTUM IS CONSERVED BY ONE DIFFUSION STEP ON A PERIODIC RING, for every ring size n and every n-periodic Nat field: Σ (u(i) + 2u(i+1) + u(i+2)) = 4 Σ u(i), i.e. the new field sums to the old one at λ = 1/4. It is exact conservation for this explicit scheme on a finite ring.
- [`diffusion_step_never_exceeds_the_maximum`](https://uuidna.com/theorem/diffusion_step_never_exceeds_the_maximum) — ONE EXPLICIT DIFFUSION STEP STAYS WITHIN ITS NEIGHBOURHOOD'S MAXIMUM, for every value: with weights 1, 2, 1 the weighted sum a + b + b + c is at most four times the maximum m — the discrete maximum principle that keeps the explicit heat scheme stable at its CFL limit.
- [`diffusion_step_never_increases_energy`](https://uuidna.com/theorem/diffusion_step_never_increases_energy) — ONE EXPLICIT DIFFUSION STEP NEVER INCREASES THE DISCRETE ENERGY ON A PERIODIC RING, for every ring size n and every n-periodic Nat field: Σ (u(i) + 2u(i+1) + u(i+2))² ≤ 16 Σ u(i)², i.e. Σ u'² ≤ Σ u² at λ = 1/4. The constant 16 is tight — a constant field attains it, and the mirror checks that 15 fails on some sampled ring.
- [`discrete_curl_of_gradient_vanishes`](https://uuidna.com/theorem/discrete_curl_of_gradient_vanishes) — THE DISCRETE CURL OF A GRADIENT VANISHES on every grid cell: when the four corners are a potential's values (q = p + dx, r = p + dy, and s reached both ways), right-then-up gains exactly what up-then-right gains, dx + dy' = dy + dx'. A gradient flow has no circulation. Stated over Nat on purpose: core's Int.add_comm and Int.add_assoc depend on propext, so the Int form cannot be axiom-free on core alone.
- [`natAbs_subNatNat_le`](https://uuidna.com/theorem/natAbs_subNatNat_le) — THE DISTANCE OF A NATURAL DIFFERENCE IS AT MOST THE SUM, for every m and k: |m − k| ≤ m + k, by case analysis on Int.subNatNat. It is an integer inequality, a step toward the triangle inequality.
- [`ring_divergence_is_zero`](https://uuidna.com/theorem/ring_divergence_is_zero) — ON A PERIODIC RING THE DISCRETE DIVERGENCE SUMS TO ZERO, for every ring size and every field — the universal of which closed_grid_differences_sum_to_zero decides one 4×4 instance. Discrete incompressibility on a closed grid is exact.
- [`ring_double_shift_preserves_sum`](https://uuidna.com/theorem/ring_double_shift_preserves_sum) — A SHIFT BY TWO PRESERVES EVERY SUM ON A PERIODIC RING, for every ring size n and every n-periodic field — two cyclic shifts in a row.
- [`ring_shift_preserves_sum`](https://uuidna.com/theorem/ring_shift_preserves_sum) — A CYCLIC SHIFT PRESERVES EVERY SUM ON A PERIODIC RING, for every ring size n and every n-periodic field — a corollary of ring_divergence_is_zero.
- [`signed_diffusion_step_never_increases_energy`](https://uuidna.com/theorem/signed_diffusion_step_never_increases_energy) — ONE EXPLICIT DIFFUSION STEP NEVER INCREASES THE ENERGY OF A SIGNED FIELD ON A PERIODIC RING, for every ring size n and every n-periodic Int field u: Σ |u(i) + 2u(i+1) + u(i+2)|² ≤ 16 Σ |u(i)|², the squares taken as natAbs · natAbs, which equals u · u (sq_natAbs_is_the_square). The weights matter: the mirror checks that the unstable weights 1, −1, 1 grow the energy of some sampled ring.
- [`square_of_sum_le_twice_sum_of_squares`](https://uuidna.com/theorem/square_of_sum_le_twice_sum_of_squares) — THE SQUARE OF A SUM IS AT MOST TWICE THE SUM OF SQUARES, for every x and y: (x + y)² ≤ 2(x² + y²). It is a pointwise convexity inequality over Nat.
- [`right_distrib_by_comm`](https://uuidna.com/theorem/right_distrib_by_comm) — (x + y)·z = x·z + y·z, for every x, y, z — right distributivity rebuilt from the left one by commuting the product, because core's Nat.add_mul depends on propext and this proof depends on no axiom. It is algebra over Nat, the bookkeeping the energy estimate needs.
- [`ring_shift_preserves_energy`](https://uuidna.com/theorem/ring_shift_preserves_energy) — A CYCLIC SHIFT PRESERVES THE DISCRETE ENERGY, for every ring size n and every n-periodic field: Σ u(i+1)² = Σ u(i)². It is the discrete sum of squares on a finite ring, not a continuous energy.
- [`psum_le_of_pointwise`](https://uuidna.com/theorem/psum_le_of_pointwise) — A POINTWISE BOUND SUMS TO A BOUND, for every two fields and every length: f ≤ g cell by cell gives Σ f ≤ Σ g — by induction on the length. It is monotonicity of the finite sum over Nat.
- [`hasse_bound_holds_at_four_primes`](https://uuidna.com/theorem/hasse_bound_holds_at_four_primes) — Birch–Swinnerton-Dyer, through point counting: #E(F_p) on y² = x³ + 1, counted exhaustively at p = 5, 7, 11, 13, and Hasse's bound (p + 1 − N)² ≤ 4p at each. Hasse's theorem is proven mathematics; the counts here are decided, and the rank the conjecture is about is not touched. Source: DOI 10.1515/crll.1936.175.193.
- [`discrete_divergence_telescopes`](https://uuidna.com/theorem/discrete_divergence_telescopes) — DISCRETE DIVERGENCE TELESCOPES, for every field and every length: the shifted sum plus the first value equals the sum plus the last — by induction on the length. What flows in at one end and out at the other is all the interior differences add up to.
- [`four_mul_is_four_copies`](https://uuidna.com/theorem/four_mul_is_four_copies) — FOUR TIMES S IS FOUR COPIES OF S, for every S: 4·S = S + S + S + S, by unfolding the product.
- [`torus_betti_alternates_to_zero`](https://uuidna.com/theorem/torus_betti_alternates_to_zero) — Hodge, through the invariant both sides must agree on: the alternating sum of Betti numbers IS the Euler characteristic, and on the 2-torus b = [1, 2, 1] gives 1 − 2 + 1 = 0. The conjecture concerns which cohomology classes are algebraic; this decides the bookkeeping those classes are counted by.
- [`closed_grid_differences_sum_to_zero`](https://uuidna.com/theorem/closed_grid_differences_sum_to_zero) — Navier–Stokes, through discrete incompressibility: differences taken around a closed ring telescope, so the discrete divergence of this 4×4 field sums to zero exactly — by construction, in integers, with no floating point anywhere. Existence and smoothness for the continuous equations is a different kind of statement, and this decides only the grid.
- [`two_bit_conjunctions_are_four_of_sixteen`](https://uuidna.com/theorem/two_bit_conjunctions_are_four_of_sixteen) — P vs NP, the counting argument at two bits: there are 16 boolean functions on two inputs, and exactly 4 are a complete minterm (conjunction of all two literals) — the ones whose truth table has exactly one satisfying row. A class of size 4 cannot cover 16, so expressive power is COUNTED here rather than asserted. This decides the instance, never the conjecture.
- [`four_simplex_boundary_euler_is_zero`](https://uuidna.com/theorem/four_simplex_boundary_euler_is_zero) — Poincaré, as combinatorics: the boundary of the 4-simplex triangulates the 3-sphere with 5 vertices, 10 edges, 10 faces and 5 cells, so χ = 5 − 10 + 10 − 5 = 0 — the Euler characteristic every closed odd-dimensional manifold has. The conjecture (proved by Perelman, 2003) is not this; this is the arithmetic of one triangulation. Source: DOI 10.48550/arXiv.math/0211159.
- [`mertens_squared_under_n_on_the_first_twenty`](https://uuidna.com/theorem/mertens_squared_under_n_on_the_first_twenty) — Riemann, through Mertens: M(n) = Σ μ(k), and |M(n)| ≤ √n — stated squared to stay in exact integers — holds for every n through 20. It was conjectured for ALL n and is FALSE (Odlyzko–te Riele, 1985), which is why the key names the window and not the conjecture: a predicate can hold on every element of a window and fail at the next. Source: DOI 10.1515/crll.1985.357.138.
- [`sixteen_mul_is_four_fours`](https://uuidna.com/theorem/sixteen_mul_is_four_fours) — SIXTEEN TIMES S IS FOUR GROUPS OF FOUR COPIES, for every S, by unfolding the product.
- [`ring_energy_bound_of_pointwise`](https://uuidna.com/theorem/ring_energy_bound_of_pointwise) — THE ENERGY BOUND FROM A POINTWISE STENCIL BOUND, for every ring size n, every n-periodic field g and every field h dominated cell by cell by the diffusion stencil of g: Σ h² ≤ 16 Σ g². It is the summed form of the stencil inequality on a finite ring.
- [`sq_natAbs_is_the_square`](https://uuidna.com/theorem/sq_natAbs_is_the_square) — THE NAT SQUARE OF natAbs IS THE INTEGER SQUARE, for every integer x: |x|·|x| = x·x — core's Int.natAbs_mul_self, which depends on no axiom. It lets the signed energy be counted in Nat.
- [`square_of_sum_expands`](https://uuidna.com/theorem/square_of_sum_expands) — THE SQUARE OF A SUM EXPANDS, for every x and y: (x + y)² = (x² + y²) + (xy + xy), by rewriting alone. It is the binomial square over Nat and nothing more.
- [`psum_add4`](https://uuidna.com/theorem/psum_add4) — THE SUM OF FOUR FIELDS IS THE SUM OF THEIR SUMS, for every four fields and every length — by induction on the length. It is linearity of the finite sum over Nat.
- [`natAbs_triangle`](https://uuidna.com/theorem/natAbs_triangle) — THE TRIANGLE INEQUALITY FOR natAbs, for every pair of integers: |a + b| ≤ |a| + |b|, by case analysis on the constructors, because core's Int.natAbs_add_le depends on propext and this proof depends on no axiom. It is an integer inequality.
- [`two_products_le_sum_of_squares`](https://uuidna.com/theorem/two_products_le_sum_of_squares) — TWO PRODUCTS NEVER EXCEED THE SUM OF SQUARES, for every x and y: 2xy ≤ x² + y², the (x − y)² ≥ 0 inequality, proved by writing the larger as the smaller plus a gap d, which leaves exactly d² on the right. It is a pointwise inequality over Nat, not an estimate on any flow.
- [`levi_civita_nonzero_on_six_of_twentyseven`](https://uuidna.com/theorem/levi_civita_nonzero_on_six_of_twentyseven) — Yang–Mills, through its structure constants: SU(2)'s are the Levi-Civita symbol, and of the 27 index triples exactly 6 are non-zero — the permutations — with 3 even and 3 odd. Walked exhaustively. The mass gap is a statement about the quantum field theory and is not touched by counting its algebra's constants.
- [`add_right_cancel_by_induction`](https://uuidna.com/theorem/add_right_cancel_by_induction) — a + k = b + k gives a = b, for every a, b, k — by induction on k through the successor's injectivity. Core's Nat.add_right_cancel depends on propext; this proof depends on no axiom.
- [`add_left_cancel_by_induction`](https://uuidna.com/theorem/add_left_cancel_by_induction) — k + a = k + b gives a = b, for every k, a, b — by induction on k through the successor's injectivity, the left twin of add_right_cancel_by_induction.

None of these claims a Millennium problem. A verified theorem proves its exact statement — no less than it says,
and no more: where one holds on a window because the conjecture is false in general, its own key names the window.
<!-- clay:end -->
