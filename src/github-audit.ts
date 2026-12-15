// github-audit — ASK GITHUB WHAT IT HOLDS AGAINST EVERY REPOSITORY OF THE OWNER.
//
// (the captain, 2026-11-09: "automate github audits like issues PR and whatever gh allows")
//
// Every other gate reads this filesystem; an open issue, a pull request nobody reviewed, a code-scanning alert, a
// workflow that fails on the default branch and an unprotected main all live on GitHub, where no local read reaches.
// Measured before this was written (2026-11-09, uuidna/*): qpu 100+ open code-scanning alerts, uuidna 22 Dependabot
// alerts, 12 failing workflows across 6 repositories, 6 of 7 default branches unprotected, and no door that asked.
//
// THE API IS INJECTED so the law is tested with no network: `api(path)` returns the parsed answer, or `{ error }`
// with GitHub's own message. A feature GitHub reports as disabled ("Dependabot alerts are disabled", "Advanced
// Security must be enabled", "no analysis found") is a FINDING, never an empty list: a repository that does not look
// for alerts and a repository with none return the same zero. Any other error is UNREAD, and unread is not clean.
//
// NO TIMESTAMP is written, for the reason api-leads.ts gives: the artefact must regenerate byte for byte.

export type ApiAnswer = unknown | { error: string }
export type Api = (path: string) => ApiAnswer | Promise<ApiAnswer>
export type AuditCheck = {
  name: string
  ok: boolean
  unread?: boolean
  measured: string
  why: string
  items?: readonly string[]
}
export type RepoAudit = { repo: string; visibility: string; branch: string; checks: AuditCheck[] }
export type GithubAudit = { owner: string; repos: RepoAudit[]; checked: number; failed: number; unread: number }

const isError = (a: ApiAnswer): a is { error: string } => typeof a === 'object' && a !== null && typeof (a as { error?: unknown }).error === 'string'
const list = (a: ApiAnswer): Record<string, unknown>[] => (Array.isArray(a) ? (a as Record<string, unknown>[]) : [])
const DISABLED = /disabled|must be enabled|no analysis found|not enabled/i

// the counts grouped by one key, largest first, ties by name, so the artefact is stable
const tally = (rows: readonly Record<string, unknown>[], key: (r: Record<string, unknown>) => string): string[] => {
  const n = new Map<string, number>()
  for (const r of rows) n.set(key(r), (n.get(key(r)) ?? 0) + 1)
  return [...n].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([k, c]) => `${c} × ${k}`)
}

const alertCheck = (name: string, answer: ApiAnswer, key: (r: Record<string, unknown>) => string, cure: string): AuditCheck => {
  if (isError(answer)) {
    return DISABLED.test(answer.error)
      ? { name, ok: false, measured: answer.error, why: `turn ${name} on for this repository, or record why it stays off` }
      : { name, ok: false, unread: true, measured: answer.error, why: 'GitHub did not answer this question, so nothing was learned; re-run with a token that may read it' }
  }
  const rows = list(answer)
  return rows.length === 0
    ? { name, ok: true, measured: 'no open alerts', why: '' }
    : { name, ok: false, measured: `${rows.length} open`, why: cure, items: tally(rows, key) }
}

export const auditRepo = async (owner: string, repo: string, visibility: string, branch: string, api: Api): Promise<RepoAudit> => {
  const at = `repos/${owner}/${repo}`
  const [issues, pulls, dependabot, codeScanning, secretScanning, runs, protection] = await Promise.all([
    api(`${at}/issues?state=open&per_page=100`),
    api(`${at}/pulls?state=open&per_page=100`),
    api(`${at}/dependabot/alerts?state=open&per_page=100`),
    api(`${at}/code-scanning/alerts?state=open&per_page=100`),
    api(`${at}/secret-scanning/alerts?state=open&per_page=100`),
    api(`${at}/actions/runs?branch=${branch}&per_page=100`),
    api(`${at}/branches/${branch}/protection`),
  ])
  const checks: AuditCheck[] = []

  if (isError(issues)) checks.push({ name: 'issues', ok: false, unread: true, measured: issues.error, why: 'the issues were not read; re-run with a token that may read them' })
  else {
    const open = list(issues).filter((i) => !i.pull_request).sort((a, b) => Number(a.number) - Number(b.number))
    checks.push(open.length
      ? { name: 'issues', ok: false, measured: `${open.length} open`, why: 'answer each issue, or close it with the reason', items: open.map((i) => `#${i.number} ${String(i.title)}`) }
      : { name: 'issues', ok: true, measured: 'none open', why: '' })
  }

  if (isError(pulls)) checks.push({ name: 'pull requests', ok: false, unread: true, measured: pulls.error, why: 'the pull requests were not read; re-run with a token that may read them' })
  else {
    const open = list(pulls).sort((a, b) => Number(a.number) - Number(b.number))
    checks.push(open.length
      ? { name: 'pull requests', ok: false, measured: `${open.length} open`, why: 'review and merge each, or close it with the reason', items: open.map((p) => `#${p.number} ${String(p.title)}${p.draft ? ' (draft)' : ''} by ${String((p.user as { login?: string } | null)?.login ?? '?')}`) }
      : { name: 'pull requests', ok: true, measured: 'none open', why: '' })
  }

  checks.push(alertCheck('Dependabot alerts', dependabot, (a) => `${String((a.security_advisory as { severity?: string } | null)?.severity ?? '?')} ${String((a.dependency as { package?: { name?: string } } | null)?.package?.name ?? '?')}`, 'upgrade the vulnerable dependencies, or dismiss each alert with its reason'))
  checks.push(alertCheck('code scanning', codeScanning, (a) => `${String((a.rule as { severity?: string } | null)?.severity ?? '?')} ${String((a.rule as { id?: string } | null)?.id ?? '?')}`, 'fix each rule the scanner flags, or dismiss each alert with its reason'))
  checks.push(alertCheck('secret scanning', secretScanning, (a) => String(a.secret_type_display_name ?? a.secret_type ?? '?'), 'revoke each exposed secret at its issuer, then resolve the alert'))

  if (isError(runs)) checks.push({ name: 'workflows on the default branch', ok: false, unread: true, measured: runs.error, why: 'the workflow runs were not read; re-run with a token that may read Actions' })
  else {
    // the newest run of each workflow decides it: GitHub lists runs newest first. Keyed by workflow_id, never by the
    // run's name — a workflow with a dynamic run-name gives every run a different name (lean read "5 of 92" by name)
    const latest = new Map<string, Record<string, unknown>>()
    for (const r of list((runs as { workflow_runs?: unknown }).workflow_runs)) {
      const id = String(r.workflow_id ?? r.path ?? r.name)
      if (!latest.has(id)) latest.set(id, r)
    }
    const failing = [...latest.values()].filter((r) => r.conclusion === 'failure').map((r) => String(r.path ?? r.name)).sort()
    checks.push(failing.length
      ? { name: 'workflows on the default branch', ok: false, measured: `${failing.length} of ${latest.size} failing on ${branch}`, why: 'make each workflow pass on the default branch, or remove it', items: failing }
      : { name: 'workflows on the default branch', ok: true, measured: `${latest.size} workflow(s), none failing on ${branch}`, why: '' })
  }

  if (isError(protection)) {
    checks.push(/not protected/i.test(protection.error)
      ? { name: 'branch protection', ok: false, measured: `${branch} is not protected`, why: `protect ${branch} (required checks, no force-push), or record why it stays open` }
      // GitHub answered: the plan does not offer protection for a private repository, which is a finding, not silence
      : /upgrade to github pro|make this repository public/i.test(protection.error)
        ? { name: 'branch protection', ok: false, measured: `${branch} cannot be protected on the current plan`, why: 'upgrade the plan, make the repository public, or record why the branch stays unprotected' }
        : { name: 'branch protection', ok: false, unread: true, measured: protection.error, why: 'branch protection was not read; it needs a token with admin read on the repository' })
  } else checks.push({ name: 'branch protection', ok: true, measured: `${branch} is protected`, why: '' })

  return { repo, visibility, branch, checks }
}

export const githubAudit = async (owner: string, repos: readonly { name: string; visibility: string; branch: string }[], api: Api): Promise<GithubAudit> => {
  const audited = await Promise.all([...repos].sort((a, b) => a.name.localeCompare(b.name)).map((r) => auditRepo(owner, r.name, r.visibility, r.branch, api)))
  const all = audited.flatMap((r) => r.checks)
  return { owner, repos: audited, checked: all.length, failed: all.filter((c) => !c.ok && !c.unread).length, unread: all.filter((c) => c.unread).length }
}

// ── FINDINGS BECOME ISSUES (the captain, 2026-12-05: "update the pipeline to catch and fix them immediately").
//
// The artefact alone told nobody. It is written at the end of the research desk, behind every step that can fail, so
// while that desk was red it went stale: next.yml failed twice a day from 2026-11-28 and research.yml from 2026-12-02
// with lean/github-audit.json last refreshed on 2026-11-09. An issue is what GitHub itself notifies about, assigns,
// and closes with the commit that fixes it, so each finding the audit READ as failing becomes one issue in the
// repository it concerns.
//
// THE TITLE IS THE KEY. It names the repository, the check and, for a workflow, the file, and carries no count, so the
// same finding keeps the same title while it lasts and is never filed twice: the open issues the audit has just read
// are compared by title. Open issues and open pull requests are not filed as issues (they already are what an issue
// would be, and an issue about open issues would count itself). An unread check files nothing and closes nothing.
// An audit issue closed as "not planned" is the recorded reason a finding stays; it is not filed again.
//
// NOTHING IS FILED ON WHAT WAS NOT READ. GitHub answers one page of open issues and pull requests together; a full
// page may hide the audit's own issue, and filing then would file the same finding again on every run. Where a
// repository's page is full the finding is named as unfiled and the run fails; where its issues were not read at
// all, the finding is filed at home, whose open issues were.
export type AuditIssue = { repo: string; title: string; body: string }
export type IssueClose = { repo: string; number: number; title: string; because: string }
export type IssuePlan = { file: AuditIssue[]; close: IssueClose[]; unfiled: string[] }
export type Post = (method: 'POST' | 'PATCH', path: string, payload: Record<string, string>) => ApiAnswer | Promise<ApiAnswer>

const PREFIX = 'github-audit: '
const PER_ITEM = 'workflows on the default branch'
const ALREADY_ISSUES = new Set(['issues', 'pull requests'])
const PAGE = 100

/** issueTitle(repo, check, item?) → the stable title of one finding */
export const issueTitle = (repo: string, check: string, item?: string): string => `${PREFIX}${repo} — ${check}${item === undefined ? '' : `: ${item}`}`

const bodyOf = (owner: string, r: RepoAudit, c: AuditCheck, item?: string): string => [
  `What GitHub holds against \`${owner}/${r.repo}\` (${r.visibility}, default branch \`${r.branch}\`), read by the audit in \`src/github-audit.ts\` of \`${owner}/${owner}\`.`,
  '',
  item === undefined ? `**${c.name}**: ${c.measured}` : `**${c.name}**: \`${item}\` fails on \`${r.branch}\` (${c.measured})`,
  '',
  `What clears it: ${c.why}.`,
  ...(item === undefined && c.items?.length ? ['', ...c.items.map((i) => `- ${i}`)] : []),
  '',
  'The audit closes this issue when the finding clears. Closed as "not planned", it records that the finding stays, and the audit does not file it again.',
].join('\n')

/** issuePlan(audit, home, declined) → the issues to file and the issues to close. `home` is the repository the audit
 *  runs in, where an issue lands when its own repository refuses the write; `declined` holds the titles of audit
 *  issues closed as not planned */
export const issuePlan = (audit: GithubAudit, home: string, declined: ReadonlySet<string> = new Set()): IssuePlan => {
  const openIn = new Map<string, { number: number; title: string }[]>()
  for (const r of audit.repos) {
    const items = r.checks.find((c) => c.name === 'issues')?.items ?? []
    openIn.set(r.repo, items.flatMap((i) => { const m = /^#(\d+) (.*)$/s.exec(i); return m && m[2]!.startsWith(PREFIX) ? [{ number: Number(m[1]), title: m[2]! }] : [] }))
  }
  const tracked = (repo: string, title: string): boolean => [repo, home].some((at) => (openIn.get(at) ?? []).some((i) => i.title === title))
  const checkOf = (repo: string, name: string): AuditCheck | undefined => audit.repos.find((r) => r.repo === repo)?.checks.find((c) => c.name === name)
  const unreadIssues = (repo: string): boolean => checkOf(repo, 'issues')?.unread === true
  const fullPage = (repo: string): boolean => (checkOf(repo, 'issues')?.items?.length ?? 0) + (checkOf(repo, 'pull requests')?.items?.length ?? 0) >= PAGE

  const findings: AuditIssue[] = []
  for (const r of audit.repos) for (const c of r.checks) {
    if (c.ok || c.unread || ALREADY_ISSUES.has(c.name)) continue
    if (c.name === PER_ITEM) for (const item of c.items ?? []) findings.push({ repo: r.repo, title: issueTitle(r.repo, c.name, item), body: bodyOf(audit.owner, r, c, item) })
    else findings.push({ repo: r.repo, title: issueTitle(r.repo, c.name), body: bodyOf(audit.owner, r, c) })
  }
  const standing = new Set(findings.map((f) => f.title))

  const close: IssueClose[] = []
  for (const [repo, open] of openIn) for (const i of open) {
    if (standing.has(i.title)) continue
    const m = /^(\S+) — (.+)$/s.exec(i.title.slice(PREFIX.length))
    const check = m ? audit.repos.find((r) => r.repo === m[1])?.checks.find((c) => c.name === m[2]!.split(': ')[0]) : undefined
    // closed only on evidence: the check it names was read this run and no longer holds the finding
    if (check && !check.unread) close.push({ repo, number: i.number, title: i.title, because: `${check.name}: ${check.measured}` })
  }
  const file: AuditIssue[] = [], unfiled: string[] = []
  for (const f of findings) {
    if (tracked(f.repo, f.title) || declined.has(f.title)) continue
    const at = unreadIssues(f.repo) ? home : f.repo
    const hidden = [...new Set([at, home])].find((repo) => fullPage(repo) || unreadIssues(repo))
    if (hidden === undefined) file.push({ ...f, repo: at })
    else unfiled.push(`${f.title}: the open issues of ${hidden} were not all read, so filing could file it twice`)
  }
  return { file, close, unfiled }
}

/** declinedIn(closed) → the titles of audit issues closed as not planned, from a repository's closed issues */
export const declinedIn = (closed: ApiAnswer): string[] =>
  list(closed).filter((i) => !i.pull_request && i.state_reason === 'not_planned' && String(i.title).startsWith(PREFIX)).map((i) => String(i.title))

/** applyIssuePlan(owner, home, plan, post, note) → what was filed, closed, and refused. `post` is the injected write,
 *  answering as `api` does; `note` is appended to each new issue's body (the run that filed it) */
export const applyIssuePlan = async (owner: string, home: string, plan: IssuePlan, post: Post, note = ''): Promise<{ filed: string[]; closed: string[]; failed: string[] }> => {
  const filed: string[] = [], closed: string[] = [], failed: string[] = []
  for (const i of plan.file) {
    const payload = { title: i.title, body: i.body + note }
    let at = i.repo
    let answer = await post('POST', `repos/${owner}/${at}/issues`, payload)
    // the token that may write at home often may not write elsewhere: the finding is filed at home rather than lost
    if (isError(answer) && at !== home) { at = home; answer = await post('POST', `repos/${owner}/${at}/issues`, payload) }
    if (isError(answer)) failed.push(`${i.title}: ${answer.error}`)
    else filed.push(`${owner}/${at}#${String((answer as { number?: unknown }).number)} ${i.title}`)
  }
  for (const c of plan.close) {
    const at = `repos/${owner}/${c.repo}/issues/${c.number}`
    const said = await post('POST', `${at}/comments`, { body: `Cleared. The audit now reads ${c.because}.` })
    const answer = isError(said) ? said : await post('PATCH', at, { state: 'closed', state_reason: 'completed' })
    if (isError(answer)) failed.push(`${c.title}: ${answer.error}`)
    else closed.push(`${owner}/${c.repo}#${c.number} ${c.title}`)
  }
  return { filed, closed, failed }
}
