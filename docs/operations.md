\# ParikshaHub — Operations Guide



\## 1. Infrastructure



The local environment uses Docker Compose to run:



| Component | Port | Purpose |

|---|---:|---|

| PostgreSQL | 5432 | Persistent application data |

| RabbitMQ | 5672 | Asynchronous messaging |

| RabbitMQ Management UI | 15672 | Queue and broker inspection |

| Redis | 6379 | Cache/infrastructure dependency |

| Backend API | 5000 | REST API and Swagger |

| Frontend | 5173 | Candidate portal |



\## 2. Starting the Environment



From the project root:



```bash

docker compose up -d

```



Check infrastructure containers:



```bash

docker compose ps

```



Configure `backend/.env` with:



\- `DATABASE\_URL`

\- `RABBITMQ\_URL`

\- `REDIS\_URL`



Ensure these values match the actual database and container configuration.



\## 3. Starting Backend and Workers



Start the API:



```bash

cd backend

npm install

npm run dev

```



Start each worker in a separate terminal:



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



\## 4. API and Monitoring



Swagger documentation:



`http://localhost:5000/api-docs`



RabbitMQ Management UI:



`http://localhost:15672`



Use the management UI to inspect broker status and queues. Credentials depend on the RabbitMQ configuration.



Check backend terminal output for database, broker, and worker connection errors.



\## 5. Allocation Operations



The allocation process:



\- Processes applications in batches of 500.

\- Prioritizes accessibility-required applications.

\- Uses PostgreSQL advisory locking to prevent concurrent allocation jobs for the same examination.

\- Persists job progress to support recovery.

\- Tracks allocation failures and retries unresolved failures.



Allocation verification:



```bash

npm run scenario:verify:allocation

```



Run the allocation load test:



```bash

npm run load-test:allocation

```



The recorded local test processed 500 applications in 4,871 ms, achieving approximately 102.65 applications per second. This is a single-run local result, not a production capacity guarantee.



\## 6. Failure and Recovery



\### API unavailable



1\. Inspect backend terminal logs.

2\. Verify PostgreSQL, RabbitMQ, and Redis availability.

3\. Restart the API after resolving the underlying issue.



\### Worker unavailable



1\. Inspect the worker process logs.

2\. Check RabbitMQ connectivity and queue state.

3\. Restart the affected worker.

4\. Verify resulting database records.



\### Allocation interrupted



1\. Inspect the allocation job status.

2\. Check its persisted progress and failure records.

3\. Restart the backend if necessary.

4\. Re-submit the allocation request for the same examination to resume the existing job.

5\. Run the allocation verification script.



\### Admit-card generation issue



1\. Inspect the admit-card worker logs.

2\. Check the relevant message and database records.

3\. Restart the worker after resolving the issue.

4\. Verify generated card status and PDF availability.



\## 7. Scaling Considerations



Worker processes can be started separately from the API.



For a production deployment, consider:



\- Scaling workers independently according to queue depth.

\- Using bounded concurrency to protect PostgreSQL.

\- Applying retry limits and dead-letter queues.

\- Adding queue-depth and processing-latency alerts.

\- Using a transactional outbox for reliable event publishing.

\- Storing generated PDFs in durable object storage.

\- Separating independently scalable services and their databases.



These are recommended improvements, not all currently implemented capabilities.



\## 8. Data Correctness and Safety



Important correctness checks include:



\- Unique application allocation.

\- Unique seat assignment within an examination.

\- Centre capacity enforcement.

\- Accessibility allocation priority.

\- Allocation job recovery and progress tracking.

\- Admit-card invalidation and regeneration during centre reallocation.



Production deployment should additionally include authentication, authorization, audit monitoring, backups, retention policies, and protection of candidate personal information.



\## 9. Current Operational Limitations



\- The project is a local prototype, not a production deployment.

\- Docker Compose starts infrastructure, not the API or workers.

\- The backend is a modular monolith.

\- Production monitoring and alerting are not configured.

\- Dead-letter queue and transactional outbox guarantees require further implementation.

\- The load test measures allocation, not result lookup.

\- No production-scale capacity or monthly infrastructure cost is claimed.



