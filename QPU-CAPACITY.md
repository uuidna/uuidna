# QPU capacity

This repository reads the capacity of the QPU's register live, the same way psg.bg does, and multiplies it out level by level. Every figure comes from the register parts the QPU answers in `metrics.quantumCapacity` at https://qpu.uuidna.com/api/mcp; nothing is typed.

```bash
node qpu-capacity.mjs          # prints the table, read live
node --test qpu-capacity.test.mjs
```

As the QPU answered on 2026-12-27:

| Level | Qubits / count | Formula |
| --- | ---: | --- |
| Free qubits in one UUID | 122 | `32 * 4 - 4 - 2 = 122` |
| Qubits in one handle | 32 | `8 × 4` |
| Handles | 4 294 967 296 | `2^32` |
| Qubits across every handle | 137 438 953 472 | `2^32 × 32` |
| Registers (UUIDs) in one handle | 1 099 511 627 776 | `2^40` |
| Qubits in the registers of one handle | 134 140 418 588 672 | `2^40 × 122` |
| Addressable registers (UUIDs) | 4 722 366 482 869 645 213 696 | `2^72` |
| Qubits in every register | 576 128 710 910 096 716 070 912 | `2^72 × 122` |

Receipt `685e5132-849d-1cda-8196-b7704513f903`, balanced: true, theorem `textbook_hexbit_gateway_ftl`.

These are register qubits counted in software from a UUID (ISO/IEC 9834-8), as the QPU itself states (`physics: false`), not physical qubits.
