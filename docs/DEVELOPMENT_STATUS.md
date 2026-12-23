# Teacher AI Assistant — Development Status

> Snapshot date: **2026-12-23**
> Verify live GitHub state before relying on this snapshot.

## Current focus

Complete the shared AI generation lifecycle safely, then audit regeneration paths and strengthen database-backed rollback coverage before pilot use.

## Branch and PR

- Branch: `feat/common-ai-generation-pipeline`
- Draft PR: [#16 — Add shared AI generation validation pipeline](https://github.com/kotekarpraveen/teacher-ai-assistant/pull/16)
- Base: `feat/unified-resource-provenance-engine` (stacked PR #15).
- Latest synchronized head: `ed09b1b81361e97b760669c93b6c26e1b3e8fc1e`.
- PR #16 is open, draft, unmerged, and GitHub reports it as mergeable.
- PR #16 includes the latest PR #15 base changes; compare status is ahead 101, behind 0.
- PR #14 and #15 remain dependencies in the draft PR stack. Review and merge in dependency order only after explicit approval.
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
- Added `persistTrackedGeneration` to centralize resource persistence and generation completion.
- Resource creation, content synchronization and the `GenerationRequest: COMPLETED` metadata update execute inside the same Prisma interactive transaction for lesson, worksheet, quiz and homework generation.
- If persistence or completion tracking fails, the transaction rolls back; failure status is then recorded outside the rolled-back transaction.
- If failure tracking also fails, both the original and tracking errors are preserved in an `AggregateError`, with the tracking error as its cause.
- A regression test exercises transaction orchestration with a fake transaction runner. This verifies the helper's rollback contract but is **not** a live PostgreSQL rollback integration test.
- Regeneration paths have not yet been fully audited for equivalent atomicity; see pending work.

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
- Actual accepted provider and model are persisted on successful generation requests, including fallback identity.

### Tests added or corrected

- Provider retry, exponential backoff, fallback, no-fallback for Kannada, non-retryable error and fallback-failure tests.
- OpenAI HTTP status, malformed JSON and empty completion classification tests.
- Generation tracking test for actual provider/model and usage metrics.
- Regression coverage for unexpected pipeline exceptions, failure-tracking errors, transaction propagation, and rollback orchestration when completion tracking fails.
- Added provenance tests for curriculum board selection and class-grade/teacher-subject mismatch.
- Existing safety API expectations updated to the shared pipeline's 422 response/message.
- Invalid curriculum-topic test expectation aligned with the current 400 response message.

## CI verification

- CI run #238 passed all checks on the generation pipeline before base synchronization.
- After synchronization to `ed09b1b`, both CI runs #239 and #240 completed successfully.
- Both latest-head runs passed dependency installation, lint, typecheck, unit tests, build, Playwright browser installation and end-to-end tests.
- CI green and GitHub mergeability are validation signals, not approval to merge. PR #16 remains draft and unmerged.

## Pending work

### P0 — Review and lifecycle completeness

- [ ] Audit `regenerateLesson` and any worksheet/quiz/homework regeneration flows for consistent validation, request tracking, persistence and atomic completion semantics.
- [ ] Review whether generation completion metadata always records the correct resource ID and provider/model details in every path.
- [ ] Add a real PostgreSQL integration test proving resource persistence rolls back when generation completion tracking fails.
- [ ] Recheck PR #14 → #15 → #16 dependency order before requesting review or merging. No PR has been merged as part of this work.

### P1 — Resilience follow-through

- [ ] Verify teacher-facing UI clearly labels sample fallback content before teachers use it.
- [ ] Consider provider-specific Retry-After support and operational metrics after baseline CI is green.
- [ ] Ensure deployed environment variables are documented: `AI_PROVIDER_TIMEOUT_MS`, `AI_PROVIDER_MAX_ATTEMPTS`, `AI_FALLBACK_ENABLED`.

### P2 — Product quality

- [ ] Improve teacher-safe provider failure messaging and generation status visibility.
- [ ] Add end-to-end coverage across all four resource types and their regeneration flows.
- [ ] Add operational metrics for provider latency, retry count, fallback rate and estimated cost.

## Last-session handover

- Centralized successful generation persistence in `persistTrackedGeneration`.
- Moved resource creation, content synchronization and completion metadata updates into one Prisma transaction for all four resource types.
- Failure tracking occurs outside the rolled-back transaction; simultaneous tracking failures preserve both errors.
- Synchronized PR #16 with PR #15 using merge commit `ed09b1b8`, preserving PR #16's implementation and CI workflow while bringing in the updated base and provenance tests.
- Both latest-head CI runs (#239 and #240) passed all checks.
- PR #16 is still a draft and unmerged. No production deployment, database migration or environment change was performed.

## Next exact action

Audit all regeneration code paths for the same atomic lifecycle guarantees, then add a real PostgreSQL rollback integration test. Keep PR #16 unmerged until the dependency stack is reviewed and explicit approval is given.
