// land-messages — WHAT land'S AND reconcile'S OWN COMMITS SAY, as paragraphs, one `git commit -m` each. They typed "Backed by theorem
// two_coins" (110 − 108 = 2) so the commit-msg gate would sign them, though no statement of that theorem reaches a
// drain or a receipt. They now declare the absence (src/sign.ts NO_LEAN_MEANING), which the gate signs as exactly that.

/** what a commit of the derived layer declares: land's drain and reconcile's own commit carry the same files */
export const DERIVED_LAYER_DECLARATION = 'No Lean meaning: no theorem decides that the files this commit carries are what the generators re-derive.'

/** the drain commit: what reconcile --derive-only re-derived, committed before the mint */
export const LAND_DRAIN_MESSAGE: readonly string[] = [
  'Land: heal, re-derive and seal what the drain owns — gate-clean, unattended.',
  DERIVED_LAYER_DECLARATION,
]

/** reconcile's commit when no message is given: the derived layer re-derived and the heartbeats synced */
export const RECONCILE_MESSAGE: readonly string[] = [
  'Reconcile: regenerate the derived layer + sync heartbeats to the ledger.',
  DERIVED_LAYER_DECLARATION,
]

/** the receipt commit: gate-receipt.json, minted over a clean worktree of HEAD */
export const LAND_RECEIPT_MESSAGE: readonly string[] = [
  'Land: the receipt, minted over a clean worktree of HEAD.',
  'No Lean meaning: a receipt commit carries the gate receipt of the tree it was minted over; no theorem decides it.',
]
