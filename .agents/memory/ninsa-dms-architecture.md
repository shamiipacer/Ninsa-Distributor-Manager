---
name: Ninsa DMS Architecture
description: Key decisions and gotchas for the Ninsa Distributor Management System
---

## Stack
- Admin Panel: React + Vite (`artifacts/admin-panel`), previewPath `/`, wouter routing
- API Server: Express 5 + Drizzle ORM + PostgreSQL (`artifacts/api-server`)
- Shared libs: `lib/db` (schema + client), `lib/api-spec` (OpenAPI YAML), `lib/api-client-react` (Orval-generated hooks), `lib/api-zod` (Orval-generated Zod schemas)

## Auth
- JWT stored in localStorage, 30-day expiry, secret from `SESSION_SECRET` env var
- Admin login: email + password → `/api/auth/admin/login`
- Distributor login: phone + password → `/api/auth/distributor/login`
- Default admin: `admin@ninsa.com` / `admin123`
- `setAuthTokenGetter` exported from `@workspace/api-client-react` — configured in `App.tsx` to read from localStorage

## Zod / OpenAPI Gotchas
- Do NOT use `format: email` in OpenAPI spec — Orval generates `zod.email()` which doesn't exist in zod v4
- Date fields from Zod-generated schemas come as `Date` objects (from `format: date`) but Drizzle's `PgDateString` column expects `string` — always convert: `date instanceof Date ? date.toISOString().split("T")[0] : String(date)`
- Sub-resource routes (`/distributors/{id}/invoices`) cause `TS2308` name collisions — use `distributorId` query param on main list endpoints instead

## React Gotchas
- Never call `setLocation()` directly during render in wouter — causes "Cannot update component while rendering" error. Use `useEffect` instead.

## DB Schema Tables
All in `lib/db/src/schema/`: users, distributors, branches, products, invoices, payments, notifications, settings

**Why:** Schema was split into separate files and `index.ts` must export all of them. After adding new tables, run `pnpm run typecheck:libs` to rebuild composite declarations before typechecking dependents.

## Seeded Data
- 5 distributors (Karachi, Lahore, Islamabad), 3 branches, 4 products, 10 invoices, 6 payments, 4 notifications, default settings (prefix: NIN, currency: PKR)

## bcryptjs Version Note
- Workspace root has bcryptjs@3.0.3; api-server also uses 3.0.3. Default import (`import bcrypt from "bcryptjs"`) works fine. Can't `import()` it in CodeExecution sandbox — use shell: `node -e "const b = require('/path/to/bcryptjs'); b.hash(...)"`

## Outstanding
- Distributor mobile app (Expo) — not yet started
