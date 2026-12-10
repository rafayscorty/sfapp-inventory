<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Project notes: Application Inventory

- Read `README.md` for setup, roles and business rules.
- All data access goes through `src/server/*.ts` services, which take an `Actor` and call `assertRole` first. Server Actions in `src/server/actions.ts` are thin wrappers. Never query Prisma from pages or components.
- Validation lives in `src/lib/validation.ts` and is shared by the client form and the server. Seat logic lives in `src/lib/seats.ts`.
- Cache Components is on. Session reads go through `getCurrentUser()` (which awaits `cookies()` and `io()`) inside a `<Suspense>` boundary. Recently visited routes stay mounted but hidden (`<Activity>`), so tests should use role queries or visible-only locators.
- Prisma 7: client generated to `src/generated/prisma` (git-ignored, created on `npm install`). Business constraints that Prisma can't express live in migration SQL.
- Before finishing a change, run `npm run check` and `npm run test:e2e`.
