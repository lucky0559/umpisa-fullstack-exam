# Pirma

Pirma is an approvals hub for leave and expense requests. Employees can file a request, track its decision history and cancel it while it is pending. Approvers review the queue and approve or reject requests at the current level. Admins can also view request and page-view analytics.

The app includes Login, Dashboard, My Requests, New Request, Request Details, Approvals Queue, Decision Panel, Notifications and Analytics.

## Quick start (Docker, recommended)

Clone the repository and run this command from its root directory.

```sh
docker compose up --build
```

Open [Pirma](http://localhost:3000) when the services are ready. The first build can take several minutes while Docker downloads dependencies and builds both apps. Compose starts Postgres, applies migrations and loads the demo data automatically. [Swagger](http://localhost:4000/api/docs) is available on port 4000.

## Demo accounts

All demo accounts use the password `Pirma@2026`. The login screen also has quick-fill buttons.

| Email                     | Role     | What to try                                       |
| ------------------------- | -------- | ------------------------------------------------- |
| ana.reyes@pirma.ph        | Employee | File a ₱6,200.00 expense and follow its timeline. |
| juan.delacruz@pirma.ph    | Approver | Approve Ana’s expense at level 1.                 |
| maria.santos@pirma.ph     | Admin    | Approve it at level 2 and open Analytics.         |
| ramon.villanueva@pirma.ph | Admin    | View request and page-view analytics.             |
| liza.garcia@pirma.ph      | Approver | Review requests from Operations.                  |
| carlo.bautista@pirma.ph   | Employee | File leave and preview the approval chain.        |
| paolo.mendoza@pirma.ph    | Employee | Browse or filter requests by status.              |

## Run without Docker

Use Node.js 22 or later and pnpm 9.15.0. With Corepack installed, run `corepack enable` in your terminal. Start a local PostgreSQL 17 server and create a database your user can access. Alternatively, run `pnpm db:up` to start just Postgres in Docker on port 5433.

```sh
pnpm setup:local
```

For a local PostgreSQL server, update `DATABASE_URL` in `apps/api/.env` to match your database. The generated default already points to the Compose database on port 5433.

```sh
pnpm db:migrate
pnpm db:seed
pnpm dev
```

Open [Pirma](http://localhost:3000). The API listens at [port 4000](http://localhost:4000/api/health).

## Scripts

| Script              | Purpose                                        |
| ------------------- | ---------------------------------------------- |
| `pnpm setup:local`  | Install dependencies and initialize local env. |
| `pnpm db:up`        | Start Postgres in Compose and wait for it.     |
| `pnpm db:migrate`   | Apply Prisma migrations.                       |
| `pnpm db:seed`      | Populate the demo database once.               |
| `pnpm dev`          | Start the API and web development servers.     |
| `pnpm build`        | Build shared types, API and web.               |
| `pnpm test`         | Run unit and component tests.                  |
| `pnpm test:e2e`     | Exercise approvals against PostgreSQL.         |
| `pnpm lint`         | Lint the workspaces.                           |
| `pnpm typecheck`    | Check TypeScript across the workspaces.        |
| `pnpm format`       | Apply Prettier formatting.                     |
| `pnpm format:check` | Check Prettier formatting.                     |
| `pnpm vapid`        | Generate persistent Web Push keys locally.     |

## Tests

`pnpm test` runs without a database. It covers approval routing, duplicate decisions, self-approval, money and date validation, auth guards, API errors, reusable UI components, forms, URL filters and the Next.js proxy. Run `pnpm --filter @pirma/shared build` before linting or type-checking a fresh install.

The end-to-end suite applies migrations and seeds a dedicated `pirma_test` database. The suite files new requests on each run.

```sh
pnpm db:up
DATABASE_URL=postgresql://pirma:pirma@localhost:5433/pirma_test pnpm test:e2e
```

## Architecture

```text
apps/api         NestJS, Prisma and PostgreSQL
apps/web         Next.js App Router and shared UI components
packages/shared  Zod schemas, DTOs and approval policy
```

New requests go to the employee’s manager or an eligible admin when the employee has no manager. Leave over 3 working days and expenses over ₱5,000.00 go to an additional admin when the approval chain has two distinct approvers. A rejection ends the chain. The requester can cancel while the request is pending. Conditional writes in a transaction keep concurrent decisions consistent.

TanStack Query manages API data, Zustand holds the signed-in user, and the URL holds request filters. NestJS checks the HTTP-only JWT cookie and enforces roles. The Next.js proxy routes authenticated screens through the login flow.

SSE refreshes request and notification data in signed-in tabs. Users can opt in to Web Push on the Notifications screen from a browser that supports it. For persistent keys in local development, run `pnpm vapid` and restart the API. For Compose, supply the two generated values as `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` in the environment or Compose’s root `.env`, then recreate the API container. With temporary keys, re-enable browser notifications after an API restart.

## API

Open [Swagger](http://localhost:4000/api/docs) for API details. Routes use the `/api` prefix.

| Routes                                                          | Purpose                              |
| --------------------------------------------------------------- | ------------------------------------ |
| `GET /health`, `POST /auth/login`                               | Health and sign-in                   |
| `GET /auth/me`, `POST /auth/logout`                             | Session                              |
| `GET /dashboard/summary`, `GET /requests`, `POST /requests`     | Dashboard, request list and creation |
| `GET /requests/:id`, `POST /requests/:id/cancel`                | Request details and cancellation     |
| `GET /approvals`, `POST /requests/:id/decision`                 | Approver queue and decisions         |
| `GET /notifications`, `GET /notifications/unread-count`         | Inbox and unread count               |
| `PATCH /notifications/:id/read`, `POST /notifications/read-all` | Mark notifications as read           |
| `GET /notifications/stream`, `GET /push/public-key`             | Live events and push configuration   |
| `POST /push/subscriptions`, `DELETE /push/subscriptions`        | Manage browser subscriptions         |
| `GET /analytics/overview`, `GET /analytics/page-views`          | Admin analytics                      |
| `POST /analytics/page-views`                                    | Record a signed-in page view         |

## Nice-to-haves implemented

- Docker Compose with automated migrations and demo data
- Live in-app notifications and opt-in browser Web Push
- Admin page analytics with 7- and 30-day views
- GitHub Actions jobs for unit and PostgreSQL end-to-end tests

## Screenshots

Screens to capture during a demo.

- Login and employee dashboard
- My Requests with filters, New Expense with approval preview, and the request timeline
- Approvals Queue and Decision Panel
- Notification bell and inbox
- Admin analytics

## Troubleshooting

- Free ports 3000 and 4000 before starting the stack. If port 5433 is busy, run `DB_PORT=5434 docker compose up --build`. When starting only Postgres, run `DB_PORT=5434 pnpm db:up` and set the same port in `DATABASE_URL` in `apps/api/.env`.
- Use either `localhost` or `127.0.0.1` consistently throughout a browser session so the session cookie applies.
- To stop Compose and keep its data, run `docker compose down`. To erase its database and reload the demo data on the next start, run `docker compose down -v`.

## Trade-offs and next steps

SSE runs in one API instance. Deployments with multiple instances would need a shared event transport. Leave calculations exclude weekends. Holiday calendars, leave balances, request attachments and production login rate limiting are outside the demo scope.
