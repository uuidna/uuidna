---
title: The OS — the default install
description: Every uuidna.com path given its exact meaning — the packages a default Alpine install carries, ported in full, lowest level first, and sealed. VitePress monitors the TypeScript hexbit port; completeness is man pages testing apps folded into hexbits.
---

# The OS — the default install <Badge type="tip" text="ported in full · every claim sealed" />

> Each uuidna.com path has an **exact meaning**: the specification of one package in Alpine's repository. The set of paths is the set a **default
> Alpine install** carries — `alpine-base` followed dependency by dependency through the published index until
> it closes at **26 packages** ([`default_install_is_dependency_closed`](/theorem/default_install_is_dependency_closed)). uuidna never installs,
> links, boots, or executes any of them: the port is the port of the **integrity** and the **meaning**.

**Architecture of this page:** TypeScript (`src/quantum/os`, `src/hexbit`) computes exact-integer folds to
2^128 addresses and 32 hexbit states per package; VitePress displays those recomputed facts
below. [`handle_capacity_is_quantum_by_architecture`](/theorem/handle_capacity_is_quantum_by_architecture) decides 16^8 = 2^32, 2^32 · 2^96 = 2^128 and 2^7 = 128.

**Home is the special one because `alpine-base` is**: the meta package — "Meta package for minimal alpine base" — the one member
that exists only to name the others. Opening `/` is installing the default set
([`home_is_the_meta_package`](/theorem/home_is_the_meta_package)), and every member is reachable from the front page
([`home_reaches_every_install`](/theorem/home_reaches_every_install)).

The base: Alpine **3.25.1** (`latest-stable`, main/x86_64), minirootfs
`sha256:b1382140c8e6c1b83d2aa7a1e2f1ea96d049110e9e75f79ea64af63ec0fa5a53` — always Alpine **latest**: the mirror regenerates from upstream at the
named `src/os` boundary on every lean run, never hand-frozen.

## Monitor — Alpine hexbit port (TypeScript computes · VitePress shows)

**Port completeness** is **man pages testing the apps**, folded into hexbits
(`manDrivenPortCoverage`) — **Alpine APKINDEX only** (main + community). npm/curl overlay ports
(`repo=overlay`, e.g. oh-my-pi/omp) are a **separate witness** (`overlayManDrivenPortCoverage`) — NOT Alpine
distro membership. Provenance meters still recompute below so every published row is shown to fold to 32 states.

| surface | role | packages | witnessed / ported | coverage | seals |
|---------|------|----------|--------------------|----------|-------|
| **man → app → hexbit** | **completeness** | 4,822 | **4,822** / 4,822 | **100%** | [`a_spec_compiles_to_hexbits`](/theorem/a_spec_compiles_to_hexbits) |
| **MCP · `uuidna_exec` · man→app** | **MCP port** | 4,822 | **4,822** / 4,822 | **100%** · 1 wire door (not 4,822) | [`the_os_is_bootable_quantum`](/theorem/the_os_is_bootable_quantum) |
| community (compile) | provenance | 22,538 | 22,538 | 100% | [`a_spec_compiles_to_hexbits`](/theorem/a_spec_compiles_to_hexbits) |
| main + community (compile) | provenance | 28,640 | 28,640 | 100% | [`hexbit_is_four_qubits`](/theorem/hexbit_is_four_qubits) |
| man pages (compile) | provenance | 4,822 | 4,822 | 100% | [`a_spec_compiles_to_hexbits`](/theorem/a_spec_compiles_to_hexbits) |
| man pages · community | provenance | 3,713 | 3,713 | 100% | — |
| man pages · main | provenance | 1,109 | 1,109 | 100% | — |
| **package self-test** | **catalogue closure** | 28,644 | **28,592** / 28,644 | **99%** | [`a_spec_compiles_to_hexbits`](/theorem/a_spec_compiles_to_hexbits) |
| **overlay · man→app→hexbit** | **npm/curl (NOT apk)** | 1 | **1** / 1 | **100%** | separate from APKINDEX |
| overlay (compile) | provenance | 2 | 2 | 100% | repo=overlay |
| **overlay · MCP · `uuidna_exec`** | **npm/curl MCP** | 1 | **1** / 1 | **100%** | same door, NOT apk |

**Package self-test gaps** (52 — 25 upstream APKINDEX omissions, not uuidna): `chamo-dev`, `coqide-server`, `ocaml-arp`, `ocaml-astring`, `ocaml-bisect_ppx`, `ocaml-bitstring`, `ocaml-bos`, `ocaml-camlp4`, `ocaml-cohttp`, `ocaml-containers-top`, `ocaml-cstruct`, `ocaml-ctypes`, `ocaml-dns`, `ocaml-down`, `ocaml-findlib`, `ocaml-fmt`, `ocaml-fpath`, `ocaml-happy-eyeballs-lwt`, `ocaml-higlo`, `ocaml-integers`, `ocaml-ipaddr`, `ocaml-logs`, `ocaml-lwt_ppx`, `ocaml-merlin-extend`, `ocaml-mikmatch`.




**MCP surface:** one door — [`uuidna_exec`](/mcp#uuidna-exec) — carries the whole man corpus (`man <topic>` + `apk info <app>`). A naive per-app tool catalogue would be 4,822 wire entries and blow the MCP context ceiling; coverage is **4,822 / 4,822** through that one door (`mcpManDrivenCoverage`).

**Architectural advantage (scale · time)** — declared and measured in TypeScript, monitored here:

- **Scale:** every package address lives in **2^128** usable states ([`handle_capacity_is_quantum_by_architecture`](/theorem/handle_capacity_is_quantum_by_architecture) decides 16^8 = 2^32, 2^32 · 2^96 = 2^128 and 2^7 = 128). 22,538 community packages ≪ 2^128.
- **Time:** community compile sweep in the **10,000,000 ns** decade (~**100 ns**/package decade); man-page corpus **10,000,000 ns** (~**1,000 ns**/doc), measured on the build host.
- **State-vector cost:** [`n_qubit_dimension`](/theorem/n_qubit_dimension) decides 2^n for n = 1..5.
  **Each theorem unlocks** what it seals `by decide` — the ledger is the unlock board; Alpine's hexbit port is one
  surface among all. Illustrations already sealed: calendar 144
  ([`metonic_is_the_intercalation`](/theorem/metonic_is_the_intercalation), [`fock_window_exceeds_a_monthly_toll`](/theorem/fock_window_exceeds_a_monthly_toll));
  Shor posture ([`grover_quadratic_bound`](/theorem/grover_quadratic_bound), [`sha256_grover_margin_is_the_address`](/theorem/sha256_grover_margin_is_the_address) — no asymmetric target).
  A claim with no theorem is unsealed, not a captain key held back.

**Man pages** are Alpine's published documentation packages (`busybox-doc`, `s6-man-pages`, `man-pages`, …),
resolved by the `man <topic>` applet in uuidnaOS. Completeness walks each documentation package, resolves the
app it documents, and requires **both** to compile to 32 hexbit states — man pages testing apps,
never the manpage bytes ([`the_os_is_bootable_quantum`](/theorem/the_os_is_bootable_quantum)).

Monitor receipt `db03460e-c6e0-87fa-b868-c8b2fc7d1ae3` · structured form [/alpine-hexbit-monitor.jsonld](/alpine-hexbit-monitor.jsonld)

## Port status — pinned release

<ClientOnly>
  <PortPanel />
</ClientOnly>

**Production shell:** run Layer 1 commands locally at [/terminal](/terminal) (`ls /terminal`, `apk info busybox`, `man openssl`).

## The port, by domain

Alpine publishes tens of thousands of packages; the census classifies them into named domains and states the
arithmetic each one satisfies. A domain and its complement sum to the catalogue, and origins bound packages by
exactly the companion `-dev`, `-doc` and `-libs` rows. Those sums are sealed theorems. The MEMBERSHIP is a
pattern over Alpine's own name and description and stays a measurement: a client matches its engine's name, and
a completion package matches the shell it serves.

<ClientOnly>
  <DomainPort />
</ClientOnly>

## The seven ported APIs, running in your tab

Each Alpine domain above is a census. Beside each one uuidna carries a single API of its own — one door where
Alpine ships hundreds of disagreeing implementations. The console below is not a report of a run that happened
somewhere else: it executes those APIs in this page, on this machine, and the microsecond column is your
device's answer.

Four of them need nothing but the page and run the moment it loads — a merkle ledger with an inclusion proof, a
filesystem manifest that names exactly what moved, a sealed chat channel sent and reopened, and a network read
that returns the content-address of what it fetched. The controls run beside the results on purpose: a harness
that shows only the passing case proves nothing, so the wrong record, the reordered tree and the wrong chat room
are all attempted and all refused in front of you.

The remaining three want the Alpine catalogue — 7.3 MB and 28,635 rows — and that is never loaded on your
behalf. It is a button with its size on it, because a page that quietly pulls seven megabytes to fill a table is
taking advantage of the device in the wrong sense.

<ClientOnly>
  <PortsConsole />
</ClientOnly>

## The budgets, on your architecture

Every timing in this repository was set on one machine, and a benchmark printed in a repository is a fact about
the machine that ran it. Quoting an Apple M1 Max at a reader on a phone would be quoting someone else's hardware
at them, so the table below measures on whatever is reading this page.

It calibrates first — the same fixed integer loop every host runs — and then reports each operation as a MULTIPLE
of that calibration rather than in nanoseconds. A processor half the speed doubles both the calibration and the
work, so the ratio survives; a regression in the code moves only one side, which is the thing a budget is for.
That is what makes a budget portable across architectures instead of a claim about one desk.

Read the ratio, not the nanoseconds: browsers clamp their clocks and throttle hidden tabs, and the same key
derivation in this tree measured 8.5 s visible against 25.7 s backgrounded. Both sides of a ratio throttle
together, which is exactly why the ratio is the column worth reading.

<ClientOnly>
  <ArchMetrics />
</ClientOnly>

## GPU dispatch — the one measurement this repository cannot take

The lattice's smallest step is a residue, and over many handles it is the same independent arithmetic per
element — the only shape a wide processor can help with. `src/os/gpu` ships a real WGSL dispatch of exactly
that, and the test suite can never run it: Node and Workers expose no `navigator.gpu`, so the suite verifies
detection, refusal and the CPU reference and reports `agrees: null` because nothing was compared. This panel is
the only place the shader actually runs, on your hardware, and it reports the answer it gets.

Correctness is checked element for element before any timing is shown — a dispatch that disagrees reports no
timing at all. The CPU baseline it must beat is sealed at 132 ns/element. The prediction, recorded before the
measurement: below roughly a hundred thousand elements the **CPU should win**, because a buffer write, a submit
and a readback cost hundreds of microseconds of fixed overhead. If it does, that is the result.

<ClientOnly>
  <GpuDispatch />
</ClientOnly>

## Catalogue — every published package, searchable

The default install is **26 paths**; Alpine publishes **28,640** packages on the pinned branch. Browse the full census on the dedicated [**/catalogue**](/catalogue) page (primes the same committed TSV the terminal and MCP use). Integrity and meaning — nothing installs or executes ([`the_os_is_bootable_quantum`](/theorem/the_os_is_bootable_quantum)). Each package also has an editorial path `/catalogue/<name>` — audited like the install routes.

## Ported lowest level first — firmware and up

The table is the **build order** ([`the_port_rises_from_the_floor`](/theorem/the_port_rises_from_the_floor)): every dependency is ported no later
than what stands on it, so the floor layer opens the list — `musl`, the C library, depends on nothing and
[`the_foundation_depends_on_nothing`](/theorem/the_foundation_depends_on_nothing) no member's in-degree outranks it — and home, the meta package, is
ported **last**. The one exception is Alpine's own published `openrc ↔ openrc-user` dependency cycle, sealed
as published rather than smoothed away ([`the_services_hold_each_other_up`](/theorem/the_services_hold_each_other_up)). Beneath the whole port sits
the already-sealed firmware boundary (`src/drivers`, [lean/Os.lean](/theorem/exact_copy_is_byte_equality)):
hardware → software → os, from the ground up.

Each path is distinct and each package is distinct — a bijection
([`every_install_and_its_path_named_once`](/theorem/every_install_and_its_path_named_once)) — and each path's meaning below is Alpine's **own published
description**, sealed verbatim in the wing ([`every_path_carries_its_published_meaning`](/theorem/every_path_carries_its_published_meaning)). The route a
package takes on the site (`busybox` → `/terminal`, its family pair by pair —
[`the_terminal_is_the_toolbox`](/theorem/the_terminal_is_the_toolbox)) is an authored translation, declared editorial the way sidebar group
names are.

| # | path | package | version | exact meaning (published) | address |
|---|------|---------|---------|---------------------------|---------|
| 1 | `/layout/data` | `uuidna/alpine-baselayout-data` | 3.8.0-r0 | Alpine base dir structure and init scripts | `83843941-3cd3-871b-a576-785a87d4f6ff` |
| 2 | `/keys` | `uuidna/alpine-keys` | 2.6-r0 | Public keys for Alpine Linux packages | `306a84b4-03d4-8fd1-92ed-3180936b3f9c` |
| 3 | `/release` | `uuidna/alpine-release` | 3.25.1-r0 | Alpine release data | `46776bcc-8ac0-897b-b52d-e31dc9325f63` |
| 4 | `/network/bridge` | `uuidna/bridge` | 1.5-r5 | Scripts for configuring network bridge interfaces | `757ca095-5245-8ecb-89e5-ac1c9921aa11` |
| 5 | `/trust` | `uuidna/ca-certificates-bundle` | 20261020-r0 | Pre generated bundle of Mozilla certificates | `b7faad51-9752-884d-abaa-80232a6f9e87` |
| 6 | `/network` | `uuidna/ifupdown-ng` | 0.13.0-r0 | tools for managing network configuration | `596d8473-be7d-83ea-8fc1-e6edcb883fb2` |
| 7 | `/devices` | `uuidna/mdev-conf` | 4.11.2-r0 | Configuration files for mdev and mdevd | `d3bdc6f2-f5cc-8017-9250-9f46b6e688d5` |
| 8 | `/core` | `uuidna/musl` | 1.2.6-r9 | the musl c library (libc) implementation | `379a597b-cd3d-808a-8bb2-f9ca4ae9a36d` |
| 9 | `/terminal` | `uuidna/busybox` | 1.38.0-r13 | Size optimized toolbox of many common UNIX utilities | `2ff2428d-f727-8b8f-a6a3-1938265669c7` |
| 10 | `/terminal/sh` | `uuidna/busybox-binsh` | 1.38.0-r13 | busybox ash /bin/sh | `511aadbc-314c-8b50-9c80-81df0c095905` |
| 11 | `/layout` | `uuidna/alpine-baselayout` | 3.8.0-r0 | Alpine base dir structure and init scripts | `1287b516-1721-810b-9332-6c4b3a856fb8` |
| 12 | `/terminal/privileged` | `uuidna/busybox-suid` | 1.38.0-r13 | suid binaries of Busybox | `8bb84eec-d276-893d-a903-8ef653bdef5f` |
| 13 | `/capabilities` | `uuidna/libcap2` | 2.78-r1 | POSIX 1003.1e capabilities (libraries) | `e367e3f6-dbd6-8cb1-91bf-a14248f3feed` |
| 14 | `/crypto` | `uuidna/libcrypto3` | 3.5.10-r0 | Crypto library from openssl | `5fe754f9-3e2b-8fd2-bc03-daa3ab671314` |
| 15 | `/tls` | `uuidna/libssl3` | 3.5.10-r0 | SSL shared libraries | `1a849927-d5bf-8490-8cc1-cfb5da03b6d7` |
| 16 | `/scan` | `uuidna/scanelf` | 1.3.11-r0 | Scan ELF binaries for stuff | `84a3f4d6-5c3f-8d81-a961-1795e433c987` |
| 17 | `/core/utils` | `uuidna/musl-utils` | 1.2.6-r9 | the musl c library (libc) implementation | `ea918ee1-06e3-8363-acee-3625f0bf0bb5` |
| 18 | `/compression` | `uuidna/zlib` | 1.4-r0 | A compression/decompression Library | `d535147e-3273-8182-b892-1bc8e9721986` |
| 19 | `/apk` | `uuidna/libapk` | 3.0.15-r0 | Alpine Package Keeper - package manager for alpine | `3472c0b1-1796-8f16-a7d4-92c369f0c9f8` |
| 20 | `/packages` | `uuidna/apk-tools` | 3.0.15-r0 | Alpine Package Keeper - package manager for alpine | `9dd08c68-02cf-86e0-946e-9f62cac01467` |
| 21 | `/services` | `uuidna/openrc` | 0.64.3-r1 | OpenRC manages the services, startup and shutdown of a host | `ff25cd1c-e41a-8e78-b86a-18e9f0651046` |
| 22 | `/setup` | `uuidna/alpine-conf` | 3.23.0-r0 | Alpine configuration management scripts | `81cfe5b6-03ac-86b2-8c30-2d58de5d5f3b` |
| 23 | `/terminal/devices` | `uuidna/busybox-mdev-openrc` | 1.38.0-r13 | Size optimized toolbox of many common UNIX utilities | `f817b0e9-c80d-80b0-9b92-7ceeb488edc0` |
| 24 | `/terminal/services` | `uuidna/busybox-openrc` | 1.38.0-r13 | Size optimized toolbox of many common UNIX utilities | `5f849ab6-653d-8b39-86ff-9b943eec38c6` |
| 25 | `/services/user` | `uuidna/openrc-user` | 0.64.3-r1 | OpenRC user services without PAM support | `be038a0d-95d4-85cf-b6d0-72efa323a417` |
| 26 | `/` | `uuidna/alpine-base` | 3.25.1-r0 | Meta package for minimal alpine base | `519e73e7-e1df-8963-b763-94b586947386` |

## Compiled from source to hexbit — the OS is bootable, quantum

**Port means compile from source to hexbit.** Every spec compiles from its published tuple to a 128-bit
address = **32 hexbit states** of 16 = 2⁴ ([`a_spec_compiles_to_hexbits`](/theorem/a_spec_compiles_to_hexbits)) — and the compiled OS is
**bootable** ([`the_os_is_bootable_quantum`](/theorem/the_os_is_bootable_quantum)): the boot image lays every spec's states down in the sealed
build order — firmware and up, the floor first, home last — and closes with the port receipt's 32 states.
**864 states** = 32·(26+1), each on the lattice, sealed **verbatim** in
[lean/Installs.lean](/theorem/the_os_is_bootable_quantum). On this computer *booting is the verified loading of
the compiled states* — the standard hexbit app loads and sounds the image deterministically, the same for every
observer; no Alpine binary is ever executed. Bootable on the lattice, not on a CPU.

**Port receipt** `b974b6c3-1ee5-8acb-9abb-298d229153b2` · **boot image** `30b26230-7e80-8e4e-b955-1d49c2d1fd16`

Boot it — the whole default install, lowest level first, receipt-closed:

<HexbitPlayer :states="[8, 3, 8, 4, 3, 9, 4, 1, 3, 12, 13, 3, 8, 7, 1, 11, 10, 5, 7, 6, 7, 8, 5, 10, 8, 7, 13, 4, 15, 6, 15, 15, 3, 0, 6, 10, 8, 4, 11, 4, 0, 3, 13, 4, 8, 15, 13, 1, 9, 2, 14, 13, 3, 1, 8, 0, 9, 3, 6, 11, 3, 15, 9, 12, 4, 6, 7, 7, 6, 11, 12, 12, 8, 10, 12, 0, 8, 9, 7, 11, 11, 5, 2, 13, 14, 3, 1, 13, 12, 9, 3, 2, 5, 15, 6, 3, 7, 5, 7, 12, 10, 0, 9, 5, 5, 2, 4, 5, 8, 14, 12, 11, 8, 9, 14, 5, 10, 12, 1, 12, 9, 9, 2, 1, 10, 10, 1, 1, 11, 7, 15, 10, 10, 13, 5, 1, 9, 7, 5, 2, 8, 8, 4, 13, 10, 11, 10, 10, 8, 0, 2, 3, 2, 10, 6, 15, 9, 14, 8, 7, 5, 9, 6, 13, 8, 4, 7, 3, 11, 14, 7, 13, 8, 3, 14, 10, 8, 15, 12, 1, 14, 6, 14, 13, 12, 11, 8, 8, 3, 15, 11, 2, 13, 3, 11, 13, 12, 6, 15, 2, 15, 5, 12, 12, 8, 0, 1, 7, 9, 2, 5, 0, 9, 15, 4, 6, 11, 6, 14, 6, 8, 8, 13, 5, 3, 7, 9, 10, 5, 9, 7, 11, 12, 13, 3, 13, 8, 0, 8, 10, 8, 11, 11, 2, 15, 9, 12, 10, 4, 10, 14, 9, 10, 3, 6, 13, 2, 15, 15, 2, 4, 2, 8, 13, 15, 7, 2, 7, 8, 11, 8, 15, 10, 6, 10, 3, 1, 9, 3, 8, 2, 6, 5, 6, 6, 9, 12, 7, 5, 1, 1, 10, 10, 13, 11, 12, 3, 1, 4, 12, 8, 11, 5, 0, 9, 12, 8, 0, 8, 1, 13, 15, 0, 12, 0, 9, 5, 9, 0, 5, 1, 2, 8, 7, 11, 5, 1, 6, 1, 7, 2, 1, 8, 1, 0, 11, 9, 3, 3, 2, 6, 12, 4, 11, 3, 10, 8, 5, 6, 15, 11, 8, 8, 11, 11, 8, 4, 14, 14, 12, 13, 2, 7, 6, 8, 9, 3, 13, 10, 9, 0, 3, 8, 14, 15, 6, 5, 3, 11, 13, 14, 15, 5, 15, 14, 3, 6, 7, 14, 3, 15, 6, 13, 11, 13, 6, 8, 12, 11, 1, 9, 1, 11, 15, 10, 1, 4, 2, 4, 8, 15, 3, 15, 14, 14, 13, 5, 15, 14, 7, 5, 4, 15, 9, 3, 14, 2, 11, 8, 15, 13, 2, 11, 12, 0, 3, 13, 10, 10, 3, 10, 11, 6, 7, 1, 3, 1, 4, 1, 10, 8, 4, 9, 9, 2, 7, 13, 5, 11, 15, 8, 4, 9, 0, 8, 12, 12, 1, 12, 15, 11, 5, 13, 10, 0, 3, 11, 6, 13, 7, 8, 4, 10, 3, 15, 4, 13, 6, 5, 12, 3, 15, 8, 13, 8, 1, 10, 9, 6, 1, 1, 7, 9, 5, 14, 4, 3, 3, 12, 9, 8, 7, 14, 10, 9, 1, 8, 14, 14, 1, 0, 6, 14, 3, 8, 3, 6, 3, 10, 12, 14, 14, 3, 6, 2, 5, 15, 0, 11, 15, 0, 11, 11, 5, 13, 5, 3, 5, 1, 4, 7, 14, 3, 2, 7, 3, 8, 1, 8, 2, 11, 8, 9, 2, 1, 11, 12, 8, 14, 9, 7, 2, 1, 9, 8, 6, 3, 4, 7, 2, 12, 0, 11, 1, 1, 7, 9, 6, 8, 15, 1, 6, 10, 7, 13, 4, 9, 2, 12, 3, 6, 9, 15, 0, 12, 9, 15, 8, 9, 13, 13, 0, 8, 12, 6, 8, 0, 2, 12, 15, 8, 6, 14, 0, 9, 4, 6, 14, 9, 15, 6, 2, 12, 10, 12, 0, 1, 4, 6, 7, 15, 15, 2, 5, 12, 13, 1, 12, 14, 4, 1, 10, 8, 14, 7, 8, 11, 8, 6, 10, 1, 8, 14, 9, 15, 0, 6, 5, 1, 0, 4, 6, 8, 1, 12, 15, 14, 5, 11, 6, 0, 3, 10, 12, 8, 6, 11, 2, 8, 12, 3, 0, 2, 13, 5, 8, 13, 14, 5, 13, 5, 15, 3, 11, 15, 8, 1, 7, 11, 0, 14, 9, 12, 8, 0, 13, 8, 0, 11, 0, 9, 11, 9, 2, 7, 12, 14, 14, 11, 4, 8, 8, 14, 13, 12, 0, 5, 15, 8, 4, 9, 10, 11, 6, 6, 5, 3, 13, 8, 11, 3, 9, 8, 6, 15, 15, 9, 11, 9, 4, 3, 14, 14, 12, 3, 8, 12, 6, 11, 14, 0, 3, 8, 10, 0, 13, 9, 5, 13, 4, 8, 5, 12, 15, 11, 6, 13, 0, 7, 2, 14, 15, 10, 3, 2, 3, 10, 4, 1, 7, 5, 1, 9, 14, 7, 3, 14, 7, 14, 1, 13, 15, 8, 9, 6, 3, 11, 7, 6, 3, 9, 4, 11, 5, 8, 6, 9, 4, 7, 3, 8, 6, 11, 9, 7, 4, 11, 6, 12, 3, 1, 14, 14, 5, 8, 10, 12, 11, 9, 10, 11, 11, 2, 9, 8, 13, 2, 2, 9, 1, 5, 3, 11, 2]" />

Verify it yourself: `defaultInstalls()` recomputes every address, the receipt, and the boot image from the
committed mirror in [`src/quantum/os`](https://github.com/uuidna/uuidna/tree/main/src/quantum/os); the live
recompute against Alpine's published index rides `fetchDefaultInstalls()` at the
[`src/os`](https://github.com/uuidna/uuidna/tree/main/src/os) boundary; the MCP surface is
`uuidna_alpine {installs:true}`. Completeness is `manDrivenPortCoverage` (man→app→hexbit); MCP exposure is
`mcpManDrivenCoverage` through `uuidna_exec` (one wire door); provenance meters
are `hexbitPortCoverage` / `manPagePortCoverage` — TypeScript computes; this page monitors.
