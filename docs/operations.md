# ParikshaHub — Operations Guide

## 1. Local infrastructure

The assessment demonstration runs locally with Docker Compose. The Compose file starts PostgreSQL, RabbitMQ, Redis, the database migration job, API processes, and background workers. The React frontend is started separately.

| Component | Host port | Container port | Purpose |
|---|---:|---:|---|
| PostgreSQL | 5433 | 5432 | Persistent application data |
| RabbitMQ | 5672 | 5672 | Asynchronous messaging |
| RabbitMQ Management UI | 15672 | 15672 | Queue and broker inspection |
| Redis | 6379 | 6379 | Cache |
| Main API | 5000 | 5000 | REST API and Swagger |
| Candidate service | 5001 | 5001 | Candidate API process |
| Payment service | 5002 | 5002 | Payment API process |
| Examination service | 5003 | 5003 | Examination API process |
| Frontend dev server | 5173 | — | Candidate portal |

PostgreSQL is published on host port **5433** to avoid conflicts with a locally installed PostgreSQL server. Containers connect to the database using the Compose service name `postgres` and container port `5432`.

## 2. Start the application

From the repository root:

```bash
docker compose up -d --build
docker compose ps
```

The Compose configuration runs the migration job before starting dependent API and worker containers.

Start the frontend in a separate terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the candidate portal at `http://localhost:5173`.

Swagger documentation is available at `http://localhost:5000/api-docs`.

RabbitMQ Management UI is available at `http://localhost:15672`. Use the credentials configured by the Compose RabbitMQ service.

## 3. Environment configuration

The Compose backend services receive their database, RabbitMQ, and Redis connection settings from the Compose environment.

For running backend processes directly on the host instead of through Compose, configure `backend/.env` with:

- `DATABASE_URL` pointing to `127.0.0.1:5433`.
- `RABBITMQ_URL` pointing to the host RabbitMQ listener.
- `REDIS_URL` pointing to the host Redis listener.

Do not start a host API or worker on a port already occupied by its Compose container. Choose either the Compose-managed backend processes or the corresponding host development process.

## 4. Worker operations

The Compose environment starts the application, admit-card, and notification workers as separate processes.

For local development outside Compose, run the relevant command from `backend`, in its own terminal:

```bash
npm run worker:application
npm run worker:admit-card
npm run worker:notification
```

Inspect worker logs with:

```bash
docker compose logs --tail 100 application-worker admit-card-worker notification-worker
```

## 5. Allocation operations

The allocation process:

- Processes applications in batches of 500.
- Prioritizes accessibility-required applications.
- Uses PostgreSQL advisory locking to prevent concurrent allocation jobs for the same examination.
- Persists job progress to support recovery.
- Tracks allocation failures and retries unresolved failures.

Run the allocation verification and local load test from `backend`:

```bash
npm run scenario:verify:allocation
npm run load-test:allocation
```

The recorded local test processed 500 applications in 4,871 ms, approximately 102.65 applications per second. This is a single-run development result, not a production capacity guarantee.

## 6. Failure and recovery

### API unavailable

1. Inspect API container logs: `docker compose logs --tail 100 api`.
2. Verify PostgreSQL, RabbitMQ, and Redis health with `docker compose ps`.
3. Resolve the underlying connection or application error before restarting the affected service.

### Worker unavailable

1. Inspect the affected worker logs.
2. Check RabbitMQ connectivity and queue state in the management UI.
3. Restart the affected worker after resolving the cause: `docker compose restart admit-card-worker` (replace the service name as appropriate).
4. Verify resulting database records and generated files.

### Allocation interrupted

1. Inspect the allocation job status and persisted progress.
2. Re-submit the allocation request for the same examination to resume the existing job.
3. Run the allocation verification script and inspect the resulting database records.

### Admit-card generation issue

1. Inspect `admit-card-worker` logs and the relevant RabbitMQ queues.
2. Check the admit-card record status and the PDF under the shared storage volume.
3. Restart the worker after resolving the underlying issue.
4. Verify that the card is still active and that the generated PDF is available.

## 7. Scaling considerations

Worker processes can be scaled independently from the API in a production deployment. Before increasing concurrency, validate database connection limits and ensure that duplicate processing and state transitions remain safe.

Recommended production improvements include:

- Scaling workers based on queue depth and processing latency.
- Bounded concurrency to protect PostgreSQL.
- Bounded retries and dead-letter queues.
- Queue-depth and processing-latency alerts.
- Transactional outbox for reliable database-to-broker publishing.
- Durable object storage for generated PDFs and uploaded files.
- Separate service databases only if independently deployed services are introduced.

These are recommendations, not claims that all capabilities are currently implemented.

## 8. Data correctness and safety

Important correctness checks include:

- Unique application allocation.
- Unique seat assignment within an examination.
- Centre capacity enforcement.
- Accessibility allocation priority.
- Allocation job recovery and progress tracking.
- Admit-card invalidation and regeneration during centre reallocation.
- Conditional admit-card completion so an invalidated card is not marked generated by an older in-flight job.

A production deployment would additionally require stronger authentication and authorization, audit monitoring, backups, retention policies, and protection of candidate personal information.

## 9. Current operational limitations

- This is a local assessment prototype; a public deployment is not required for the submitted demonstration.
- Docker Compose starts the backend API processes, workers, and infrastructure; the frontend development server is started separately.
- Backend business modules share a codebase and database; this is not a set of independently deployed microservices.
- Production monitoring and alerting are not configured.
- A complete dead-letter and transactional-outbox strategy is not implemented.
- The load test measures allocation and result-history lookup only; neither is a production capacity benchmark.
- No production-scale capacity or monthly infrastructure cost is claimed.
