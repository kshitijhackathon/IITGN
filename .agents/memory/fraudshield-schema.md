---
name: FraudShield DB schema quirks
description: Non-obvious field names in the DB schema that differ from typical naming
---

## Key schema field names (source of truth: lib/db/src/schema/)

- `transactionsTable`: uses `receiverAccount`+`receiverName` (both notNull), `timestamp` (not `createdAt`), no `currency/type/merchantName/merchantCategory/ip/riskScore`
- `alertsTable`: uses `alertType`+`description` (both notNull), no `type`/`message` fields
- `loginLogsTable`: `deviceId`+`browser`+`os`+`ip` are notNull; uses `timestamp` not `createdAt`; no `lat/lng/failReason`
- `auditLogsTable`: `actor` is text (not a FK), `actorType` enum (admin/user/system), `action`, `targetUserId` (nullable), `details` notNull; uses `timestamp`
- `riskEventsTable`: `eventType`, `riskDelta`, `riskScoreBefore`, `riskScoreAfter`, `description` — all notNull

**Why:** DB schema was designed with specific field names that don't match common naming conventions. Seed script and API routes must use exact schema names.
