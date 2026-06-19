# FraudShield AI – Bank of Baroda Hackathon

A complete banking fraud detection platform built for the Bank of Baroda hackathon. Real-time fraud monitoring, risk scoring, and customer mobile app.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/scripts run seed` — seed the database with demo data
- Required env: `DATABASE_URL` — Postgres connection string

## Demo Credentials

- **Admin Panel**: `admin@fraudshield.com` / `admin123`
- **Mobile App**: `demo@example.com` / `password123` (or any seeded user)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/db/src/schema/` — DB schema (source of truth)
- `lib/api-spec/openapi.yaml` — API contract (source of truth)
- `lib/api-client-react/src/generated/` — auto-generated React Query hooks + Zod schemas
- `artifacts/api-server/src/routes/` — Express route handlers
- `artifacts/admin-panel/src/pages/admin/` — Admin panel pages
- `artifacts/mobile/app/` — Expo mobile app screens

## Architecture decisions

- Contract-first: OpenAPI spec drives codegen for all client hooks and validation schemas. Always update `openapi.yaml` and run codegen before implementing routes or consuming in clients.
- All DB inserts use schema-derived Zod validation from `drizzle-zod`.
- `transactionsTable` uses `receiverAccount` + `receiverName` (not-null) and `timestamp` (not `createdAt`).
- `alertsTable` uses `alertType` + `description` (not-null), no `type`/`message` fields.
- `auditLogsTable` uses `actor` text + `actorType` enum (not a userId FK). No `userId` field.

## Product

- **Admin Panel** (`/`): Full fraud analyst dashboard — live risk metrics, user management (block/freeze/unblock), alert triage, fraud pattern analysis, geo monitoring, and audit log.
- **Mobile App** (`/mobile/`): Customer-facing Expo app — account overview, transaction history, alert notifications, login history, and profile management.

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Run `pnpm --filter @workspace/api-spec run codegen` after any OpenAPI spec change before writing frontend code.
- `pnpm --filter @workspace/db run push` to sync schema to DB after schema changes.
- `pnpm --filter @workspace/scripts run seed` to populate demo data.
- Mobile Expo workflow may crash with ENOENT on vite deps temp dirs (race condition with admin-panel). Restart the mobile workflow to fix.
- `useGetUser(userId)`, `useGetUserInvestigation(userId)`, `useGetUserRiskTimeline(userId)` take a bare `number`, not `{userId}`.
- Mutation hooks (`useBlockUser`, `useUnblockUser`, `useFreezeUser`, `useResolveAlert`, `useInvestigateAlert`) take `{userId}` or `{alertId}` objects.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
