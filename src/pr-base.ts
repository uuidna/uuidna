// pr-base — THE BRANCH A PULL REQUEST TARGETS IS THE ONE ITS HEAD WAS CUT FROM. open-pr typed `--base main`, so a branch
// stacked on another (cut from hook-chain while uuidna/uuidna#30 is open) carried every commit of its base beside its
// own. git records the base when the branch is cut with --track: branch.<name>.merge. Pure: the caller reads the config.

/** prBaseOf(merge, branch) → the base for branch's pull request: the branch its `branch.<name>.merge` names, or main
 *  when it names nothing, or names the branch itself */
export function prBaseOf(merge: string, branch: string): string {
  const base = merge.trim().replace(/^refs\/heads\//, '')
  return base && base !== branch ? base : 'main'
}
