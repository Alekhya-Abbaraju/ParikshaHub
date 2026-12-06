
# ParikshaHub — Events Documentation

## 1. Overview

ParikshaHub uses RabbitMQ for asynchronous communication between API modules and background workers.

Event publishing is handled through `backend/src/events/`, while consumers are implemented as independently executable worker processes in `backend/src/workers/`.

The current implementation demonstrates payment completion notifications and centre cancellation notifications.

## 2. Event Publishing

The notification publisher is responsible for publishing notification-related events.

| Event | Routing key | Purpose |
|---|---|---|
| `PAYMENT_COMPLETED` | `payment.completed` | Notify after successful payment |
| `CENTRE_CANCELLED_REALLOCATION` | `centre.cancelled` | Notify about centre cancellation and reallocation |

Payment completion events are published after a payment transitions successfully to `SUCCESS`.

Messages are published to the durable topic exchange:

`parikshahub.events`

Messages use persistent delivery mode.

## 3. Notification Worker

File: `backend/src/workers/notification.worker.ts`

The notification worker:

- Connects to RabbitMQ.
- Declares the durable `parikshahub.events` topic exchange.
- Declares the durable `notification.queue` queue.
- Binds the queue to `payment.completed` and `centre.cancelled`.
- Processes one message at a time using prefetch.
- Persists processed events in PostgreSQL through `NotificationLog`.

## 4. Message Processing and Idempotency

The notification processing flow is:

1. The API publishes an event to RabbitMQ.
2. RabbitMQ routes the event to `notification.queue`.
3. The notification worker consumes the message.
4. The worker checks whether the event ID already exists in `NotificationLog`.
5. Duplicate events are acknowledged and ignored.
6. New events are persisted with their processing status.
7. Successfully processed messages are acknowledged.

If processing fails, the worker rejects the message without requeueing it.

Duplicate-event protection was verified by republishing an already-processed payment event. The worker logged `Duplicate event ignored` instead of creating another notification record.

## 5. Reliability Considerations

Implemented:

- Durable topic exchange and queue.
- Persistent RabbitMQ messages.
- Database-backed notification processing records.
- Duplicate-event protection using event IDs.
- Manual message acknowledgements.

Further production improvements:

- Transactional outbox for reliable database-to-broker publishing.
- Bounded retries with exponential backoff.
- Dead-letter queue for failed messages.
- Event schema versioning.
- Correlation IDs and distributed tracing.
- Queue-depth and processing-latency monitoring.

The current worker rejects failed messages without requeueing. A complete retry and dead-letter strategy is not implemented.

## 6. Current Scope and Limitations

- RabbitMQ is used for asynchronous event communication.
- Application, admit-card, and notification worker processes are available.
- Payment completion and centre cancellation notification events are handled by the notification worker.
- Notification records are persisted in PostgreSQL.
- Notification delivery is simulated through worker logs; no external SMS provider is integrated.
- This implementation is a prototype and does not claim production-grade delivery guarantees.
- Not all assessment scenarios are implemented.

## 7. Running Workers

Run commands from the `backend` directory, each in its own terminal.

Application worker:

```bash
npm run worker:application
```

Admit-card worker:

```bash
npm run worker:admit-card
```

Notification worker:

```bash
npm run worker:notification
```
