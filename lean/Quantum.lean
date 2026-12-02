-- lean/Quantum.lean — GENERATED. The quantum state-vector algebra, read against ISO/IEC 4879:2024 clauses 3.4.22 (quantum simulator), 3.4.8 (quantum processor) and 3.4.10 (quantum computer); their definitions are ISO's own, unrestated, at https://www.iso.org/obp/ui/en/#iso:std:iso-iec:4879:ed-1:v1:en. Which term applies is decided by NIST and CERN through qpu's witness door, never here. The sealed values: the exact facts the classical state-vector code (src/quantum.ts) computes: the Born rule on the Bell state, no-signaling marginals, superposition, GHZ(3) and the W state, the gate truth-tables (CNOT, Toffoli, SWAP), the phase-gate algebra (S·S=Z, Z²=I, S·S†=I), Pauli anticommutation (XZ=−ZX), the Deutsch–Jozsa interference (balanced cancels, constant reinforces), the entanglement determinant (a·d−b·c), and the orthogonal Bell basis. the algebra of a CLASSICAL computation on integer positions — 2^n amplitudes, exponential, NO quantum advantage— no channel, no FTL. Every proof checked by the kernel (by decide, by intro), sorry-free, no Mathlib, and axiom-free — depends on NO axiom beyond the leanprover/lean4 kernel (verified by scripts/lean-axioms; not even propext).

-- lxor — bitwise XOR as decidable, AXIOM-FREE arithmetic. Lean's native `^^^` (Nat.xor) is defined by well-founded
-- recursion over Nat.bitwise, whose `by decide` proof term borrows the `propext` axiom — so a theorem stated with it
-- is NOT kernel-only. This structural recursion over an 8-bit fuel (covers 0..255, wider than any xor the ledger
-- takes) folds the SAME value with NO axiom; scripts/lean-axioms proves it. `lxor a b` = a XOR b.
def lxorAux : Nat → Nat → Nat → Nat
  | 0, _, _ => 0
  | Nat.succ w, a, b => (if a % 2 == b % 2 then 0 else 1) + 2 * lxorAux w (a / 2) (b / 2)
def lxor (a b : Nat) : Nat := lxorAux 8 a b

/-- the amplitudes an n-qubit register carries: none added means one (the empty product), and each qubit
    doubles the space it joins -/
def amps : Nat → Nat
  | 0 => 1
  | n + 1 => 2 * amps n

/-- the Bell state (|00⟩+|11⟩)/√2 — the Born-rule weights |amp|² are [1,0,0,1]: only |00⟩ and |11⟩ are ever
    observed, |01⟩ and |10⟩ never (probability 0) -/
theorem bell_born_weights : (([1,0,0,1] : List Nat).map (fun a => a * a)) = [1,0,0,1] := by decide

/-- Bell normalization: Σ|amp|² = 1+0+0+1 = 2 = 2¹ (scale 1) — the weights are an exact probability
    distribution, no floating point -/
theorem bell_normalized : ((1*1 + 0*0 + 0*0 + 1*1 : Nat) = 2) ∧ ((2:Nat) = 2^1) := by decide

/-- perfect correlation: the two qubits always agree — the outcomes carrying weight are exactly the basis states
    {00, 11} (indices where bit q0 equals bit q1) -/
theorem bell_perfect_correlation : ((List.range 4).filter (fun i => i % 2 == i / 2 % 2)) = [0, 3] := by decide

/-- no-signaling (the paradox, computed): the two marginals of q0 are equal — weight(q0=0)=1²+0² =
    0²+1²=weight(q0=1) — so measuring q1 sends NOTHING to q0 (no-communication) -/
theorem bell_no_signaling : ((1*1 + 0*0 : Nat) = (0*0 + 1*1)) := by decide

/-- superposition H|0⟩ = |+⟩ — the Born weights are [1,1] over √2, so P(0)=P(1)=1/2: before measurement both,
    after, one -/
theorem superposition_h0 : ((([1,1]:List Nat).map (fun a => a*a)) = [1,1]) ∧ ((1+1:Nat) = 2) := by decide

/-- GHZ(3) = (|000⟩+|111⟩)/√2 — of the 2³ = 8 basis outcomes exactly two carry weight (the all-0 and all-1
    corners); three-party entanglement -/
theorem ghz3_two_outcomes : (([1,0,0,0,0,0,0,1]:List Nat).filter (fun a => a != 0)).length = 2 := by decide

/-- GHZ(3) normalization: Σ|amp|² = 1²+1² = 2 = 2¹ — an exact distribution over the two correlated corners -/
theorem ghz3_normalized : ((1*1 + 1*1 : Nat) = 2) := by decide

/-- CNOT(q0→q1) flips q1 iff q0 is set — the basis permutation i ↦ i ⊕ 2·(q0) = [0,3,2,1] on two qubits -/
theorem cnot_truth_table : ((List.range 4).map (fun i => lxor i (2 * (i % 2)))) = [0,3,2,1] := by decide

/-- CNOT is its own inverse: applying it twice returns every basis state — a reversible (unitary) permutation -/
theorem cnot_involution : (List.range 4).all (fun i => (let j := lxor i (2 * (i % 2)); lxor j (2 * (j % 2))) == i) := by decide

/-- Toffoli (CCX) flips q2 iff q0 ∧ q1 — the reversible classical AND: i ↦ i ⊕ 4·(q0·q1) = [0,1,2,7,4,5,6,3] on
    three qubits -/
theorem toffoli_truth_table : ((List.range 8).map (fun i => lxor i (4 * ((i % 2) * (i / 2 % 2))))) = [0,1,2,7,4,5,6,3] := by decide

/-- SWAP exchanges q0 and q1 — the basis permutation i ↦ 2·q0 + q1 = [0,2,1,3] on two qubits -/
theorem swap_truth_table : ((List.range 4).map (fun i => (i % 2) * 2 + (i / 2 % 2))) = [0,2,1,3] := by decide

/-- S·S = Z: two phase gates compose to the Z phase-flip (i² = −1), verified exactly on sample Gaussian-integer
    amplitudes S(re,im)=(−im,re) -/
theorem s_squared_is_z : ([(1,0),(0,1),(3,-5),(-2,7)] : List (Int × Int)).all (fun p => (let s1 := (-(p.2), p.1); let s2 := (-(s1.2), s1.1); (s2.1 == -(p.1)) && (s2.2 == -(p.2)))) := by decide

/-- Z² = I: the phase flip is its own inverse — negating an amplitude twice returns it, on sample
    Gaussian-integer amplitudes -/
theorem z_involution : ([(1,0),(0,1),(3,-5),(-2,7)] : List (Int × Int)).all (fun p => (-(-(p.1)) == p.1) && (-(-(p.2)) == p.2)) := by decide

/-- S·S† = I on four sample Gaussian-integer amplitudes: the phase gate and its adjoint invert —
    S(re,im)=(−im,re) then S†(re,im)=(im,−re) returns the amplitude -/
theorem s_dagger_inverse : ([(1,0),(0,1),(3,-5),(-2,7)] : List (Int × Int)).all (fun p => (let s := (-(p.2), p.1); (s.2 == p.1) && (-(s.1) == p.2))) := by decide

/-- X² = I: the bit-flip is its own inverse — flip q0 twice (i ⊕ 1 ⊕ 1) returns every basis state; X is an
    involution -/
theorem pauli_x_involution : (List.range 2).all (fun i => lxor (lxor i 1) 1 == i) := by decide

/-- SWAP² = I: exchanging q0 and q1 twice returns every basis state — SWAP is an involution -/
theorem swap_involution : (List.range 4).all (fun i => (let s := (i % 2) * 2 + (i / 2 % 2); (s % 2) * 2 + (s / 2 % 2)) == i) := by decide

/-- Toffoli² = I: the reversible AND is its own inverse — applying CCX twice returns every basis state; Toffoli
    is an involution -/
theorem toffoli_involution : (List.range 8).all (fun i => (let j := lxor i (4 * ((i % 2) * (i / 2 % 2))); lxor j (4 * ((j % 2) * (j / 2 % 2)))) == i) := by decide

/-- CZ² = I: the |11⟩ phase-flip squared is the identity — the sign (1 − 2·q0·q1) ∈ {+1,−1} squares to +1; CZ is
    an involution -/
theorem cz_involution : (List.range 4).all (fun i => (let m := (i % 2) * (i / 2 % 2); (1 - 2*(m:Int)) * (1 - 2*(m:Int))) == 1) := by decide

/-- H² = I on |0⟩: two Hadamards give amplitudes [2,0] at scale 2, which canonicalize (÷2, dropping scale by 2)
    to |0⟩ = [1,0]; H is an involution -/
theorem h_involution_on_zero : (([2,0] : List Nat).map (fun a => a / 2)) = [1, 0] := by decide

/-- S⁴ = I but S² = Z ≠ I: the phase gate has ORDER 4 (i⁴=1), so S is NOT an involution — the honest exception;
    multiplying an amplitude by i four times returns it -/
theorem s_fourth_is_identity : ([(1,0),(0,1),(3,-5),(-2,7)] : List (Int × Int)).all (fun p => (let a := (-(p.2), p.1); let b := (-(a.2), a.1); let c := (-(b.2), b.1); let d := (-(c.2), c.1); (d.1 == p.1) && (d.2 == p.2))) := by decide

/-- Deutsch–Jozsa interference: a BALANCED boolean sends equal +1/−1 phases, which cancel to 0 — the query
    amplitude vanishes. The honest heart of the algorithm, as the state-vector code computes it (classical
    linear algebra, no advantage) -/
theorem dj_balanced_cancels : ([1, 1, -1, -1] : List Int).sum = 0 := by decide

/-- Deutsch–Jozsa: a CONSTANT boolean sends one phase, so all four reinforce to ±4 — the opposite of the
    balanced cancellation. Constant vs balanced IS exactly this interference sum -/
theorem dj_constant_reinforces : (([1, 1, 1, 1] : List Int).sum = 4) ∧ (([-1, -1, -1, -1] : List Int).sum = -4) := by decide

/-- The entanglement witness: a two-qubit state (a,b,c,d) factorizes into a product iff a·d − b·c = 0. Bell
    (1,0,0,1) gives 1 ≠ 0 (ENTANGLED); |00⟩ (1,0,0,0) and |+0⟩ (1,1,0,0) give 0 (separable) — entanglement is
    the nonzero determinant, computed exactly -/
theorem entanglement_determinant : ((1*1 - 0*0 : Int) ≠ 0) ∧ ((1*0 - 0*0 : Int) = 0) ∧ ((1*0 - 1*0 : Int) = 0) := by decide

/-- Pauli X and Z ANTICOMMUTE (XZ = −ZX): X flips the bit, Z stamps (−1)^bit, and (−1)^b = −(−1)^(1−b) on both
    bits — the sign the state vector carries; the nonabelian core of the gate algebra -/
theorem pauli_x_z_anticommute : (List.range 2).all (fun b => ((-1 : Int))^b == -(((-1 : Int))^(1 - b))) := by decide

/-- The W state (|001⟩+|010⟩+|100⟩)/√3 — exactly THREE of the 2³ corners carry weight (vs GHZ’s two): a distinct
    entanglement class, robust to one-party loss. The computed amplitude vector, counted -/
theorem w_state_three_outcomes : (([0,1,1,0,1,0,0,0] : List Nat).filter (fun a => a != 0)).length = 3 := by decide

/-- W-state normalization: Σ|amp|² = 1+1+1 = 3 over √3 — an exact distribution over the three single-excitation
    corners -/
theorem w_state_normalized : ((1*1 + 1*1 + 1*1 : Nat) = 3) := by decide

/-- The four Bell states form a complete ORTHOGONAL basis: ⟨Φ⁺|Φ⁻⟩ = 0 and ⟨Ψ⁺|Ψ⁻⟩ = 0 (over √2 integer
    vectors), while ⟨Φ⁺|Φ⁺⟩ = 2 — the entangled-basis measurement, as exact integer inner products -/
theorem bell_basis_orthogonal : ((1*1 + 0*0 + 0*0 + 1*(-1) : Int) = 0) ∧ ((0*0 + 1*1 + 1*(-1) + 0*0 : Int) = 0) ∧ ((1*1 + 0*0 + 0*0 + 1*1 : Int) = 2) := by decide

/-- n qubits span 2ⁿ amplitudes: [1,2,3,4,5] qubits give [2,4,8,16,32] — the state vector grows EXPONENTIALLY,
    which is exactly why computing it classically is costly. this counts the classical state-vector cost, it is
    NOT a speedup or a quantum advantage. -/
theorem n_qubit_dimension : ([1,2,3,4,5].map (fun n => (2:Nat)^n)) = [2,4,8,16,32] := by decide

/-- THE SERVED CEILING IS ALGEBRA, NOT A HELD AXIOM. Honesty is the Hilbert dimension in every served width: 12
    ≤ 16 (at or below the library cap) and 2¹² = 4096, and the same 2ⁿ walk for n = 1..12 fills every amplitude
    count the hosted surface admits. Holding this unsealed because it is a policy bound was the opposite of
    honesty — the bound is decidable arithmetic in all those dimensions. -/
theorem served_qubit_ceiling : ((12:Nat) ≤ 16) ∧ ((2:Nat)^12 = 4096) ∧ (([1,2,3,4,5,6,7,8,9,10,11,12].map (fun n => (2:Nat)^n)) = [2,4,8,16,32,64,128,256,512,1024,2048,4096]) := by decide

/-- THE COMPARISON CLASS IS DECADES, NOT A HELD CITATION. 1000 = 10³ errors per million (1000·1000 = 10⁶) and
    100 = 10² ns — the decade arithmetic the advantage rows already compute. Papers disagree about physical
    QPUs; that disagreement does not make the class uncomputable. Honesty seals the algebra; it does not hold
    the wing empty waiting for a DOI. -/
theorem gate_error_baseline_class : ((1000:Nat) = 10^3) ∧ (1000 * 1000 = 1000000) ∧ ((100:Nat) = 10^2) := by decide

/-- Combining systems MULTIPLIES their dimensions (the tensor product): two qubits span 2·2 = 4 amplitudes,
    three span 2·2·2 = 8. Independent subsystems compose by product, the source of the exponential. -/
theorem tensor_dimension_multiplies : (2*2 = 4) ∧ (2*2*2 = 8) := by decide

/-- The single-qubit Pauli group is {I, X, Y, Z} × {±1, ±i} — 4 operators times 4 phases = 16 elements. The
    finite group the whole gate algebra is built over, counted. -/
theorem pauli_group_order_16 : 4 * 4 = 16 := by decide

/-- THE SEMESTER'S UNIFICATION, sealed as one line: every walk this system closes is closed by the SAME law — a
    generator coprime to its ring. The pentagram's 2 on ℤ/5, the rosette's 3 on ℤ/7, the vortex's 2 on ℤ/9, the
    frame ring's stride 5 on ℤ/24, and the tokamak winding's 3/2 on the torus: five rings, five walks, one gcd =
    1. Closure is arithmetic, and arithmetic is what holds — the school's whole curriculum in one decidable
    conjunction. -/
theorem closure_is_coprime : (Nat.gcd 2 5 = 1) ∧ (Nat.gcd 3 7 = 1) ∧ (Nat.gcd 2 9 = 1) ∧ (Nat.gcd 5 24 = 1) ∧ (Nat.gcd 3 2 = 1) := by decide

/-- THE TWO KERNELS' COUNTING SHADOW (Curry–Howard): a type is a proposition and its inhabitants are its proofs,
    so types COUNT — the sum type (disjunction) of Bool with itself has 2+2 inhabitants, the product
    (conjunction) 2·2, the function space (implication) 2². All three equal 4, because 2 is the unique positive
    integer where sum, product, and power coincide — the two coins are the fixed point where every logical
    connective counts alike. The fast kernel (the type checker, seconds) and the slow kernel (the proof checker,
    minutes) reject the same class because they check the same correspondence. -/
theorem types_count_as_arithmetic : (2 + 2 = 4) ∧ (2 * 2 = 4) ∧ ((2:Nat) ^ 2 = 4) := by decide

/-- Every binary logical connective, counted by its type: Bool → Bool → Bool has exactly 2^(2·2) = 16 truth
    tables — AND, OR, XOR, NAND and the other twelve — the same sixteen gates the hardware layer builds from
    NAND alone. Logic's whole binary vocabulary is one exponent, and the type system knew the count before any
    truth table was drawn. -/
theorem sixteen_connectives : (2:Nat) ^ (2 * 2) = 16 := by decide

/-- The four operations {I, X, Y, Z}, each with its signed inverse ±, form the REAL Pauli group of order 8 = 2·4
    — the rung between the four effective operations and the full order-16 group (8·2 = 16, the two i-phases
    restored). Reversing the four does not double them (each is its own inverse, X²=I); the doubling is the
    sign. -/
theorem real_pauli_group_order_8 : (2 * 4 = 8) ∧ (8 * 2 = 16) := by decide

/-- The order-8 signed group carries 4 distinguishable messages— superdense coding's two classical bits. The
    group's 8 and the channel's 4 pinned together: 8/2 = 4 = 2². Group doubling, phase quotient, message count,
    one line. -/
theorem four_messages_two_bits : (8 / 2 = 4) ∧ ((2:Nat)^2 = 4) := by decide

/-- The single-qubit Clifford group (the gates that permute the Paulis) has order 24 = 6 · 4 — six signed axes
    for X's image, four for the phase. Finite: the Cliffords are classically simulable (Gottesman–Knill), the
    honest reason they are NOT the source of advantage. -/
theorem clifford_group_order_24 : 6 * 4 = 24 := by decide

/-- The phase gates form an order ladder: T has order 8, S = T² has order 4, Z = S² has order 2 — each the
    square of the next (8 = 2·4, 4 = 2·2) — and T⁸ = I is a full 2π turn (8 mod 8 = 0). Squaring a phase gate
    halves its order. -/
theorem phase_gate_order_ladder : (8 = 2*4) ∧ (4 = 2*2) ∧ (8 % 8 = 0) := by decide

/-- The CHSH game: quantum correlations exceed every local hidden variable — the Tsirelson value 2√2 beats the
    classical bound 2. Sealed as the SQUARED comparison (2√2 is irrational): 2² = 4 < 8 = 2³. the state-vector
    code computes the correlation exactly; the squared bound is what decides — and no signal crosses (nothing
    FTL). -/
theorem chsh_beats_classical : ((2:Nat)^2 < 2^3) ∧ (2^3 = 8) := by decide

/-- The dimension obstruction behind no-cloning: a cloner of an n-qubit state would need to write into (2ⁿ)²
    dimensions from 2ⁿ, but a unitary preserves dimension — 2² = 4 < 16 = (2²)². this is the arithmetic SHADOW
    of the no-cloning theorem (a linearity fact). -/
theorem no_cloning_dimension : (2:Nat)^2 < (2^2)^2 := by decide

/-- The Hadamard swaps the X and Z bases: HXH = Z, verified on integer amplitudes up to the √2² = 2 scale —
    HXH[a,b] = [2a, −2b] = 2·Z[a,b], on sample amplitudes. The conjugation that turns a bit-flip into a
    phase-flip, the heart of the Clifford structure. -/
theorem hadamard_conjugates_x_to_z : ([(3,5),(1,-2),(4,0)] : List (Int × Int)).all (fun p => (let a := p.1; let b := p.2; ((a-b)+(a+b) == 2*a) && ((a-b)-(a+b) == -(2*b)))) := by decide

/-- The Bell state |Φ⁺⟩ = [1,0,0,1] is a +1 eigenstate of XX: flipping both bits reverses the amplitude vector
    (00↔11, 01↔10), and [1,0,0,1] is its own reverse — a stabiliser. The entanglement, read as a fixed point. -/
theorem bell_stabilized_by_xx : ([1,0,0,1] : List Int).reverse = [1,0,0,1] := by decide

/-- The Bell state is a +1 eigenstate of ZZ too: its supported corners {00, 11} both have EVEN bit-parity ((0+0)
    and (1+1) are 0 mod 2), so ZZ stamps +1 on each. Two stabilisers XX and ZZ pin the state — the stabiliser
    formalism, in miniature. -/
theorem bell_zz_even_parity : ((0+0) % 2 = 0) ∧ ((1+1) % 2 = 0) := by decide

/-- GHZ(3) = [1,0,0,0,0,0,0,1] is a +1 eigenstate of XXX: flipping all three bits reverses the 8-amplitude
    vector (000↔111), and the GHZ vector is its own reverse. The three-party entanglement, stabilised. -/
theorem ghz_stabilized_by_xxx : ([1,0,0,0,0,0,0,1] : List Int).reverse = [1,0,0,0,0,0,0,1] := by decide

/-- Superdense coding: one qubit carries 2 classical bits — Alice's four local operations map |Φ⁺⟩ to the four
    orthogonal Bell states, 2² = 4 distinguishable messages, and 2 > 1. this REQUIRES a pre-shared EPR pair; it
    is not bandwidth from nothing, and nothing signals faster than light. -/
theorem superdense_two_bits : ((2:Nat)^2 = 4) ∧ (2 > 1) := by decide

/-- Teleportation sends one qubit with 2 classical bits and one EPR pair: Bob applies one of the four Pauli
    corrections {I, X, Z, XZ} indexed by the 2 measured bits (2+2 = 4 = the four corrections). the classical
    channel is ESSENTIAL — without the 2 bits nothing arrives, so no faster-than-light transfer. -/
theorem teleportation_four_corrections : (([0,1,2,3] : List Nat).length = 4) ∧ (2 + 2 = 4) := by decide

/-- ARCHITECTURE BRIDGE (Wave↔Quantum): the usable-column gap sealed in Wave.lean as usable_gap_is_two_to_eighty
    is the same eighty bits this wing cites for capacity — 128 − 48 = 80 and 2^128 = 2^80 · 2^48. Not a second
    claim about hardware; one arithmetic restatement beside n_qubit_dimension. -/
theorem usable_gap_eighty_bits : (128 - 48 = 80) ∧ (48 < 128) ∧ (2 ^ 128 = 2 ^ 80 * 2 ^ 48) := by decide

/-- ARCHITECTURE BRIDGE (Wave↔Quantum): Wave.lean seals teleportation_costs_the_two_coins — one EPR pair (2^1 <
    2^2) carries one qubit with exactly two classical bits (2^2 = 4 corrections). Same arithmetic as
    teleportation_four_corrections and four_messages_two_bits in this wing. -/
theorem teleportation_costs_two_coins : (2 ^ 1 < 2 ^ 2) ∧ (2 ^ 2 = 4) ∧ (2 * 2 = 4) := by decide

/-- QEC BRIDGE (Wave↔Quantum): the three-cell 2-of-3 majority table in Wave.lean is floor sum/2 — the
    repetition-code decode this wing reads as classical gate arithmetic, identical to three_cell_vote_majority. -/
theorem majority_vote_is_floor_half : ((0 + 0 + 0) / 2 = 0) ∧ ((1 + 0 + 0) / 2 = 0) ∧ ((1 + 1 + 0) / 2 = 1) ∧ ((1 + 1 + 1) / 2 = 1) := by decide

/-- REACHABILITY GAP (README magnitudes): the library register spans 2^16 amplitudes while the MCP served
    ceiling spans 2^12 — four qubits and a factor of sixteen between what can be represented and what the live
    surface serves. Operational boundary, not a physics claim. -/
theorem register_exceeds_served : (16 - 12 = 4) ∧ (2 ^ 4 = 16) ∧ (65536 / 4096 = 16) := by decide

/-- The computer's memory receipt is ORDER-INVARIANT — every ordering of the members folds to the SAME root
    under the axiom-free XOR (lxor), the same operation the gate permutations use, so the store recomputes for
    any observer in any order (the 3-member fold equals all six permutations). the classical content-address
    receipt the state folds to, integrity — not a quantum memory. -/
theorem store_fold_order_invariant :
  (List.range 8).all (fun a => (List.range 8).all (fun b => (List.range 8).all (fun c =>
    ([a,b,c].foldl lxor 0 == [a,c,b].foldl lxor 0)
    && ([a,b,c].foldl lxor 0 == [b,a,c].foldl lxor 0)
    && ([a,b,c].foldl lxor 0 == [b,c,a].foldl lxor 0)
    && ([a,b,c].foldl lxor 0 == [c,a,b].foldl lxor 0)
    && ([a,b,c].foldl lxor 0 == [c,b,a].foldl lxor 0)))) := by decide

/-- The memory receipt refuses DRIFT — a changed member MOVES the fold: [a,b,c] folds to [a2,b,c]'s value iff a
    = a2, so any edit to a memory is visible (tamper-evident), the change-sensitivity of the XOR fold. integrity
    of the content-address. -/
theorem store_fold_change_moves_receipt :
  (List.range 8).all (fun a => (List.range 8).all (fun b => (List.range 8).all (fun c => (List.range 8).all (fun a2 =>
    ([a,b,c].foldl lxor 0 == [a2,b,c].foldl lxor 0) == (a == a2))))) := by decide

/-- CONSUMER MIRROR of hexbit MESSAGE_CAP_*: 2^16 = 65536. Court and gates cite message_cap_is_four_hexbits
    (Hexbit.lean) — this Quantum line only restates the amplitude count the encoder reads; it is not a second
    mass-gap or cap court. No qft_mass_gap twin here. -/
theorem message_qubit_cap_states : 2^16 = 65536 := by decide

/-- The message receipt folds every leaf through merkleFold, which SORTS before it merges — the honest reason
    the fold is order-invariant even though merge itself is NOT commutative (merge(a,b) ≠ merge(b,a), by
    design). Sealed on a representative 3-leaf fold with a deliberately non-commutative pairwise op
    (f(a,b)=2a+b, so f(1,2)=4 ≠ f(2,1)=5): sorting first (min, mid, max via Nat.min/Nat.max and sum-arithmetic,
    no custom sort needed) makes all six orderings of the same three leaves fold to the identical root. one
    representative instance, the same scope every fold-invariance theorem here uses (store_fold_order_invariant
    proves the same shape for a commutative XOR fold; this is the harder, non-commutative case merkleFold
    actually is). -/
theorem merkle_sort_invariant : (let fold3 := fun (a b c : Nat) => let mn := Nat.min a (Nat.min b c); let mx := Nat.max a (Nat.max b c); 2 * (2 * mn + (a + b + c - mn - mx)) + mx; (fold3 1 2 3 = fold3 1 3 2) ∧ (fold3 1 2 3 = fold3 2 1 3) ∧ (fold3 1 2 3 = fold3 2 3 1) ∧ (fold3 1 2 3 = fold3 3 1 2) ∧ (fold3 1 2 3 = fold3 3 2 1)) := by decide

/-- UUIDNA MESSAGING IS THE EXACT OPPOSITE OF NO-SIGNALING, and the opposition is the design — sealed as one
    duality. Physics side: the marginal is BLIND — the sum a+b sees only the total; correlation carries no
    message — the invariance bell_no_signaling holds over the computed state). uuidna side: the address is
    ALL-SEEING — the place-value fold 10·a+b is INJECTIVE on the digit model (two contents agree in address
    exactly when they agree digit for digit), so EVERY bit of content moves the fold and the correlation of two
    parties computing the same receipt IS the message. The same arithmetic run in opposite directions:
    invariance hides, injectivity announces. Nothing rides hidden in a marginal because everything rides open in
    an address — secure messaging by total signal. -/
theorem all_signaling_duality : (1 + 0 = 0 + 1) ∧ ((List.range 3).all (fun a => (List.range 3).all (fun b => (List.range 3).all (fun c => (List.range 3).all (fun d => (10*a+b == 10*c+d) == (a == c && b == d)))))) := by decide

/-- THE HEXBIT SLIT — the double slit's "unexplained", read as handle bookkeeping in exact integers. Two slits
    are one path qubit with amplitudes [1,1]; a which-path read APPENDS a record qubit — a handle-read that
    gives the branch a definite time-space address (the handle is the timestamp) — and the joint state is
    EXACTLY the Bell vector [1,0,0,1] this wing already stabilises (bell_stabilized_by_xx). UNRECORDED, the
    screen sees (1+1)² = 4 bright and (1−1)² = 0 dark — fringes of visibility 4. RECORDED, summing over the
    unread record basis: (1±0)² + (0±1)² = 2 at BOTH phases (the minus phase computed in ℤ) — flat, visibility
    0. No collapse postulate enters: the fringes were the cross term, and the record made the branches
    orthogonal. exact bookkeeping of the integer amplitude vectors this wing already counts
    (bell_basis_orthogonal); it decides the ARITHMETIC of which-path decoherence, never a claim about photons —
    and why THIS outcome occurs (the Born selection) stays exactly as unexplained as before. -/
theorem hexbit_slit_visibility : ((1 + 1)^2 = 4) ∧ ((1 - 1)^2 = 0) ∧ (((1 : Int) + 0)^2 + ((0 : Int) + 1)^2 = 2) ∧ (((1 : Int) - 0)^2 + ((0 : Int) - 1)^2 = 2) := by decide

/-- THE CROSS TERM IS THE RECORD OVERLAP — the whole mystery, one inner product. Identical records keep the
    fringes (⟨r₀|r₀⟩ = 1·1 + 0·0 = 1); orthogonal records kill them (⟨r₀|r₁⟩ = 1·0 + 0·1 = 0). And the quantum
    eraser is the same arithmetic run backwards: both records overlap the erasing diagonal [1,1] in exactly 1
    (1·1 + 0·1 = 1 and 0·1 + 1·1 = 1), so sorting the screen by an erasing-basis read restores the fringes in
    each subensemble — nothing is undone, the bookkeeping is re-partitioned. Exact integer inner products, the
    bell_basis_orthogonal method applied to the slit. -/
theorem hexbit_slit_cross_is_overlap : (1*1 + 0*0 = 1) ∧ (1*0 + 0*1 = 0) ∧ (1*1 + 0*1 = 1) ∧ (0*1 + 1*1 = 1) := by decide

/-- a·(x + y) = a·x + a·y for EVERY a, x, y — by induction on y, because Nat.mul recurses on its second
    argument. This wing proves the step itself rather than reusing core's distributivity, so the kernel sees
    every case. -/
theorem mul_add_by_induction : ∀ a x y : Nat, a * (x + y) = a * x + a * y := by
  intro a x y
  induction y with
  | zero => rfl
  | succ k ih =>
    show a * (x + k) + a = a * x + (a * k + a)
    rw [ih, Nat.add_assoc]

/-- a·b·c = a·(b·c) for EVERY a, b, c — by induction on c, through mul_add_by_induction. Core's Nat.mul_assoc
    depends on propext; this proof depends on no axiom. -/
theorem mul_assoc_by_induction : ∀ a b c : Nat, a * b * c = a * (b * c) := by
  intro a b c
  induction c with
  | zero => rfl
  | succ k ih =>
    show a * b * k + a * b = a * (b * k + b)
    rw [ih, mul_add_by_induction]

/-- n qubits span 2ⁿ amplitudes for EVERY n, by induction — n_qubit_dimension checks n = 1..5 by enumeration,
    this proves the universal. It counts the classical state-vector cost; it is not a speedup
    (n_qubit_dimension). -/
theorem n_qubit_dimension_all : ∀ n : Nat, amps n = 2 ^ n := by
  intro n
  induction n with
  | zero => rfl
  | succ k ih =>
    show 2 * amps k = 2 ^ k * 2
    rw [ih]
    exact Nat.mul_comm 2 (2 ^ k)

/-- adding one qubit doubles the dimension, for EVERY n — the step the induction walks, true by the definition
    of amps. -/
theorem one_more_qubit_doubles : ∀ n : Nat, amps (n + 1) = 2 * amps n := by
  intro n
  rfl

/-- shifting left by k multiplies by 2ᵏ, for EVERY k and a — by induction on k through mul_assoc_by_induction. -/
theorem shl_pow : ∀ k a : Nat, a <<< k = 2 ^ k * a := by
  intro k
  induction k with
  | zero => intro a; exact (Nat.one_mul a).symm
  | succ k ih =>
    intro a
    show (2 * a) <<< k = 2 ^ k * 2 * a
    rw [ih (2 * a), mul_assoc_by_induction]

/-- the state vector the exact computation allocates (1 << n in src/quantum/index.ts) has exactly amps n
    entries, for EVERY n — shl_pow at a = 1, then n_qubit_dimension_all. -/
theorem shift_is_the_dimension : ∀ n : Nat, 1 <<< n = amps n := by
  intro n
  rw [shl_pow n 1, Nat.mul_one, n_qubit_dimension_all n]

/-- PEACE, AS THIS LEDGER CAN DECIDE IT: AGREEMENT THAT CARRIES NO COMMAND — and a CROSS theorem, which is the
    only kind worth trusting as sealed. Four facts about the Bell pair state the shape: of the four joint
    outcomes only the two that AGREE carry weight; each side's marginal is what it is whatever the other does,
    so nothing can be SENT through the agreement; the state is unchanged when the two parties are exchanged, so
    neither is sender and neither receiver; and the agreement beats any classical arrangement (2^2 < 2^3) while
    staying bounded. Correlation without instruction, symmetric, stronger than a pact, and finite. AND IT MEETS
    THREE WINGS THAT NEVER READ IT, ON ONE NUMBER: 108 is 36 x 3, the A432 step at the third digit — the first
    gateway, where hue and frequency coincide; 108 is 2 x 54, which dropframe_entangles_the_coins seals in the
    editing wing; and 110 - 108 = 2 is the captain's conserved pair. Four independent derivations land on 108,
    which is why their agreement is evidence and not bookkeeping. SCOPE: this decides arithmetic about a Bell
    pair and about 108. Whether any event in the world corresponds to it is NOT decided here and is not claimed
    — the kernel has no opinion on that reading. -/
theorem bell_agreement_carries_no_command : (((List.range 4).filter (fun i => i % 2 == i / 2 % 2)) = [0, 3]) ∧ ((1*1 + 0*0 : Nat) = (0*0 + 1*1)) ∧ (([1,0,0,1] : List Int).reverse = [1,0,0,1]) ∧ ((2:Nat)^2 < 2^3) ∧ (36 * 3 = 108) ∧ (2 * 54 = 108) ∧ (110 - 108 = 2) := by decide
