# Teacher AI Assistant — Development Status

> Snapshot date: **2026-12-20**
> Verify live GitHub state before relying on this snapshot.

## Current focus

Complete verification and hardening of the shared AI generation pipeline across lessons, worksheets, quizzes and homework.

## Current branch and PR

- Branch: `feat/common-ai-generation-pipeline`
- Draft PR: [#16 — Add shared AI generation validation pipeline](https://github.com/kotekarpraveen/teacher-ai-assistant/pull/16)
- Base branch: `feat/unified-resource-provenance-engine` (stacked PR).
- PR #14 and #15 are also open drafts; merge in dependency order only after review.
- Latest branch head at last verification: `c07c84f5cf997432e4481a40566885df72f1f126`.

## Completed and committed

| Item | Evidence |
|---|---|
| Shared provider-agnostic validation pipeline | `packages/ai/src/pipeline/generationPipeline.ts` |
| Shared API tracking helper | `apps/api/src/services/generation-execution.service.ts` |
| Lesson generation integration | `apps/api/src/services/lesson.service.ts` |
| Worksheet generation integration | `apps/api/src/services/worksheet.service.ts` |
| Quiz generation integration | `apps/api/src/services/quiz.service.ts` |
| Homework generation integration | `apps/api/src/services/homework.service.ts` |
| Pipeline regression tests | `tests/ai-generation-pipeline.test.ts` |
| Feature branch / stacked PR CI triggers | `.github/workflows/ci.yml` |
| Durable project handover | `docs/PROJECT_MEMORY.md`, this file, README links |

## Shared pipeline stages

1. Provider execution.
2. JSON parsing (or use provider-supplied parsed content).
3. Optional resource-specific output preprocessing.
4. Resource schema validation.
5. Safety validation.
6. Optional workload validation.
7. Educational quality validation.

Typed failure stages: `PROVIDER_ERROR`, `MALFORMED_JSON`, `SCHEMA_VALIDATION_FAILED`, `SAFETY_VIOLATION`, `WORKLOAD_CHECK_FAILED`, `QUALITY_CHECK_FAILED`.

Provider retry/fallback remains inside the provider implementation.

## Resource-specific rules preserved

- **Lesson:** visual output schema validation and provenance hydration run in the preprocessing hook; then shared lesson schema, safety and educational-quality checks run.
- **Worksheet:** shared schema, safety and answer-consistency/educational-quality validation remain in place.
- **Quiz:** server-authoritative total-mark calculation remains in place.
- **Homework:** task-count/time workload validation is a dedicated typed pipeline gate, followed by educational-quality validation.

## Generation tracking

- All four generation services use the shared API execution helper.
- Typed pipeline failures are recorded against the generation request.
- Resource persistence failures are recorded as failures.
- Successful completion and provider metrics are recorded only after resource and content-index persistence succeeds.
- Follow-up improvement: persist the actual provider/model reported by the accepted provider result, particularly when provider fallback is used.

## CI and verification

The workflow previously ran only for PRs targeting `main`, so stacked PR #16 (targeting a feature branch) did not trigger CI. Updated `.github/workflows/ci.yml` to run on pushes to `main` and `feat/**`, and on pull requests targeting any branch.

- Runs #42, #43 and #44 were cancelled before reaching the test steps because newer runs superseded them.
- Run #48: push event for head `c07c84f`.
- Run #49: pull_request event for head `c07c84f`.
- Latest observed state: both runs were in progress at dependency installation; no successful test result is claimed.
- No local test execution was performed in this session.

## Pending work

### P0 — Verification and PR stack

- [ ] Wait for CI and fix lint, typecheck, unit, build and E2E failures.
- [ ] Confirm the current PR #16 head has a completed CI run.
- [ ] Review PR #14 → #15 → #16 dependency order and mergeability before any merge.
- [ ] Add service-level tests for all four generation flows and generation tracking failure cases.

### P1 — Tracking and resilience

- [ ] Store the actual provider/model returned by the accepted provider, not only environment-derived defaults.
- [ ] Inspect existing fallback implementation (including PR #6) before modifying provider resilience.
- [ ] Add bounded retries for transient provider failures only.
- [ ] Add tests for timeouts, rate limits, invalid provider responses, fallback success and all-provider failure.
- [ ] Confirm safety, schema, workload and quality failures never trigger provider retry.

### P2 — Product quality

- [ ] Improve teacher-safe error messages and generation status visibility.
- [ ] Add operational metrics and diagnostics.
- [ ] Add end-to-end coverage across all four resource types.

## Last-session handover

- Integrated homework and lesson generation after worksheet and quiz integration.
- Added typed workload validation and resource-specific preprocessing support to the shared pipeline.
- Added regression tests for workload and preprocessing gates.
- Updated CI triggers after identifying why the stacked PR had no CI runs.
- The code is committed on the feature branch; CI verification is still pending.

## Next exact action

Monitor runs #42, #43 and #44, then run/fix the full CI suite. After CI passes, add service-level tests and improve provider/model tracking before preparing PR #16 for review and merge.
