# Monthly AI Coding Workflow Review

> Use once per calendar month. Aggregate mechanically first; use model or human judgment only for classification, causal interpretation, and recommendations.

## Metadata

- Month: `<YYYY-MM>`
- Review window: `<from> .. <to>`
- Business timezone: `<+HH:MM|-HH:MM>`
- Workspaces included: `<list>`
- Evidence sources and counts for run records and progress observations: `<paths>`
- Eval sources: `<paths/count>`
- Incident/late-finding sources: `<paths/count>`
- Missing or incomparable data: `<list>`
- Deterministic aggregate: `<command/output path>`

## Data quality

| Check | Result | Evidence |
|---|---|---|
| Batch identity, dates and applicable observations available | pass/fail | |
| `unknown/not_applicable/not_required/blocked/not_evaluable` preserved | pass/fail | |
| Duplicate/replayed runs removed | pass/fail | |
| Evidence paths resolvable | pass/fail | |
| HIGH escape observation boundaries present | pass/fail | |

Do not calculate a rate from a denominator dominated by unknown or not-applicable records. Report the coverage gap instead.

## Business delivery by task class

Use the [delivery definitions](../README.md#delivery-observation) and the monthly aggregator with `--progress`. Link the evidence for reported defects and observation cutoffs. List undated legacy pointers separately until verified. Exclude policy-only changes. The DB/auth and E2E-heavy slices overlap with tracks and each other.

| Class | Batches | First pass / eligible | Blocked, excluded, unknown | Fix cycles | Omissions | Unapproved restrictions | Defects after deployment | Elapsed minutes |
|---|---:|---|---|---|---|---|---|---|
| simple | | | | | | | | |
| standard | | | | | | | | |
| migration | | | | | | | | |
| DB/auth | | | | | | | | |
| E2E-heavy | | | | | | | | |

Show totals with known sample counts. If no eligible samples exist, leave the rate unavailable. Report coverage gaps before trends. Preserve the first acceptance result across fixes. Record environment failures, scope changes and waiting separately.

Report batch outcomes, E2E status, HIGH escapes and discovery boundaries separately. Completion rate is complete divided by complete, partial, blocked and cancelled combined. Report unknown outcomes separately. Historical review metrics and retries cannot supply delivery results.

Review 5–10 comparable business batches under ADR-039. Use only existing evidence. No extra model calls. Include cost or latency only when captured automatically.

## Evidence-backed findings

| Finding | Evidence | Impact | Confidence |
|---|---|---|---|
| | | | high/medium/low |

## Rule decisions

| Rule/surface | Action | Evidence | Residual risk | Delta eval |
|---|---|---|---|---|
| | retain/optimize/move_to_mechanism/demote/remove | | | |

Rules with zero incidents are not removed on that fact alone. Safety, destructive production, auth, irreversible DB, and audit boundaries require positive evidence that an equal or stronger mechanism replaces them.

## Optional follow-up

Recommend at most one attributable rule change, with its evidence, expected improvement and rollback condition. Defer changes pending authorization. No automatic experiments.

## Decision summary

- Retain:
- Optimize:
- Move to deterministic mechanism:
- Demote/remove:
- Data gaps to fix next month:
- Owner and next review date:
