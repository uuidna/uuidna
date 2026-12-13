#!/usr/bin/env node
// github-audit — the boundary half: asks GitHub through `gh api` and writes lean/github-audit.json, which
// api-leads.ts reads so every finding holds a release. The law lives in src/github-audit.ts.
//
// The owner is the first argument (default uuidna). `gh` reads GH_TOKEN; the workflow's own token reads only its
// repository, so the other repositories answer as unread until a token that may read them is set — unread is
// written down, never dropped.
//
// EXIT CODES MATCH release-live: 0 written with nothing failing, 1 written with findings, 2 nothing could be read.
//
// --issues FILES EACH FINDING AS AN ISSUE and closes the audit's issues whose findings cleared (the plan is
// issuePlan in src/github-audit.ts). The writes use GITHUB_AUDIT_ISSUES_TOKEN when it is set, GH_TOKEN otherwise:
// the audit token is read-only by design, and the workflow's own token may write issues at home. With --issues the
// exit says whether the findings are TRACKED: 0 every finding has its issue, 1 a finding has none, 2 nothing
// could be read. A finding that has its issue is not a second failure of the workflow that filed it.
// --plan prints what --issues would file and close, and writes nothing to GitHub.
import { execFileSync } from 'node:child_process'
import { applyIssuePlan, declinedIn, githubAudit, issuePlan, type ApiAnswer, type Post } from '../github-audit.js'
import { wrArtifact } from '../artifact.js'

const argv = process.argv.slice(2)
const owner = argv.find((a) => !a.startsWith('-')) ?? 'uuidna'
const fileIssues = argv.includes('--issues')
const planOnly = argv.includes('--plan')

const call = (args: string[], env: NodeJS.ProcessEnv = process.env): ApiAnswer => {
  try {
    return JSON.parse(execFileSync('gh', ['api', ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024, env })) as unknown
  } catch (e) {
    const out = String((e as { stdout?: unknown }).stdout ?? '')
    try { return { error: String((JSON.parse(out) as { message?: unknown }).message ?? out) } } catch { const x = e as { stderr?: unknown; message?: unknown }; return { error: String(x.stderr ?? '').trim() || String(x.message ?? e).trim() || 'gh api failed' } }
  }
}
const gh = (path: string): ApiAnswer => call([path])
// -f sends each field as a raw string, so a title or body is never read as a file or a number; no shell is involved
const writeEnv = process.env.GITHUB_AUDIT_ISSUES_TOKEN ? { ...process.env, GH_TOKEN: process.env.GITHUB_AUDIT_ISSUES_TOKEN } : process.env
const send: Post = (method, path, payload) => call(['-X', method, path, ...Object.entries(payload).flatMap(([k, v]) => ['-f', `${k}=${v}`])], writeEnv)

const listed = gh(`orgs/${owner}/repos?per_page=100&type=all`)
if (!Array.isArray(listed)) {
  console.error(`github-audit — the repositories of ${owner} were not listed: ${JSON.stringify(listed)}`)
  process.exit(2)
}
const repos = (listed as { name: string; private: boolean; archived: boolean; default_branch: string }[])
  .filter((r) => !r.archived)
  .map((r) => ({ name: r.name, visibility: r.private ? 'private' : 'public', branch: r.default_branch }))

const audit = await githubAudit(owner, repos, gh)
const seal = wrArtifact('lean/github-audit.json', audit)

console.log(`github-audit — ${owner}: ${repos.length} repositories, ${audit.checked} checks\n`)
for (const r of audit.repos) {
  console.log(`  ${r.repo} (${r.visibility}, ${r.branch})`)
  for (const c of r.checks) console.log(`    ${c.unread ? '·' : c.ok ? '✓' : '✗'} ${c.name}: ${c.measured}`)
}
console.log(`\n  ${audit.failed} failing · ${audit.unread} unread · written lean/github-audit.json · receipt ${JSON.stringify(seal)}`)
if (audit.checked === audit.unread) process.exit(2)
if (!fileIssues && !planOnly) process.exit(audit.failed ? 1 : 0)

// home is the repository this runs in; outside a workflow it is the owner's own repository (uuidna/uuidna)
const home = process.env.GITHUB_REPOSITORY?.split('/')[1] ?? owner
const first = issuePlan(audit, home)
// closed issues are read only for the repositories something is about to be filed in, and at home
const declined = new Set([...new Set([home, ...first.file.map((i) => i.repo)])].flatMap((repo) => (first.file.length ? declinedIn(gh(`repos/${owner}/${repo}/issues?state=closed&per_page=100`)) : [])))
const plan = issuePlan(audit, home, declined)
if (planOnly) {
  console.log(`\n  issues, planned and not written — ${plan.file.length} to file · ${plan.close.length} to close · ${first.file.length - plan.file.length} left closed as not planned`)
  for (const i of plan.file) console.log(`    + ${owner}/${i.repo} · ${i.title}`)
  for (const c of plan.close) console.log(`    ✓ ${owner}/${c.repo}#${c.number} · ${c.title} (${c.because})`)
  for (const line of plan.unfiled) console.log(`    ✗ unfiled · ${line}`)
  process.exit(audit.failed ? 1 : 0)
}
const run = process.env.GITHUB_RUN_ID ? `\n\nFiled by ${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}.` : ''
const done = await applyIssuePlan(owner, home, plan, send, run)
console.log(`\n  issues — ${done.filed.length} filed · ${done.closed.length} closed · ${done.failed.length} refused · ${first.file.length - plan.file.length} left closed as not planned`)
for (const line of done.filed) console.log(`    + ${line}`)
for (const line of done.closed) console.log(`    ✓ ${line}`)
for (const line of done.failed) console.log(`    ✗ ${line}`)
for (const line of plan.unfiled) console.log(`    ✗ unfiled · ${line}`)
process.exit(done.failed.length || plan.unfiled.length ? 1 : 0)
