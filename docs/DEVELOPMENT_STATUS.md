# Teacher AI Assistant — Development Status

> Snapshot date: **2026-12-20**
> Verify live GitHub state before relying on this snapshot.

## Current focus

Harden the shared AI generation pipeline with bounded provider retries, request timeouts, safe fallback, and accurate provider/model tracking.

## Branch and PR

- Branch: `feat/common-ai-generation-pipeline`
- Draft PR: [#16 — Add shared AI generation validation pipeline](https://github.com/kotekarpraveen/teacher-ai-assistant/pull/16)
- Base: `feat/unified-resource-provenance-engine` (stacked PR).
- Latest implementation commit: `e16059a7b6560afda8ae96243856d282cacc86b9`.
- PR #16 was open and mergeable at the latest status check.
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
- Resource persistence completes before the generation request is marked successful.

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

The previous completed CI run #52 failed during unit tests after lint and typecheck passed:
- 43 test files passed; 3 failed.
- 412 tests passed; 3 failed.
- Failures were two stale safety response expectations and one stale invalid curriculum-topic message expectation. Those assertions were corrected in subsequent commits.
- No successful full CI run is claimed yet.

For latest head `e87c2b6`:
- Runs #93/#94 for the previous head were cancelled as newer commits arrived.
- Run #99: push event for latest head `e16059a` — queued.
- Run #100: pull_request event for latest head `e16059a` — pending.
- Latest observed state: run #99 is queued; lint, typecheck, unit, build and E2E have not yet been re-verified on this exact head.

## Pending work

### P0 — CI and PR stack

- [ ] Wait for runs #99 and #100; fix any lint, typecheck, unit, build or E2E failures.
- [ ] Confirm all checks on the exact latest PR #16 head.
- [ ] Review PR #14 → #15 → #16 dependency order and mergeability before any merge.

### P1 — Resilience follow-through

- [ ] Add API/service integration tests proving retries happen only for transient provider failures.
- [ ] Verify teacher-facing UI clearly labels sample fallback content before teachers use it.
- [ ] Consider provider-specific Retry-After support and operational metrics after baseline CI is green.
- [ ] Ensure deployed environment variables are documented: `AI_PROVIDER_TIMEOUT_MS`, `AI_PROVIDER_MAX_ATTEMPTS`, `AI_FALLBACK_ENABLED`.

### P2 — Product quality

- [ ] Improve teacher-safe provider failure messaging and generation status visibility.
- [ ] Add end-to-end coverage across all four resource types.
- [ ] Add operational metrics for provider latency, retry count, fallback rate and estimated cost.

## Last-session handover

- Reviewed PR #6's older fallback implementation. It fell back on any provider exception, so it was hardened rather than copied unchanged.
- Implemented bounded transient-only retries, OpenAI request timeout, malformed completion classification, English-only sample fallback, and actual provider/model persistence.
- Added unit coverage for provider retry/fallback behaviour and generation tracking.
- Fixed three unit-test expectations exposed by CI run #52.
- Latest CI runs #93/#94 are queued. Do not report tests as passing until those runs complete.

## Next exact action

Monitor CI runs #93 and #94. Fix any failures on the latest head, then add an API-level integration test that verifies a transient provider error retries while safety/schema/quality failures do not retry or fall back.
