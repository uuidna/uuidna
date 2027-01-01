---
title: Models
description: All public live model data compared on the lattice's own instruments — hexbit capacity, messaging, crypto security, the fold to hexbit pairs — computed and sealed where arithmetic decides, reported where the feed speaks, UNVERIFIED where nobody measured.
---

# Models — the token against the unit <Badge type="tip" text="all public live data · sealed where decidable" />

> A model's token is a **bet**: sampled, transient, billed per emission, gone when its window closes. The
> uuidna unit is a **receipt**: minted, permanent, verified free. This page compares **every model in the
> public feed** — 489 of them, read live from [openrouter.ai/api/v1/models (public, keyless)](https://openrouter.ai/api/v1/models) at the `src/os`
> boundary and mirrored for anyone to recompute — and keeps each figure's honesty class visible:
> **computed** (arithmetic, sealed in [lean/Models.lean](/theorem/llm_folds_to_hexbit_pairs)),
> **reported** (the feed's published figures, never benchmarked here), or **UNVERIFIED** (no measurement
> exists, and saying so IS the page's honesty). A model the feed does not route is absent, never guessed.

The operative approximation, declared and sealed: **1 token ≈ 4 bytes = 8
hexbits** ([`a_token_approximates_eight_hexbits`](/theorem/a_token_approximates_eight_hexbits) — the ≈ stays in prose, the = gets the kernel).

## The five instruments

- **Hexbit handling capacity** ([`context_windows_are_transient_hexbits`](/theorem/context_windows_are_transient_hexbits)): a window of T tokens holds
  T×8 hexbit states — **transiently**: the window closes and the states are gone. Every
  window, the 4,194,304-token widest included, is finite against the 2¹²⁸-state lattice the
  folds land in ([`every_context_is_finite_against_the_lattice`](/theorem/every_context_is_finite_against_the_lattice)). uuidna's side: 2^128 addressable states (32 hexbits per address), PERMANENT — the ledger outlives every context window.
- **Speed**: the public feed publishes no throughput, so this page carries **no speed numbers at all** —
  a column of guesses would be 489 fabricated citations. uuidna's own speed is of a different kind
  and recomputable: mint/verify O(1) per receipt after a one-time kernel proof; no sampling loop (uuidna_gate_status recomputes live).
- **Messaging** ([`speaking_an_address_costs_the_text`](/theorem/speaking_an_address_costs_the_text)): speaking a 128-bit address in text costs 288
  bits — 44% efficiency, identical for every model, because it is the text's cost. The table counts each
  window's address-carrying capacity. uuidna's channel skips the text: the channel IS the uuid: 128 payload bits per address, sealed ratchet (uuidna_send/receive), every message receipted.
- **Crypto security** ([`crypto_widths_are_fixed_not_sampled`](/theorem/crypto_widths_are_fixed_not_sampled)): ciphers run on fixed widths — 256-bit
  key, 128-bit tag, 600k derivation rounds, sealed and KAT-verified here. A sampled token stream has no fixed
  widths to hold: model output cannot carry a key or an exact keystream — stated in words because it is not a
  theorem, and honest words beat a fake seal. uuidna's side: pure-TS ChaCha20-Poly1305 (256-bit key, 128-bit tag), PBKDF2-600k, KAT-verified against published vectors — sealed, recomputable.
- **Coverage per token** is **UNVERIFIED for every model**, deliberately: it is measurable (theorems sealed
  per token spent) but only by self-report — put your own counts into the TokenMeter or `uuidna_tokens`
  and the division is yours, receipted. uuidna's side: every claim pays two coins (a citation or a recomputation) — coverage is receipted, not estimated.

## Fold any model to hexbit pairs

The fold law ([`llm_folds_to_hexbit_pairs`](/theorem/llm_folds_to_hexbit_pairs)): **however many tokens a model spends, the fold is 32
on-lattice states, read as 16 pairs** — two nibbles to the byte, two coins to the bar, constant in the input
length. And the pair arithmetic answers the handle question ([`a_handle_is_eight_pairs_paid_it_is_sixteen`](/theorem/a_handle_is_eight_pairs_paid_it_is_sixteen)):
a handle is **8 pairs** (64 = 8², the same dimension read in inverse); pay the two captain coins and the fuse
doubles it to **16 pairs** — one glyph per pair, typography unlocked, the fold coming back as writing.

The worked sample, recomputable by anyone:

> *"The Claude token is a bet; the uuidna unit is a receipt."*
> ≈ 14 tokens · 112 transient hexbits →
> **`60b7742b-753e-8271-b003-a97f49198a43`** · 16 pairs `(6,0) (11,7) (7,4) (2,11) (7,5) (3,14) (8,2) (7,1) (11,0) (0,3) (10,9) (7,15) (4,9) (1,9) (8,10) (4,3)`

<HexbitPlayer :states="[6, 0, 11, 7, 7, 4, 2, 11, 7, 5, 3, 14, 8, 2, 7, 1, 11, 0, 0, 3, 10, 9, 7, 15, 4, 9, 1, 9, 8, 10, 4, 3]" />

Fold your own — any text, any model's output — with `foldLlm()` in
[`src/quantum/models`](https://github.com/uuidna/uuidna/tree/main/src/quantum/models), or mint the address
live in the [terminal](/terminal).

## The census — all 489 public models

Windows and prices are the feed's **reported** figures (prices verbatim, per token, as published — labels,
not numbers this page computes on); hexbit capacity and uuids/window are **computed** and sealed. Widest
window first.

| model (feed id) | context (tokens) | hexbit capacity (transient) | uuids / window | price in/out ($/tok, reported) |
|---|---|---|---|---|
| `subquadratic/subq-savant-1.5` | 4,194,304 | 33,554,432 | 466,033 | 0.00000005 / 0.00000025 |
| `openrouter/auto` | 2,000,000 | 16,000,000 | 222,222 | -1 / -1 |
| `openrouter/auto-beta` | 2,000,000 | 16,000,000 | 222,222 | -1 / -1 |
| `openrouter/auto-code` | 2,000,000 | 16,000,000 | 222,222 | -1 / -1 |
| `openrouter/pareto-code` | 2,000,000 | 16,000,000 | 222,222 | -1 / -1 |
| `x-ai/grok-4.20` | 2,000,000 | 16,000,000 | 222,222 | 0.00000125 / 0.0000025 |
| `x-ai/grok-4.20-multi-agent` | 2,000,000 | 16,000,000 | 222,222 | 0.00000125 / 0.0000025 |
| `meta-llama/llama-4-scout` | 1,310,720 | 10,485,760 | 145,635 | 0.0000001 / 0.0000003 |
| `openai/gpt-5.4` | 1,050,000 | 8,400,000 | 116,666 | 0.0000025 / 0.000015 |
| `openai/gpt-5.4-pro` | 1,050,000 | 8,400,000 | 116,666 | 0.00003 / 0.00018 |
| `openai/gpt-5.4-pro:batch` | 1,050,000 | 8,400,000 | 116,666 | 0.000015 / 0.00009 |
| `openai/gpt-5.4:batch` | 1,050,000 | 8,400,000 | 116,666 | 0.00000125 / 0.0000075 |
| `openai/gpt-5.5` | 1,050,000 | 8,400,000 | 116,666 | 0.000005 / 0.00003 |
| `openai/gpt-5.5-pro` | 1,050,000 | 8,400,000 | 116,666 | 0.00003 / 0.00018 |
| `openai/gpt-5.5-pro:batch` | 1,050,000 | 8,400,000 | 116,666 | 0.000015 / 0.00009 |
| `openai/gpt-5.5:batch` | 1,050,000 | 8,400,000 | 116,666 | 0.0000025 / 0.000015 |
| `openai/gpt-5.6-luna` | 1,050,000 | 8,400,000 | 116,666 | 0.0000002 / 0.0000012 |
| `openai/gpt-5.6-luna-pro` | 1,050,000 | 8,400,000 | 116,666 | 0.0000002 / 0.0000012 |
| `openai/gpt-5.6-luna-pro:batch` | 1,050,000 | 8,400,000 | 116,666 | 0.0000001 / 0.0000006 |
| `openai/gpt-5.6-luna:batch` | 1,050,000 | 8,400,000 | 116,666 | 0.0000001 / 0.0000006 |
| `openai/gpt-5.6-sol` | 1,050,000 | 8,400,000 | 116,666 | 0.0000055 / 0.000033 |
| `openai/gpt-5.6-sol-pro` | 1,050,000 | 8,400,000 | 116,666 | 0.000005 / 0.00003 |
| `openai/gpt-5.6-sol-pro:batch` | 1,050,000 | 8,400,000 | 116,666 | 0.0000025 / 0.000015 |
| `openai/gpt-5.6-sol:batch` | 1,050,000 | 8,400,000 | 116,666 | 0.0000025 / 0.000015 |
| `openai/gpt-5.6-terra` | 1,050,000 | 8,400,000 | 116,666 | 0.000002 / 0.000012 |
| `openai/gpt-5.6-terra-pro` | 1,050,000 | 8,400,000 | 116,666 | 0.000002 / 0.000012 |
| `openai/gpt-5.6-terra-pro:batch` | 1,050,000 | 8,400,000 | 116,666 | 0.000001 / 0.000006 |
| `openai/gpt-5.6-terra:batch` | 1,050,000 | 8,400,000 | 116,666 | 0.000001 / 0.000006 |
| `openai/gpt-6-astra` | 1,050,000 | 8,400,000 | 116,666 | 0.00001 / 0.00005 |
| `openai/gpt-6-astra-pro` | 1,050,000 | 8,400,000 | 116,666 | 0.00001 / 0.00005 |
| `openai/gpt-6-astra-pro:batch` | 1,050,000 | 8,400,000 | 116,666 | 0.000005 / 0.000025 |
| `openai/gpt-6-astra:batch` | 1,050,000 | 8,400,000 | 116,666 | 0.000005 / 0.000025 |
| `openai/gpt-6-luna` | 1,050,000 | 8,400,000 | 116,666 | 0.0000001 / 0.0000005 |
| `openai/gpt-6-luna-pro` | 1,050,000 | 8,400,000 | 116,666 | 0.0000001 / 0.0000005 |
| `openai/gpt-6-luna-pro:batch` | 1,050,000 | 8,400,000 | 116,666 | 0.00000005 / 0.00000025 |
| `openai/gpt-6-luna:batch` | 1,050,000 | 8,400,000 | 116,666 | 0.00000005 / 0.00000025 |
| `openai/gpt-6-sol` | 1,050,000 | 8,400,000 | 116,666 | 0.000002 / 0.00001 |
| `openai/gpt-6-sol-pro` | 1,050,000 | 8,400,000 | 116,666 | 0.000002 / 0.00001 |
| `openai/gpt-6-sol-pro:batch` | 1,050,000 | 8,400,000 | 116,666 | 0.000001 / 0.000005 |
| `openai/gpt-6-sol:batch` | 1,050,000 | 8,400,000 | 116,666 | 0.000001 / 0.000005 |
| `openai/gpt-6.1-sol` | 1,050,000 | 8,400,000 | 116,666 | 0.000002 / 0.00001 |
| `openai/gpt-6.1-sol-pro` | 1,050,000 | 8,400,000 | 116,666 | 0.000002 / 0.00001 |
| `openai/gpt-6.1-sol-pro:batch` | 1,050,000 | 8,400,000 | 116,666 | 0.000001 / 0.000005 |
| `openai/gpt-6.1-sol:batch` | 1,050,000 | 8,400,000 | 116,666 | 0.000001 / 0.000005 |
| `openai/gpt-6.1-terra` | 1,050,000 | 8,400,000 | 116,666 | 0.000001 / 0.000005 |
| `openai/gpt-6.1-terra-pro` | 1,050,000 | 8,400,000 | 116,666 | 0.000001 / 0.000005 |
| `openai/gpt-6.1-terra-pro:batch` | 1,050,000 | 8,400,000 | 116,666 | 0.0000005 / 0.0000025 |
| `openai/gpt-6.1-terra:batch` | 1,050,000 | 8,400,000 | 116,666 | 0.0000005 / 0.0000025 |
| `openai/gpt-6.2-astra` | 1,050,000 | 8,400,000 | 116,666 | 0.000008 / 0.00004 |
| `openai/gpt-6.2-astra-pro` | 1,050,000 | 8,400,000 | 116,666 | 0.000008 / 0.00004 |
| `openai/gpt-6.2-astra-pro:batch` | 1,050,000 | 8,400,000 | 116,666 | 0.000004 / 0.00002 |
| `openai/gpt-6.2-astra:batch` | 1,050,000 | 8,400,000 | 116,666 | 0.000004 / 0.00002 |
| `openai/gpt-6.2-cyber` | 1,050,000 | 8,400,000 | 116,666 | 0.00004 / 0.0002 |
| `openai/gpt-6.2-sol` | 1,050,000 | 8,400,000 | 116,666 | 0.000002 / 0.00001 |
| `openai/gpt-6.2-sol-pro` | 1,050,000 | 8,400,000 | 116,666 | 0.000002 / 0.00001 |
| `openai/gpt-6.2-sol-pro:batch` | 1,050,000 | 8,400,000 | 116,666 | 0.000001 / 0.000005 |
| `openai/gpt-6.2-sol:batch` | 1,050,000 | 8,400,000 | 116,666 | 0.000001 / 0.000005 |
| `openai/gpt-6.3-astra` | 1,050,000 | 8,400,000 | 116,666 | 0.000008 / 0.00004 |
| `openai/gpt-6.3-astra:batch` | 1,050,000 | 8,400,000 | 116,666 | 0.000004 / 0.00002 |
| `~openai/gpt-astra-latest` | 1,050,000 | 8,400,000 | 116,666 | 0.000008 / 0.00004 |
| `~openai/gpt-luna-latest` | 1,050,000 | 8,400,000 | 116,666 | 0.0000001 / 0.0000005 |
| `~openai/gpt-sol-latest` | 1,050,000 | 8,400,000 | 116,666 | 0.000002 / 0.00001 |
| `~openai/gpt-terra-latest` | 1,050,000 | 8,400,000 | 116,666 | 0.000001 / 0.000005 |
| `amazon/ergo-1.0` | 1,048,576 | 8,388,608 | 116,508 | 0.000001 / 0.000003 |
| `amazon/ergo-1.0:batch` | 1,048,576 | 8,388,608 | 116,508 | 0.000000409 / 0.000001226 |
| `amazon/ergo-1.0:tee` | 1,048,576 | 8,388,608 | 116,508 | 0.0000016 / 0.00000505 |
| `deepseek/deepseek-v4-flash` | 1,048,576 | 8,388,608 | 116,508 | 0.00000009 / 0.00000018 |
| `deepseek/deepseek-v4-flash-0731` | 1,048,576 | 8,388,608 | 116,508 | 0.00000006 / 0.00000018 |
| `deepseek/deepseek-v4-flash-0731:batch` | 1,048,576 | 8,388,608 | 116,508 | 0.000000048 / 0.000000144 |
| `deepseek/deepseek-v4-flash-vision-exp` | 1,048,576 | 8,388,608 | 116,508 | 0.0000002156 / 0.0000006468 |
| `deepseek/deepseek-v4-pro` | 1,048,576 | 8,388,608 | 116,508 | 0.0000013 / 0.0000026 |
| `deepseek/deepseek-v4-pro-0813` | 1,048,576 | 8,388,608 | 116,508 | 0.00000132 / 0.00000396 |
| `deepseek/deepseek-v4.1-flash` | 1,048,576 | 8,388,608 | 116,508 | 0.00000013 / 0.00000059 |
| `deepseek/deepseek-v4.1-flash-1017` | 1,048,576 | 8,388,608 | 116,508 | 0.00000004 / 0.0000003 |
| `deepseek/deepseek-v4.1-flash-1017:batch` | 1,048,576 | 8,388,608 | 116,508 | 0.000000035 / 0.000000149 |
| `deepseek/deepseek-v4.1-flash-1017:tee` | 1,048,576 | 8,388,608 | 116,508 | 0.0000003 / 0.0000012 |
| `deepseek/deepseek-v4.1-flash-1214` | 1,048,576 | 8,388,608 | 116,508 | 0.00000015 / 0.0000006 |
| `deepseek/deepseek-v4.1-flash-1214:batch` | 1,048,576 | 8,388,608 | 116,508 | 0.00000005 / 0.00000015 |
| `deepseek/deepseek-v4.1-flash-1214:tee` | 1,048,576 | 8,388,608 | 116,508 | 0.00000021 / 0.0000011 |
| `deepseek/deepseek-v4.1-flash:batch` | 1,048,576 | 8,388,608 | 116,508 | 0.00000005 / 0.00000015 |
| `fireworks/ember-1` | 1,048,576 | 8,388,608 | 116,508 | 0.000003 / 0.000015 |
| `google/gemini-2.5-flash-lite` | 1,048,576 | 8,388,608 | 116,508 | 0.0000001 / 0.0000004 |
| `google/gemini-3-flash-preview` | 1,048,576 | 8,388,608 | 116,508 | 0.0000005 / 0.000003 |
| `google/gemini-3-flash-preview:batch` | 1,048,576 | 8,388,608 | 116,508 | 0.00000025 / 0.0000015 |
| `google/gemini-3.1-flash-lite` | 1,048,576 | 8,388,608 | 116,508 | 0.00000025 / 0.0000015 |
| `google/gemini-3.1-flash-lite:batch` | 1,048,576 | 8,388,608 | 116,508 | 0.000000125 / 0.00000075 |
| `google/gemini-3.1-pro-preview` | 1,048,576 | 8,388,608 | 116,508 | 0.000002 / 0.000012 |
| `google/gemini-3.1-pro-preview-customtools` | 1,048,576 | 8,388,608 | 116,508 | 0.000002 / 0.000012 |
| `google/gemini-3.1-pro-preview:batch` | 1,048,576 | 8,388,608 | 116,508 | 0.000001 / 0.000006 |
| `google/gemini-3.5-flash` | 1,048,576 | 8,388,608 | 116,508 | 0.0000015 / 0.000009 |
| `google/gemini-3.5-flash-lite` | 1,048,576 | 8,388,608 | 116,508 | 0.0000003 / 0.0000025 |
| `google/gemini-3.5-flash-lite:batch` | 1,048,576 | 8,388,608 | 116,508 | 0.00000015 / 0.00000125 |
| `google/gemini-3.5-flash:batch` | 1,048,576 | 8,388,608 | 116,508 | 0.00000075 / 0.0000045 |
| `google/gemini-3.6-flash` | 1,048,576 | 8,388,608 | 116,508 | 0.00000075 / 0.00000375 |
| `google/gemini-3.6-flash:batch` | 1,048,576 | 8,388,608 | 116,508 | 0.000000375 / 0.000001875 |
| `google/gemini-3.7-flash` | 1,048,576 | 8,388,608 | 116,508 | 0.00000075 / 0.00000375 |
| `google/gemini-3.7-flash:batch` | 1,048,576 | 8,388,608 | 116,508 | 0.000000375 / 0.000001875 |
| `google/gemini-3.8-flash` | 1,048,576 | 8,388,608 | 116,508 | 0.000000825 / 0.000004125 |
| `google/gemini-3.8-flash:batch` | 1,048,576 | 8,388,608 | 116,508 | 0.000000375 / 0.000001875 |
| `google/gemini-4-argon` | 1,048,576 | 8,388,608 | 116,508 | 0.000004 / 0.00002 |
| `google/gemini-4-argon:batch` | 1,048,576 | 8,388,608 | 116,508 | 0.000002 / 0.00001 |
| `google/gemini-4-carbon` | 1,048,576 | 8,388,608 | 116,508 | 0.000004 / 0.00002 |
| `google/gemini-4-carbon:batch` | 1,048,576 | 8,388,608 | 116,508 | 0.000002 / 0.00001 |
| `google/gemini-4-hydrogen` | 1,048,576 | 8,388,608 | 116,508 | 0.0000015 / 0.0000075 |
| `google/gemini-4-hydrogen:batch` | 1,048,576 | 8,388,608 | 116,508 | 0.00000075 / 0.00000375 |
| `google/gemini-4-neon` | 1,048,576 | 8,388,608 | 116,508 | 0.000003 / 0.000015 |
| `google/gemini-4-neon:batch` | 1,048,576 | 8,388,608 | 116,508 | 0.0000015 / 0.0000075 |
| `google/gemini-helium` | 1,048,576 | 8,388,608 | 116,508 | 0.0000015 / 0.0000075 |
| `google/gemini-helium:batch` | 1,048,576 | 8,388,608 | 116,508 | 0.00000075 / 0.00000375 |
| `google/lyria-3-clip-preview` | 1,048,576 | 8,388,608 | 116,508 | 0 / 0 |
| `google/lyria-3-pro-preview` | 1,048,576 | 8,388,608 | 116,508 | 0 / 0 |
| `google/lyria-4` | 1,048,576 | 8,388,608 | 116,508 | 0 / 0 |
| `inclusionai/ling-3.1-flash` | 1,048,576 | 8,388,608 | 116,508 | 0.0000004 / 0.0000012 |
| `meta/muse-ember` | 1,048,576 | 8,388,608 | 116,508 | 0.0000001 / 0.0000005 |
| `meta/muse-ember-1.1` | 1,048,576 | 8,388,608 | 116,508 | 0.00000007 / 0.00000035 |
| `meta/muse-glimmer-1.5` | 1,048,576 | 8,388,608 | 116,508 | 0.0000003 / 0.0000012 |
| `meta/muse-glimmer-1.5:tee` | 1,048,576 | 8,388,608 | 116,508 | 0.0000003 / 0.0000012 |
| `meta/muse-spark-1.1` | 1,048,576 | 8,388,608 | 116,508 | 0.00000125 / 0.00000425 |
| `meta/muse-spark-1.2` | 1,048,576 | 8,388,608 | 116,508 | 0.00000125 / 0.00000425 |
| `meta/muse-spark-1.3` | 1,048,576 | 8,388,608 | 116,508 | 0.00000125 / 0.00000425 |
| `meta/muse-spark-open` | 1,048,576 | 8,388,608 | 116,508 | 0.00000125 / 0.00000425 |
| `meta/muse-wonder` | 1,048,576 | 8,388,608 | 116,508 | 0.000004 / 0.00002 |
| `minimax/minimax-m3` | 1,048,576 | 8,388,608 | 116,508 | 0.0000003 / 0.0000012 |
| `minimax/minimax-m3.1-flash` | 1,048,576 | 8,388,608 | 116,508 | 0.00000015 / 0.0000006 |
| `minimax/minimax-m4` | 1,048,576 | 8,388,608 | 116,508 | 0.0000008 / 0.0000031 |
| `mistralai/mistral-5-flash` | 1,048,576 | 8,388,608 | 116,508 | 0.000000084 / 0.00000024 |
| `mistralai/mistral-5-nano` | 1,048,576 | 8,388,608 | 116,508 | 0.000000042 / 0.00000012 |
| `mistralai/mistral-large-4-0` | 1,048,576 | 8,388,608 | 116,508 | 0.0000007 / 0.0000021 |
| `moonshotai/kimi-k3` | 1,048,576 | 8,388,608 | 116,508 | 0.000000192 / 0.0000159 |
| `moonshotai/kimi-k3.1-pro` | 1,048,576 | 8,388,608 | 116,508 | 0.0000003 / 0.000008 |
| `moonshotai/kimi-k3.1-pro:batch` | 1,048,576 | 8,388,608 | 116,508 | 0.000000372 / 0.000005583 |
| `moonshotai/kimi-k3.1-pro:tee` | 1,048,576 | 8,388,608 | 116,508 | 0.0000027 / 0.0000135 |
| `moonshotai/kimi-k3.2-flash` | 1,048,576 | 8,388,608 | 116,508 | 0.0000003 / 0.0000012 |
| `moonshotai/kimi-k3:batch` | 1,048,576 | 8,388,608 | 116,508 | 0.00000228 / 0.0000114 |
| `nvidia/nemotron-3.5-super-vl` | 1,048,576 | 8,388,608 | 116,508 | 0.00000015 / 0.00000047 |
| `particle-ai/particle-1` | 1,048,576 | 8,388,608 | 116,508 | 0.00000007 / 0.0000005 |
| `particle-ai/particle-1:free` | 1,048,576 | 8,388,608 | 116,508 | 0 / 0 |
| `prime-intellect/intellect-4` | 1,048,576 | 8,388,608 | 116,508 | 0.0000001 / 0.0000004 |
| `prime-intellect/intellect-4:free` | 1,048,576 | 8,388,608 | 116,508 | 0 / 0 |
| `qwen/qwen4-35b-a3b` | 1,048,576 | 8,388,608 | 116,508 | 0.00000002 / 0.00000015 |
| `qwen/qwen4-35b-a3b:batch` | 1,048,576 | 8,388,608 | 116,508 | 0.00000003 / 0.00000018 |
| `qwen/qwen4-35b-a3b:tee` | 1,048,576 | 8,388,608 | 116,508 | 0.000000029 / 0.000000175 |
| `reflection/beam-1.0-501b-a23b` | 1,048,576 | 8,388,608 | 116,508 | 0.00000026 / 0.000001 |
| `stepfun/step-5` | 1,048,576 | 8,388,608 | 116,508 | 0.000001 / 0.0000027 |
| `tencent/hy4` | 1,048,576 | 8,388,608 | 116,508 | 0.000000417 / 0.0000012505 |
| `tencent/hy4-flash` | 1,048,576 | 8,388,608 | 116,508 | 0.00000005 / 0.0000002 |
| `tencent/hy4.1-flash` | 1,048,576 | 8,388,608 | 116,508 | 0.000000035 / 0.0000001405 |
| `tencent/hy4.1-flash:tee` | 1,048,576 | 8,388,608 | 116,508 | 0.0000006 / 0.0000024 |
| `thinkingmachines/inkling` | 1,048,576 | 8,388,608 | 116,508 | 0.0000012 / 0.000005 |
| `thinkingmachines/inkling-2-mini` | 1,048,576 | 8,388,608 | 116,508 | 0.00000002475 / 0.000000099 |
| `thinkingmachines/inkling-2-small` | 1,048,576 | 8,388,608 | 116,508 | 0.00000019 / 0.0000015 |
| `xiaomi/mimo-v2.6-flash` | 1,048,576 | 8,388,608 | 116,508 | 0.00000014 / 0.00000028 |
| `xiaomi/mimo-v2.6-flash-mopd` | 1,048,576 | 8,388,608 | 116,508 | 0.0000005 / 0.000001 |
| `xiaomi/mimo-v2.6-pro` | 1,048,576 | 8,388,608 | 116,508 | 0.000000435 / 0.00000087 |
| `xiaomi/mimo-v2.6-pro-ultraspeed` | 1,048,576 | 8,388,608 | 116,508 | 0.00000435 / 0.0000087 |
| `z-ai/glm-5.2` | 1,048,576 | 8,388,608 | 116,508 | 0.000000065 / 0.0000052 |
| `z-ai/glm-5.3` | 1,048,576 | 8,388,608 | 116,508 | 0.0000000774 / 0.000001554 |
| `z-ai/glm-5.3-flash` | 1,048,576 | 8,388,608 | 116,508 | 0.000000075 / 0.00000025 |
| `z-ai/glm-5.3-flash:batch` | 1,048,576 | 8,388,608 | 116,508 | 0.000000023 / 0.000000068 |
| `z-ai/glm-5.3-flash:tee` | 1,048,576 | 8,388,608 | 116,508 | 0.00000008 / 0.0000005 |
| `z-ai/glm-5.3-flashx` | 1,048,576 | 8,388,608 | 116,508 | 0.00000037 / 0.00000125 |
| `z-ai/glm-5.3-flashx-legal` | 1,048,576 | 8,388,608 | 116,508 | 0.00000037 / 0.00000125 |
| `z-ai/glm-5.3:batch` | 1,048,576 | 8,388,608 | 116,508 | 0.00000028 / 0.000001249 |
| `z-ai/glm-5.3:free` | 1,048,576 | 8,388,608 | 116,508 | 0 / 0 |
| `z-ai/glm-5.3:tee` | 1,048,576 | 8,388,608 | 116,508 | 0.0000018 / 0.00000575 |
| `z-ai/glm-5.4` | 1,048,576 | 8,388,608 | 116,508 | 0.0000014 / 0.0000044 |
| `~deepseek/deepseek-flash-latest` | 1,048,576 | 8,388,608 | 116,508 | 0.00000015 / 0.0000006 |
| `~deepseek/deepseek-flash-latest:tee` | 1,048,576 | 8,388,608 | 116,508 | 0.00000021 / 0.0000011 |
| `~deepseek/deepseek-pro-latest` | 1,048,576 | 8,388,608 | 116,508 | 0.00000132 / 0.00000396 |
| `~deepseek/deepseek-v4-flash-latest` | 1,048,576 | 8,388,608 | 116,508 | 0.00000006 / 0.00000018 |
| `~google/gemini-carbon-latest` | 1,048,576 | 8,388,608 | 116,508 | 0.000004 / 0.00002 |
| `~google/gemini-flash-latest` | 1,048,576 | 8,388,608 | 116,508 | 0.0000015 / 0.0000075 |
| `~google/gemini-helium-latest` | 1,048,576 | 8,388,608 | 116,508 | 0.0000015 / 0.0000075 |
| `~google/gemini-neon-latest` | 1,048,576 | 8,388,608 | 116,508 | 0.000003 / 0.000015 |
| `~google/gemini-pro-latest` | 1,048,576 | 8,388,608 | 116,508 | 0.000004 / 0.00002 |
| `~moonshotai/kimi-latest` | 1,048,576 | 8,388,608 | 116,508 | 0.000000192 / 0.0000159 |
| `~moonshotai/kimi-pro-latest` | 1,048,576 | 8,388,608 | 116,508 | 0.0000003 / 0.000008 |
| `~moonshotai/kimi-pro-latest:tee` | 1,048,576 | 8,388,608 | 116,508 | 0.0000027 / 0.0000135 |
| `~z-ai/glm-flash-latest` | 1,048,576 | 8,388,608 | 116,508 | 0.000000075 / 0.00000025 |
| `~z-ai/glm-flash-latest:tee` | 1,048,576 | 8,388,608 | 116,508 | 0.00000008 / 0.0000005 |
| `~z-ai/glm-latest` | 1,048,576 | 8,388,608 | 116,508 | 0.0000014 / 0.0000044 |
| `~z-ai/glm-latest:free` | 1,048,576 | 8,388,608 | 116,508 | 0 / 0 |
| `openai/gpt-4.1` | 1,047,576 | 8,380,608 | 116,397 | 0.000002 / 0.000008 |
| `openai/gpt-4.1-mini` | 1,047,576 | 8,380,608 | 116,397 | 0.0000004 / 0.0000016 |
| `openai/gpt-4.1-mini:batch` | 1,047,576 | 8,380,608 | 116,397 | 0.0000002 / 0.0000008 |
| `openai/gpt-4.1-nano` | 1,047,576 | 8,380,608 | 116,397 | 0.0000001 / 0.0000004 |
| `openai/gpt-4.1:batch` | 1,047,576 | 8,380,608 | 116,397 | 0.000001 / 0.000004 |
| `writer/palmyra-x5` | 1,040,000 | 8,320,000 | 115,555 | 0.0000006 / 0.000006 |
| `baidu/ernie-5.5-flash-preview` | 1,024,000 | 8,192,000 | 113,777 | 0.00000028 / 0.00000113 |
| `baidu/ernie-light-dt-1.0-intl` | 1,024,000 | 8,192,000 | 113,777 | 0.00000113 / 0.00000394 |
| `qwen/qwen3.8-27b` | 1,024,000 | 8,192,000 | 113,777 | 0.00000006 / 0.00000196 |
| `thedrummer/unslopnemo-12b` | 1,024,000 | 8,192,000 | 113,777 | 0.0000004 / 0.0000004 |
| `amazon/nova-2-lite-v1` | 1,000,000 | 8,000,000 | 111,111 | 0.00000033 / 0.00000275 |
| `anthropic/claude-fable-5` | 1,000,000 | 8,000,000 | 111,111 | 0.00001 / 0.00005 |
| `anthropic/claude-fable-5.1` | 1,000,000 | 8,000,000 | 111,111 | 0.00001 / 0.00005 |
| `anthropic/claude-fable-5.1:batch` | 1,000,000 | 8,000,000 | 111,111 | 0.000005 / 0.000025 |
| `anthropic/claude-fable-5.2` | 1,000,000 | 8,000,000 | 111,111 | 0.000008 / 0.00004 |
| `anthropic/claude-fable-5.2:batch` | 1,000,000 | 8,000,000 | 111,111 | 0.000004 / 0.00002 |
| `anthropic/claude-fable-5:batch` | 1,000,000 | 8,000,000 | 111,111 | 0.000005 / 0.000025 |
| `anthropic/claude-haiku-5.5` | 1,000,000 | 8,000,000 | 111,111 | 0.0000001 / 0.0000005 |
| `anthropic/claude-haiku-5.5:batch` | 1,000,000 | 8,000,000 | 111,111 | 0.00000005 / 0.00000025 |
| `anthropic/claude-mythos-5` | 1,000,000 | 8,000,000 | 111,111 | 0.00001 / 0.00005 |
| `anthropic/claude-mythos-5.1` | 1,000,000 | 8,000,000 | 111,111 | 0.00001 / 0.00005 |
| `anthropic/claude-mythos-5.2` | 1,000,000 | 8,000,000 | 111,111 | 0.000008 / 0.00004 |
| `anthropic/claude-opus-4.6` | 1,000,000 | 8,000,000 | 111,111 | 0.000005 / 0.000025 |
| `anthropic/claude-opus-4.6:batch` | 1,000,000 | 8,000,000 | 111,111 | 0.0000025 / 0.0000125 |
| `anthropic/claude-opus-4.7` | 1,000,000 | 8,000,000 | 111,111 | 0.000005 / 0.000025 |
| `anthropic/claude-opus-4.7:batch` | 1,000,000 | 8,000,000 | 111,111 | 0.0000025 / 0.0000125 |
| `anthropic/claude-opus-4.8` | 1,000,000 | 8,000,000 | 111,111 | 0.000005 / 0.000025 |
| `anthropic/claude-opus-4.8:batch` | 1,000,000 | 8,000,000 | 111,111 | 0.0000025 / 0.0000125 |
| `anthropic/claude-opus-5` | 1,000,000 | 8,000,000 | 111,111 | 0.000005 / 0.000025 |
| `anthropic/claude-opus-5.5` | 1,000,000 | 8,000,000 | 111,111 | 0.000004 / 0.00002 |
| `anthropic/claude-opus-5.5:batch` | 1,000,000 | 8,000,000 | 111,111 | 0.000002 / 0.00001 |
| `anthropic/claude-opus-5.6` | 1,000,000 | 8,000,000 | 111,111 | 0.000004 / 0.00002 |
| `anthropic/claude-opus-5.6:batch` | 1,000,000 | 8,000,000 | 111,111 | 0.000002 / 0.00001 |
| `anthropic/claude-opus-5:batch` | 1,000,000 | 8,000,000 | 111,111 | 0.0000025 / 0.0000125 |
| `anthropic/claude-sonnet-4.5` | 1,000,000 | 8,000,000 | 111,111 | 0.000003 / 0.000015 |
| `anthropic/claude-sonnet-4.6` | 1,000,000 | 8,000,000 | 111,111 | 0.000003 / 0.000015 |
| `anthropic/claude-sonnet-4.6:batch` | 1,000,000 | 8,000,000 | 111,111 | 0.0000015 / 0.0000075 |
| `anthropic/claude-sonnet-5` | 1,000,000 | 8,000,000 | 111,111 | 0.000002 / 0.00001 |
| `anthropic/claude-sonnet-5.5` | 1,000,000 | 8,000,000 | 111,111 | 0.000002 / 0.00001 |
| `anthropic/claude-sonnet-5.5:batch` | 1,000,000 | 8,000,000 | 111,111 | 0.000001 / 0.000005 |
| `anthropic/claude-sonnet-5.6` | 1,000,000 | 8,000,000 | 111,111 | 0.000002 / 0.00001 |
| `anthropic/claude-sonnet-5.6:batch` | 1,000,000 | 8,000,000 | 111,111 | 0.000001 / 0.000005 |
| `anthropic/claude-sonnet-5:batch` | 1,000,000 | 8,000,000 | 111,111 | 0.000001 / 0.000005 |
| `nvidia/nemotron-3-ultra-550b-a55b:free` | 1,000,000 | 8,000,000 | 111,111 | 0 / 0 |
| `nvidia/nemotron-3.5-lightning:free` | 1,000,000 | 8,000,000 | 111,111 | 0 / 0 |
| `nvidia/nemotron-3.5-super-vl:free` | 1,000,000 | 8,000,000 | 111,111 | 0 / 0 |
| `nvidia/switchyard` | 1,000,000 | 8,000,000 | 111,111 | -1 / -1 |
| `openrouter/fusion` | 1,000,000 | 8,000,000 | 111,111 | -1 / -1 |
| `qwen/qwen-plus` | 1,000,000 | 8,000,000 | 111,111 | 0.00000026 / 0.00000078 |
| `qwen/qwen3-coder-flash` | 1,000,000 | 8,000,000 | 111,111 | 0.000000195 / 0.000000975 |
| `qwen/qwen3.5-flash-02-23` | 1,000,000 | 8,000,000 | 111,111 | 0.000000065 / 0.00000026 |
| `qwen/qwen3.5-plus-02-15` | 1,000,000 | 8,000,000 | 111,111 | 0.00000026 / 0.00000156 |
| `qwen/qwen3.5-plus-20260420` | 1,000,000 | 8,000,000 | 111,111 | 0.0000003 / 0.0000018 |
| `qwen/qwen3.6-flash` | 1,000,000 | 8,000,000 | 111,111 | 0.0000001875 / 0.000001125 |
| `qwen/qwen3.6-plus` | 1,000,000 | 8,000,000 | 111,111 | 0.000000325 / 0.00000195 |
| `qwen/qwen3.7-flash` | 1,000,000 | 8,000,000 | 111,111 | 0.00000003 / 0.00000013 |
| `qwen/qwen3.7-max` | 1,000,000 | 8,000,000 | 111,111 | 0.000001475 / 0.000004425 |
| `qwen/qwen3.7-plus` | 1,000,000 | 8,000,000 | 111,111 | 0.00000032 / 0.00000128 |
| `qwen/qwen3.8-2.4t-a95b` | 1,000,000 | 8,000,000 | 111,111 | 0.000002 / 0.000006 |
| `qwen/qwen3.8-flash` | 1,000,000 | 8,000,000 | 111,111 | 0.00000015 / 0.00000047 |
| `qwen/qwen3.8-max-0902` | 1,000,000 | 8,000,000 | 111,111 | 0.000002 / 0.000006 |
| `qwen/qwen3.8-max-prime` | 1,000,000 | 8,000,000 | 111,111 | 0.000004 / 0.000012 |
| `qwen/qwen3.8-omni-flash` | 1,000,000 | 8,000,000 | 111,111 | 0.00000015 / 0.00000047 |
| `qwen/qwen4-max` | 1,000,000 | 8,000,000 | 111,111 | 0.000001425 / 0.000004275 |
| `sakana/fugu-max` | 1,000,000 | 8,000,000 | 111,111 | 0.000002 / 0.000006 |
| `sakana/fugu-ultra` | 1,000,000 | 8,000,000 | 111,111 | 0.000005 / 0.00003 |
| `sakana/fugu-ultra-v2` | 1,000,000 | 8,000,000 | 111,111 | 0.000005 / 0.00003 |
| `scaledown/extract` | 1,000,000 | 8,000,000 | 111,111 | 0.00000004 / 0 |
| `scaledown/summarize` | 1,000,000 | 8,000,000 | 111,111 | 0.00000004 / 0 |
| `scaledown/toolcall:free` | 1,000,000 | 8,000,000 | 111,111 | 0 / 0 |
| `typesafe/jev-router` | 1,000,000 | 8,000,000 | 111,111 | -1 / -1 |
| `x-ai/grok-4.3` | 1,000,000 | 8,000,000 | 111,111 | 0.00000125 / 0.0000025 |
| `x-ai/grok-4.3:batch` | 1,000,000 | 8,000,000 | 111,111 | 0.000001 / 0.000002 |
| `z-ai/glm-5.3-prime` | 1,000,000 | 8,000,000 | 111,111 | 0.00000168 / 0.00000528 |
| `~anthropic/claude-fable-latest` | 1,000,000 | 8,000,000 | 111,111 | 0.000008 / 0.00004 |
| `~anthropic/claude-haiku-latest` | 1,000,000 | 8,000,000 | 111,111 | 0.0000001 / 0.0000005 |
| `~anthropic/claude-opus-latest` | 1,000,000 | 8,000,000 | 111,111 | 0.000004 / 0.00002 |
| `~anthropic/claude-sonnet-latest` | 1,000,000 | 8,000,000 | 111,111 | 0.000002 / 0.00001 |
| `meta-llama/llama-4-maverick` | 524,288 | 4,194,304 | 58,254 | 0.00000035 / 0.000001 |
| `minimax/minimax-m3:batch` | 524,288 | 4,194,304 | 58,254 | 0.000000224 / 0.00000088 |
| `thinkingmachines/inkling-2-small:tee` | 524,288 | 4,194,304 | 58,254 | 0.0000003 / 0.000001 |
| `thinkingmachines/inkling-small:batch` | 524,288 | 4,194,304 | 58,254 | 0.00000036 / 0.00000096 |
| `upstage/solar-mini-4-5` | 524,288 | 4,194,304 | 58,254 | 0.00000003 / 0.00000012 |
| `upstage/solar-pro-4-contributor` | 524,288 | 4,194,304 | 58,254 | 0.00000009 / 0.00000036 |
| `upstage/solar-pro4` | 524,288 | 4,194,304 | 58,254 | 0.00000015 / 0.0000006 |
| `x-ai/grok-4.5` | 500,000 | 4,000,000 | 55,555 | 0.000002 / 0.000006 |
| `x-ai/grok-4.6` | 500,000 | 4,000,000 | 55,555 | 0.000002 / 0.000006 |
| `x-ai/grok-4.6:batch` | 500,000 | 4,000,000 | 55,555 | 0.0000016 / 0.0000048 |
| `x-ai/grok-4.7` | 500,000 | 4,000,000 | 55,555 | 0.000002 / 0.000006 |
| `x-ai/grok-4.7:batch` | 500,000 | 4,000,000 | 55,555 | 0.0000016 / 0.0000048 |
| `~x-ai/grok-latest` | 500,000 | 4,000,000 | 55,555 | 0.000002 / 0.000006 |
| `openai/gpt-5` | 400,000 | 3,200,000 | 44,444 | 0.00000125 / 0.00001 |
| `openai/gpt-5-mini` | 400,000 | 3,200,000 | 44,444 | 0.00000025 / 0.000002 |
| `openai/gpt-5-nano` | 400,000 | 3,200,000 | 44,444 | 0.00000005 / 0.0000004 |
| `openai/gpt-5.1` | 400,000 | 3,200,000 | 44,444 | 0.00000125 / 0.00001 |
| `openai/gpt-5.1-codex` | 400,000 | 3,200,000 | 44,444 | 0.00000125 / 0.00001 |
| `openai/gpt-5.1-codex-max` | 400,000 | 3,200,000 | 44,444 | 0.00000125 / 0.00001 |
| `openai/gpt-5.1-codex-mini` | 400,000 | 3,200,000 | 44,444 | 0.00000025 / 0.000002 |
| `openai/gpt-5.1:batch` | 400,000 | 3,200,000 | 44,444 | 0.000000625 / 0.000005 |
| `openai/gpt-5.2` | 400,000 | 3,200,000 | 44,444 | 0.00000175 / 0.000014 |
| `openai/gpt-5.2-codex` | 400,000 | 3,200,000 | 44,444 | 0.00000175 / 0.000014 |
| `openai/gpt-5.2-pro` | 400,000 | 3,200,000 | 44,444 | 0.000021 / 0.000168 |
| `openai/gpt-5.2-pro:batch` | 400,000 | 3,200,000 | 44,444 | 0.0000105 / 0.000084 |
| `openai/gpt-5.2:batch` | 400,000 | 3,200,000 | 44,444 | 0.000000875 / 0.000007 |
| `openai/gpt-5.3-codex` | 400,000 | 3,200,000 | 44,444 | 0.00000175 / 0.000014 |
| `openai/gpt-5.4-mini` | 400,000 | 3,200,000 | 44,444 | 0.00000075 / 0.0000045 |
| `openai/gpt-5.4-mini:batch` | 400,000 | 3,200,000 | 44,444 | 0.000000375 / 0.00000225 |
| `openai/gpt-5.4-nano` | 400,000 | 3,200,000 | 44,444 | 0.0000002 / 0.00000125 |
| `openai/gpt-5.4-nano:batch` | 400,000 | 3,200,000 | 44,444 | 0.0000001 / 0.000000625 |
| `openai/gpt-5.6-cyber` | 400,000 | 3,200,000 | 44,444 | 0.0000125 / 0.000075 |
| `openai/gpt-chat-latest` | 400,000 | 3,200,000 | 44,444 | 0.000005 / 0.00003 |
| `~openai/gpt-mini-latest` | 400,000 | 3,200,000 | 44,444 | 0.00000075 / 0.0000045 |
| `amazon/nova-lite-v1` | 300,000 | 2,400,000 | 33,333 | 0.00000006 / 0.00000024 |
| `amazon/nova-pro-v1` | 300,000 | 2,400,000 | 33,333 | 0.0000008 / 0.0000032 |
| `openai/gpt-5.4-image-2` | 272,000 | 2,176,000 | 30,222 | 0.000008 / 0.000015 |
| `aion-labs/aion-3.5` | 262,144 | 2,097,152 | 29,127 | 0.000003 / 0.000006 |
| `aion-labs/aion-3.5-mini` | 262,144 | 2,097,152 | 29,127 | 0.0000007 / 0.0000014 |
| `bytedance-seed/seed-2-1-turbo` | 262,144 | 2,097,152 | 29,127 | 0.0000005 / 0.0000025 |
| `bytedance-seed/seed-2.0-lite` | 262,144 | 2,097,152 | 29,127 | 0.00000025 / 0.000002 |
| `bytedance-seed/seed-2.0-mini` | 262,144 | 2,097,152 | 29,127 | 0.0000001 / 0.0000004 |
| `elorian/glimpse` | 262,144 | 2,097,152 | 29,127 | 0.0000006 / 0.000003 |
| `google/gemma-4-26b-a4b-it` | 262,144 | 2,097,152 | 29,127 | 0.000000032878 / 0.000000120553 |
| `google/gemma-4-26b-a4b-it:free` | 262,144 | 2,097,152 | 29,127 | 0 / 0 |
| `google/gemma-4-26b-a4b-it:tee` | 262,144 | 2,097,152 | 29,127 | 0.000000032 / 0.000000117 |
| `google/gemma-4-31b-it` | 262,144 | 2,097,152 | 29,127 | 0.000000079 / 0.000000132 |
| `google/gemma-4-31b-it:free` | 262,144 | 2,097,152 | 29,127 | 0 / 0 |
| `google/gemma-4-31b-it:tee` | 262,144 | 2,097,152 | 29,127 | 0.000000095 / 0.00000029 |
| `inclusionai/ling-3.2-air` | 262,144 | 2,097,152 | 29,127 | 0.0000005 / 0.000001 |
| `inclusionai/ling-3.2-flash` | 262,144 | 2,097,152 | 29,127 | 0.0000003 / 0.0000009 |
| `liquid/lfm-3-1.7b` | 262,144 | 2,097,152 | 29,127 | 0.00000008 / 0.0000002 |
| `liquid/lfm-3-1.7b:free` | 262,144 | 2,097,152 | 29,127 | 0 / 0 |
| `mistralai/ministral-14b-2512` | 262,144 | 2,097,152 | 29,127 | 0.0000002 / 0.0000002 |
| `mistralai/ministral-8b-2512` | 262,144 | 2,097,152 | 29,127 | 0.00000015 / 0.00000015 |
| `mistralai/ministral-8b-2512:batch` | 262,144 | 2,097,152 | 29,127 | 0.000000075 / 0.000000075 |
| `mistralai/mistral-large-2512` | 262,144 | 2,097,152 | 29,127 | 0.0000005 / 0.0000015 |
| `mistralai/mistral-large-2512:batch` | 262,144 | 2,097,152 | 29,127 | 0.00000025 / 0.00000075 |
| `mistralai/mistral-medium-3-5` | 262,144 | 2,097,152 | 29,127 | 0.0000015 / 0.0000075 |
| `mistralai/mistral-medium-3-5:batch` | 262,144 | 2,097,152 | 29,127 | 0.00000075 / 0.00000375 |
| `mistralai/mistral-small-2603` | 262,144 | 2,097,152 | 29,127 | 0.00000015 / 0.0000006 |
| `mistralai/mistral-small-2603:batch` | 262,144 | 2,097,152 | 29,127 | 0.000000075 / 0.0000003 |
| `moonshotai/kimi-k2.5` | 262,144 | 2,097,152 | 29,127 | 0.0000006 / 0.000003 |
| `moonshotai/kimi-k2.6` | 262,144 | 2,097,152 | 29,127 | 0.00000065 / 0.00000341 |
| `moonshotai/kimi-k2.7-code` | 262,144 | 2,097,152 | 29,127 | 0.00000063 / 0.0000035 |
| `morph/morph-v3-fast` | 262,144 | 2,097,152 | 29,127 | 0.0000008 / 0.0000012 |
| `morph/morph-v3-large` | 262,144 | 2,097,152 | 29,127 | 0.0000009 / 0.0000019 |
| `morph/morph-v3-large:batch` | 262,144 | 2,097,152 | 29,127 | 0.00000045 / 0.00000095 |
| `motif-technologies/motif-3` | 262,144 | 2,097,152 | 29,127 | 0.0000003 / 0.0000012 |
| `nex-agi/nex-ic` | 262,144 | 2,097,152 | 29,127 | 0.0000006 / 0.0000024 |
| `nvidia/nemotron-3-super-120b-a12b` | 262,144 | 2,097,152 | 29,127 | 0.000000075 / 0.0000004 |
| `nvidia/nemotron-3-ultra-550b-a55b` | 262,144 | 2,097,152 | 29,127 | 0.0000003 / 0.0000012 |
| `nvidia/nemotron-3.5-lightning` | 262,144 | 2,097,152 | 29,127 | 0.00000005 / 0.00000016 |
| `prism-ml/ternary-bonsai-2-27b` | 262,144 | 2,097,152 | 29,127 | 0.000000075 / 0.0000005 |
| `prism-ml/ternary-bonsai-2-9b` | 262,144 | 2,097,152 | 29,127 | 0.00000008 / 0.00000013 |
| `qwen/qwen3-235b-a22b-2507` | 262,144 | 2,097,152 | 29,127 | 0.00000009 / 0.00000055 |
| `qwen/qwen3-30b-a3b-instruct-2507` | 262,144 | 2,097,152 | 29,127 | 0.0000001 / 0.00000032 |
| `qwen/qwen3-30b-a3b-instruct-2507:tee` | 262,144 | 2,097,152 | 29,127 | 0.0000001 / 0.00000032 |
| `qwen/qwen3-coder` | 262,144 | 2,097,152 | 29,127 | 0.0000003 / 0.000001 |
| `qwen/qwen3-coder-30b-a3b-instruct` | 262,144 | 2,097,152 | 29,127 | 0.00000007 / 0.00000028 |
| `qwen/qwen3-coder-next` | 262,144 | 2,097,152 | 29,127 | 0.00000012 / 0.0000008 |
| `qwen/qwen3-coder-next:tee` | 262,144 | 2,097,152 | 29,127 | 0.00000011 / 0.0000008 |
| `qwen/qwen3-next-80b-a3b-instruct` | 262,144 | 2,097,152 | 29,127 | 0.00000009 / 0.0000011 |
| `qwen/qwen3-vl-235b-a22b-instruct` | 262,144 | 2,097,152 | 29,127 | 0.00000021 / 0.0000019 |
| `qwen/qwen3-vl-30b-a3b-instruct` | 262,144 | 2,097,152 | 29,127 | 0.00000015 / 0.0000006 |
| `qwen/qwen3-vl-30b-a3b-instruct:tee` | 262,144 | 2,097,152 | 29,127 | 0.00000017 / 0.00000065 |
| `qwen/qwen3-vl-8b-instruct` | 262,144 | 2,097,152 | 29,127 | 0.00000025 / 0.00000075 |
| `qwen/qwen3.5-122b-a10b` | 262,144 | 2,097,152 | 29,127 | 0.00000026 / 0.00000208 |
| `qwen/qwen3.5-27b` | 262,144 | 2,097,152 | 29,127 | 0.000000195 / 0.00000156 |
| `qwen/qwen3.5-27b:tee` | 262,144 | 2,097,152 | 29,127 | 0.000000225 / 0.00000188 |
| `qwen/qwen3.5-35b-a3b` | 262,144 | 2,097,152 | 29,127 | 0.00000014 / 0.000001 |
| `qwen/qwen3.5-397b-a17b` | 262,144 | 2,097,152 | 29,127 | 0.0000005 / 0.0000036 |
| `qwen/qwen3.5-9b` | 262,144 | 2,097,152 | 29,127 | 0.000000085 / 0.000000125 |
| `qwen/qwen3.6-27b` | 262,144 | 2,097,152 | 29,127 | 0.00000032 / 0.0000032 |
| `qwen/qwen3.6-27b:tee` | 262,144 | 2,097,152 | 29,127 | 0.00000031 / 0.00000304 |
| `qwen/qwen3.6-35b-a3b` | 262,144 | 2,097,152 | 29,127 | 0.00000012 / 0.0000009 |
| `qwen/qwen3.7-plus:batch` | 262,144 | 2,097,152 | 29,127 | 0.00000023 / 0.00000092 |
| `qwen/qwen3.8-27b:batch` | 262,144 | 2,097,152 | 29,127 | 0.00000012 / 0.0000015 |
| `qwen/qwen3.8-27b:tee` | 262,144 | 2,097,152 | 29,127 | 0.00000004 / 0.00000125 |
| `qwen/qwen3.8-max-0902:batch` | 262,144 | 2,097,152 | 29,127 | 0.00000115 / 0.00000345 |
| `radixark/daisyrose-27b` | 262,144 | 2,097,152 | 29,127 | 0.0000002 / 0.0000025 |
| `recursive/flint-v1.1:free` | 262,144 | 2,097,152 | 29,127 | 0 / 0 |
| `sakana/sakana-namazu` | 262,144 | 2,097,152 | 29,127 | 0.0000019 / 0.000006 |
| `thinkingmachines/inkling-2-mini:tee` | 262,144 | 2,097,152 | 29,127 | 0.00000006 / 0.00000024 |
| `z-ai/glm-5.4:tee` | 262,144 | 2,097,152 | 29,127 | 0.0000014 / 0.0000044 |
| `~recursive/flint-latest:free` | 262,144 | 2,097,152 | 29,127 | 0 / 0 |
| `~unbiased/pareto-latest` | 262,144 | 2,097,152 | 29,127 | -1 / -1 |
| `~z-ai/glm-latest:tee` | 262,144 | 2,097,152 | 29,127 | 0.0000014 / 0.0000044 |
| `kt/midm-k-3.0-pro` | 261,795 | 2,094,360 | 29,088 | 0.0000002 / 0.0000008 |
| `cohere/command-a` | 256,000 | 2,048,000 | 28,444 | 0.0000025 / 0.00001 |
| `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free` | 256,000 | 2,048,000 | 28,444 | 0 / 0 |
| `relace/relace-apply-3` | 256,000 | 2,048,000 | 28,444 | 0.00000085 / 0.00000125 |
| `relace/relace-search` | 256,000 | 2,048,000 | 28,444 | 0.000001 / 0.000003 |
| `stepfun/step-3.7-flash` | 256,000 | 2,048,000 | 28,444 | 0.0000002 / 0.00000115 |
| `z-ai/glm-5` | 204,800 | 1,638,400 | 22,755 | 0.0000006 / 0.00000192 |
| `z-ai/glm-5.1` | 204,800 | 1,638,400 | 22,755 | 0.00000195 / 0.0000062 |
| `z-ai/glm-4.6` | 202,752 | 1,622,016 | 22,528 | 0.0000005 / 0.000002 |
| `z-ai/glm-4.7` | 202,752 | 1,622,016 | 22,528 | 0.0000004 / 0.00000175 |
| `z-ai/glm-5.1:tee` | 202,752 | 1,622,016 | 22,528 | 0.00000195 / 0.0000062 |
| `z-ai/glm-5v-turbo` | 202,752 | 1,622,016 | 22,528 | 0.0000012 / 0.000004 |
| `anthropic/claude-haiku-4.5` | 200,000 | 1,600,000 | 22,222 | 0.000001 / 0.000005 |
| `anthropic/claude-haiku-4.5:batch` | 200,000 | 1,600,000 | 22,222 | 0.0000005 / 0.0000025 |
| `anthropic/claude-opus-4.1` | 200,000 | 1,600,000 | 22,222 | 0.000015 / 0.000075 |
| `anthropic/claude-opus-4.5` | 200,000 | 1,600,000 | 22,222 | 0.000005 / 0.000025 |
| `anthropic/claude-opus-4.5:batch` | 200,000 | 1,600,000 | 22,222 | 0.0000025 / 0.0000125 |
| `openrouter/free` | 200,000 | 1,600,000 | 22,222 | 0 / 0 |
| `perplexity/sonar-pro` | 200,000 | 1,600,000 | 22,222 | 0.000003 / 0.000015 |
| `perplexity/sonar-pro-search` | 200,000 | 1,600,000 | 22,222 | 0.000003 / 0.000015 |
| `minimax/minimax-m2.7` | 196,608 | 1,572,864 | 21,845 | 0.0000006 / 0.0000018 |
| `cohere/command-a-plus` | 192,000 | 1,536,000 | 21,333 | 0.0000003 / 0.0000015 |
| `deepseek/deepseek-chat` | 163,840 | 1,310,720 | 18,204 | 0.0000002574 / 0.0000010287 |
| `deepseek/deepseek-chat-v3-0324` | 163,840 | 1,310,720 | 18,204 | 0.00000025 / 0.000001 |
| `deepseek/deepseek-chat-v3.1` | 163,840 | 1,310,720 | 18,204 | 0.00000025 / 0.00000095 |
| `deepseek/deepseek-r1-0528` | 163,840 | 1,310,720 | 18,204 | 0.0000005 / 0.00000215 |
| `deepseek/deepseek-v3.1-terminus` | 163,840 | 1,310,720 | 18,204 | 0.00000027 / 0.000001 |
| `deepseek/deepseek-v3.2` | 163,840 | 1,310,720 | 18,204 | 0.00000026 / 0.00000038 |
| `deepseek/deepseek-v3.2-exp` | 163,840 | 1,310,720 | 18,204 | 0.00000027 / 0.00000041 |
| `deepseek/deepseek-v3.2:tee` | 163,840 | 1,310,720 | 18,204 | 0.00000142 / 0.0000047 |
| `meta-llama/llama-guard-4-12b` | 163,840 | 1,310,720 | 18,204 | 0.00000018 / 0.00000018 |
| `aion-labs/aion-2.0` | 131,072 | 1,048,576 | 14,563 | 0.0000008 / 0.0000016 |
| `aion-labs/aion-3.0` | 131,072 | 1,048,576 | 14,563 | 0.000003 / 0.000006 |
| `aion-labs/aion-3.0-mini` | 131,072 | 1,048,576 | 14,563 | 0.0000007 / 0.0000014 |
| `google/gemini-3-pro-image` | 131,072 | 1,048,576 | 14,563 | 0.000002 / 0.000012 |
| `google/gemini-3.1-flash-image` | 131,072 | 1,048,576 | 14,563 | 0.0000005 / 0.000003 |
| `google/gemini-nano-banana-3` | 131,072 | 1,048,576 | 14,563 | 0.0000015 / 0.0000075 |
| `google/gemini-nano-banana-3:batch` | 131,072 | 1,048,576 | 14,563 | 0.00000075 / 0.00000375 |
| `google/gemini-omni-1.1-flash` | 131,072 | 1,048,576 | 14,563 | 0.0000015 / 0.000009 |
| `google/gemini-omni-1.2-flash` | 131,072 | 1,048,576 | 14,563 | 0.0000015 / 0.000009 |
| `google/gemma-3-12b-it` | 131,072 | 1,048,576 | 14,563 | 0.00000005 / 0.00000015 |
| `google/gemma-3-27b-it` | 131,072 | 1,048,576 | 14,563 | 0.00000008 / 0.00000045 |
| `google/gemma-3-4b-it` | 131,072 | 1,048,576 | 14,563 | 0.00000004 / 0.00000005 |
| `ibm-granite/granite-4.2-8b` | 131,072 | 1,048,576 | 14,563 | 0.00000006 / 0.00000015 |
| `inclusionai/lingsante-3.1-air-vl` | 131,072 | 1,048,576 | 14,563 | 0.00000012 / 0.00000036 |
| `meta-llama/llama-3.1-70b-instruct` | 131,072 | 1,048,576 | 14,563 | 0.00000072 / 0.00000072 |
| `meta-llama/llama-3.1-8b-instruct` | 131,072 | 1,048,576 | 14,563 | 0.00000005 / 0.00000008 |
| `meta-llama/llama-3.2-3b-instruct` | 131,072 | 1,048,576 | 14,563 | 0.00000005 / 0.00000033 |
| `meta-llama/llama-3.3-70b-instruct` | 131,072 | 1,048,576 | 14,563 | 0.00000059 / 0.00000079 |
| `meta/muse-glimmer-30b` | 131,072 | 1,048,576 | 14,563 | 0.0000003 / 0.0000012 |
| `meta/muse-glimmer-30b:batch` | 131,072 | 1,048,576 | 14,563 | 0.00000024 / 0.00000096 |
| `mistralai/ministral-3b-2512` | 131,072 | 1,048,576 | 14,563 | 0.0000001 / 0.0000001 |
| `mistralai/mistral-nemo` | 131,072 | 1,048,576 | 14,563 | 0.000000029 / 0.00000003 |
| `mistralai/mistral-nemo:tee` | 131,072 | 1,048,576 | 14,563 | 0.00000003 / 0.00000003 |
| `mistralai/mistral-small-3.2-24b-instruct` | 131,072 | 1,048,576 | 14,563 | 0.000000075 / 0.0000002 |
| `openai/gpt-oss-120b` | 131,072 | 1,048,576 | 14,563 | 0.00000009 / 0.00000036 |
| `openai/gpt-oss-120b:batch` | 131,072 | 1,048,576 | 14,563 | 0.0000000296 / 0.000000136 |
| `openai/gpt-oss-120b:tee` | 131,072 | 1,048,576 | 14,563 | 0.00000012 / 0.0000005 |
| `openai/gpt-oss-20b` | 131,072 | 1,048,576 | 14,563 | 0.00000003 / 0.00000013 |
| `openai/gpt-oss-20b:batch` | 131,072 | 1,048,576 | 14,563 | 0.000000024 / 0.000000112 |
| `openai/gpt-oss-safeguard-20b` | 131,072 | 1,048,576 | 14,563 | 0.00000007 / 0.0000002 |
| `qwen/qwen3-32b` | 131,072 | 1,048,576 | 14,563 | 0.00000008 / 0.00000028 |
| `ricursiveai/ripple-65b-preview` | 131,072 | 1,048,576 | 14,563 | 0.0000002 / 0.0000006 |
| `thedrummer/cydonia-24b-v4.1` | 131,072 | 1,048,576 | 14,563 | 0.0000003 / 0.0000005 |
| `tngtech/deepseek-r1t2-chimera` | 131,072 | 1,048,576 | 14,563 | 0.000001 / 0.000002625 |
| `z-ai/glm-4.5-air` | 131,072 | 1,048,576 | 14,563 | 0.0000002 / 0.0000011 |
| `z-ai/glm-4.6v` | 131,072 | 1,048,576 | 14,563 | 0.0000003 / 0.0000009 |
| `z-ai/glm-4.7-flash` | 131,072 | 1,048,576 | 14,563 | 0.0000000605 / 0.0000004 |
| `amazon/nova-micro-v1` | 128,000 | 1,024,000 | 14,222 | 0.000000035 / 0.00000014 |
| `bytedance/ui-tars-1.5-7b` | 128,000 | 1,024,000 | 14,222 | 0.0000001 / 0.0000002 |
| `cognitivecomputations/dolphin-mistral-24b-venice-edition` | 128,000 | 1,024,000 | 14,222 | 0.0000001 / 0.00000045 |
| `cohere/command-r-08-2024` | 128,000 | 1,024,000 | 14,222 | 0.00000015 / 0.0000006 |
| `cohere/command-r-plus-08-2024` | 128,000 | 1,024,000 | 14,222 | 0.0000025 / 0.00001 |
| `cohere/command-r7b-12-2024` | 128,000 | 1,024,000 | 14,222 | 0.0000000375 / 0.00000015 |
| `inference-net/schematron-v2-small` | 128,000 | 1,024,000 | 14,222 | 0.00000005 / 0.00000023 |
| `inference-net/schematron-v2-turbo` | 128,000 | 1,024,000 | 14,222 | 0.00000003 / 0.00000015 |
| `liquid/lfm-2.5-24b-a2b` | 128,000 | 1,024,000 | 14,222 | 0.00000005 / 0.0000007 |
| `mistralai/mistral-small-3.1-24b-instruct` | 128,000 | 1,024,000 | 14,222 | 0.000000351 / 0.000000555 |
| `mistralai/pixtral-large-2502` | 128,000 | 1,024,000 | 14,222 | 0.000002 / 0.000006 |
| `openai/gpt-4o` | 128,000 | 1,024,000 | 14,222 | 0.0000025 / 0.00001 |
| `openai/gpt-4o-2024-05-13` | 128,000 | 1,024,000 | 14,222 | 0.000005 / 0.000015 |
| `openai/gpt-4o-2024-08-06` | 128,000 | 1,024,000 | 14,222 | 0.0000025 / 0.00001 |
| `openai/gpt-4o-2024-11-20` | 128,000 | 1,024,000 | 14,222 | 0.0000025 / 0.00001 |
| `openai/gpt-4o-mini` | 128,000 | 1,024,000 | 14,222 | 0.00000015 / 0.0000006 |
| `openai/gpt-4o-mini-2024-07-18` | 128,000 | 1,024,000 | 14,222 | 0.00000015 / 0.0000006 |
| `openai/gpt-4o-mini:batch` | 128,000 | 1,024,000 | 14,222 | 0.000000075 / 0.0000003 |
| `openai/gpt-4o:batch` | 128,000 | 1,024,000 | 14,222 | 0.00000125 / 0.000005 |
| `openai/gpt-5.2-chat` | 128,000 | 1,024,000 | 14,222 | 0.00000175 / 0.000014 |
| `openai/gpt-audio` | 128,000 | 1,024,000 | 14,222 | 0.0000025 / 0.00001 |
| `openai/gpt-audio-mini` | 128,000 | 1,024,000 | 14,222 | 0.0000006 / 0.0000024 |
| `openrouter/bodybuilder` | 128,000 | 1,024,000 | 14,222 | -1 / -1 |
| `perplexity/sonar-deep-research` | 128,000 | 1,024,000 | 14,222 | 0.000002 / 0.000008 |
| `perplexity/sonar-reasoning-pro` | 128,000 | 1,024,000 | 14,222 | 0.000002 / 0.000008 |
| `qwen/qwen2.5-vl-72b-instruct` | 128,000 | 1,024,000 | 14,222 | 0.0000008 / 0.000001 |
| `perplexity/sonar` | 127,072 | 1,016,576 | 14,119 | 0.000001 / 0.000001 |
| `scaledown/toolcall-fast` | 100,000 | 800,000 | 11,111 | 0.00000004 / 0 |
| `google/gemini-3.1-flash-lite-image` | 65,536 | 524,288 | 7,281 | 0.00000025 / 0.0000015 |
| `google/gemini-3.1-flash-lite-image:batch` | 65,536 | 524,288 | 7,281 | 0.000000125 / 0.00000075 |
| `google/gemini-nano-banana-2.1` | 65,536 | 524,288 | 7,281 | 0.0000015 / 0.0000075 |
| `google/gemini-nano-banana-2.1:batch` | 65,536 | 524,288 | 7,281 | 0.00000075 / 0.00000375 |
| `minimax/minimax-m2.5` | 65,536 | 524,288 | 7,281 | 0.0000003 / 0.0000012 |
| `rekaai/reka-flash-3` | 65,536 | 524,288 | 7,281 | 0.0000001 / 0.0000002 |
| `qwen/qwen3-14b` | 40,960 | 327,680 | 4,551 | 0.00000012 / 0.00000024 |
| `qwen/qwen3-30b-a3b` | 40,960 | 327,680 | 4,551 | 0.00000012 / 0.0000005 |
| `perceptron/perceptron-mk1.5` | 36,864 | 294,912 | 4,096 | 0.00000015 / 0.0000015 |
| `aion-labs/aion-rp-llama-3.1-8b` | 32,768 | 262,144 | 3,640 | 0.0000008 / 0.0000016 |
| `google/gemini-2.5-flash-image` | 32,768 | 262,144 | 3,640 | 0.0000003 / 0.0000025 |
| `mistralai/mistral-small-24b-instruct-2501` | 32,768 | 262,144 | 3,640 | 0.00000005 / 0.00000008 |
| `mistralai/voxtral-small-24b-2507` | 32,768 | 262,144 | 3,640 | 0.0000001 / 0.0000003 |
| `perceptron/perceptron-mk1` | 32,768 | 262,144 | 3,640 | 0.00000015 / 0.0000015 |
| `qwen/qwen-2.5-72b-instruct` | 32,768 | 262,144 | 3,640 | 0.00000036 / 0.0000004 |
| `qwen/qwen-2.5-coder-32b-instruct` | 32,768 | 262,144 | 3,640 | 0.00000066 / 0.000001 |
| `thedrummer/skyfall-36b-v2` | 32,768 | 262,144 | 3,640 | 0.00000055 / 0.0000008 |
| `juice/juice-1` | 32,000 | 256,000 | 3,555 | 0.000004 / 0.000022 |
| `rekaai/reka-edge` | 16,384 | 131,072 | 1,820 | 0.0000001 / 0.0000001 |
| `google/gemma-2-27b-it` | 8,192 | 65,536 | 910 | 0.00000065 / 0.00000065 |
| `sao10k/l3-lunaris-8b` | 8,192 | 65,536 | 910 | 0.00000004 / 0.00000005 |
| `tencent/hy-mt2-1.8b` | 8,192 | 65,536 | 910 | 0.000000044 / 0.000000177 |
| `tencent/hy-mt2-30b-a3b` | 8,192 | 65,536 | 910 | 0.000000074 / 0.000000295 |
| `tencent/hy-mt2-7b` | 8,192 | 65,536 | 910 | 0.000000074 / 0.000000295 |
| `gryphe/mythomax-l2-13b` | 4,096 | 32,768 | 455 | 0.00000008 / 0.00000011 |

**Census receipt** `694c60d8-067c-81a9-9491-15442aea75c7` — as hexbits `[6, 9, 4, 12, 6, 0, 13, 8, 0, 6, 7, 12, 8, 1, 10, 9, 9, 4, 9, 1, 1, 5, 4, 4, 2, 10, 14, 10, 7, 5, 12, 7]` — recompute it from the same
mirror and it returns, byte for byte. The mirror refreshes from the live feed on every lean run; a model that
enters or leaves the feed enters or leaves this page, re-sealed.
