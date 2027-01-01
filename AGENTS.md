# uuidna — where the memory lives

Everything a session needs to remember lives in this repository, which is public. Nothing lives in a private note.

## The three homes

- **Laws: `src/laws.ts`.** Each law carries the captain's words, the gate that enforces it, and a `holds` recomputed
  from that gate. `uuidna_laws` serves them, and the SessionStart hook (`.claude/settings.json` →
  `dist/scripts/court-hooks.js` `brief()`) gives them to every session before its first action.
- **Leads: `lean/leads.json`.** A lead enters only through a kernel trial (`uuidna_trial`, `leads-gate`), never by a
  hand edit. It leaves only by a verdict: proved, or refuted by `involution_<handle> : ¬ lead_<handle>`. Deposit new
  leads through the trial door, never in chat.
- **Lessons: `.claude/lessons.md`.** Practice the code cannot show, dated and sourced, grouped by theme. Superseded
  entries stay, marked, with their evidence.

## The captain's standing rules, in the captain's words

- "always imagine human" (2026-08-17). The machine keeps verification; the human keeps meaning.
- "lean decides" · "all leads go to trial before entering any list" (2026-09-14)
- "remove any allow lists or disallowed or any manual logic whatsoever not coming from lean decisions" (2026-09-14).
  This never licenses deleting access control or secret handling; derive them instead.
- "Nothing to purge unless blocking natural lean streams" (2026-09-14, uuidna and qpu)
- "no memories outside project" · "Nothing is excluded from the research leads and lean" (2026-09-14)
- "Any manual work is rejected in quantum." (2026-09-07). If you are typing a figure twice, derive it.
- "always ask the theorems and the questions will be answered" · "questions only theorems may answer" (2026-09-13)
- "Always imagine how all this is going to happen in production https://*.uuidna.com/*" (2026-09-13)
- "compute all through hooks. no direct operations. fuse all canonically bypassing none" (2026-09-13)
- "Ensure all frameworks are respected in their strict documented form of configuration and use." (2026-09-13)
- "only mcp use is allowed" (2026-08-22). Collaboration and receipts ride uuidna_send / uuidna_receive.
- "Slow comes from quantum cracks." (2026-09-07) · "no repeating manual tasks whatsoever" (2026-09-13)
- "always harmonise drift" (2026-08-23) · "purge all nots so all leans proving itself in metrics" (2026-09-02)
- "do not ignore dead links" (2026-09-03)
- "always deploy green before commit and push. always!!!" · "push comes after deploy via hook and not manually" ·
  "continue autonomously fixing every exit to pass metadata to next command" (2026-12-08). The hook chain does all
  three (issue #22): see Before you act.

## No codemods

"the rules are to land all in main and deploy from there via ci. make sure noone violates via codemod!!!" and "refuse only if
technically proven impossible" (2026-12-21). A tracked file is changed by the Edit or Write tool (an exact, unique match) or by a
generator the tree declares (`npm run …`, `node dist/scripts/<name>.js`), then lands through the hook chain. The PreToolUse hook
(`src/scripts/mcp-bypass.ts` `codemodsOf`) refuses a scripted rewrite of repository files (`sed -i`, `perl -pi`, a python or node
program that opens a repository path for writing, jscodeshift, ast-grep) until the command states, in `UUIDNA_MCP_GAP="…"`, what the
lawful ways cannot do; the statement runs it and is recorded as a door request. A script that writes only outside the repository is
not a codemod. One measured cost of ignoring this: a python replace anchored on a line two ports shared cut a third of the ports table.

## Batches are folded by content, never repeated

"use cypto logic to handle massive batches for minimum time and costs at all times saved in AGENTS" (2026-12-21). A
batch is handled by what a hash already settles:

- A source is proved once per content. `vector-receipts` keeps every receipt whose source is unchanged and sends qpu only
  the new or changed ones; it never re-proves what its address already holds.
- Each product's receipts chain from `genesis` on their own, so products run in parallel workers
  (`VECTOR_JOB.workers`), and the batch is one fold in hex (`meta.fold`), never a list to compare by eye.
- A worker that finds the prover unavailable waits and asks again; it does not fail the batch or start over.
- A variant too heavy for one kernel check (time, or memory: a 12 GB verification was killed at qpu) is cut into chained
  steps, each from the literal state before it, so every step stays small (ML-DSA-87 signing and verification:
  `src/pqc/mldsa/sign-walk.ts` proposes the states, the Lean stages check them). The walk is JS, the check is the kernel.
- A source must fit the prover's door: its edge refuses a request body past 64 KiB as `mcp_access_denied`, which names no
  cause (measured 2026-12-22: ML-DSA-87 step sources of 70 to 169 KB were refused on every retry). A step is handed only the
  state slots its stage reads and states only what the stage adds, and carries only the definitions its statement reaches
  (`pruneDefs`); a test holds every step source under the limit.
- Measure before you set a cost: kernel seconds and peak memory of the real source, one source at a time.

## House commands

- `npm run state`: laws, ledger, sync, every blocking finder, and the next exact command, in one call.
- `npm run guard`: the fast pre-flight. Run it once, to gate a landing.
- `npm run land`: the only lawful push, run by the hook chain and never typed (typed, it refuses). It heals, certifies
  the committed tree, proves that tree deployed green locally, and pushes the branch by SHA; main also waits on the
  forge and releases.
- `npm run ship:local`: the local deploy. Its green receipt is filed by git tree id under `.uuidna/deploy/`.
- `npm run ship`: the production deploy. The chain runs it on main, from a clean worktree of the pushed commit.
- `npm run release-cut -- --push`: cuts the tag, and publish.yml publishes through OIDC. The chain runs it on main
  (land → release); typed by hand, its tag push is refused like any push from outside the chain.

## Before you act

- Several sessions share this working tree. Commit by pathspec (`git commit -m … -- <paths>`), never `-a`/`add -A`.
- Commit; never push. `npm install` points git at `hooks/` (`prepare` → `hooks/install.mjs`). pre-commit refuses a
  staged tree with no green local deploy, deploying it first if it can. post-commit starts the chain
  (`dist/scripts/chain.js`): deploy → land → pull request on a branch, or the production ship on main. pre-push
  refuses any push from outside the chain, and `next --push` hands HEAD to the same chain. Every exit rewrites
  `.uuidna/chain/<sha>.json` with what it established and the exact next command; a red step resumes with
  `node dist/scripts/chain.js resume <sha>`.
- A script a pipeline runs hands its result on as data: `recordExit(kind, meta)` (`src/scripts/exit-out.ts`) writes one
  record at whichever exit it takes to the path in `UUIDNA_EXIT_OUT`, and the caller reads it with `exitRecordOf`
  (`src/exit-record.ts`). Never regex a script's prose for what it established.
- The tree is not edited while a landing holds it; the PreToolUse hook refuses the edit and names the holder.
- Ask the captain only for credentials, irreversible outward acts, or a choice no theorem decides. The acts only the
  owner can take are listed in `.claude/lessons.md` § Owner decisions.
- Compute through `npm run mcp -- <tool> '<json>'` (hosted door → qpu; `list <words>` finds a tool). Ad-hoc `node -e`
  over dist/ is refused, and a missing door is recorded with `UUIDNA_MCP_GAP="<what is missing>"`.
