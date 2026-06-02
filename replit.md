# ClearLedger

A personal finance management app that tracks cash (Kasse), bank balance, debts you owe (Schulden), and claims others owe you (Forderungen). Supports German and English.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/clearledger run dev` — run the frontend (port 23158)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, TanStack Query, Wouter, Tailwind CSS
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — API contract (source of truth)
- `lib/db/src/schema/` — DB tables: accounts, people, debts, claims, transactions
- `artifacts/api-server/src/routes/` — Express route handlers per resource
- `artifacts/clearledger/src/` — React frontend

## Architecture decisions

- Single `accounts` row (id=1) stores Kasse and Bank balances — no multi-account support by design.
- Debts and Claims reference a `people` table; person is created first, then the record links to them.
- Every financial action also writes a `transactions` row for the audit trail.
- OpenAPI spec is the contract; codegen produces both React Query hooks (frontend) and Zod schemas (backend) — never hand-write these.

## Product

- Dashboard with live net-worth overview (Kasse + Bank + Forderungen − Schulden)
- Transactions history with typed entries
- Debts (Schulden): add, partial repay, settle
- Claims (Forderungen): add, partial collect, settle
- People management with person selector used in debt/claim forms
- Settings page for direct balance adjustment

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Always run `pnpm --filter @workspace/api-spec run codegen` after changing `openapi.yaml`
- DB push: `pnpm --filter @workspace/db run push`
- The `accounts` table always has exactly one row (id=1); routes use `getOrInitAccounts()` to ensure it exists.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
