# Teacher AI Assistant — Development Status

> Snapshot date: **2026-12-20**
> Update this file at the end of every meaningful development session.
> Verify live GitHub state before relying on this snapshot.

## Current focus

Build and integrate a common AI generation pipeline for lessons, worksheets, quizzes and homework.

## Current branch and PR

- Branch: `feat/common-ai-generation-pipeline`
- Draft PR: [#16 — Add shared AI generation validation pipeline](https://github.com/kotekarpraveen/teacher-ai-assistant/pull/16)
- Base branch: `feat/unified-resource-provenance-engine` (stacked on the provenance work).
- Latest implementation commit before this status update: `9b3bf918522e0cd1caa484936e32bf7cb58d6f4d`.

## Completed in this workstream

| Item | State | Evidence |
|---|---|---|
| Shared pipeline implementation | Committed | `packages/ai/src/pipeline/generationPipeline.ts` |
| Public package export | Committed | `packages/ai/index.ts` |
| Pipeline regression tests | Committed | `tests/ai-generation-pipeline.test.ts` |
| Draft PR opened | Done | PR #16 |
| Durable project memory and status docs | Committed | `docs/PROJECT_MEMORY.md`, `docs/DEVELOPMENT_STATUS.md`, README links |
| Shared API generation tracking helper | Committed | `apps/api/src/services/generation-execution.service.ts` |
| Worksheet service pipeline integration | Committed | `apps/api/src/services/worksheet.service.ts` |
| Quiz service pipeline integration | Committed | `apps/api/src/services/quiz.service.ts` |
| GitHub Actions verification | Pending / no run reported at last check | Workflow run list and combined status were empty |

## Pipeline behaviour

1. Execute the configured provider.
2. Use provider-supplied parsed content when available; otherwise parse raw JSON.
3. Validate output against the resource schema.
4. Run shared safety validation.
5. Run educational quality validation.
6. Return validated content and quality result, or throw a typed `GenerationPipelineError`.

Typed stages: `PROVIDER_ERROR`, `MALFORMED_JSON`, `SCHEMA_VALIDATION_FAILED`, `SAFETY_VIOLATION`, `QUALITY_CHECK_FAILED`.

Provider retry/fallback remains the provider implementation's responsibility, not the shared pipeline's.

## Dependencies / PR stack

- PR #14: trustworthy source provenance for worksheets and quizzes.
- PR #15: shared curriculum provenance resolution and shared parser/safety work.
- PR #16: common AI generation pipeline, based on the provenance branch.
- Verify live PR status and CI before merging or rebasing. Do not assume the PRs are merged.

## Pending work

### P0 — CI and review

- [ ] Check current PR #14, #15 and #16 status and dependency order.
- [ ] Obtain a real CI run for PR #16.
- [ ] Fix lint, type-check, unit-test, build or E2E failures.
- [ ] Review pipeline types and tests against actual workspace configuration.

### P1 — Service integration

- [ ] Integrate the shared pipeline into lesson generation.
- [ ] Integrate it into worksheet generation.
- [ ] Integrate it into quiz generation.
- [ ] Integrate it into homework generation.
- [ ] Preserve lesson-specific visual schema and provenance validation.
- [ ] Preserve resource-specific workload, answer consistency and other quality rules.

### P1 — Generation tracking

- [x] Centralize request lifecycle updates for worksheet and quiz generation.
- [x] Map typed pipeline failures to stable tracking error codes for worksheet and quiz generation.
- [ ] Record actual provider/model, latency, token usage, cost, quality score and resource ID.
- [x] Ensure worksheet and quiz completion is recorded only after resource persistence succeeds.

### P2 — Provider resilience

- [ ] Inspect existing fallback code (including PR #6) before reusing or replacing it.
- [ ] Add bounded retry for transient provider errors only.
- [ ] Add tests for timeouts, rate limits, invalid provider responses and fallback behaviour.
- [ ] Ensure safety/schema/quality failures do not trigger inappropriate provider retries.

### P2 — Product quality

- [ ] Add end-to-end integration coverage for all four resource types.
- [ ] Improve teacher-safe error messages and generation status visibility.
- [ ] Add operational metrics and diagnostics.

## Last-session notes

- The pipeline foundation was committed to the feature branch and PR #16 was opened as a draft.
- Added durable project memory and development status documentation, and linked both from the README.
- Added `generation-execution.service.ts` to reuse the shared pipeline and consistently record typed failures, resource persistence failures and successful generation metrics.
- Refactored worksheet generation to use the common pipeline. The generation is marked completed only after worksheet and content-index persistence succeeds.
- Refactored quiz generation to use the same tracked pipeline while retaining server-authoritative total-mark calculation. Completion is recorded only after quiz and content-index persistence succeeds.
- Refactored quiz generation to use the same tracked pipeline while retaining server-authoritative total-mark calculation. Completion is recorded only after quiz and content-index persistence succeeds.
- At the last verification, GitHub returned no workflow runs and no combined commit statuses for the PR #16 head SHA.
- No local test execution was performed in this session. GitHub still needs to report a real CI run before tests can be called verified.

## Next exact action

Check live PR #14, #15 and #16 status and CI. Next integrate the tracked pipeline helper into homework generation while preserving its workload check, then lesson generation while preserving visual-schema and provenance validation. Run CI and add focused tracking/resource-specific regression tests.
