// ci-thin — CI IS A THIN MCP CLIENT (the captain, 2026-11-15: "improve ci to be a thin mcp client"). A workflow keeps
// the runner's own work (checkout, install, build, git, artefacts) and reaches the repository's logic only through the
// uuidna_ci door: `npm run -s mcp -- uuidna_ci '{"step":"<program>"|"npm:<script>"}' --local`. This finder names every workflow
// command that runs a dist/scripts program or a package.json script directly instead; build and mcp itself are the
// client's own two steps and stay direct.

/** the shell commands on one workflow line, split at operators that sit outside quotes and ${{ }} expressions */
export function commandsOf(line: string): string[] {
  const out: string[] = []
  let cur = '', depth = 0, q = '', redirected = false
  const push = (): void => { if (!redirected) out.push(cur.trim()); cur = '' }
  for (let i = 0; i < line.length;) {
    const c = line[i]!
    if (q) { cur += c; i++; if (c === q) q = ''; continue }
    if (line.startsWith('${{', i)) { depth++; cur += '${{'; i += 3; continue }
    if (depth && line.startsWith('}}', i)) { depth--; cur += '}}'; i += 2; continue }
    if (!depth && (c === '"' || c === "'")) { q = c; cur += c; i++; continue }
    const op = depth ? null : /^\s*(\|\||&&|\||;|\d*>>?(?:&\d+)?)\s*/.exec(line.slice(i))
    if (op && op[0].trim()) { push(); redirected = op[1]!.includes('>'); i += op[0].length; continue }
    cur += c; i++
  }
  push()
  return out.map((s) => s.replace(/^(?:-\s+)?(?:run:\s*)?/, '')).filter(Boolean)
}

/** thinCiGaps(file, text) → "file:line command" for every direct call of the repository's logic */
export function thinCiGaps(file: string, text: string): string[] {
  const gaps: string[] = []
  text.split('\n').forEach((line, n) => {
    if (line.trimStart().startsWith('#')) return
    for (const cmd of commandsOf(line)) {
      const direct = /^node\s+dist\/scripts\/[a-z0-9-]+\.js\b/.test(cmd) || (/^npm\s+run\s+/.test(cmd) && !/^npm\s+run\s+(?:build|-s\s+mcp|mcp)(?:\s|$)/.test(cmd))
      if (direct) gaps.push(`${file}:${n + 1} ${cmd}`)
    }
  })
  return gaps
}

/** unbuiltDoorGaps(file, text) → "file:line" for each job whose first door call comes before any build: the door is
 *  dist/scripts/mcp-call.js, so a job that reaches it unbuilt fails with MODULE_NOT_FOUND on a fresh runner — the
 *  scripts it replaced built for themselves, the door cannot */
export function unbuiltDoorGaps(file: string, text: string): string[] {
  const gaps: string[] = []
  let inJobs = false, built = true
  // the shell conditionals in flight: a build inside one branch covers that branch only, so each `if` keeps what held
  // when its branches began and what each finished branch left; what follows `fi` is built only when it was built
  // before, or when an `else` exists and every branch built (next.yml built in `then` and called the door in `else`)
  const open: { before: boolean; branches: boolean[]; closed: boolean }[] = []
  text.split('\n').forEach((line, n) => {
    if (/^jobs:\s*$/.test(line)) { inJobs = true; return }
    if (inJobs && /^ {2}[A-Za-z0-9_-]+:\s*$/.test(line)) { built = false; open.length = 0; return }
    if (!inJobs || line.trimStart().startsWith('#')) return
    for (let cmd of commandsOf(line)) {
      // a shell keyword is followed by a space or ends the command; the YAML key `if:` is neither
      for (let word; (word = /^(if|then|elif|else|fi)(?=\s|$)\s*/.exec(cmd)); cmd = cmd.slice(word[0].length)) {
        const top = open[open.length - 1]
        if (word[1] === 'if') open.push({ before: built, branches: [], closed: false })
        else if (!top) continue
        else if (word[1] === 'then') top.before = built
        else if (word[1] === 'fi') { open.pop(); built = top.before || (top.closed && [...top.branches, built].every(Boolean)) }
        else { top.branches.push(built); top.closed ||= word[1] === 'else'; built = top.before }
      }
      if (/^npm\s+run\s+build(?:\s|$)/.test(cmd)) built = true
      else if (/^npm\s+run\s+-s\s+mcp\s+--\s+uuidna_ci\b/.test(cmd)) { if (!built) gaps.push(`${file}:${n + 1}`); built = true }
    }
  })
  return gaps
}
