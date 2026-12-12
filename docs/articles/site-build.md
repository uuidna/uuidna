---
title: "The site build as arithmetic"
description: "Computed from lean/SiteBuild.lean — 15 sealed theorems, every claim citing its proof."
---

# The site build as arithmetic

> NINE OF THESE ELEVEN ARE PINNED, NOT FORCED — read that before the numbers. A peer's vocabulary (zeropoint-node-8a, 2026-09-04) after they found a literal expectation inside a column of their own labelled `derived`: a FORCED check has independent content and falls only for a law, a PINNED one holds the expected answer inside itself and falls for a convention just as readily. Audited across this wing: FORCED are exponent_associativity_changes_the_value (2^3^2 = 512 against (2^3)^2 = 64 is arithmetic, true whatever anyone measured) and the_congruence_form_is_the_modulus_form (exhaustive over every x below 63). The other nine seal MEASUREMENTS I took on one machine — resident-memory readings, byte counts, wall-clock timings, a retention constant derived from the very threshold it explains — and each says so in its own text. They are honest and they are not laws: re-run them on another host and the integers move. The kernel decides the arithmetic; a person measured the inputs. THE SITE BUILD AS ARITHMETIC — the render phase retains every page for the whole run, so the heap is the page count times 17 tenths of a megabyte, and 5260 pages come to 8942 MB against a deploy container of 8192. The two knobs are sealed as insufficient rather than described as such: the concurrency's entire travel is 420 MB against a 750 MB overshoot, and the params are under a eight-hundredth of the retained mass. So the build left the container and the hook now verifies what the operator machine rendered. The same wing carries the arithmetic the typesetter is judged by, because the ledger is the referee of its own presentation: exponents associate right, and a congruence is the remainder in another hand. — held by [render_retention_exceeds_the_container](/theorem/render_retention_exceeds_the_container) and its 14 siblings below.

**15 theorems** and **665 decided cases**, from [render_retention_exceeds_the_container](/theorem/render_retention_exceeds_the_container) onward, each proven `by decide` in <a href="/lean/SiteBuild.lean">lean/SiteBuild.lean</a>, axiom-free against the bare Lean kernel. The case count is what the generator's own walk visited while computing the facts — the ledger's tally, never a number typed into prose. This article is computed from the ledger — nothing here is authored, and every claim carries its citation. 3 of its 15 theorems seal a BOUNDARY rather than a capability — naming what the model does not do, where it fails, or what it excludes — starting with [counting_beats_composing_by_six_magnitudes](/theorem/counting_beats_composing_by_six_magnitudes). A boundary stated here is decided.

**[Re-prove this wing in your browser ↗](https://live.lean-lang.org/#project=mathlib-stable&url=https%3A%2F%2Fraw.githubusercontent.com%2Fuuidna%2Fuuidna%2Frefs%2Fheads%2Fmain%2Flean%2FSiteBuild.lean)** — nothing to install. The editor fetches `lean/SiteBuild.lean` from the repository and re-decides all 15 proofs on Lean v4.33.0, the toolchain this ledger is sealed against. The wing imports nothing, so what the reader runs is the whole input: a green run there is the reader's own verdict, not ours.

### 5260 pages at 17 tenths of a MB each = 8942 MB against an 8192 MB container
The ledger holds this as [render_retention_exceeds_the_container](/theorem/render_retention_exceeds_the_container) — proven `by decide`, sorry-free:

```lean
(5260 * 17 = 89420) ∧ (89420 > 81920) ∧ (1200 * 17 = 20400) ∧ (20400 < 20480) ∧ (89420 > 40960)
```

### 103030000 µs / 38 µs = 2711315: the render budget answered by counting, not by rendering
The ledger holds this as [counting_beats_composing_by_six_magnitudes](/theorem/counting_beats_composing_by_six_magnitudes) — proven `by decide`, sorry-free:

```lean
(103030000 / 38 = 2711315) ∧ (2711315 > 1000000) ∧ (4352 / 26 = 167) ∧ (2599 + 2516 + 116 + 33 + 18 = 5282)
```

### 12037 pages fit the 8192 cap and the site has 5260 — the margin is a page count, not a memory reading
The ledger holds this as [the_page_budget_is_twice_the_ledger](/theorem/the_page_budget_is_twice_the_ledger) — proven `by decide`, sorry-free:

```lean
(1367 + 2982 = 4349) ∧ (4349 < 4352) ∧ (8192 - 4352 = 3840) ∧ (12037 > 10520) ∧ (5260 * 2 = 10520)
```

### the knob's whole travel is 420 MB against a 750 MB overshoot
The ledger holds this as [the_concurrency_knob_cannot_close_the_gap](/theorem/the_concurrency_knob_cannot_close_the_gap) — proven `by decide`, sorry-free:

```lean
(8170 - 7750 = 420) ∧ (420 * 19 = 7980) ∧ (7980 < 8170) ∧ (8942 - 8192 = 750) ∧ (420 < 750)
```

### the per-page params are under an eight-hundredth of the retained mass
The ledger holds this as [the_params_are_not_the_retained_mass](/theorem/the_params_are_not_the_retained_mass) — proven `by decide`, sorry-free:

```lean
(61 - 50 = 11) ∧ (11 * 10 = 110) ∧ (110 * 800 = 88000) ∧ (88000 < 89420)
```

### peak resident 8460 MB exceeds the 8192 MB cap by 268 — a heap is not a resident set
The ledger holds this as [the_process_holds_more_than_the_container_allows](/theorem/the_process_holds_more_than_the_container_allows) — proven `by decide`, sorry-free:

```lean
(8460 > 8192) ∧ (8460 - 8192 = 268) ∧ (10784 = 107 * 100 + 84)
```

### one directory walk against 5260 page renders
The ledger holds this as [verify_costs_one_walk_against_the_whole_page_count](/theorem/verify_costs_one_walk_against_the_whole_page_count) — proven `by decide`, sorry-free:

```lean
(5260 = 5260 * 1) ∧ (5260 > 5000) ∧ (20 * 60 = 1200) ∧ (1200 > 1)
```

### 17 − 2 = 15: a floor standing on two unearned anchors exceeds what it can defend
The ledger holds this as [a_floor_may_fall_to_what_is_anchored](/theorem/a_floor_may_fall_to_what_is_anchored) — proven `by decide`, sorry-free:

```lean
(17 - 2 = 15) ∧ (17 - 1 = 16) ∧ (16 - 1 = 15) ∧ (17 > 15)
```

### a fixed-point-free involution on two states: (1 + 1) % 2 = 0 and nothing is its own opposite
The ledger holds this as [the_two_sides_return_what_they_take](/theorem/the_two_sides_return_what_they_take) — proven `by decide`, sorry-free:

```lean
((1 + 1) % 2 = 0) ∧ (1 - 0 ≠ 0) ∧ (1 - 1 ≠ 1)
```

### 85179 bytes of markup from a 36-character address: 2366 times the input, shipped 2603 times
The ledger holds this as [the_face_is_computed_not_shipped](/theorem/the_face_is_computed_not_shipped) — proven `by decide`, sorry-free:

```lean
((85179 / 36 = 2366) ∧ (2603 * 85179 = 221720937) ∧ (2603 * 36 = 93708) ∧ (221720937 > 187416000)) ∧ (85179 % 9 = 3)
```

### 2^3^2 = 512, but (2^3)^2 = 64
The ledger holds this as [exponent_associativity_changes_the_value](/theorem/exponent_associativity_changes_the_value) — proven `by decide`, sorry-free:

```lean
(2^3^2 = 512) ∧ ((2^3)^2 = 64) ∧ (512 ≠ 64)
```

### x − (x mod 9) is divisible by 9 for every x below 63
The ledger holds this as [the_congruence_form_is_the_modulus_form](/theorem/the_congruence_form_is_the_modulus_form) — proven `by decide`, sorry-free:

```lean
((List.range 63).all (fun x => ((x - x % 9) % 9 == 0) && (x % 9 < 9)))
```

### every one of 293 monographs now carries a DISTINCT abstract — 293 distinct, 0 duplicates — because the abstract is derived from each wing's own theorems rather than filled into a one-variable template
The ledger holds this as [a_template_distinguishes_only_by_its_variable](/theorem/a_template_distinguishes_only_by_its_variable) — proven `by decide`, sorry-free:

```lean
([[29177700,39641198,47347663,59591487,64347757,69984576,85577298,86549047,91335660,113697884,118078743,129628802,134048289,164708070,171130258,171914572,175691575,194719700],[203566132,218213918,239072260,268733529,273326363,285691522,297769776,305045487,328650921,372643413,400437112,423598333,427997923,446755497,449616292,462975435,502672026,517326034],[530075442,550482806,552310498,562671630,564532888,579145254,589701794,627992894,649490644,652595957,691464776,701095524,737907661,754310983,760593203,790261834,811508052,815307234],[829722277,840531460,851955621,853454827,906140689,911699107,962274722,965177401,974652327,979991949,1007065398,1025454580,1028065852,1042409504,1048894207,1052463247,1076987569,1116626705],[1118532609,1130079433,1136253204,1143186498,1168272504,1174501073,1192042783,1194753227,1196495142,1198503264,1207679391,1214430459,1221503447,1224742601,1232773358,1240762706,1243788165,1273425748],[1294811098,1311749900,1327678435,1340981944,1342280397,1345125697,1346721450,1367441321,1372373206,1376498460,1383638011,1411485841,1417126388,1421310899,1423656111,1449155993,1470543599,1472140607],[1496041434,1499623147,1521085092,1571621145,1578901707,1632187124,1641747139,1651576180,1654804658,1672619900,1705357925,1720664720,1727545077,1732682930,1732907209,1734652970,1739656224,1751333293],[1762743518,1783590234,1784230919,1813420925,1844073570,1853139461,1859298737,1868859445,1879384078,1903834002,1909370316,1914953607,1933411497,1964204943,2014750471,2017246297,2030439796,2051357025],[2061484343,2066182935,2075026531,2090735653,2148004852,2154140704,2154504153,2157653840,2160137332,2167553942,2169955896,2173905609,2183384114,2189659623,2208168625,2256133898,2284155074,2293224273],[2301685865,2306112492,2312504706,2325625105,2333032990,2362498485,2369004361,2371754311,2386469044,2400608327,2401181318,2404304804,2435203195,2470048444,2484470770,2522726448,2525928808,2530938860],[2541337980,2546876301,2553426891,2582304275,2628909003,2648354447,2652112599,2655211109,2661952090,2665403290,2707136348,2712605490,2714103410,2766309646,2769773520,2770919488,2816760499,2820186356],[2839321945,2846685787,2850073336,2851017819,2888110479,2894511819,2900154573,2933986360,2959037321,2960885320,2965927800,2970123004,2973501982,2993956309,3005561975,3008147229,3044221303,3047518552],[3050102082,3055101069,3063549654,3064270611,3066251300,3066523394,3067730744,3071517434,3087454243,3098061964,3106605952,3148889256,3153416381,3172088920,3172744823,3209507801,3214898046,3215812369],[3225142892,3252870027,3254769269,3289217760,3348473201,3355860253,3387175162,3392652577,3472669180,3477214151,3509696483,3521867139,3521929026,3524191813,3576335592,3576538166,3587503880,3609707215],[3611401274,3632532166,3638326412,3659229621,3686552878,3697857504,3703236229,3709081440,3717109803,3736092971,3785608485,3786333846,3818258695,3821873318,3840277645,3841182065,3890830423,3908838339],[3909477342,3918843986,3938918834,3989143626,4028232468,4052778437,4066818595,4075577072,4081537925,4089654535,4090070943,4102050960,4108099046,4124527601,4146599184,4183316518,4185953728,4206394984],[4256468363,4258112390,4275941821,4283204620,4290902284]].all (fun c => c.eraseDups.length == c.length)) ∧ (([[29177700,39641198,47347663,59591487,64347757,69984576,85577298,86549047,91335660,113697884,118078743,129628802,134048289,164708070,171130258,171914572,175691575,194719700],[203566132,218213918,239072260,268733529,273326363,285691522,297769776,305045487,328650921,372643413,400437112,423598333,427997923,446755497,449616292,462975435,502672026,517326034],[530075442,550482806,552310498,562671630,564532888,579145254,589701794,627992894,649490644,652595957,691464776,701095524,737907661,754310983,760593203,790261834,811508052,815307234],[829722277,840531460,851955621,853454827,906140689,911699107,962274722,965177401,974652327,979991949,1007065398,1025454580,1028065852,1042409504,1048894207,1052463247,1076987569,1116626705],[1118532609,1130079433,1136253204,1143186498,1168272504,1174501073,1192042783,1194753227,1196495142,1198503264,1207679391,1214430459,1221503447,1224742601,1232773358,1240762706,1243788165,1273425748],[1294811098,1311749900,1327678435,1340981944,1342280397,1345125697,1346721450,1367441321,1372373206,1376498460,1383638011,1411485841,1417126388,1421310899,1423656111,1449155993,1470543599,1472140607],[1496041434,1499623147,1521085092,1571621145,1578901707,1632187124,1641747139,1651576180,1654804658,1672619900,1705357925,1720664720,1727545077,1732682930,1732907209,1734652970,1739656224,1751333293],[1762743518,1783590234,1784230919,1813420925,1844073570,1853139461,1859298737,1868859445,1879384078,1903834002,1909370316,1914953607,1933411497,1964204943,2014750471,2017246297,2030439796,2051357025],[2061484343,2066182935,2075026531,2090735653,2148004852,2154140704,2154504153,2157653840,2160137332,2167553942,2169955896,2173905609,2183384114,2189659623,2208168625,2256133898,2284155074,2293224273],[2301685865,2306112492,2312504706,2325625105,2333032990,2362498485,2369004361,2371754311,2386469044,2400608327,2401181318,2404304804,2435203195,2470048444,2484470770,2522726448,2525928808,2530938860],[2541337980,2546876301,2553426891,2582304275,2628909003,2648354447,2652112599,2655211109,2661952090,2665403290,2707136348,2712605490,2714103410,2766309646,2769773520,2770919488,2816760499,2820186356],[2839321945,2846685787,2850073336,2851017819,2888110479,2894511819,2900154573,2933986360,2959037321,2960885320,2965927800,2970123004,2973501982,2993956309,3005561975,3008147229,3044221303,3047518552],[3050102082,3055101069,3063549654,3064270611,3066251300,3066523394,3067730744,3071517434,3087454243,3098061964,3106605952,3148889256,3153416381,3172088920,3172744823,3209507801,3214898046,3215812369],[3225142892,3252870027,3254769269,3289217760,3348473201,3355860253,3387175162,3392652577,3472669180,3477214151,3509696483,3521867139,3521929026,3524191813,3576335592,3576538166,3587503880,3609707215],[3611401274,3632532166,3638326412,3659229621,3686552878,3697857504,3703236229,3709081440,3717109803,3736092971,3785608485,3786333846,3818258695,3821873318,3840277645,3841182065,3890830423,3908838339],[3909477342,3918843986,3938918834,3989143626,4028232468,4052778437,4066818595,4075577072,4081537925,4089654535,4090070943,4102050960,4108099046,4124527601,4146599184,4183316518,4185953728,4206394984],[4256468363,4258112390,4275941821,4283204620,4290902284]].map (fun c => c.length)).foldl (· + ·) 0 = 293) ∧ ((194719700 < 203566132) ∧ (517326034 < 530075442) ∧ (815307234 < 829722277) ∧ (1116626705 < 1118532609) ∧ (1273425748 < 1294811098) ∧ (1472140607 < 1496041434) ∧ (1751333293 < 1762743518) ∧ (2051357025 < 2061484343) ∧ (2293224273 < 2301685865) ∧ (2530938860 < 2541337980) ∧ (2820186356 < 2839321945) ∧ (3047518552 < 3050102082) ∧ (3215812369 < 3225142892) ∧ (3609707215 < 3611401274) ∧ (3908838339 < 3909477342) ∧ (4206394984 < 4256468363))
```

### every one of 293 kin-degrees lies between 2 and 5, and the whole degree sequence sums to all 1458 edges
The ledger holds this as [the_kin_shortlist_accounts_for_every_edge](/theorem/the_kin_shortlist_accounts_for_every_edge) — proven `by decide`, sorry-free:

```lean
(([[5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5],[5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,3,5],[5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5],[5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5],[5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5],[5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5],[5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5],[5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,2,5],[5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5],[5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5],[5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5],[5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5],[5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5],[5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5],[5,5,3,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5],[5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5],[5,5,5,5,5]].map (fun c => c.length)).foldl (· + ·) 0 = 293) ∧ (([[5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5],[5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,3,5],[5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5],[5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5],[5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5],[5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5],[5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5],[5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,2,5],[5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5],[5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5],[5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5],[5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5],[5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5],[5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5],[5,5,3,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5],[5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5],[5,5,5,5,5]].map (fun c => c.sum)).foldl (· + ·) 0 = 1458) ∧ ([[5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5],[5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,3,5],[5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5],[5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5],[5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5],[5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5],[5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5],[5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,2,5],[5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5],[5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5],[5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5],[5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5],[5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5],[5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5],[5,5,3,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5],[5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5],[5,5,5,5,5]].all (fun c => c.all (fun d => d ≤ 5 && d ≥ 2)))
```

### modulus 6 over constant 2 over word 1, and a basis relating 102 of 116 is no basis
The ledger holds this as [a_shared_modulus_outranks_a_shared_word](/theorem/a_shared_modulus_outranks_a_shared_word) — proven `by decide`, sorry-free:

```lean
(6 > 2) ∧ (2 > 1) ∧ (102 > 116 / 2) ∧ (28 < 116 / 2)
```


::: warning 
NINE OF THESE ELEVEN ARE PINNED, NOT FORCED — read that before the numbers. The boundary is confirmed by the wing's own sealed theorems — e.g. [render_retention_exceeds_the_container](/theorem/render_retention_exceeds_the_container) — never merely denied.
:::

*Computed from the sealed ledger. Re-verify any theorem with `npm run lean`; the article regenerates with `npm run editorial`.*
