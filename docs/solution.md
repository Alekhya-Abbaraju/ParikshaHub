# ParikshaHub — Solution Document

## 1. Project Overview

ParikshaHub is a candidate examination portal prototype for managing recruitment examinations, applications, examination-centre allocation, payments, admit cards, and candidate notifications.

The implementation focuses on reliable application processing, deterministic examination allocation, recovery from interrupted allocation jobs, and admit-card generation.

This is a working prototype. It does not claim to implement the complete production-scale requirements of a platform serving nine lakh candidates.

## 2. Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, Vite |
| Backend | Node.js, Express 5, TypeScript |
| ORM | Prisma 6 |
| Database | PostgreSQL |
| Message broker | RabbitMQ |
| Cache | Redis |
| API documentation | Swagger |
| PDF generation | PDFKit |
| Infrastructure | Docker Compose |
| Testing | Vitest |

## 3. Architecture

The backend currently follows a modular-monolith architecture with separately executable worker processes.

### Main components

- **Candidate module:** candidate profile and candidate-related APIs.
- **Examination module:** examination details and schedules.
- **Application module:** application submission and processing.
- **Payment module:** payment processing and callback handling.
- **Allocation module:** examination-centre and seat allocation.
- **Admit-card module:** admit-card generation and download.
- **Notification module:** notification event processing.

### Worker processes

Three worker processes are available:

1. Application worker
2. Admit-card worker
3. Notification worker

RabbitMQ is used for asynchronous event communication. PostgreSQL stores persistent application data. Redis provides read-through caching for examination listings, with PostgreSQL fallback when the cache is unavailable or empty.

The API and workers are started as separate processes, but the business modules currently share one backend codebase and database. They are not independently deployed microservices.

### Architecture diagram

```text
                 React + TypeScript
                         |
                         v
                 Express REST API
                         |
       +-----------------+------------------+
       |                 |                  |
       v                 v                  v
   Application       Allocation          Payment
     Module            Module             Module
       |                 |                  |
       +-----------------+------------------+
                         |
                         v
                    PostgreSQL
                         |
                         v
                      RabbitMQ
                         |
           +-------------+-------------+
           |             |             |
           v             v             v
      Application    Admit-card   Notification
        Worker        Worker        Worker
```

## 4. Important Design Decisions

### 4.1 Deterministic allocation

- Applications are processed in batches of 500.
- Accessibility-required applications are processed before general applications.
- Applications are ordered by submission time and ID.
- Seat allocation checks centre capacity and accessibility capacity.
- PostgreSQL advisory locking prevents concurrent allocation jobs for the same examination.
- Job progress and cursor information are persisted to support recovery.

### 4.2 Allocation recovery

Allocation jobs track their status, processed count, allocated count, failed count, and current phase.

If an allocation process fails after a completed batch, a subsequent request can resume the existing job instead of starting an unrelated allocation run.

### 4.3 Admit-card generation

Admit-card generation is handled through a separate worker process. Generated PDF files are made available through the backend download endpoint.

### 4.4 Event-driven processing

RabbitMQ publishers and worker processes support asynchronous processing for application, admit-card, and notification workflows.

Payment completion events are published to a durable topic exchange using persistent messages.

The notification worker:
- Consumes payment completion and centre cancellation events.
- Persists processed events in PostgreSQL through NotificationLog.
- Uses unique event IDs to prevent duplicate notification processing.
- Acknowledges successfully processed messages.
- Rejects messages when processing fails.

Notification delivery is currently simulated through worker logs. No external SMS provider is integrated.

### 4.5 Redis caching

Redis is used to cache the examination listing endpoint.

- Cache key: `exams:all`
- Expiration: 60 seconds.
- Cache hits return examination data from Redis.
- Cache misses retrieve data from PostgreSQL and populate Redis.
- Redis read/write failures fall back to PostgreSQL.
- Creating an examination or updating its status invalidates the cached listing.

Cache reads, writes, and invalidation were verified locally.

## 5. Scenario Verification

| Scenario | Implementation / verification status |
|---|---|
| Scenario 1 — Payment callback handling | Payment initiation, timeout, late success callback, idempotency, and duplicate callback protection manually verified. Exact one-hour delayed callback was tested and verified. |
| Scenario 2 — Large examination allocation | Allocation and recovery verified using a scaled-down dataset. A 500-application local load test completed successfully. |
| Scenario 3 — Centre cancellation and reallocation | Reallocation, admit-card invalidation/regeneration, and notification event records verified. |
| Scenario 4 — Admit-card worker recovery | Startup recovery of pending/interrupted records verified. Database status recovery and PDF generation confirmed. PDF download verified through the candidate UI. Full production-scale recovery not tested. |
| Scenario 5 — Candidate photo update and urgent regeneration | Photo update, replacement version, generated PDF, and updated photo in candidate UI manually verified. The merged implementation persists URGENT/BULK priority, routes jobs to separate queues, consumes the urgent queue first, republishes interrupted jobs with stored priority, and guards invalidated cards during processing. A dedicated runtime test of urgent-vs-bulk ordering remains pending. See [scenario3-and-5.md](./scenario3-and-5.md). |\n| Scenario 7 — Interrupted hub batch upload | Backend implementation, automated scenario runner, and frontend UI workflow verified. Resumable uploads, cross-hub duplicate detection, and duplicate finalization tested. |
| Scenario 10 — Revised answer key and rescoring | Implemented versioned answer keys, answer-sheet scoring, normalization configurations, result revisions, and candidate result-history API. Automated two-candidate test passed: both sheets rescored after three answer changes and one dropped question. |

### Scenario 7 — Hub batch upload

The Hub Operations module supports:
- Creating a batch with a unique batch identifier.
- Uploading records in individual chunks.
- Resuming an existing batch after an interrupted upload.
- Detecting an existing batch when another hub submits the same batch identifier.
- Preventing duplicate chunk insertion.
- Finalizing a batch and preventing duplicate application creation.

Verification was performed through the API, the automated `scenario:7` runner, and the frontend Hub Operations page.

The automated runner creates test records and verifies batch uniqueness, chunk persistence, completion, and application uniqueness in PostgreSQL.

The frontend demonstration verified batch creation, first-chunk upload, resume behaviour, cross-hub duplicate detection, second-chunk upload, and repeated finalization.

The batch hash is currently supplied by the caller; server-side content-hash calculation and verification are not implemented.

### Scenario 10 — Revised answer key and rescoring

The scoring module supports:
- Versioned answer keys with multiple accepted answers.
- Dropped questions, awarding one mark to every candidate.
- Scoring rules: +1 for correct, -0.25 for incorrect, and 0 for blank.
- Versioned shift and overall normalization configurations.
- Re-scoring all uploaded answer sheets against a selected answer-key version.
- Numbered result revisions preserving previous scores.
- Candidate result-history API showing previous marks, revised marks, mark differences, and question-level explanations.

Automated verification using `npm run scenario:10` passed with two sample candidates.

Observed results:
- Candidate 1: raw marks changed from 2.50 to 1.25.
- Candidate 2: raw marks changed from 5.00 to 1.25.
- Both candidates received revised normalized marks of 48.89.
- Both original and revised result revisions were preserved.

The passing two-candidate scenario runner uses supplied normalization statistics. The merged code also adds `recomputeNormalizationAndRescoreExam`, intended to calculate population mean and standard deviation overall and per shift from every answer sheet for the exam, persist a new normalization version, and create a new result revision. The backend TypeScript build passed after Prisma Client regeneration, but this full-population recomputation path has not yet been runtime-verified. Large-scale load testing, result publication scheduling, and production answer-sheet image storage remain future work.

### Scenario verification scripts

The available verification scripts cover Scenarios 2, 3, and 7. They include post-execution database checks and a dedicated Scenario 7 workflow runner. They do not constitute a complete end-to-end runner for every assessment scenario.

## 6. Test Results

### Backend automated tests

- Test files passed: 1
- Tests passed: 5

### Build and lint

- Frontend production build: passed
- Backend TypeScript build: passed
- Frontend ESLint: passed

### Scenario verification

- Scenario 2 allocation verification: passed
- Scenario 3 centre cancellation verification: passed
### Additional scenario verification

- Scenario 7 automated workflow: passed using `npm run scenario:7`.
- Scenario 7 frontend workflow: manually verified through the Hub Operations UI.
- Scenario 7 duplicate batch detection: verified across two different hub identifiers.
- Scenario 7 duplicate finalization: verified; repeated completion returned zero newly created applications.

### Allocation load test

A local scaled-down allocation test processed 500 applications.

- Applications processed: 500
- Successful allocations: 500
- Failed allocations: 0
- Allocation execution time: 4,871 ms
- Throughput: 102.65 applications/second

See [load-test-results.md](./load-test-results.md) for the test configuration, verification, and limitations.

## 7. Known Limitations and Future Improvements

- Scenario 10's two-candidate rescoring runner passed using supplied normalization statistics. The full-population normalization recomputation code is present and the backend build passed, but its runtime behavior and large-scale performance remain unverified.
- Scenario 10 has been tested with two answer sheets, not a production-scale candidate population. Large-scale rescoring and result publication scheduling need further work.
- Candidate result-history API is implemented; production authentication and authorization for candidate-specific access require further integration.
- Scenario 7 uses a caller-supplied batch hash; server-side content hashing and integrity verification are future improvements.
- Hub Operations is a prototype interface and does not yet have separate hub authentication or role-based access control.
- The backend is a modular monolith rather than three independently deployed services.
- A complete end-to-end runner covering every required scenario is not available.
- Result-history lookup was benchmarked with 200 sequential requests against one candidate with two revisions. All requests succeeded; average latency was 6.27 ms and measured throughput was 149.89 requests/second. This is a local sequential test, not a concurrent high-volume or production capacity benchmark.
- The load test is a single local run, not a production capacity benchmark.
- Scenario 3 notification records verify event processing, not delivery through a real SMS provider.
- Transactional outbox guarantees, retry limits, and dead-letter handling need further hardening.
- The frontend currently uses a configured candidate account for demonstration.
- Frontend automated test files have not yet been added.

## 8. Local Execution

Start infrastructure from the project root:

```bash
docker compose up -d
```

Configure the backend environment variables in `backend/.env`:

- `DATABASE_URL`
- `RABBITMQ_URL`
- `REDIS_URL`

Install dependencies and start the backend:

```bash
cd backend
npm install
npm run dev
```

Start workers in separate backend terminals:

```bash
npm run worker:application
```

```bash
npm run worker:admit-card
```

```bash
npm run worker:notification
```

Start the frontend in another terminal:

```bash
cd frontend
npm install
npm run dev
```

## 9. Verification Commands

Run from the backend directory:

```bash
npm run build
npm test
npm run scenario:verify:all
npm run load-test:allocation
```

Run from the frontend directory:

```bash
npm run build
npm run lint
```

## 10. AI Assistance

AI tools were used as development assistants for code suggestions, debugging, test ideas, and documentation refinement. Generated suggestions and code were reviewed and manually validated through local builds, automated tests, API checks, and scenario verification.
