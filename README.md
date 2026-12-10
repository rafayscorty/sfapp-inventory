# Application Inventory

An internal directory of the applications and software tools the company uses. It records who owns each tool, which departments use it, its category and lifecycle status, and how many license seats are purchased, assigned and available. Signed-in employees can browse and search it. Editors and admins maintain it through the UI.

- **Inventory** (`/`): a searchable, sortable table. It filters by department, category, status and license model, and filtered views are shareable URLs.
- **Application details** (`/applications/{id}`): a stable, shareable page with seat figures and the date they were last confirmed.
- **Add / edit**: inline validation, duplicate detection, seat confirmation, and atomic saves of an application with its department links.
- **Admin**: create and rename departments and categories, and restore archived applications.

**Stack:** Next.js 16 (App Router, Server Actions, Cache Components), TypeScript, PostgreSQL 16, Prisma 7, NextAuth v4 (OIDC), Tailwind CSS 4, Zod, Vitest and Playwright.

---

## Quick start

Prerequisites: **Node.js 20.19+** (22 LTS recommended) and **PostgreSQL 14+**.

### 1. Configure the environment

```bash
cp .env.example .env
```

The defaults work with the database below and enable the local sample-user sign-in.

### 2. Start PostgreSQL

Using Docker:

```bash
docker compose up -d
```

Or use an existing local PostgreSQL. Run this once as a superuser:

```bash
psql -U postgres -c "CREATE ROLE app_inventory LOGIN PASSWORD 'app_inventory' CREATEDB;" -c "CREATE DATABASE app_inventory OWNER app_inventory;" -c "CREATE DATABASE app_inventory_test OWNER app_inventory;" -c "CREATE DATABASE app_inventory_e2e OWNER app_inventory;"
```

### 3. Install, migrate, seed and run

```bash
npm install
```

```bash
npm run db:deploy
```

```bash
npm run db:seed
```

```bash
npm run dev
```

Open <http://localhost:3000>. You'll be sent to the sign-in page.

### Sign in as each sample role

With `AUTH_DEV_LOGIN="true"` (the default in `.env.example`), the sign-in page shows three sample users:

| Button              | User                               | Can do                                                                 |
| ------------------- | ---------------------------------- | ---------------------------------------------------------------------- |
| Sign in as Viewer   | Vic Viewer · viewer@example.test   | Browse, search and filter; view details                                |
| Sign in as Editor   | Eden Editor · editor@example.test  | Viewer, plus add/edit applications, department links and seat counts   |
| Sign in as Admin    | Ari Admin · admin@example.test     | Editor, plus archive/restore, manage departments and categories        |

Use **Sign out** in the header to switch roles. The shortcut is opt-in and is **never available in a production build**: `next build`/`next start` set `NODE_ENV=production`, which removes the provider and invalidates any existing sample-user session.

### Sample data

`npm run db:seed` loads 10 departments, 11 categories and 13 fictional applications. It's idempotent, so you can re-run it. It includes:

| Case                        | Application       | Seats                         |
| --------------------------- | ----------------- | ----------------------------- |
| Shared by every department  | ChatterBox        | 231 of 250 assigned           |
| Fully allocated             | Ledgerly          | 25 of 25 → 0 available        |
| Over capacity               | Sketchpad Pro     | 27 of 25 → 0 available, 2 over |
| Unlimited                   | DocuVault Wiki    | Unlimited                     |
| Unknown counts              | PipelinePro CRM   | Seat-based, both unknown      |
| Assigned unknown            | PeoplePulse HRIS  | 40 purchased, assigned unknown |
| Zero assigned               | Helpdesk Hub      | 0 of 30 assigned              |
| Unknown license model       | Insightful BI     | Unknown                       |
| Retired                     | OldFax Gateway    | Found through the Status filter |
| Archived                    | Pollster Lite     | Only in Admin → Archived      |

To see the empty-inventory state, reset the database with departments and categories only: `SEED_APPLICATIONS=false npm run db:reset`.

To start over in development, run `npm run db:reset`. It drops and recreates the dev database and re-seeds it. It is destructive, so use it on a local database only.

---

## Scripts

| Script                     | Purpose                                                          |
| -------------------------- | ---------------------------------------------------------------- |
| `npm run dev`              | Development server on port 3000                                  |
| `npm run build` / `start`  | Production build / server                                        |
| `npm run lint`             | ESLint (zero warnings allowed)                                   |
| `npm run typecheck`        | Generate Next.js route types, then `tsc --noEmit`                |
| `npm test`                 | Vitest unit and integration tests (uses `TEST_DATABASE_URL`)     |
| `npm run test:e2e`         | Playwright acceptance tests (starts its own dev server on :3100 and uses `E2E_DATABASE_URL`) |
| `npm run check`            | Lint, typecheck, Vitest, build                                   |
| `npm run db:migrate`       | Create/apply a migration after editing `prisma/schema.prisma`    |
| `npm run db:deploy`        | Apply committed migrations (CI and production)                   |
| `npm run db:seed`          | Load sample data                                                 |
| `npm run db:reset`         | Drop, re-migrate and re-seed the **dev** database                |

The test suites empty their databases before running. As a safeguard, they refuse to run against any database whose name doesn't end in `_test` or `_e2e`. The e2e suite runs `next dev`, because the sample-user sign-in is unavailable in production builds. To install the Playwright browser on a new machine, run `npx playwright install chromium`.

---

## Deploying

See **[DEPLOY.md](DEPLOY.md)** for the step-by-step Vercel and Neon setup with your company identity provider. Production deploys apply database migrations automatically (`scripts/vercel-build.mjs`); preview deploys don't.

---

## Authentication and roles

Sign-in is required for every page and every server read and write.

### Company identity provider (OIDC)

Set these environment variables to enable a **Sign in with Company SSO** button. They work with any OpenID Connect issuer: Okta, Microsoft Entra ID, Google Workspace, Auth0, Keycloak and others.

```
AUTH_OIDC_ISSUER=https://login.example.com/oauth2/default
AUTH_OIDC_CLIENT_ID=...
AUTH_OIDC_CLIENT_SECRET=...
NEXTAUTH_URL=https://inventory.internal.example.com
NEXTAUTH_SECRET=<openssl rand -base64 32>
```

Register `{NEXTAUTH_URL}/api/auth/callback/company-sso` as the redirect URI. Set `AUTH_ALLOWED_EMAIL_DOMAINS=example.com` to reject accounts outside the company.

### Role mapping

Roles aren't stored in the database. They're computed **on every request** from the signed-in identity and these variables, so a mapping change takes effect without users signing in again:

| Variable                         | Meaning                                                       |
| -------------------------------- | ------------------------------------------------------------- |
| `AUTH_GROUPS_CLAIM`              | ID-token claim that lists the user's groups (default `groups`) |
| `AUTH_ADMIN_GROUPS`, `AUTH_EDITOR_GROUPS` | Comma-separated IdP group names/IDs                   |
| `AUTH_ADMIN_EMAILS`, `AUTH_EDITOR_EMAILS` | Comma-separated email addresses (useful for bootstrapping) |

Matching is case-insensitive and the highest matching role wins. Everyone else who can sign in is a **Viewer**. Group membership is read from the **ID token** at sign-in, so configure your IdP to include it there, and sessions last 8 hours. If your IdP only releases groups for a specific scope, add it to `AUTH_OIDC_SCOPE`.

### How permissions are enforced

- `src/proxy.ts` redirects requests without a session to `/signin`. This is a convenience redirect, not the security boundary.
- Every service function in `src/server/` begins with `assertRole(actor, minimum)`. Reads need Viewer, application writes need Editor, and archive/restore and taxonomy changes need Admin.
- Server Actions (`src/server/actions.ts`) are public HTTP endpoints. Each one resolves the caller from the session cookie and calls the role-checked service. A crafted request from a Viewer gets `{ ok: false, kind: "forbidden" }` and nothing changes. The e2e suite verifies this by replaying a captured editor request with a viewer's cookie.
- Pages hide controls the user can't use and render an access-denied message for pages above their role.

---

## Data model and business rules

Defined in `prisma/schema.prisma`. The initial migration adds database-level constraints that Prisma can't express:

- **Application** has a name, vendor, description and optional website, which must be `http(s)://` (checked by the database too). It has one category, an owning department, using departments, a lifecycle status (Active / Under Review / Retired) and a license model (Seat-based / Unlimited / Unknown). It also stores purchased and assigned seats, the seat-confirmation date and author, created/updated timestamps and authors, and an archive timestamp.
- **Department / Category** have a stable `cuid` ID and a unique name. Uniqueness is case-insensitive, enforced through a normalized `nameKey` column. Renaming changes only the name, so every link is preserved. There is no hard delete.
- **ApplicationDepartment** is the many-to-many join, with a composite primary key `(applicationId, departmentId)`. A deferred constraint trigger ensures the **owning department is always one of the using departments**. The service also adds it automatically.
- **Seat rules:**
  - Seat counts are whole numbers ≥ 0, and `NULL` means unknown. Zero and unknown stay distinct everywhere.
  - A CHECK constraint makes seat figures exist only on seat-based applications. Switching to Unlimited or Unknown clears them on save.
  - **Available** = purchased − assigned when both are known. If assigned exceeds purchased, available shows 0 alongside the number of seats **over capacity**. This state can be saved, so real discrepancies can be recorded.
  - Seat figures are company-wide, application-level totals. They are never split or summed across departments, and "assigned" means allocated, not measured usage.
  - **Last confirmed** is set when an editor changes the figures or explicitly confirms them. Confirmation works from a button on the details page or a checkbox in the edit form, without changing the values.
- **Duplicate detection** compares a normalized name and vendor. Normalization ignores case, spacing, punctuation, accents and suffixes like "Inc." or "Ltd". On a match, the form shows the existing records and lets the user save anyway (for example, for a separate contract or instance).
- **Retired vs archived:** retired applications stay in the inventory and can be found through the Status filter. Archived applications are hidden from the inventory, can't be edited, and are listed under Admin → Archived for restoration.
- **Concurrent edits:** saves carry the record's `updatedAt`. If someone else saved first, the update is rejected with a conflict message instead of silently overwriting their changes.

---

## Project structure

```
prisma/
  schema.prisma                 data model
  migrations/                   SQL migrations (incl. CHECK constraints and trigger)
  seed.ts, seed-data.ts         idempotent fictional sample data
src/
  app/
    (app)/                      signed-in area: inventory, applications, admin
    signin/                     sign-in page
    api/auth/[...nextauth]/     NextAuth route
  components/                   UI (server components by default; "use client" where interactive)
  lib/
    auth/                       NextAuth options, role mapping, dev users, session helpers
    seats.ts                    seat calculations and display
    validation.ts               Zod schemas shared by client and server
    normalize.ts                duplicate-detection and name keys
    inventory-filters.ts        URL ↔ filter parsing
  server/
    applications.ts, taxonomy.ts   role-checked services (all reads and writes)
    actions.ts                     Server Actions (thin wrappers around services)
  proxy.ts                      redirect unauthenticated requests to /signin
tests/
  unit/                         seats, validation, normalization, roles
  integration/                  services and Server Actions against a real Postgres
  e2e/                          Playwright acceptance flows
```

## Out of scope for the MVP

Individual employee seat assignments, automatic usage collection from vendors, purchasing workflows, spend tracking, automated discovery, hard deletion of departments and categories, and deployment infrastructure.
