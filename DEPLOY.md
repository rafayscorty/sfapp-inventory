# Deploying to Vercel

This checklist takes the Application Inventory from a GitHub repository to a running Vercel deployment. Employees sign in with your company identity provider (IdP). Expect about 30 minutes, plus however long your IT team takes to register the app with the IdP.

You will need:

- A **Vercel** account with access to your company team.
- A **GitHub** repository containing this code.
- A **PostgreSQL** database. These steps use **Neon** through the Vercel Marketplace, but any hosted PostgreSQL 14+ works.
- Someone who can register an app in your **IdP** (Okta, Microsoft Entra ID, Google Workspace, Auth0, Keycloak, …).

> Paste secrets only into Vercel's Environment Variables screen. Don't put them in code, chat, tickets or email.

---

## 1. Import the repository

1. In Vercel: **Add New… → Project → Import** the GitHub repository.
2. Leave **Framework Preset** as Next.js. Build and install commands come from `vercel.json`, so don't override them.
3. Under **Settings → General → Node.js Version**, choose **22.x**.
4. **Don't deploy yet.** The first build will stop with a clear message until steps 2–4 are done.

## 2. Create the database

1. In the project, go to **Storage → Create Database → Neon (Postgres)**. Pick a region close to your users and connect it to the project.
2. Vercel adds `DATABASE_URL` (pooled, used by the app at runtime) and `DATABASE_URL_UNPOOLED` (direct, used for migrations). The app reads both names automatically.
3. Under **Settings → Functions → Function Region**, choose the same region as the database.

If you use a different PostgreSQL provider, set `DATABASE_URL` to its connection string. If it has a separate pooled endpoint, use that for `DATABASE_URL` and the direct one for `DATABASE_URL_UNPOOLED`.

**Keep the production database away from previews.** Scope the database variables to **Production** only. If you want working preview deployments, enable Neon's preview-branch option, which gives each preview its own copy, and set `MIGRATE_ON_PREVIEW=true` for the Preview environment.

## 3. Register the app with your identity provider

Ask your IdP administrator to create an **OpenID Connect web application** with:

| Setting | Value |
|---|---|
| Sign-in redirect URI | `https://<your-domain>/api/auth/callback/company-sso` |
| Grant type | Authorization code (PKCE is used) |
| Scopes | `openid email profile` (plus a groups scope if your IdP needs one) |
| **Groups claim** | Include the user's groups **in the ID token**, in a claim named `groups` (or set `AUTH_GROUPS_CLAIM` to match) |
| Assignment | Everyone who should be able to browse the inventory |

Create two groups (names are examples), and put the people who maintain the inventory in them:

- `app-inventory-admins`: can archive/restore and manage departments and categories.
- `app-inventory-editors`: can add and edit applications.

Everyone else who is assigned the app is a **Viewer**.

Provider notes:

- **Microsoft Entra ID:** issuer is `https://login.microsoftonline.com/<tenant-id>/v2.0`. Under *Token configuration → Add groups claim*, choose security groups. Entra sends group **object IDs**, so use those IDs in `AUTH_*_GROUPS`.
- **Okta:** issuer is your authorization server, for example `https://<org>.okta.com/oauth2/default`. Add a `groups` claim to the ID token, filtered to the groups above.
- **Google Workspace:** ID tokens don't include groups. Use `AUTH_ADMIN_EMAILS` and `AUTH_EDITOR_EMAILS` instead, and set `AUTH_ALLOWED_EMAIL_DOMAINS` to your domain.

The IdP administrator gives you the **issuer URL**, **client ID** and **client secret**.

## 4. Set environment variables

Under **Settings → Environment Variables**, add these for **Production**:

| Variable | Value |
|---|---|
| `NEXTAUTH_URL` | `https://<your-domain>`, exactly as users will type it |
| `NEXTAUTH_SECRET` | Output of `openssl rand -base64 32` (mark as Sensitive) |
| `AUTH_OIDC_ISSUER` | From the IdP |
| `AUTH_OIDC_CLIENT_ID` | From the IdP |
| `AUTH_OIDC_CLIENT_SECRET` | From the IdP (mark as Sensitive) |
| `AUTH_OIDC_NAME` | Button label, e.g. `Okta` or `Microsoft` |
| `AUTH_ALLOWED_EMAIL_DOMAINS` | Your company domain(s), comma-separated |
| `AUTH_ADMIN_GROUPS` | e.g. `app-inventory-admins` |
| `AUTH_EDITOR_GROUPS` | e.g. `app-inventory-editors` |
| `AUTH_ADMIN_EMAILS` | *(Optional)* 1–2 bootstrap admins in case groups aren't set up yet |
| `AUTH_OIDC_SCOPE` | *(Optional)* e.g. `openid email profile groups` if your IdP needs a scope for groups |
| `APP_TIME_ZONE` | *(Optional)* e.g. `America/New_York` (defaults to UTC) |

**Don't set `AUTH_DEV_LOGIN`.** It's ignored in production anyway.

## 5. Deploy

Click **Deploy**, or push to the main branch. For production deployments, `scripts/vercel-build.mjs`:

1. Applies pending database migrations with `prisma migrate deploy`. This only runs committed migrations forward and never resets data.
2. Builds the app.

The build fails with a clear message if `DATABASE_URL` or `NEXTAUTH_SECRET` is missing.

Then add your domain under **Settings → Domains**. Make sure it matches `NEXTAUTH_URL` and the IdP redirect URI.

## 6. First sign-in and setup

1. An admin signs in. Check the header shows their name with an **Admin** badge.
   - If it shows **Viewer**, the groups claim isn't reaching the app; see Troubleshooting.
2. Under **Departments** and **Categories**, create your real departments and categories. The production database starts empty; the fictional sample data is for local development only.
3. Editors can now **Add application**.

## 7. Recommended settings

- **Deployment Protection:** require Vercel Authentication for Preview deployments.
- **Database backups:** confirm point-in-time restore is enabled for the Neon project, or your provider's equivalent.
- **Access reviews:** manage who is an editor or admin through the IdP groups; the app has no user list of its own.

## Troubleshooting

| Symptom | Fix |
|---|---|
| "No sign-in method is configured" | One of `AUTH_OIDC_ISSUER`, `AUTH_OIDC_CLIENT_ID` or `AUTH_OIDC_CLIENT_SECRET` is missing in this environment. Redeploy after adding it. |
| IdP says "redirect URI mismatch" | The registered URI must be exactly `<NEXTAUTH_URL>/api/auth/callback/company-sso`. |
| "Your account is not allowed…" | The user's email domain isn't in `AUTH_ALLOWED_EMAIL_DOMAINS`. |
| Everyone is a Viewer | The groups aren't in the **ID token**, the claim name differs (set `AUTH_GROUPS_CLAIM`), or, for Entra, you used group names instead of object IDs. Role changes apply on the next request; group membership refreshes at the next sign-in (sessions last 8 hours). |
| Build fails at migrations | Check that `DATABASE_URL_UNPOOLED`/`DATABASE_URL` point at the right database and the user can create tables. |
| "Too many connections" | Make sure `DATABASE_URL` is the pooled endpoint. You can also lower `DATABASE_POOL_MAX` (default 5). |
