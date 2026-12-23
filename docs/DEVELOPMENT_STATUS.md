# Teacher AI Assistant — Development Status

> Snapshot date: **2026-12-23**
> Verify live GitHub state before relying on this snapshot.

## Current focus

Complete and verify the shared AI generation lifecycle, standardize metadata and retry/fallback observability, then review the stacked PR dependencies before pilot use.

## Branch and PR

- Branch: `feat/common-ai-generation-pipeline`
- Draft PR: [#16 — Add shared AI generation validation pipeline](https://github.com/kotekarpraveen/teacher-ai-assistant/pull/16)
- Base: `feat/unified-resource-provenance-engine` (stacked PR #15).
- Latest branch head: `81854ce5fc6a142f6b123cb1325efda787f50082`.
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
- Unit regression coverage verifies lesson regeneration uses tracked validation, propagates the same transaction to lesson update and content sync, and performs no persistence after validation failure.
- A real PostgreSQL integration test installs a temporary test-only trigger that rejects `COMPLETED` generation updates, then verifies lesson and content writes roll back and the generation request is marked `FAILED` outside the rolled-back transaction.
- The fake transaction-runner test remains as fast unit-level contract coverage; the PostgreSQL integration test now validates the actual database transaction semantics.
- `LessonService.regenerateLesson` now uses the shared tracked generation pipeline and `persistTrackedGeneration`; lesson update, content synchronization and generation completion occur in one Prisma transaction.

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
- All resource types use a versioned output-metadata envelope containing content type, service prompt version, actual provider prompt version, generation mode, quality score, retry count and fallback-used flag.
- Completion validates the metadata envelope, actual provider/model, resource ID and non-negative usage metrics before recording `COMPLETED`.
- Completion and failure status updates are conditional database transitions from `PENDING`; duplicate/concurrent terminal updates cannot overwrite an already completed or failed request. Completion fails closed when the conditional update affects no row.
- `ResilientAIProvider` now reports retry count and whether the accepted result came from sample fallback; the values are stored in output metadata for lesson, worksheet, quiz and homework generation.
- Generation failure responses from the lesson, worksheet, quiz and homework generation endpoints use the shared diagnostic-redaction helper.

### Tests added or corrected

- Provider retry, exponential backoff, fallback, no-fallback for Kannada, non-retryable error and fallback-failure tests.
- OpenAI HTTP status, malformed JSON and empty completion classification tests.
- Generation tracking tests for actual provider/model, usage metrics, required metadata fields, provider prompt version and retry/fallback telemetry.
- Added regression coverage proving a duplicate completion is rejected after the request has already transitioned.
- Regression coverage for unexpected pipeline exceptions, failure-tracking errors, transaction propagation, and rollback orchestration when completion tracking fails.
- Added provenance tests for curriculum board selection and class-grade/teacher-subject mismatch.
- Existing safety API expectations updated to the shared pipeline's 422 response/message.
- Invalid curriculum-topic test expectation aligned with the current 400 response message.

## CI verification

- CI runs #245 and #246 passed after the lesson regeneration refactor.
- CI run #254 exposed a TypeScript narrowing issue in the PostgreSQL test; it was fixed in commit `81854ce5`.
- CI run #311 completed successfully on the generation metadata/lifecycle changes: dependency installation, lint, typecheck, PostgreSQL migration deployment, unit and PostgreSQL integration tests, build, Playwright browser installation and end-to-end tests all passed.
- CI runs #322 and #323 exposed interference from the PostgreSQL rollback test's global temporary trigger while API tests ran in parallel. The trigger is now scoped to the integration test's own generated request ID.
- Fresh push CI run #324 and matching PR CI run #325 are running against the trigger-isolation fix.
- CI green and GitHub mergeability are validation signals, not approval to merge. PR #16 remains draft and unmerged.

## Pending work

### P0 — Review and lifecycle completeness

- [x] Refactor `regenerateLesson` to use shared validation, request tracking and atomic persistence.
- [x] Add lesson-regeneration regression coverage for successful flow, validation failure and teacher ownership.
- [x] Add real PostgreSQL rollback integration coverage and run it in CI against PostgreSQL 16.
- [x] Standardize and validate generation completion metadata across lesson, worksheet, quiz and homework generation.
- [x] Record the actual provider prompt version, retry count and fallback-used flag alongside provider/model and usage metrics.
- [x] Guard generation state transitions so only PENDING requests can move to COMPLETED or FAILED.
- [x] Add tests for metadata schema validation, provider/model requirements, metric validation, and retry/fallback telemetry.
- [ ] Recheck PR #14 → #15 → #16 dependency order before requesting review or merging. No PR has been merged as part of this work.

### P1 — Resilience follow-through

- [ ] Verify teacher-facing UI clearly labels sample fallback content before teachers use it.
- [ ] Consider provider-specific Retry-After support and broader operational metrics after baseline CI is green.
- [ ] Ensure deployed environment variables are documented: `AI_PROVIDER_TIMEOUT_MS`, `AI_PROVIDER_MAX_ATTEMPTS`, `AI_FALLBACK_ENABLED`.

### P2 — Product quality

- [x] Apply shared diagnostic redaction to generation failure responses for all four resource types.
- [ ] Improve teacher-facing generation status visibility and fallback labelling.
- [ ] Add end-to-end coverage across all four resource types and their regeneration flows.
- [x] Persist provider latency, retry count, fallback usage and estimated cost in generation records/metadata.
- [ ] Add dashboard/reporting for provider latency, retry count, fallback rate and estimated cost.

## Last-session handover

- Centralized successful generation persistence in `persistTrackedGeneration` for lesson, worksheet, quiz and homework creation.
- Lesson regeneration now uses the same atomic lifecycle, with lesson update, content synchronization and completion metadata in one transaction.
- Added dedicated lesson regeneration tests and a real PostgreSQL rollback integration test using a test-only trigger.
- Standardized generation metadata across all resource types and added provider prompt-version, retry-count and fallback-used telemetry.
- Enforced completion invariants for metadata schema, resource ID, provider/model and usage metrics.
- Added conditional PENDING-to-terminal state transitions to prevent duplicate/concurrent requests from overwriting terminal generation states; added a duplicate-completion regression test.
- Scoped the PostgreSQL test-only failure trigger to its own generation request so parallel API tests remain isolated.
- CI provisions PostgreSQL 16 and runs `prisma migrate deploy` before unit/integration tests. Latest-head push CI run #311 passed all checks, including PostgreSQL integration and Playwright E2E; matching PR run #312 was still in progress at snapshot time.
- PR #16 is still a draft and unmerged. CI database is ephemeral; no production database, deployment or environment was changed.

## Next exact action

Review teacher-facing fallback/status visibility and verify the PR #14 → #15 → #16 dependency stack. Keep PR #16 unmerged until the dependency stack is reviewed and explicit approval is given.
