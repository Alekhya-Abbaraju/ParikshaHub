# Scenario 3 and Scenario 5 Implementation Notes

This document distinguishes implemented behaviour from verified behaviour. A code path is not considered fully verified until it has been exercised in the local environment.

## Scenario 3 — Examination-centre cancellation and candidate reallocation

**Status: Implemented and manually verified for the demonstration dataset.**

### Implemented and observed
- Centre cancellation updates centre availability.
- Candidates affected by the cancelled centre are identified for reallocation.
- Reallocation checks centre capacity and accessibility requirements.
- Existing admit cards for affected applications are invalidated.
- Replacement admit-card versions are created.
- Notification events are recorded for affected applications.

### Verification scope
The cancellation/reallocation workflow was exercised against seeded demonstration data. Replacement card creation and notification event records were checked.

### Not claimed
- A 900-candidate or production-scale cancellation/reallocation load test.
- Exactly-once delivery through a real SMS/email provider; notification records demonstrate event processing, not external delivery.
- Full randomized concurrency/invariant testing under simultaneous centre cancellations.

## Scenario 5 — Candidate photo update and urgent admit-card regeneration

**Status: Photo update and replacement card generation were manually verified. Urgent queue routing and stale-card protection have now been added to the feature branch; runtime verification is pending.**

### Previously verified end-to-end
- Candidate photo upload and persistence.
- Existing active admit-card versions invalidated after the photo update.
- A replacement card version created.
- PDF generation completed and the updated photo was visible in the candidate UI.

The observed replacement was version 2, and its generated PDF was accessible through the application.

### Added in this branch
- Persisted `generationPriority` on `AdmitCard`, defaulting to `BULK`.
- Photo-update regeneration requests are marked `URGENT`.
- Publisher routes urgent and bulk jobs to separate routing keys.
- Worker declares durable urgent and bulk queues and registers the urgent consumer first.
- Worker recovery republishes pending/interrupted cards using their persisted priority.
- Conditional database updates prevent an in-flight PDF job from changing an invalidated card back to `GENERATED`.

### Remaining verification
- Apply the Prisma migration and regenerate the Prisma client.
- Restart RabbitMQ/API/workers and verify the urgent and bulk queues are created.
- Put bulk work in the queue, trigger a photo update, and confirm the urgent request is consumed first.
- Invalidate a card while its PDF is being generated and confirm its status remains `INVALIDATED`.
- Restart the worker with pending urgent and bulk records and confirm recovery preserves their priorities.

**Priority semantics:** urgent jobs are selected ahead of queued bulk jobs when the worker becomes available. A running PDF-generation operation is not preempted.

