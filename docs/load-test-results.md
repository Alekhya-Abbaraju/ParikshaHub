@'
# ParikshaHub Load Test Results

This document records scaled-down local performance tests for examination allocation and candidate result-history lookup.

---

# 1. Allocation Load Test

## Objective
Measure the execution time and throughput of the ParikshaHub examination allocation API using a scaled-down dataset.

## Test Environment
- Runtime: Node.js 22.14.0
- Database: PostgreSQL
- Backend: Express + TypeScript
- ORM: Prisma 6.19
- Execution: Local development environment

## Test Configuration
- Applications: 500
- Examination centres: 1
- Centre capacity: 600
- Accessible seat capacity: 50
- Accessibility-required applications: 0
- Allocation method: Existing allocation API

## Results

| Metric | Result |
|---|---:|
| Applications submitted | 500 |
| Applications processed | 500 |
| Successful allocations | 500 |
| Failed allocations | 0 |
| Unique applications allocated | 500 |
| Unique seats assigned | 500 |
| Allocation API execution time | 4,871 ms |
| Throughput | 102.65 applications/second |
| Test data setup time | 133 ms |

## Verification
- Allocation job completed successfully.
- All 500 applications were processed.
- Every application received one allocation.
- All allocated seats were unique.
- All allocations belonged to the test examination centre.
- No allocation failures were reported.

**Result: PASS**

## Limitations
- This is a single-run, local, scaled-down allocation test.
- It is not a production capacity benchmark.
- It does not simulate 900,000 concurrent applications or multiple centres.
- Network latency and production infrastructure overhead are not represented.

---

# 2. Candidate Result Lookup Load Test

## Objective
Measure the response latency and throughput of the candidate result-history API using an existing scored answer sheet with multiple scoring revisions.

## Test Environment
- Runtime: Node.js 22.14.0
- Backend: Express + TypeScript
- ORM: Prisma 6.19
- Database: PostgreSQL
- API: Local Docker-hosted backend
- Execution: Windows PowerShell
- Endpoint: `GET /api/scoring/answer-sheets/:applicationId/results`

## Test Configuration
- Total HTTP requests: 200
- Request execution: Sequential
- Scored answer sheets: 1
- Result revisions per answer sheet: 2
- Test operation: Read-only GET requests
- Application ID: `693c928f-ca2a-4de6-b5d2-f89aee6826ef`

## Results

| Metric | Result |
|---|---:|
| Total requests | 200 |
| Successful requests | 200 |
| Failed requests | 0 |
| Average latency | 6.27 ms |
| Median latency | 5.52 ms |
| P95 latency | 9.78 ms |
| P99 latency | 12.99 ms |
| Total elapsed time | 1.33 seconds |
| Actual throughput | 149.89 requests/second |

## Verification
- The result-history endpoint returned HTTP-successful application responses.
- All 200 requests returned the expected two scoring revisions.
- Both initial scoring and revised answer-key results were present.
- No request failures were observed.

**Result: PASS**

## Limitations
- This is a local, sequential benchmark, not a concurrent stress test.
- Only one candidate's result history was used.
- The test does not represent production network latency or infrastructure.
- It does not establish maximum concurrent-user capacity.
- Results may vary with machine load, database state and caching.

---

# 3. Future Performance Work

- Test allocation across multiple centres and accessibility requirements.
- Run repeated allocation tests with increasing application counts.
- Run concurrent result-lookup tests with multiple candidate records.
- Measure database query performance and connection-pool utilization.
- Monitor CPU, memory, database connections and query latency.
- Repeat tests in a production-like deployment environment.
'@ | Set-Content ..\docs\load-test-results.md