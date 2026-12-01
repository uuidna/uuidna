---
title: Lean receipts
aside: false
---

<script setup>
import { data } from './.vitepress/receipts.data'
</script>

# Lean receipts <Badge type="tip" :text="`${data.receipts.length} receipts`" />

**Each theorem's hex is the kernel's term hash**: four 32-bit structural hashes of the statement's term, the proof's
term and the constants each uses. The MCP door's hosted Lean prover computed it, and every answer came under a door
receipt. This page groups the ledger by those receipts and scores each one against the ISO standards a receipt touches,
clause by clause. A clause is **met** or **failed** by a check over the receipt's own bytes, or **undecided** when
nothing here can decide it, and each receipt's score is the fraction of its clauses met.

<p class="receipts-count">
  {{ data.answered }} of {{ data.theorems }} theorems carry a Lean hex under a door receipt ·
  <strong>{{ data.undecided }}</strong> undecided (the door has not answered for them yet).
</p>

Anyone can check a receipt where it was issued: the qpu door's <code>verify { uuid, content }</code> decides its seal,
which is why authenticity reads as undecided here.

<section v-for="r in data.receipts" :key="r.receipt" class="receipt" :aria-label="`receipt ${r.receipt}`">
  <h2><code>{{ r.receipt }}</code></h2>
  <p class="receipt-meta">
    {{ r.theorems }} theorem(s) from {{ r.files.join(', ') }} ·
    ISO score <strong>{{ r.iso.score }}</strong> ({{ r.iso.failed }} failed, {{ r.iso.undecided }} undecided) ·
    SHA-256 <code>{{ r.iso.sha256 }}</code>
  </p>
  <table>
    <caption>Sample rows: theorem, Lean term hex, kernel dependencies</caption>
    <thead><tr><th scope="col">theorem</th><th scope="col">hex</th><th scope="col">deps</th></tr></thead>
    <tbody>
      <tr v-for="s in r.sample" :key="s.key"><td><a :href="`/theorem/${s.key}`"><code>{{ s.key }}</code></a></td><td><code>{{ s.hex }}</code></td><td>{{ s.deps }}</td></tr>
    </tbody>
  </table>
  <details>
    <summary>ISO clauses</summary>
    <table v-for="s in r.iso.standards" :key="s.standard">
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
