# ParikshaHub — Examination Management Platform

ParikshaHub is a full-stack examination management prototype built for the Algohire Software Engineer take-home assessment.

It provides a candidate portal for browsing examinations, submitting applications, viewing payment history, tracking application status, and downloading generated admit cards. The backend includes examination-centre allocation, answer-sheet scoring, background workers, and event-driven processing.

## Technology Stack

**Frontend**
- React
- TypeScript
- Vite
- Tailwind CSS
- React Router
- Axios

**Backend**
- Node.js
- Express 5
- TypeScript
- Prisma ORM
- PostgreSQL
- RabbitMQ
- Redis
- PDFKit
- Swagger / OpenAPI

**Infrastructure and Testing**
- Docker Compose
- Vitest
- ESLint

## Project Structure

```text
algohire-assessment/
├── backend/
│   ├── prisma/
│   ├── scripts/
│   └── src/
│       ├── config/
│       ├── docs/
│       ├── events/
│       ├── middleware/
│       ├── routes/
│       ├── service/
│       └── workers/
├── frontend/
├── docs/
│   ├── events.md
│   ├── load-test-results.md
│   ├── openapi.yaml
│   ├── operations.md
│   └── solution.md
└── docker-compose.yml
```

## Prerequisites

- Node.js 22 or later
- npm
- Docker Desktop with Docker Compose
- Git

## Local Setup

### 1. Start backend services and infrastructure

From the project root:

```bash
docker compose up -d --build
docker compose ps
```

### 2. Start the frontend

Open a second terminal from the project root:

```bash
cd frontend
npm install
npm run dev
```

Candidate portal: `http://localhost:5173`

### 3. Access the backend

- Main API: `http://localhost:5000`
- Swagger documentation: `http://localhost:5000/api-docs`

The Compose configuration publishes PostgreSQL on host port `5433` (container port `5432`) and starts the API processes, workers, and supporting infrastructure. The frontend is started separately.

## Core Features

### Candidate Portal
- Browse examinations and view examination details
- Submit examination applications
- Complete payments through a mock payment gateway
- View payment history and application status
- View and download generated admit cards
- View examination results and result revision history

### Backend Processing
- Examination-centre allocation with capacity constraints
- Payment processing with callback idempotency
- RabbitMQ-based event communication
- Background workers for application, notification, and admit-card processing
- Admit-card generation and recovery of interrupted jobs
- Answer-sheet image uploads and scoring
- Versioned answer keys and revised scoring results
- Redis-backed caching

## Verification

Run backend commands from the `backend` directory:

```bash
npm run build
npm test
npm run scenario:1
npm run scenario:verify:all
npm run scenario:7
npm run scenario:10
npm run load-test:allocation
```

Run frontend checks from the `frontend` directory:

```bash
npm run build
npm run lint
```

The scenario commands exercise selected workflows. They are not a complete automated implementation of every assessment scenario.

## Scenario Verification Status

| Scenario | Implementation and verification |
|---|---|
| 1 — Payment timeout and idempotency | Payment timeout, late callback, duplicate callback handling, and the one-hour timeout behavior manually verified. |
| 2 — Examination allocation | Allocation and recovery workflow verified with a 500-application load test. |
| 3 — Centre cancellation | Reallocation, admit-card invalidation/regeneration, and notification event records verified. |
| 4 — Admit-card recovery | Worker restart and recovery of an interrupted generation job verified, including PDF creation. |
| 5 — Candidate photo update and urgent regeneration | Photo replacement and regenerated PDF verified in the UI. Persisted URGENT priority, separate urgent/bulk queues, and invalidation-safe completion are implemented; the new priority path still needs a dedicated runtime test. |
| 7 — Hub uploads | Chunk upload, duplicate detection, and finalization protections verified with the scenario runner and UI. |
| 10 — Revised answer key | Versioned answer keys, rescoring, dropped-question handling, and result revision history verified with a two-candidate test. Full-population normalization recomputation is implemented but its runtime path remains unverified. |

Scenario coverage is selective. The implementation does not claim that every assessment scenario has been completed.

## Performance Results

Performance measurements were collected locally against the development environment. They are indicative test results, not production capacity guarantees.

See [docs/load-test-results.md](docs/load-test-results.md) for the test setup and measurements.

- Allocation test: 500 applications processed, 500 allocated, approximately 102.65 applications/second.
- Result-history lookup: 200 sequential requests succeeded, with approximately 6.27 ms average latency and 149.89 requests/second measured using total elapsed time.

The result-history test was sequential and used a single candidate with two revisions. It was not a concurrent stress test.

## Architecture and Documentation

The backend is organized as a modular application with separately running API processes and background workers. It uses RabbitMQ for asynchronous event communication and PostgreSQL for persistent data.

This is a take-home prototype, not a collection of independently developed and deployed microservices.

- [Solution overview](docs/solution.md)
- [Event contracts](docs/events.md)
- [OpenAPI specification](docs/openapi.yaml)
- [Operations guide](docs/operations.md)
- [Load-test results](docs/load-test-results.md)

## Known Limitations

- Payments use a mock gateway; no real payment provider is integrated.
- Notification events are processed and persisted, but real SMS delivery is not integrated.
- Scenario 10's two-candidate rescoring runner passes. The newly added full-population normalization recomputation path still needs runtime verification and larger-scale testing.
- Upload batch duplicate detection currently relies on the supplied batch hash rather than computing a hash from all uploaded file contents on the server.
- File storage uses a Docker volume and is intended for the local prototype.
- Retry, dead-letter, and transactional-outbox behavior would need further hardening for production.
- Frontend automated tests have not yet been added.
- Performance results are local development measurements and do not establish production-scale capacity.

## Demo and Submission

- GitHub repository: https://github.com/Alekhya-Abbaraju/ParikshaHub
- Local demonstration: Run the project using the Docker Compose and frontend instructions above. A public deployment is not required for this assessment.
- Walkthrough video: https://drive.google.com/file/d/1tzpx5CPJYIrLxMgqly9r2f7A8fr5q5dq/view?usp=drive_link

## AI Assistance

AI-assisted tools were used during development for code suggestions, debugging, documentation, and test-case exploration. Implementation behavior was reviewed and manually validated through local execution and API testing.
