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
- Latest implementation commit before this status update: `ba6196153084df33ddd34a06e2d98592102ec7f3`.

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
| Homework service pipeline integration | Committed | `apps/api/src/services/homework.service.ts` |
| Lesson service pipeline integration | Committed | `apps/api/src/services/lesson.service.ts` |
| Typed workload validation stage | Committed | `packages/ai/src/pipeline/generationPipeline.ts` |
| Resource-specific output preprocessing | Committed | `GenerationPipelineOptions.transformParsedOutput` |
| Pipeline regression coverage | Expanded | `tests/ai-generation-pipeline.test.ts` — workload and preprocessing cases |
| CI feature-branch / stacked-PR triggers | Committed | `.github/workflows/ci.yml` |
| Homework service pipeline integration | Committed | `apps/api/src/services/homework.service.ts` |
| Lesson service pipeline integration | Committed | `apps/api/src/services/lesson.service.ts` |
| Typed workload validation stage | Committed | `packages/ai/src/pipeline/generationPipeline.ts` |
| Resource-specific output preprocessing | Committed | `GenerationPipelineOptions.transformParsedOutput` |
| Pipeline regression coverage | Expanded | `tests/ai-generation-pipeline.test.ts` — workload and preprocessing cases |
| GitHub Actions verification | Pending / no run reported at last check | Workflow run list and combined status were empty |

## Pipeline behaviour

1. Execute the configured provider.
2. Use provider-supplied parsed content when available; otherwise parse raw JSON.
3. Validate output against the resource schema.
4. Run shared safety validation.
5. Run educational quality validation.
6. Return validated content and quality result, or throw a typed `GenerationPipelineError`.

Typed stages: `PROVIDER_ERROR`, `MALFORMED_JSON`, `SCHEMA_VALIDATION_FAILED`, `SAFETY_VIOLATION`, `WORKLOAD_CHECK_FAILED`, `QUALITY_CHECK_FAILED`.

Optional resource-specific preprocessing runs after parsing and before the shared schema validator. The optional workload gate runs after safety and before educational quality.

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

- [x] Integrate the shared pipeline into lesson generation, preserving visual-schema validation, provenance hydration and lesson quality checks.
- [x] Integrate it into worksheet generation.
- [x] Integrate it into quiz generation.
- [x] Integrate it into homework generation, preserving workload validation as a typed pipeline stage.
- [ ] Preserve lesson-specific visual schema and provenance validation.
- [ ] Preserve resource-specific workload, answer consistency and other quality rules.

### P1 — Generation tracking

- [x] Centralize request lifecycle updates across lesson, worksheet, quiz and homework generation.
- [x] Map typed pipeline failures to stable tracking error codes across all four resource types.
- [ ] Record actual provider/model, latency, token usage, cost, quality score and resource ID.
- [x] Ensure completion is recorded only after resource persistence succeeds across all four resource types.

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
- Added a typed workload-validation stage and integrated homework generation without removing its task/time workload rules.
- Added optional resource-specific output preprocessing and used it for lesson visual-schema validation and provenance hydration before shared schema, safety and quality gates.
- Refactored lesson and homework generation to use centralized failure and completion tracking; completion follows successful resource and content-index persistence.
- Expanded pipeline tests for workload failures and resource-specific preprocessing.
- Fixed CI triggers: the workflow previously only ran for PRs targeting `main`, so stacked PR #16 (targeting a feature branch) had no CI. CI now runs on feature-branch pushes and pull requests targeting any branch. Runs #42 (push) and #43 (pull_request) are queued for commit `4ce84ff`.
- Added a typed workload-validation stage to the shared pipeline and integrated homework generation without removing its task/time workload rule.
- Added optional resource-specific output preprocessing to the pipeline and used it for lesson visual-schema validation and provenance hydration before the shared lesson schema, safety and quality gates.
- Refactored lesson and homework generation to use centralized failure and completion tracking; completion now follows successful resource and content-index persistence.
- CI runs #42 and #43 were queued after the trigger fix; their final results are pending.
- No local test execution was performed in this session. CI has started, but no checks have passed until the queued runs finish.

## Next exact action

Monitor CI runs #42 and #43 for the current head and fix any lint, type, unit, build or E2E failures. Add service-level tests for all four generation flows and tracking failure cases. Review PR stack #14 → #15 → #16 before merge; all three remain open drafts and must be merged in dependency order.
