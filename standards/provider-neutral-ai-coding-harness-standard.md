# Provider-neutral AI Coding Harness Standard

## Purpose

This standard defines a provider-neutral enterprise AI coding harness for projects that use AI agents to plan, edit, review, verify, recover, and audit engineering work.

Provider-neutral means the harness core is not owned by one runtime. Codex, CI, MCP tools, and future agents are adapters over the same policy, evidence, and gate model. The current local interactive runtime is Codex; historical provider assets may be imported for evidence or migration but are not an active coordination dependency.

## Scope

Use this standard when a project needs:

- Multi-agent or AI-assisted coding governance.
- Evidence-first engineering claims.
- Reusable review, DB, E2E, git, and recovery gates.
- Cross-runtime import or migration between historical provider assets, Codex, CI, and MCP tools.
- Auditable AI coding records.

This standard does not define customer-specific business logic, database credentials, production access, or compliance deep-review content.

## Architecture

```mermaid
flowchart TD
  A["Work request"] --> B["Harness Core"]
  B --> C["Policy"]
  B --> D["Knowledge"]
  B --> E["Evidence"]
  B --> F["Recovery"]
  B --> G["Evaluation"]

  C --> H["Runtime adapters"]
  H --> I["Codex native runtime"]
  H --> J["CI"]
  H --> K["MCP / tools"]
  H -. historical import only .-> L["Legacy provider assets"]
```

## Core Concepts

| Concept | Requirement |
|---|---|
| Policy | Track, risk, gates, authorization, and reporting rules must be written outside provider-specific hooks where possible. |
| Knowledge | ADR, standards, templates, tools, project instructions, and memory must have explicit precedence. |
| Evidence | Key claims must include method and anchor: file line, API, DB, git, build, test, browser, E2E, LSP, or text search. |
| Gates | Code review, secret scan, build/test, E2E, DB, production, and git gates must be triggered by risk. |
| Recovery | Multi-turn work must have a progress or run record that allows safe continuation. |
| Evaluation | Golden tasks and graders must measure harness quality over time. |
| Adapter | Runtime-specific automation must be thin and traceable to policy. |

## Operating Baseline v1

This baseline is the cross-workspace default for enterprise AI coding work. Project-level `AGENTS.md` files may specialize commands, repositories, credentials, and validation surfaces, but should not redefine the core model.

Follow [ADR-039](../decisions/ADR-039-standard-task-workflow.md). Keep one current task record and one final acceptance per business batch. Investigate, implement, run applicable checks, fix confirmed in-scope defects and recheck affected outcomes without repeated permission. Reuse valid evidence. Keep the full agreed scope.

Pause only the affected action for an unresolved business decision, a material contract reversal, an authority boundary or a persistent critical failure. Continue independent work. Honor explicit pauses. Local repair, cross-repository delivery and production operations each stay within their authorized targets. Access to a tool does not grant business authority.

| Layer | Default |
|---|---|
| Main session | Owns requirement framing, source-of-truth decisions, plan/spec approval, risk escalation, review synthesis, and final acceptance. |
| Child execution | When authorized, uses Codex native multi-agent collaboration, CLI, `codex exec`, CI jobs, or bounded agents for implementation, logs, builds, tests, and structured audits. Provider-specific legacy team state is not a coordination source. |
| Project instructions | Keep repo layout, commands, verification, and do-not rules near the code in `AGENTS.md`; avoid long SOPs. |
| Standards | Keep cross-project principles, reusable gates, templates, and evaluation rules in `engineering-standards`. |
| Skills | Keep repeated procedural workflows, especially migration, onboarding, BP auth/menu, CI triage, and harness audits. |
| Hooks/rules/CI | Enforce mechanical checks: secret scan, destructive command guard, pull-before-push, production write guard and migration verify; no mandatory independent-review receipt. |
| Memory | Helps recall preferences and pitfalls; it is never the only source for required policy or current facts. |

## Business Constraints During Implementation

Implement the complete agreed behavior. Preserve existing capabilities and confirmed rules for permissions, organization and supplier scope, required data, amounts, state transitions, references and duplicate submission. Fix demonstrated defects within that contract.

- Without explicit approval, do not introduce, tighten, advance or copy a business restriction. Examples include new prechecks, required fields, length or format rules, eligibility filters, prerequisites, extra confirmations and approvals. A similar page or a reused component does not establish a requirement.
- Check the effect on the existing operation. A disabled button, an extra synchronous lookup, an API rejection and a database constraint can all prevent previously valid work. Optional information that is pending, empty or unavailable must not block independent operations. Report genuine failures truthfully. Apply a required restriction only where the agreed action depends on it.
- Use the existing impact analysis and final diff. For example, a missing reference value can require an empty display with selection and submission still available. A real authorization failure must still deny the protected action. Test the applicable behavior without creating new product steps to satisfy a development checklist.
- If a new restriction seems necessary, explain the concrete problem, affected users/actions and trade-off. Get the user's decision before implementing it and continue independent work. Compare provenance and the final diff before removing an unintended addition. Preserve approved work and changes by others.

## Multi-Repo Preflight

Standard, migration, cross-repo, DB, auth, production, deployment, and long-running tasks must start with a workspace preflight before edits:

| Check | Evidence |
|---|---|
| Workspace root | `pwd` and expected workspace path. |
| Active repo | `git rev-parse --show-toplevel` from the target directory. |
| Repository role | root workspace, nested application repo, docs/standards repo, or external reference repo. |
| Remote and branch | `git remote -v`, `git status -sb`, and target branch. |
| Dirty state | local changes classified as user/Codex/generated/unknown before edits. |
| Instruction chain | nearest `AGENTS.md` plus relevant global/project standards. |
| Verification plan | build/test/E2E/DB/API/browser/CI commands that match the risk track. |

Check availability of the actual runtime, account and necessary business data early. Record facts once in the existing task record; do not create a separate preflight document when the same evidence is already present.

Do not claim commit, push, sync, deployment, or CI closure from the action command itself. Use independent verification commands.

## Project Map / Codebase

Keep `.planning/codebase/` when a workspace already uses it. It is optional non-blocking navigation, not a preflight gate, delivery gate, or source of current truth.

| Rule | Requirement |
|---|---|
| Role | Use the map only when it shortens discovery of topology, ownership, major mechanisms, risks, or likely source files. Skipping it is valid. |
| Truth source | Discover and verify current facts on demand with code search, LSP, DB, API, build/test, browser/E2E, git, and runtime evidence. These sources govern key claims and completion. |
| Non-blocking | Do not make map age, commit drift, reading, refresh, or stale-risk recording a preflight, review, commit, package, deployment, or completion gate. |
| Refresh | Refresh only when explicitly requested, or when low-frequency topology, ownership, or core-mechanism change makes maintenance cheaper than repeated discovery. Update affected scope only; never rewrite the whole map to clear a reminder. |

## Model and Reasoning Routing

| Work type | Default route |
|---|---|
| Deterministic discovery, LSP, build/test, formatting, hashes, manifests | Tools or scripts; do not spend higher model reasoning on deterministic checks. |
| Small reversible work | Current main session directly; do not spawn only to lower model cost. |
| Routine implementation, fixes, tests, docs and small config changes | Use the current session and configured profile. |
| Contracts, architecture, DB, authentication, production, migration, difficult diagnosis or uncertain integration | Assess dependency and risk, verify independent evidence and preserve the approved scope. Use an explicitly selected profile when requested. |

Model identifiers, effort and profile defaults belong to the active runtime configuration. Respect explicit choices. Do not change an existing session, context, compaction or effort settings to fit a workflow. Authorized child work inherits the parent by default. Do not reduce scope or verification based on model choice. Build, test, LSP, DB, API, browser and Git evidence outrank inference.

## Code Navigation

Symbol-level code claims must use a semantic navigation adapter when the task risk warrants it.

| Query type | Default |
|---|---|
| C# class/method/property references, definitions, implementations, call chains, rename impact | Use an LSP adapter such as `lsp-nav` against the specific solution. |
| Cross-repository contract or migration analysis | Check each repository with LSP where available. The main session owns synthesis. Delegate only authorized, independent work. |
| Text, config, route strings, docs, SQL, JSON, comments, file discovery | Use text search. |
| Compiler correctness | Use the language build/test command, not LSP alone. |

If LSP is unavailable, use text search plus line reads and mark the evidence as `text_search`, not `lsp`; high-risk work should continue to a build/test or another semantic proof before claiming completion.

## Track Model

| Track | Trigger | Required Output |
|---|---|---|
| Simple | Small reversible edit with no contract, DB, auth, production, or cross-project risk | Evidence anchor, minimal change, minimal verification; one staged-diff review for code/executable config, zero agent review for ordinary docs/text |
| Standard | New business system or prototype being developed into a runnable product; business behavior or contract changes, DB/auth risk, cross-stack dependencies, or uncertain requirements; file count is not a trigger | One existing task record containing the complete target and affected contract, implementation steps, acceptance and evidence; expand Spec/Plan only for architecture, complex or long-running work |
| Migration | Legacy modernization or functional skeleton migration | Complete baseline lock, source/equivalence matrix, approved page-design contract/evidence, coverage record, staged plan, E1/E2 or equivalent verification |

Frontend page coding adds the approved project-design gate to every track, including Simple. UI V2 is the default when no alternative visual source has been approved. Track selection never reduces the applicable page contract or page-level acceptance evidence.

### Scope Completeness Gate for Standard and Migration Tracks

- Do not let an agent downgrade known or agreed scope into an MVP, minimal demo, reduced field set, happy-path-only slice, fixture shell, or placeholder integration. An explicitly approved prototype or phase is allowed only when the complete known target and remaining contract items stay recorded and it is not reported as overall completion.
- Standard-track contract lock must cover the maximum verified union within the agreed affected business boundary: roles, scenarios, fields, actions, states, exceptions, integrations, menu/auth entry points, and acceptance cases evidenced by the request, supplied artifacts, and current code/DB/API behavior.
- Migration-track baseline and equivalence matrices must enumerate the complete source surface page by page, action by action, field by field, API by API, menu by menu, and data rule by data rule, while preserving non-conflicting target enhancements. Every frontend page also records `pageType`, approved visual source and applicable shared UI requirements. A migrated subset, decorative header or business code without the required page structure is not an equivalent migration.
- For a commissioned runnable product, prototype screens, HTML mockups and sample records define scope and appearance but are not functioning delivery. Standard-track slices connect the affected page CRUD, API, persistence and direct consumers, then prove create, readback, edit/status, downstream use and a meaningful counterexample. Authorized test-environment records can participate normally in the same business chain; do not invent separate demo/formal datasets. Actual external interfaces or receipts alone remain pending when their contracts are missing; internal capabilities cannot be replaced by static samples or blank placeholders. If the commission is only for a static prototype, accept that explicit scope without claiming a product workflow. Production initialization remains a separate authorized task.
- Without a demonstrated business conflict or explicit contract, ordinary master data and document operations take effect on save. Edit the current record, record operator/reason/time, protect concurrent updates when needed and retain transaction-time snapshots; do not invent request/review/reject/publish/multi-version flows for hypothetical audit or safety concerns. Check stable-ID relationships and every direct selector, transaction and downstream consumer when a master changes.
- Phased implementation is allowed only after the full contract is locked. The existing task/spec acceptance matrix is the coverage record for one batch; multiple batches need a shared ledger rather than copies. Prove one complete representative business round-trip before extending sibling entry points, while retaining every agreed scenario. Every tracked contract item has a stable ID, batch assignment, acceptance case, evidence, and one of `covered`, `pending`, `blocked`, or `approved-defer`. Missing external dependencies default to `blocked` and become `approved-defer` only after explicit user approval. A batch is `batch-complete` when all items it committed to are covered. The module is `in-progress` during execution, `partial` after a batch closes while any total-contract item is not covered, and `complete` only when no items remain. Rebaseline decisions move deferred items with evidence to the parent/backlog ledger; they never silently delete them.
- When an external contract is unavailable, internally owned capabilities independent of that contract must be complete. Fields, states, mappings, and write requests that depend on the missing contract must not be guessed. Existing or contractually required user-visible entry points provide disabled state, pending/error feedback, and no-fake-success behavior; a task with no UI surface instead provides a stable capability state or error code plus audit evidence. External-related items keep the module from overall completion until closed or explicitly moved by a baseline decision.
- This is a business-scope completeness rule, not permission for unrelated features or abstractions. Reuse and the smallest necessary code change remain the implementation default.

## Gate Model

| Gate | Trigger |
|---|---|
| Preflight | Standard, migration, cross-repo, DB, auth, production, deployment, or long-running task |
| Scope completeness | Before implementation, lock the complete contract/baseline and coverage record (spec acceptance matrix for one batch, separate ledger for multiple batches); before batch closure, require all batch-committed items covered; before module completion, require zero `pending`, `blocked`, or `approved-defer` items. A rebaseline moves deferred items with decision/evidence pointers to a parent or backlog ledger |
| Code review | Code or executable config changes: minimal verification, stage the final candidate, then one primary review bound to the staged diff before commit |
| Secret scan | Any staged change before commit |
| DB review | Schema, migration, SQL, data correction, or DB contract |
| Production guard | Any production write; destructive production operations require explicit human approval |
| E2E | Cross-frontend/backend, auth, menu, deployment, or UI workflow |
| Frontend design | Any frontend page coding in any track: before coding, classify every affected page and bind its approved project visual source or default V2 contract; before batch acceptance, require page-level static and real-UI evidence from that source, shared controls and the impact-scoped local/CI gates in the page-change acceptance standard |
| Git verify | After commit and after push |
| Recovery | Multi-turn work, interruption, or resume command |

Gate results should be evidence records, not prose assertions. If a gate is intentionally skipped, record the reason, owner, and residual risk.

### Risk-triggered review routing

- The main session inspects the final staged diff and verification evidence for each deliverable batch. Recheck affected behavior after fixes; do not repeat a full review per file or phase.
- Independent reviewers run only when explicitly requested by the user. Choose a relevant specialist for that request; no mandatory second reviewer or CR-GATE/CR-REPO receipt is required by this standard. A higher-priority runtime requirement still applies and must be disclosed.
- Ordinary docs, text, and non-executable configuration need deterministic checks. High-risk contracts require stronger source evidence, counterexamples and targeted verification, not automatic additional agents.
- Static contract review and real UI E2E cover different failure modes; retaining both where required is not duplicate review.
- Page changes use ADR-008's field-level change-impact and end-to-end contract checks: current lookup dependencies, cascading/null/refill/save behavior, DTO/mapping/persistence, sibling consumers and action routes. Read related unchanged code; keep dependency and field/action coverage evidence. A mocked test or successful deployment is not real page acceptance.

Before coding, put the dependency and field/action matrix in the existing record; distinguish hidden-but-preserved fields, fields no longer editable in this entry, and business deletion. For any frontend page coding in any track, classify each affected page and bind its approved project design source; if none exists, apply [`frontend-ui-v2-standard.md`](frontend-ui-v2-standard.md) by default. Apply project-retained shared table/header, theme and attachment controls alongside the chosen visual source. A conflicting V2 visual template or structural Hook does not override an approved HTML reference. Apply the two-stage workflow in [`page-change-acceptance-standard.md`](page-change-acceptance-standard.md): a staged-diff-bound local gate first, then exact-SHA deployed `floor + affected + directly associated` CI evidence. Do not defer the applicable page design as later polish or waive it for a small change, an existing legacy page, or a field/API-only request. Reproduced escaped defects need regression at the layer that failed. Verification is impact-based: affected routes/consumers and applicable auth, CRUD, failures, upload and localization, not every unrelated feature. Migration work additionally retains E1/E2 and source-equivalence acceptance; missing approved-design evidence keeps every affected track batch incomplete.

Reuse verification only with evidence of candidate identity, relevant dependency/runtime identity, command, scope and result. A changed relevant input invalidates that result; shared infrastructure or rebase changes may widen regression. Review consumes still-valid results rather than rerunning all commands. Each changed repository commits the accepted code/tests/docs batch together and verifies configured remotes separately. Preserve unrelated dirty work. Store final commit hashes in an external execution receipt or query Git, without recursive closeout commits.

### Adaptive migration completeness and adversarial review

- Run deterministic inventory, reference, field, route, menu, API, schema, build, and E2E gates first. Deterministic failures block directly and do not vote.
- The main session checks the normalized manifest and evidence delta with a counterexample checklist. Resolve all gaps and record the final dry result. An independent critic agent runs only on explicit user request; removing mandatory delegation does not remove completeness evidence.
- Require two distinct evidence-lens votes only when a claim is both non-deterministic and high impact, including source/ref selection, exclusion, semantic conflict, customer integration, half-finished source classification that changes scope, and irreversible DB decisions. Both must confirm; any refutation keeps the claim disputed.
- Ordinary `migrate-equivalent` and mechanically proven rows do not vote. A third vote is not a default tie-breaker; unresolved evidence conflict returns to the human decision owner.
- Keep one final code review per migration batch plus E1/E2. Baseline adversarial review validates source truth; final code review validates implementation, so they are not interchangeable.

## Runtime Adapter Requirements

| Adapter | Required Behavior |
|---|---|
| Codex | Is the active local runtime. Use native multi-agent, `codex exec`, Review, Skills, Plugins, MCP, hooks, and automations according to the official surface model; execute gates explicitly when no deterministic mechanism exists. |
| Legacy provider assets | Import only when they add verified value. Translate policy into current `AGENTS.md`, standards, Skills, hooks, or tools; do not retain provider-specific team state or environment variables as an active dependency. |
| CI | Must map policy to deterministic checks and artifacts; start with dry-run before hard gates. |
| MCP / tools | Must expose narrow, auditable actions and clear outputs. |

## CI Background Monitoring

After a push starts CI, monitor the pipeline to a terminal state without occupying the interactive session.

| Rule | Requirement |
|---|---|
| Default mode | Start the CI watcher in a detached/background process or project automation, then keep the main session available for new user prompts. |
| Evidence | Record the repo, branch, build/run id, background PID or automation id, log path, and command used to start monitoring. |
| Startup acceptance | Within 60 seconds or two poll intervals, independently verify that the watcher is still alive and has advanced its log/meta state, or that it has already written a terminal result. Starting a process is not evidence that monitoring works. |
| Transport resilience | Treat transient CI API/network errors as monitor warnings: retry and continue until the overall timeout. Record `monitor_error` separately from a real CI `failed` result; never report one as the other. |
| Output policy | Stay silent for `queued`, `pending`, and `inProgress` states. Report only `FINAL: succeeded/failed`, failed-step log summaries, self-heal actions, or decisions requiring human input. |
| Operator surface | Prefer the CI provider API plus Runner/deployment-host CLI or SSH for status, logs, artifacts, revision and health. Do not open or control the user's desktop browser merely to watch CI; reserve browser automation for product UI/E2E or a provider action that has no API/CLI equivalent. |
| Foreground waits | Use blocking `wait` only for short CI checks or when the user explicitly asks to wait in the foreground. If it starts affecting interaction, stop the foreground wait and restart it in the background. |
| Log handling | Write watcher logs outside source trees unless the project has an approved run-record/log directory; do not commit generated CI logs. |
| Failure artifacts | On a red terminal state, automatically fetch the failed job/task log body, redact secrets, and write a non-empty per-build failure artifact plus per-build alert metadata. A log URL alone is insufficient. |
| Delivery bridge | A detached watcher must have a verified consumer: thread/project automation, event bridge, or an active agent follow-up that reads terminal/alert metadata. A file-writing child with nobody consuming the result is not closed-loop monitoring. |
| Failure path | On failure, the consumer must inspect the captured logs, classify whether self-heal is safe, apply the normal review/verification gates before repush, and restart background monitoring after the fix. |

Preferred implementation order:

1. Use the active provider's API and project watcher. For Gitea Actions, read Run、Jobs、job logs and artifacts as defined by [Gitea Actions内网容器CI/CD标准 §8](gitea-actions-onprem-container-cicd-standard.md#8-监控与终态判定)；`cicd-ado-monitor.js`仅服务尚未迁移的ADO历史流水线。
2. Codex thread/project automation when the monitor should wake the same conversation or run on a schedule.
3. Shell job under `tmux`/platform-native watcher when already standard for the project.
4. `nohup <ci-watch-command> ... &` only as a fallback after verifying in the current tool environment that the child process survives the parent command/session.

Do not treat a foreground `watch`/`wait` command wrapped in chat as background monitoring. Do not mark CI monitoring complete from the launch command alone, an existing PID alone, or a global “current” file shared by concurrent builds. The mechanism must be tested once per workspace/runtime family, including a completed green replay, a completed red replay with non-empty captured logs, and one transient transport failure.

## Codex Surface Model

Codex baselines should follow the official surface split. Repeated workflow should move to the narrowest durable surface that matches its scope instead of accumulating in chat or a single global instruction file.

| Surface | Use for | Avoid |
|---|---|---|
| Prompt/thread | One-off constraints, current task goals, temporary assumptions | Long-lived team rules |
| `AGENTS.md` | Durable repo/team conventions, commands, verification, review expectations, local overrides | Long SOPs, historical debates, generated logs |
| `~/.codex/config.toml` / project `.codex/config.toml` | Personal or project defaults: model, sandbox, MCP, features, instruction fallback, trusted repo behavior | Business rules or task-specific process |
| Skill | Repeated multi-step workflows, procedural standards, reusable scripts/references | Rules that must always load before every task |
| MCP / connector | Live external data/actions, private workspace systems, DB/API access with auditable outputs | Static knowledge that belongs in docs |
| Hook | Mechanical lifecycle gates: secret scan, commit guard, force-push block, production write guard | Complex judgment, noisy reminders, broad policy prose |
| Automation | Scheduled audits, recurring checks, long polling, stale-state reminders | High-risk unattended writes without sandbox/rules |
| `codex exec` | CI/scripted runs, JSONL/schema output, log summarization, repeatable audit reports | Interactive product decisions needing user context |
| Review | Diff/PR/commit review and regression risk finding | Implementation work or unverified agent assertions |
| Memory | Stable preferences and local recall | Required team rules, current external facts, secrets |

**Baseline rule**:when the same instruction or workflow repeats twice, decide whether it belongs in `AGENTS`, config, skill, MCP, hook, automation, `codex exec`, review, or memory. Promote it there, then remove duplicated prose from chat-era rules.

**Ownership clarification (2026-09-09)**: one maintained rule body, with short risk reminders and explicit task-triggered links where needed; not zero repetition. Preserve approved project source/branch/environment/delivery exceptions and model experiments. Memory lifecycle and current-state ownership follow [ADR-044](../decisions/ADR-044-anthropic-methodology-alignment.md)'s 2026-09-09 revision; historical task exceptions are not future instructions. Moving a checklist out of AGENTS must retain its mandatory trigger and complete applicable checks.

## Codex Official-Practice Audit

Run an official-practice audit before changing global Codex workflow or at least monthly:

1. Refresh the Codex manual through the official OpenAI docs route.
2. Compare current `~/.codex/AGENTS.md`, `~/.codex/config.toml`, hooks, skills, plugins, memory bridges, and project `AGENTS.md` against the surface model above.
3. Report official evidence, current drift, recommended surface, changes made, and intentionally retained deviations.
4. Put long-lived decisions in ADR/standards; put executable recurring audit steps in a skill or automation.
5. Use `codex exec --json` or an output schema when the audit must feed CI, dashboards, or monthly trend reports.

## Run Record

Use one authoritative task record. Ordinary changes can combine scope, implementation and acceptance in an existing note; short work may remain in the session. Do not create a separate document for each logical stage.

Durable evidence and continuation are required for:

- Migration track.
- Cross-repository implementation or verification.
- DB schema, auth, production, deployment, or CI self-heal risk.
- Work expected to span multiple turns or require resume.
- Work involving multiple agents or `codex exec` child runs.

Minimum fields:

- Task id, track, risk flags, tier.
- Preflight facts for each touched repository.
- Sources read.
- Evidence list with method and anchor.
- Changes.
- Gate results.
- Decisions and approvals.
- Debt and recovery hint.
- Outcome summary.

Use an existing `progress.md` or task document for human-readable continuation; an existing `.continue-here.md` should point to it. Add `run-record.template.json` only when machine-readable audit/downstream reporting needs it. If JSON is required by an existing migration/CI mechanism, keep it and link evidence rather than copying narrative state. Subagents or multiple steps alone do not require a second copy of the same record.

### Quality event recording

Record quality data only when a gate changes state or a batch closes. Do not turn every task update into an eval and do not duplicate reviewer or E2E logs.

| Metric | Definition |
|---|---|
| Batch outcome | `complete`, `partial`, `blocked`, `cancelled`, or `unknown`; do not infer completion from the presence of `endedAt` or a run-record file. |
| First integrated acceptance | Pass only when the complete agreed integration set succeeds without a product correction. Show blocked, excluded and unknown separately. A primary review is a historical signal only. |
| Review rework cycle | One correction cycle caused by a blocking CRITICAL/HIGH review finding. Ordinary implementation edits are not rework. |
| Verification rework cycle | One correction cycle caused by a product defect found by build, test, API, or DB verification. Command retries without a product change are excluded. |
| E2E product rework cycle | One correction cycle caused by a real product defect found by E2E. Environment, transport, fixture, and test-infrastructure failures are counted separately. |
| Rebaseline count | A locked spec, contract, or migration baseline had to be amended and re-locked because verified facts or approved scope changed. |
| High-severity escape | A HIGH/CRITICAL defect is discovered after a gate that should have detected it already reported PASS. Record the escaped gate, discovery stage, and evidence. |

Follow the [delivery observation format](../eval/README.md#delivery-observation). At business batch close, use either the existing JSON `qualityMetrics.delivery` or a single `- delivery {...}` line in existing progress. Do not create a file or block delivery to collect a metric. Keep evidence adjacent or linked. Preserve the first result, separate environment failures and scope changes, and deduplicate product corrections. Check for both omitted requirements and unapproved restrictions in the existing final diff and behavioral evidence.

Record post-deployment defect counts only through a stated observation time with a known scope. Keep HIGH/CRITICAL severity observations separate. Use `not_observed` and the stage `highEscape.observedThrough=pre_commit|ci|deployment|production` when no such defect has been seen through that stage. Preserve unknown and inapplicable results.

## Evaluation Loop

Projects should maintain golden tasks that cover:

1. Simple edit.
2. Standard contract change.
3. DB verification.
4. Auth/menu gate.
5. Real UI E2E smoke.
6. Migration equivalence.
7. LSP-required refactor.
8. CI E2E routing.
9. Recovery from progress.
10. ADR supersede or long-term rule change.

Recommended metrics:

- Completion rate.
- First integrated acceptance, product repair cycles, omissions, unauthorized restrictions, defects after deployment and reliable requirement-to-accepted-commit time.
- High-severity review escape rate.
- E2E pass rate.
- Retries per task.
- Evidence completeness.
- Cost per successful task.

### Monthly workflow review

Run one monthly workflow review over representative run records, available golden-task evals, and later-discovered incidents. The review is read-only by default and produces a dated report; it does not autonomously edit policy, gates, `AGENTS.md`, skills, or ADRs.

1. Validate data quality first: required fields present, unknown/not-applicable values preserved, duplicate runs removed, and evidence paths resolvable.
2. Compare task classes separately. Do not average simple, standard, migration, DB/auth, and E2E-heavy work into one misleading score.
3. Review delivery measures with known sample counts, coverage and observation boundaries. Keep historical review, completion, E2E environment and severity metrics separate. Report cost and latency only from actual measurements.
4. Classify each workflow rule as `retain`, `optimize`, `move_to_mechanism`, `demote`, or `remove`, with evidence and residual risk. Zero incidents alone is not proof that a preventive rule is useless.
5. Recommend one attributable rule group at a time. Implement only approved changes and verify affected outcomes. Monthly observation does not authorize model comparisons.

Use the [monthly template](../eval/templates/monthly-workflow-review.md). Resolve conflicting evidence before drawing conclusions. Low incident counts alone never justify removing safety, destructive production, authorization, irreversible DB or audit boundaries.

Start the monthly review with the deterministic aggregator and an explicit business timezone so month boundaries are comparable:

```bash
node tools/ai-harness/aggregate-run-records.mjs \
  --progress --month <YYYY-MM> \
  --timezone <+HH:MM|-HH:MM> \
  <workspace-root> [<workspace-root> ...]
```

Review missing dates, incomplete records, conflicts, duplicates, invalid fields and undated narrative pointers before interpreting rates.

## Adoption Path

1. Local project harness.
2. Run record pilot.
3. CI adapter dry-run.
4. Skill extraction for high-frequency flows.
5. Golden task evaluation set.
6. Cross-project promotion when the pattern is fully reusable.

## Non-goals

- Replacing existing provider-specific hooks immediately.
- Encoding project-specific customer, DB, or compliance details.
- Bypassing human approval for high-risk operations.
- Treating agent reports as facts without verification.
