---
title: Lean receipts
aside: false
---

<script setup>
import { data } from './.vitepress/receipts.data'
</script>

# Lean receipts <Badge type="tip" :text="`${data.modules.length} modules`" />

**Each theorem row is what Lean's own index writes for it, in the same format qpu uses**: its term hex (four 32-bit
structural hashes of the statement's term, the proof's term and the constants each uses), the axioms the kernel says it
rests on, and its kernel dependencies, the theorems that surround it. One format and one verifying logic serve both
trees. This page groups the rows by module and scores each group against the ISO standards a receipt touches, clause by
clause: **met** or **failed** by a check over the record's own bytes, or **undecided** when nothing here can decide it.
Each group's score is the fraction of its clauses met.

<p class="receipts-count">
  {{ data.indexed }} of {{ data.theorems }} theorems carry Lean's index row ·
  <strong>{{ data.undecided }}</strong> undecided (not indexed yet).
</p>

A seal is checked where it was issued: qpu's <code>verify { uuid, content }</code> decides it through the door, which is
why authenticity reads as undecided here.

<section v-for="m in data.modules" :key="m.module" class="receipt" :aria-label="`module ${m.module}`">
  <h2><code>{{ m.module }}</code></h2>
  <p class="receipt-meta">
    {{ m.theorems }} theorem(s) · ISO score <strong>{{ m.iso.score }}</strong>
    ({{ m.iso.failed }} failed, {{ m.iso.undecided }} undecided) · SHA-256 <code>{{ m.iso.sha256 }}</code>
  </p>
  <table>
    <caption>Sample rows: theorem, Lean term hex, kernel dependencies</caption>
    <thead><tr><th scope="col">theorem</th><th scope="col">hex</th><th scope="col">deps</th></tr></thead>
    <tbody>
      <tr v-for="s in m.sample" :key="s.key"><td><a :href="`/theorem/${s.key}`"><code>{{ s.key }}</code></a></td><td><code>{{ s.hex }}</code></td><td>{{ s.deps }}</td></tr>
    </tbody>
  </table>
  <details>
    <summary>ISO clauses</summary>
    <table v-for="s in m.iso.standards" :key="s.standard">
      <caption>{{ s.standard }} ({{ s.edition }}) · {{ s.score }}</caption>
      <thead><tr><th scope="col">clause</th><th scope="col">ref</th><th scope="col">verdict</th><th scope="col">evidence</th></tr></thead>
      <tbody>
        <tr v-for="c in s.clauses" :key="c.ref + c.clause">
          <td>{{ c.clause }}</td><td>{{ c.ref }}</td>
          <td>{{ c.holds === true ? 'met' : c.holds === false ? 'failed' : 'undecided' }}</td>
          <td>{{ c.evidence }}</td>
        </tr>
      </tbody>
    </table>
  </details>
</section>
