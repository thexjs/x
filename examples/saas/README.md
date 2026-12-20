# SaaS example: roles and permissions

This example shows `@thexjs/auth`'s RBAC end to end: a real credentials login, roles stored on the user row, permissions derived from those roles, and route guards that return 401 or 403 from real page and API code.

## The model

| Role     | Permissions                                       |
| -------- | ------------------------------------------------- |
| `member` | `analytics:read`                                  |
| `admin`  | `analytics:read`, `billing:manage`, `team:manage` |

The mapping lives in `src/lib/rbac.ts`. Every user has exactly one role; the default is `member`.

## Where each piece lives

| File                                       | Role                                                                               |
| ------------------------------------------ | ---------------------------------------------------------------------------------- |
| `src/lib/migrations/002_add_user_role.sql` | Adds `users.role` (default `member`).                                              |
| `src/lib/rbac.ts`                          | Role list, role-to-permission map, and the `ADMIN_EMAILS` bootstrap rule.          |
| `src/lib/auth.ts`                          | `resolveRoles` snapshots the role and its permissions into the session at sign-in. |
| `src/pages/dashboard/_middleware.ts`       | Requires a session for the whole folder (redirects to `/login`).                   |
| `src/pages/dashboard/analytics.tsx`        | `requirePermission("analytics:read")`: any signed-in user passes.                  |
| `src/pages/dashboard/team.tsx`             | `requireRole("admin")`: members get 403.                                           |
| `src/pages/dashboard/billing.tsx`          | `requirePermission("billing:manage")`: members get 403.                            |

Page guards are written as `export async function middleware(ctx, next)` and import `lib/auth` inside the function. That keeps the server-only auth code out of the client bundle, the same way the loaders do.

## What the user sees

| Request                | Signed out      | `member`          | `admin` |
| ---------------------- | --------------- | ----------------- | ------- |
| `/dashboard`           | 302 to `/login` | 200               | 200     |
| `/dashboard/analytics` | 302 to `/login` | 200               | 200     |
| `/dashboard/team`      | 302 to `/login` | 403 (`Forbidden`) | 200     |
| `/dashboard/billing`   | 302 to `/login` | 403 (`Forbidden`) | 200     |

A signed-out request gets a redirect, because the folder `_middleware` runs first. A signed-in request that lacks the role or permission gets a plain-text `403 Forbidden`, and the denial is written to the audit log.

## Getting an admin

Signup cannot choose a role, so a user can never grant themselves admin. Instead, emails listed in `ADMIN_EMAILS` (comma-separated) are created as `admin` at signup:

```bash
ADMIN_EMAILS=you@example.com x dev
```

Whoever signs up first with that address gets the admin role, so use an address you control. To change a role later, update `users.role` in the database. The new role takes effect the next time that user signs in, because roles are snapshotted into the session.

## Try it

```bash
cd examples/saas
ADMIN_EMAILS=admin@example.test x dev
```

1. Sign up as `admin@example.test`, then as `member@example.test` (any password of 8+ characters) in a separate browser profile.
2. Open `/dashboard/team` and `/dashboard/billing` as each user. The admin sees the pages; the member sees `403 Forbidden`.
3. Open `/dashboard/analytics` as the member. It loads, because `analytics:read` is granted to every role.
