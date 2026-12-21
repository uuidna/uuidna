// vector-job — THE KERNEL CHAIN'S JOB, declared once. scripts/vector-receipts.ts asks qpu's lean for every catalog
// vector, step by step, and it runs under the limit below: it starts no new check once the limit has passed, and its
// exit record names the command that continues the chain. src/vector-lean.ts reads the same limit as the chain budget:
// a variant whose kernel cost exceeds it could not be proved within one run of this job, so it is owed to Lean as a
// lead and the vector gate refuses it in the catalog: a vector the kernel has not decided is never counted as
// verified (the PSG conductor, 2026-12-13). The rule and the enforced limit read one
// number, so they cannot disagree (the PSG conductor, 2026-12-13, on uuidna/uuidna#35: "The budget is the limit that
// already exists where the chain runs … If no limit is declared there, declare it once, at that job, and read it.
// 60 minutes is acceptable as that job's value.")
export const VECTOR_JOB = { script: 'dist/scripts/vector-receipts.js', minutes: 60, workers: 8 } as const
