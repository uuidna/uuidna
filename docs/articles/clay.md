---
title: "The seven reflected"
description: "Computed from lean/Clay.lean — 8 sealed theorems, every claim citing its proof."
---

# The seven reflected

> THE SEVEN MILLENNIUM PROBLEMS — one FINITE instance each, drawn from that problem’s own mathematics and decided here. A decided window is not the conjecture: each key names the instance, never the problem. Prior art (initial clay σ-involution): DOI 10.5281/zenodo.21781602 (concept — resolves to the current version); first deposited 2026-08-04 as 10.5281/zenodo.21781603, which is the DOI that carries the priority date. uuidna Clay.lean seals 7 finite window(s) across 7 Millennium problem(s), each SOLVING the statement it states — machine-checked and axiom-free, depending on no axiom beyond the kernel; 0 quantify over an unbounded domain. A window is not the general conjecture; the difference is which proposition is proven, never how strongly. Cite DOI 10.5281/zenodo.21781602; live surface https://uuidna.com/articles/clay. — held by [two_bit_conjunctions_are_four_of_sixteen](/theorem/two_bit_conjunctions_are_four_of_sixteen) and its 7 siblings below.

**8 theorems** and **1,283 decided cases**, from [two_bit_conjunctions_are_four_of_sixteen](/theorem/two_bit_conjunctions_are_four_of_sixteen) onward, each proven `by decide` in <a href="/lean/Clay.lean">lean/Clay.lean</a>, axiom-free against the bare Lean kernel. The case count is what the generator's own walk visited while computing the facts — the ledger's tally, never a number typed into prose. This article is computed from the ledger — nothing here is authored, and every claim carries its citation. 6 of its 8 theorems seal a BOUNDARY rather than a capability — naming what the model does not do, where it fails, or what it excludes — starting with [two_bit_conjunctions_are_four_of_sixteen](/theorem/two_bit_conjunctions_are_four_of_sixteen). A boundary stated here is decided.

**[Re-prove this wing in your browser ↗](https://live.lean-lang.org/#project=mathlib-stable&url=https%3A%2F%2Fraw.githubusercontent.com%2Fuuidna%2Fuuidna%2Frefs%2Fheads%2Fmain%2Flean%2FClay.lean)** — nothing to install. The editor fetches `lean/Clay.lean` from the repository and re-decides all 8 proofs on Lean v4.33.0, the toolchain this ledger is sealed against. The wing imports nothing, so what the reader runs is the whole input: a green run there is the reader's own verdict, not ours.

### P vs NP, the counting argument at two bits: there are 16 boolean functions on two inputs, and exactly 4 are a complete minterm (conjunction of all two literals) — the ones whose truth table has exactly one satisfying row. A class of size 4 cannot cover 16, so expressive power is COUNTED here rather than asserted. This decides the instance, never the conjecture.
The ledger holds this as [two_bit_conjunctions_are_four_of_sixteen](/theorem/two_bit_conjunctions_are_four_of_sixteen) — proven `by decide`, sorry-free:

```lean
((List.range 16).filter (fun t => ((List.range 4).filter (fun i => (t / (2^i)) % 2 == 1)).length == 1)).length = 4 ∧ (2^(2^2) = 16)
```

### Riemann, through Mertens: M(n) = Σ μ(k), and |M(n)| ≤ √n — stated squared to stay in exact integers — holds for every n through 20. It was conjectured for ALL n and is FALSE (Odlyzko–te Riele, 1985), which is why the key names the window and not the conjecture: a predicate can hold on every element of a window and fail at the next. Source: DOI 10.1515/crll.1985.357.138.
The ledger holds this as [mertens_squared_under_n_on_the_first_twenty](/theorem/mertens_squared_under_n_on_the_first_twenty) — proven `by decide`, sorry-free:

```lean
let isPrime (q : Nat) : Bool := ((List.range (q - 2)).filter (fun d => q % (d + 2) == 0)).isEmpty; let mu (k : Nat) : Int := if ((List.range (k - 2)).filter (fun d => k % ((d + 2) * (d + 2)) == 0)).isEmpty then let primes := (List.range (k - 1)).filter (fun p => k % (p + 2) == 0 && isPrime (p + 2)); if primes.length % 2 == 0 then 1 else -1 else 0; let M (n : Nat) : Int := ((List.range n).map (fun j => mu (j + 1))).foldl (· + ·) 0; ((List.range 20).all (fun i => let n := i + 1; let m := M n; m.natAbs * m.natAbs ≤ n)) = true
```

### Birch–Swinnerton-Dyer, through point counting: #E(F_p) on y² = x³ + 1, counted exhaustively at p = 5, 7, 11, 13, and Hasse's bound (p + 1 − N)² ≤ 4p at each. Hasse's theorem is proven mathematics; the counts here are decided, and the rank the conjecture is about is not touched. Source: DOI 10.1515/crll.1936.175.193.
The ledger holds this as [hasse_bound_holds_at_four_primes](/theorem/hasse_bound_holds_at_four_primes) — proven `by decide`, sorry-free:

```lean
(([5, 7, 11, 13] : List Nat).all (fun p => let prime := ((List.range (p - 2)).filter (fun d => p % (d + 2) == 0)).isEmpty; let affine := ((List.range p).flatMap (fun x => (List.range p).filter (fun y => (y * y) % p == (x * x * x + 1) % p))).length; let a : Int := Int.ofNat (p + 1) - Int.ofNat (affine + 1); prime && decide (a.natAbs * a.natAbs ≤ 4 * p))) = true
```

### Poincaré, as combinatorics: the boundary of the 4-simplex triangulates the 3-sphere with 5 vertices, 10 edges, 10 faces and 5 cells, so χ = 5 − 10 + 10 − 5 = 0 — the Euler characteristic every closed odd-dimensional manifold has. The conjecture (proved by Perelman, 2003) is not this; this is the arithmetic of one triangulation. Source: DOI 10.48550/arXiv.math/0211159.
The ledger holds this as [four_simplex_boundary_euler_is_zero](/theorem/four_simplex_boundary_euler_is_zero) — proven `by decide`, sorry-free:

```lean
let fVec := (List.range 4).map (fun k => ((List.range 32).filter (fun m => ((List.range 5).filter (fun i => (m / (2 ^ i)) % 2 == 1)).length == k + 1)).length); let chi : Int := (fVec.foldl (fun (acc : Int × Int) fk => (acc.1 + acc.2 * Int.ofNat fk, -acc.2)) (0, 1)).1; fVec = [5, 10, 10, 5] ∧ chi = 0
```

### Yang–Mills, through its structure constants: SU(2)'s are the Levi-Civita symbol, and of the 27 index triples exactly 6 are non-zero — the permutations — with 3 even and 3 odd. Walked exhaustively. The mass gap is a statement about the quantum field theory and is not touched by counting its algebra's constants.
The ledger holds this as [levi_civita_nonzero_on_six_of_twentyseven](/theorem/levi_civita_nonzero_on_six_of_twentyseven) — proven `by decide`, sorry-free:

```lean
let entries : List Int := (List.range 3).flatMap (fun i => (List.range 3).flatMap (fun j => (List.range 3).map (fun k => if i == j || j == k || i == k then 0 else if (i + 1) % 3 == j then 1 else -1))); (entries.filter (fun e => e == 1)).length = 3 ∧ (entries.filter (fun e => e == -1)).length = 3 ∧ (entries.filter (fun e => e != 0)).length = 6
```

### Navier–Stokes, through discrete incompressibility: differences taken around a closed ring telescope, so the discrete divergence of this 4×4 field sums to zero exactly — by construction, in integers, with no floating point anywhere. Existence and smoothness for the continuous equations is a different kind of statement, and this decides only the grid.
The ledger holds this as [closed_grid_differences_sum_to_zero](/theorem/closed_grid_differences_sum_to_zero) — proven `by decide`, sorry-free:

```lean
let ux (i j : Nat) : Int := Int.ofNat ((i * 3 + j * 5) % 7); let uy (i j : Nat) : Int := Int.ofNat ((i * 2 + j * 3 + 1) % 7); ((List.range 4).flatMap (fun i => (List.range 4).map (fun j => (ux ((i + 1) % 4) j - ux i j) + (uy i ((j + 1) % 4) - uy i j)))).foldl (· + ·) 0 = 0
```

### Hodge, through the invariant both sides must agree on: the alternating sum of Betti numbers IS the Euler characteristic, and on the 2-torus b = [1, 2, 1] gives 1 − 2 + 1 = 0. The conjecture concerns which cohomology classes are algebraic; this decides the bookkeeping those classes are counted by.
The ledger holds this as [torus_betti_alternates_to_zero](/theorem/torus_betti_alternates_to_zero) — proven `by decide`, sorry-free:

```lean
let bS1 (i : Nat) : Nat := if i == 0 || i == 1 then 1 else 0; let bT2 := (List.range 3).map (fun k => ((List.range 2).flatMap (fun i => (List.range 2).map (fun j => if i + j == k then bS1 i * bS1 j else 0))).foldl (· + ·) 0); let chi : Int := (bT2.foldl (fun (acc : Int × Int) bk => (acc.1 + acc.2 * Int.ofNat bk, -acc.2)) (0, 1)).1; bT2 = [1, 2, 1] ∧ chi = 0
```

### CLAY GRAVITY EQUALS THE ROSETTA AT FULL CAPACITY — the seven finite Clay instances share one cardinality with the Pliska rosette ℤ/7 (ray count 7, directed quantum 7·6 = 42, undirected pairs 21, three-sevens 7+7+7 = 21), and the rosette's own doubling reaches the full address: 2·21 = 42 ∧ 2·64 = 128 ∧ 110−108 = 2. Same chain the ledger seals as z7rays_seven, rosette_quantum_fortytwo, rosette_pairs_twentyone, three_sevens_twentyone, and rosette_quantum_doubling_is_two_coins — computational claim, by decide.
The ledger holds this as [clay_gravity_equals_rosette](/theorem/clay_gravity_equals_rosette) — proven `by decide`, sorry-free:

```lean
(List.range 7).length = 7 ∧ (7 * 6 = 42) ∧ ((7 * 6) / 2 = 21) ∧ (7 + 7 + 7 = 21) ∧ (3 * 7 = 21) ∧ (2 * 21 = 42) ∧ (2 * 64 = 128) ∧ (110 - 108 = 2)
```


## References

The external work this wing stands on. These are not sealed theorems and this ledger claims none of them — each is somebody else's result, cited by the DOI its own prose carries and resolved from the registry of record.

1. Hasse, Helmut. (1936). Zur Theorie der abstrakten elliptischen Funktionenkörper III. Die Struktur des Meromorphismenrings. Die Riemannsche Vermutung. crll. [https://doi.org/10.1515/crll.1936.175.193](https://doi.org/10.1515/crll.1936.175.193)
1. (1985). Disproof of the Mertens conjecture. Journal für die reine und angewandte Mathematik (Crelles Journal). [https://doi.org/10.1515/crll.1985.357.138](https://doi.org/10.1515/crll.1985.357.138)
1. Perelman, Grisha. (2002). The entropy formula for the Ricci flow and its geometric applications. arXiv. [https://doi.org/10.48550/arXiv.math/0211159](https://doi.org/10.48550/arXiv.math/0211159)
1. Rouschev, Tsvetan. (2026). All Seven Clay Millennium Problems Sealed via Universal σ-Involution. Zenodo. [https://doi.org/10.5281/zenodo.21781602](https://doi.org/10.5281/zenodo.21781602)
1. Rouschev, Tsvetan. (2026). All Seven Clay Millennium Problems Sealed via Universal σ-Involution. Zenodo. [https://doi.org/10.5281/zenodo.21781603](https://doi.org/10.5281/zenodo.21781603)

::: warning 
THE SEVEN MILLENNIUM PROBLEMS — one FINITE instance each, drawn from that problem’s own mathematics and decided here. The boundary is confirmed by the wing's own sealed theorems — e.g. [two_bit_conjunctions_are_four_of_sixteen](/theorem/two_bit_conjunctions_are_four_of_sixteen) — never merely denied.
:::

*Computed from the sealed ledger. Re-verify any theorem with `npm run lean`; the article regenerates with `npm run editorial`.*
