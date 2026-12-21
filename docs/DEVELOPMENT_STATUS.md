# Teacher AI Assistant — Development Status

> Snapshot date: **2026-12-21**
> Verify live GitHub state before relying on this snapshot.

## Current focus

Complete atomic generation lifecycle persistence and verify the shared AI pipeline across all four teaching-resource services.

## Branch and PR

- Branch: `feat/common-ai-generation-pipeline`
- Draft PR: [#16 — Add shared AI generation validation pipeline](https://github.com/kotekarpraveen/teacher-ai-assistant/pull/16)
- Base: `feat/unified-resource-provenance-engine` (stacked PR).
- Latest implementation commit: `8b40bdcf9214c1f3ed2ae05f8b1ba8f09f8bfb2c`.
- PR #16 is open, draft, and currently not mergeable because its base branch is four commits behind PR #15.
- PR #14 and #15 remain open drafts in the dependency stack.
- PR #6 remains open against `main`; its fallback approach was reviewed and reimplemented/hardened on this feature branch rather than merging its older diff into the stacked branch.

## Implemented and committed

### Shared generation pipeline

- Shared validation pipeline integrated into lesson, worksheet, quiz and homework generation.
- Shared request lifecycle tracking in `apps/api/src/services/generation-execution.service.ts`.
- Resource-specific rules preserved:
  - Lesson visual schema validation and trusted provenance hydration.
  - Worksheet answer consistency and educational quality.
  - Quiz server-authoritative total-mark calculation.
  - Homework task/time workload validation as a typed stage.
- Pipeline typed failures include provider, malformed JSON, schema, safety, workload and quality failures.
- Resource persistence and the `GenerationRequest: COMPLETED` update now execute inside the same Prisma transaction for lesson, worksheet, quiz and homework generation.
- If the completion tracking update fails, the resource transaction rolls back instead of leaving a saved resource with an incomplete generation record.
- Unexpected pipeline exceptions are recorded as `GENERATION_EXECUTION_ERROR`; failure-tracking errors preserve both the original and tracking exceptions.

### Provider resilience

- Added `ProviderRequestError` with explicit retryability and optional HTTP status.
- OpenAI requests now have a configurable timeout (default 30 seconds; bounded 1–120 seconds through config).
- HTTP 408, 409, 425, 429 and 5xx failures are classified as transient; other HTTP failures are not retried.
- Network/timeout failures and malformed/empty OpenAI completion responses are classified as transient.
- Added exponential backoff with a maximum of three total primary-provider attempts (default 3).
- Added deterministic mock sample fallback after transient retries are exhausted, enabled by default for OpenAI and configurable with `AI_FALLBACK_ENABLED=false`.
- Sample fallback is limited to English requests. Kannada requests never silently receive English content.
- Fallback results are explicitly labelled `provider: MOCK_FALLBACK`, `model: mock-pedagogy-v1`.
- Schema, safety, workload and educational-quality validation remain outside the provider retry layer; validation failures are not retried or hidden by fallback.
- Actual accepted provider and model are now persisted on successful generation requests, including fallback identity.

### Tests added or corrected

- Provider retry, exponential backoff, fallback, no-fallback for Kannada, non-retryable error and fallback-failure tests.
- OpenAI HTTP status, malformed JSON and empty completion classification tests.
- Generation tracking test for actual provider/model and usage metrics.
- Existing safety API expectations updated to the shared pipeline's 422 response/message.
- Invalid curriculum-topic test expectation aligned with the current 400 response message.

## CI verification

- CI run #203 passed all 11 steps on an earlier generation-pipeline head, before the latest lifecycle changes.
- CI run #209 failed at lint on commit `441f0b9` because the thrown API error did not preserve its original cause. The error now uses the native `cause` option.
- The latest transaction and regression-test changes are on head `8b40bdc`.
- No fresh full GitHub Actions run is currently reported for that exact head. The latest observed commit status only reports Vercel success; this is not a substitute for lint, typecheck, unit, build and E2E validation.
- Do not claim the latest head is CI-green or merge-ready until a full CI run completes successfully.

## Pending work

### P0 — CI and PR stack

- [ ] Obtain a fresh full CI run on the exact latest PR #16 head and fix any failures.
- [ ] Synchronize PR #16 with the four commits added to its base branch without overwriting PR #16's own CI workflow changes.
- [ ] Recheck PR #14 → #15 → #16 dependency order and mergeability before any merge. No PR has been merged as part of this work.

### P1 — Resilience follow-through

- [ ] Add service-level transaction rollback tests that prove a resource is not committed when generation completion tracking fails.
- [ ] Verify teacher-facing UI clearly labels sample fallback content before teachers use it.
- [ ] Consider provider-specific Retry-After support and operational metrics after baseline CI is green.
- [ ] Ensure deployed environment variables are documented: `AI_PROVIDER_TIMEOUT_MS`, `AI_PROVIDER_MAX_ATTEMPTS`, `AI_FALLBACK_ENABLED`.

### P2 — Product quality

- [ ] Improve teacher-safe provider failure messaging and generation status visibility.
- [ ] Add end-to-end coverage across all four resource types.
- [ ] Add operational metrics for provider latency, retry count, fallback rate and estimated cost.

## Last-session handover

- Fixed CI lint's `preserve-caught-error` failure by attaching the original pipeline exception as the cause.
- Added optional Prisma transaction support to `GenerationRequestRepository.update`.
- Moved successful generation completion updates into the same transaction as resource creation and content synchronization for lessons, worksheets, quizzes and homework.
- Added a regression test asserting that completion metadata is written through the resource transaction.
- Updated PR #16's description to reflect the actual integration and the outstanding CI/base synchronization blockers.
- No PR merges, production deployments, environment changes or database migrations were performed.

## Next exact action

Get a fresh full CI result on head `8b40bdc`. Then safely synchronize PR #16 with its updated base branch and add a transaction rollback test before requesting review.
