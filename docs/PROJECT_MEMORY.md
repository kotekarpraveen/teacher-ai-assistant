# Teacher AI Assistant — Project Memory

> **Purpose:** This file is the durable project handover for future ChatGPT sessions and contributors.
> **Last verified:** 2026-12-20
> **Repository:** https://github.com/kotekarpraveen/teacher-ai-assistant
> **Default branch:** `main`
> **Current work branch:** `feat/common-ai-generation-pipeline`

## 1. Product vision

Build a reliable, reusable AI teaching assistant for teachers, with curriculum-aware workflows and teacher-controlled outputs. The product should help teachers plan, prepare, teach, practise, assess, analyse and improve.

## 2. Agreed MVP product decisions

- Target users: teachers handling both Karnataka State Board and CBSE.
- Target classes: Classes 6–10.
- Initial verified curriculum demonstration: CBSE, Class 8, Science, English.
- Curriculum approach: structure for Classes 6–10; only publish curriculum content as verified when supported by reviewed source evidence.
- Knowledge sources: official curriculum/textbook material plus teacher uploads.
- Initial UI languages: English and Kannada.
- Platform: responsive web application for mobile and laptop.
- Access: login plus a restricted Try Demo experience; demo users cannot persist saved work.
- Demo behaviour: live AI where configured, with a reliable sample fallback for demonstration.
- MVP content workflows: lessons, worksheets, quizzes, homework, answer keys, content library, PDF export and basic analytics.

## 3. Engineering principles

1. Trust and reliability before feature count.
2. Keep AI provider credentials and calls server-side.
3. Reuse shared contracts, validators, safety checks and generation infrastructure.
4. Treat model output as untrusted until parsed and validated against runtime schemas.
5. Do not silently repair malformed model output or save unvalidated content as successful.
6. Curriculum verification and provenance must be server-authoritative and traceable to reviewed source evidence.
7. Preserve existing working features and avoid parallel/duplicate implementations.
8. Add regression tests for bug fixes and new shared infrastructure.
9. Keep secrets, environment files and private keys out of Git.
10. Never claim CI or tests passed unless the relevant run actually reports success.

## 4. Architecture overview

- Monorepo with `apps/web`, `apps/api`, shared packages and tests.
- Web: React/Vite.
- API: Node.js/Express.
- Persistence: Prisma with PostgreSQL.
- Shared packages include contracts, AI, validation and configuration.
- AI generation is accessed through a server-side `AIProvider` abstraction.
- AI resource workflows currently include lesson, worksheet, quiz and homework generation services.
- Generation requests are recorded through `GenerationRequestRepository`.

## 5. Important repository history and current work

### Previously completed / recorded

- Security-hardening PR #1 was merged.
- CI workflow repair was merged.
- Predictable hard-coded production JWT secret was removed.
- Environment files and private key files are covered by `.gitignore`.
- CI workflow is intended to run lint, type-check, unit tests, build and E2E tests.
- PR #2 (lesson merge lint / Zod validation work) was subsequently reported merged.
- Existing curriculum provenance work is being developed in PRs #14 and #15.
- PR #15 introduces shared resource provenance resolution and lesson provenance integration, along with shared model JSON parsing and content-safety checks. Confirm current PR/base status in GitHub before changing or merging the stack.

### Current AI generation pipeline work

- Branch: `feat/common-ai-generation-pipeline`.
- Draft PR: [#16 — Add shared AI generation validation pipeline](https://github.com/kotekarpraveen/teacher-ai-assistant/pull/16).
- PR #16 was created against `feat/unified-resource-provenance-engine` as a stacked PR based on the provenance work in PR #15.
- Added `packages/ai/src/pipeline/generationPipeline.ts`.
- Exported the pipeline from `packages/ai/index.ts`.
- Added `tests/ai-generation-pipeline.test.ts`.
- Pipeline stages: provider execution → parsed output → schema validation → safety validation → educational quality validation.
- Typed failure stages: `PROVIDER_ERROR`, `MALFORMED_JSON`, `SCHEMA_VALIDATION_FAILED`, `SAFETY_VIOLATION`, `QUALITY_CHECK_FAILED`.
- Provider retry/fallback policy deliberately remains inside the configured AI provider; the shared pipeline owns the common post-generation trust boundary.
- Eight tests were added to cover successful generation and the pipeline failure gates.
- **Verification caveat:** at the last check on 2026-12-20, GitHub had not reported a workflow run or commit status for the PR #16 head commit. Do not describe the changes as CI-passing until a real successful run is visible.

## 6. Next work — do in this order

### Priority 1: Validate the current PR stack

- Check live status, base/head branches, mergeability and CI for PRs #14, #15 and #16.
- Respect the stacked dependency order. Do not merge #16 ahead of its required base changes.
- Run or wait for repository CI; resolve all lint, type-check, unit, build and E2E failures.
- Review the pipeline tests and types against the actual package configuration.

### Priority 2: Verify all four generation integrations

Lesson, worksheet, quiz and homework generation now use `runGenerationPipeline` through the shared API tracking helper. Preserve resource-specific validation rules and add service-level integration tests.

### Priority 3: Complete generation tracking

- Shared request completion/failure handling and typed failure mapping are implemented for all four generation services.
- Follow up by persisting the actual provider/model reported by the accepted provider result, especially when fallback is used.
- Preserve latency, token usage, estimated cost, quality metadata and resource ID tracking.
- Keep completion after successful resource persistence; persistence failures must remain failed generations.

### Priority 4: Verify provider resilience

- Bounded transient-only retries, request timeout, malformed-response handling, English-only sample fallback and actual provider/model tracking are implemented.
- Validate deployed environment settings and teacher-facing fallback labelling.
- Add API/service-level integration tests proving validation failures do not retry or fallback.

### Priority 5: Quality and operational visibility

- Add integration tests across all four resource types.
- Add generation status visibility and useful teacher-safe error messages.
- Add observability for latency, failure stage, provider/model and cost.
- Keep safety checks contextual and age-appropriate; a keyword scan is only a coarse baseline, not a complete moderation system.

## 7. Shared AI generation integration (current implementation)

- The common pipeline is integrated into lesson, worksheet, quiz and homework generation services.
- API orchestration and generation-request lifecycle handling are shared in `apps/api/src/services/generation-execution.service.ts`.
- Typed pipeline failure stages include provider, malformed JSON, schema, safety, workload and educational-quality failures.
- Resource-specific output preprocessing is supported between JSON parsing and the shared schema validation. Lesson generation uses this for visual schema validation and trusted provenance hydration.
- Homework generation uses the shared workload gate and retains its task-count/time checks.
- Quiz generation retains server-authoritative total-mark calculation.
- Worksheet generation retains answer consistency and educational quality validation.
- Generation requests are marked complete only after the resource and content-index transaction succeeds; persistence failures are recorded as failures.
- Pipeline tests cover typed workload failures and resource-specific preprocessing in addition to the original validation gates.
- **Verification caveat:** the CI workflow was updated to run for feature-branch pushes and pull requests targeting any branch. Runs #42–#44 were cancelled before test steps; runs #48 and #49 were in progress at dependency installation at the latest check. Do not claim CI or tests passed until a completed successful run is visible.

## 8. Provider resilience (current implementation)

- PR #6's older fallback implementation was reviewed but not copied unchanged because it fell back on any provider exception.
- `ProviderRequestError` classifies transient vs permanent provider failures.
- OpenAI requests use a bounded configurable timeout (default 30 seconds).
- Network/timeout, HTTP 408/409/425/429/5xx, malformed API JSON and empty completion responses are retryable.
- Permanent HTTP errors (for example 400/401/403/404) are not retried.
- `ResilientAIProvider` uses bounded exponential backoff (maximum three total primary attempts by default).
- After transient retries are exhausted, deterministic mock fallback is enabled by default for English requests only. Kannada requests do not receive silent English fallback.
- Fallback result is labelled `MOCK_FALLBACK` / `mock-pedagogy-v1`.
- The shared schema, safety, workload and quality gates remain downstream; their failures are not retried or bypassed by provider fallback.
- Successful generation tracking now persists the actual provider and model returned by the accepted result.
- Environment controls: `AI_PROVIDER_TIMEOUT_MS`, `AI_PROVIDER_MAX_ATTEMPTS`, `AI_FALLBACK_ENABLED`.
- Regression tests cover transient retries, non-retryable errors, fallback, Kannada protection, malformed completions, provider/model tracking, and prove schema/safety validation failures do not trigger retry or fallback.
- CI run #52 had 3 stale assertion failures after lint and typecheck passed; those assertions were corrected. Runs #93/#94 for the previous head were cancelled by newer commits. Latest head runs #99/#100 are queued/pending and not yet verified.

## 9. Open decisions / items to verify

- Current live status and CI results for PRs #14, #15 and #16.
- Whether PR #6's provider fallback implementation is still the correct base to extend; inspect its current diff and branch before reusing it.
- Exact provider retry limits, timeout values and fallback ordering.
- Final production hosting and operational monitoring configuration.
- Which curriculum sources have been fully reviewed and can legitimately be marked verified.

## 10. Session start checklist for ChatGPT or a new contributor

1. Read this file first.
2. Read `docs/DEVELOPMENT_STATUS.md` for the latest snapshot.
3. Inspect live GitHub PRs, branches, commits and CI; this file may be stale.
4. Inspect relevant source files before editing. Do not assume this document describes the latest code.
5. Preserve existing user-approved product decisions and architecture.
6. State the exact branch and PR being changed.
7. Make small, testable commits; report changed files and commit/PR links.
8. Update `docs/DEVELOPMENT_STATUS.md` at the end of each meaningful session.
9. Update this file when product decisions, architecture or durable project direction changes.
10. Clearly distinguish implemented, committed, CI-verified, merged and deployed work.

## 11. Required end-of-session handover format

Every development session should update the status document with:

- Date and active branch / PR.
- What was inspected.
- What was implemented and exact files changed.
- Commit SHA(s) and PR link.
- Tests run and their actual results.
- CI status (including pending/no-run states).
- Known bugs, risks and blockers.
- Next exact task, with dependencies and acceptance criteria.

**Source of truth:** GitHub code and live CI are authoritative for implementation state. These documents are the navigation and handover layer; verify live state before acting.
