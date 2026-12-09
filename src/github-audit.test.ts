// A disabled feature and a missing permission return the same empty answer if read carelessly; these tests show the
// audit telling them apart, with a fake GitHub that answers exactly as the live API did on 2026-11-09.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from './boundary.js'
import { applyIssuePlan, auditRepo, declinedIn, githubAudit, issuePlan, issueTitle, type Api, type IssuePlan, type Post } from './github-audit.js'

const fake = (answers: Record<string, unknown>): Api => (path) => {
  const hit = Object.keys(answers).find((k) => path.includes(k))
  return hit ? answers[hit] : []
}

test('github-audit: a disabled alert feature is a finding, a refused read is unread, an empty list is clean', async () => {
  const r = await auditRepo('uuidna', 'payload', 'private', 'main', fake({
    '/dependabot/': { error: 'Dependabot alerts are disabled for this repository.' },
    '/code-scanning/': { error: 'Resource not accessible by integration' },
    '/secret-scanning/': [],
    '/protection': { error: 'Branch not protected' },
    '/actions/runs': { workflow_runs: [
      { workflow_id: 1, path: '.github/workflows/deploy.yml', name: 'Land: a', conclusion: 'failure' },
      { workflow_id: 1, path: '.github/workflows/deploy.yml', name: 'Land: b', conclusion: 'success' },
      { workflow_id: 2, path: '.github/workflows/next.yml', name: 'next', conclusion: 'success' },
    ] },
  }))
  const by = Object.fromEntries(r.checks.map((c) => [c.name, c]))
  assert.equal(by['Dependabot alerts']!.ok, false)
  assert.equal(by['Dependabot alerts']!.unread, undefined, 'disabled is a finding, not unread')
  assert.equal(by['code scanning']!.unread, true, 'a refused read is unread')
  assert.equal(by['secret scanning']!.ok, true)
  assert.match(by['branch protection']!.measured, /main is not protected/)
  // the newest run of each workflow decides, keyed by workflow_id though every run carries its own name
  assert.deepEqual(by['workflows on the default branch']!.items, ['.github/workflows/deploy.yml'])
  assert.match(by['workflows on the default branch']!.measured, /1 of 2 failing/)
})

test('github-audit: protection the plan does not offer is a finding, not unread', async () => {
  const r = await auditRepo('uuidna', 'verify', 'private', 'main', fake({ '/protection': { error: 'Upgrade to GitHub Pro or make this repository public to enable this feature.' } }))
  const p = r.checks.find((c) => c.name === 'branch protection')!
  assert.equal(p.unread, undefined)
  assert.match(p.measured, /cannot be protected on the current plan/)
})

test('github-audit: issues exclude pull requests, and alerts are tallied largest first', async () => {
  const r = await auditRepo('uuidna', 'uuidna', 'public', 'main', fake({
    '/issues': [{ number: 2, title: 'b' }, { number: 1, title: 'a' }, { number: 3, title: 'pr', pull_request: {} }],
    '/dependabot/': [
      { security_advisory: { severity: 'high' }, dependency: { package: { name: 'x' } } },
      { security_advisory: { severity: 'low' }, dependency: { package: { name: 'y' } } },
      { security_advisory: { severity: 'high' }, dependency: { package: { name: 'x' } } },
    ],
  }))
  const by = Object.fromEntries(r.checks.map((c) => [c.name, c]))
  assert.deepEqual(by['issues']!.items, ['#1 a', '#2 b'])
  assert.deepEqual(by['Dependabot alerts']!.items, ['2 × high x', '1 × low y'])
})

test('github-audit: repositories are audited in name order, and the totals add up', async () => {
  const a = await githubAudit('uuidna', [{ name: 'b', visibility: 'public', branch: 'main' }, { name: 'a', visibility: 'public', branch: 'main' }], fake({}))
  assert.deepEqual(a.repos.map((r) => r.repo), ['a', 'b'])
  assert.equal(a.checked, 14)
  assert.equal(a.failed + a.unread + a.repos.flatMap((r) => r.checks).filter((c) => c.ok).length, a.checked)
})

// ── FINDINGS BECOME ISSUES. The audit wrote a file nobody was told about: next.yml failed twice a day from 2026-11-28
// and research.yml from 2026-12-02 while lean/github-audit.json sat unrefreshed behind the step that failed. An
// issue is the thing GitHub itself notifies about, assigns, and closes with the commit that fixes it.
const QPU = {
  '/issues': [{ number: 7, title: 'a question from a reader' }, { number: 9, title: 'a pull request', pull_request: {} }],
  '/pulls': [{ number: 9, title: 'a pull request', user: { login: 'x' } }],
  '/dependabot/': [{ security_advisory: { severity: 'high' }, dependency: { package: { name: 'undici' } } }],
  '/code-scanning/': { error: 'Resource not accessible by integration' },
  '/protection': { error: 'Branch not protected' },
  '/actions/runs': { workflow_runs: [
    { workflow_id: 1, path: '.github/workflows/factor.yml', conclusion: 'failure' },
    { workflow_id: 2, path: '.github/workflows/cron.yml', conclusion: 'failure' },
    { workflow_id: 3, path: '.github/workflows/land.yml', conclusion: 'success' },
  ] },
}
const only = (repo: string, answers: Record<string, unknown>): Api => (path) => (path.includes(`/${repo}/`) ? fake(answers)(path) : [])
const two = [{ name: 'qpu', visibility: 'public', branch: 'main' }, { name: 'uuidna', visibility: 'public', branch: 'main' }]
const WORKFLOWS = 'workflows on the default branch'

test('github-audit issues: each finding read as failing is one issue in its own repository; open issues, open pull requests and unread checks file nothing', async () => {
  const plan = issuePlan(await githubAudit('uuidna', two, only('qpu', QPU)), 'uuidna')
  assert.deepEqual(plan.file.map((i) => `${i.repo} | ${i.title}`), [
    'qpu | github-audit: qpu — Dependabot alerts',
    `qpu | github-audit: qpu — ${WORKFLOWS}: .github/workflows/cron.yml`,
    `qpu | github-audit: qpu — ${WORKFLOWS}: .github/workflows/factor.yml`,
    'qpu | github-audit: qpu — branch protection',
  ])
  const dependabot = plan.file[0]!.body
  assert.match(dependabot, /uuidna\/qpu/)
  assert.match(dependabot, /1 open/)
  assert.match(dependabot, /1 × high undici/)
  assert.match(plan.file[1]!.body, /\.github\/workflows\/cron\.yml/)
  assert.doesNotMatch(plan.file[1]!.body, /factor\.yml/, 'one workflow, one issue')
  assert.deepEqual(plan.close, [])
})

test('github-audit issues: a finding already open in its repository or at home is not filed twice, and one closed as not planned stays closed', async () => {
  const open = (titles: string[]): { number: number; title: string }[] => titles.map((title, i) => ({ number: 40 + i, title }))
  const api: Api = (path) => path.includes('/qpu/')
    ? fake({ ...QPU, '/issues': open(['github-audit: qpu — Dependabot alerts']) })(path)
    : fake({ '/issues': open([issueTitle('qpu', WORKFLOWS, '.github/workflows/cron.yml')]) })(path)
  const audit = await githubAudit('uuidna', two, api)
  const declined = new Set([issueTitle('qpu', 'branch protection')])
  assert.deepEqual(issuePlan(audit, 'uuidna', declined).file.map((i) => i.title), [`github-audit: qpu — ${WORKFLOWS}: .github/workflows/factor.yml`])
  assert.deepEqual(issuePlan(audit, 'uuidna', declined).close, [])
})

test('github-audit issues: an open audit issue whose finding cleared is closed where it lives; one whose check was not read stays open', async () => {
  const stale = [
    { number: 11, title: issueTitle('qpu', WORKFLOWS, '.github/workflows/gone.yml') },
    { number: 12, title: issueTitle('qpu', 'code scanning') },
    { number: 13, title: issueTitle('qpu', 'secret scanning') },
    { number: 14, title: issueTitle('archived', 'branch protection') },
    { number: 15, title: 'github-audit is noisy' },
  ]
  const api: Api = (path) => (path.includes('/qpu/') ? fake(QPU)(path) : fake({ '/issues': stale })(path))
  const plan = issuePlan(await githubAudit('uuidna', two, api), 'uuidna')
  assert.deepEqual(plan.close.map((c) => `${c.repo}#${c.number} ${c.because}`), [
    `uuidna#11 ${WORKFLOWS}: 2 of 3 failing on main`,
    'uuidna#13 secret scanning: no open alerts',
  ])
})

test('github-audit issues: an issue is filed where the finding lives, at home when GitHub refuses the write there, and a refusal at both is named', async () => {
  const sent: string[] = []
  const post: Post = (method, path, payload) => {
    sent.push(`${method} ${path} ${Object.keys(payload).join(',')}`)
    if (path === 'repos/uuidna/qpu/issues') return { error: 'Resource not accessible by integration' }
    if (path === 'repos/uuidna/uuidna/issues' && payload.title!.includes('refused')) return { error: 'Issues are disabled' }
    return { number: 77 }
  }
  const plan: IssuePlan = {
    file: [{ repo: 'qpu', title: 'github-audit: qpu — a', body: 'b' }, { repo: 'qpu', title: 'github-audit: qpu — refused', body: 'b' }, { repo: 'uuidna', title: 'github-audit: uuidna — c', body: 'b' }],
    close: [{ repo: 'uuidna', number: 11, title: 'github-audit: qpu — d', because: 'secret scanning: no open alerts' }],
    unfiled: [],
  }
  const done = await applyIssuePlan('uuidna', 'uuidna', plan, post, '\n\nrun 1')
  assert.deepEqual(done.filed, ['uuidna/uuidna#77 github-audit: qpu — a', 'uuidna/uuidna#77 github-audit: uuidna — c'])
  assert.deepEqual(done.failed, ['github-audit: qpu — refused: Issues are disabled'])
  assert.deepEqual(done.closed, ['uuidna/uuidna#11 github-audit: qpu — d'])
  assert.deepEqual(sent.slice(-2), ['POST repos/uuidna/uuidna/issues/11/comments body', 'PATCH repos/uuidna/uuidna/issues/11 state,state_reason'])
})

test('github-audit issues: where the open issues may not all have been read, nothing is filed and each finding is named as unfiled', async () => {
  // GitHub answers one page of 100 issues and pull requests together: a full page may hide the audit's own issue,
  // and filing on what was not read would file the same finding again every hour
  const many = (n: number, from: number): { number: number; title: string }[] => Array.from({ length: n }, (_, i) => ({ number: from + i, title: `issue ${from + i}` }))
  const crowded: Api = (path) => (path.includes('/qpu/') ? fake({ ...QPU, '/issues': many(60, 1), '/pulls': many(40, 100).map((p) => ({ ...p, user: { login: 'x' } })) })(path) : [])
  const plan = issuePlan(await githubAudit('uuidna', two, crowded), 'uuidna')
  assert.deepEqual(plan.file, [])
  assert.equal(plan.unfiled.length, 4)
  assert.match(plan.unfiled[0]!, /^github-audit: qpu \u2014 Dependabot alerts: the open issues of qpu were not all read/)
  // an unread issue list is the same doubt: the finding goes home, where the open issues were read
  const unread: Api = (path) => (path.includes('/qpu/') ? fake({ ...QPU, '/issues': { error: 'Resource not accessible by integration' } })(path) : [])
  const home = issuePlan(await githubAudit('uuidna', two, unread), 'uuidna')
  assert.deepEqual([...new Set(home.file.map((i) => i.repo))], ['uuidna'])
  assert.equal(home.file.length, 4)
  assert.deepEqual(home.unfiled, [])
})

test('github-audit issues: only an audit issue closed as not planned records that a finding stays', () => {
  assert.deepEqual(declinedIn([
    { title: issueTitle('lean', 'branch protection'), state_reason: 'not_planned' },
    { title: issueTitle('lean', 'secret scanning'), state_reason: 'completed' },
    { title: 'something else', state_reason: 'not_planned' },
    { title: issueTitle('lean', 'code scanning'), state_reason: 'not_planned', pull_request: {} },
  ]), [issueTitle('lean', 'branch protection')])
  assert.deepEqual(declinedIn({ error: 'Not Found' }), [], 'closed issues that were not read decline nothing')
})

test('the audit wakes when any other workflow of this repository completes: audit.yml names each of them', () => {
  const WF = join(ROOT, '.github', 'workflows')
  const nameOf = (f: string): string => (/^name:\s*(.+?)\s*$/m.exec(readFileSync(join(WF, f), 'utf8'))?.[1] ?? f).replace(/^(['"])(.*)\1$/, '$2')
  const others = readdirSync(WF).filter((f) => f.endsWith('.yml') && f !== 'audit.yml').map(nameOf).sort()
  const audit = readFileSync(join(WF, 'audit.yml'), 'utf8')
  const named = (/workflow_run:\s*\n\s+workflows:\s*\[([^\]]*)\]/.exec(audit)?.[1] ?? '').split(',').map((s) => s.trim().replace(/^(['"])(.*)\1$/, '$2')).filter(Boolean).sort()
  assert.deepEqual(named, others)
})
