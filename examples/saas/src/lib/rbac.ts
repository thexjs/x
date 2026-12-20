// The app's role model. Roles are stored on the `users` row; permissions are
// derived from the role here. `resolveRoles` (lib/auth.ts) snapshots both into
// the session at sign-in, so guards read them without a per-request lookup.
// A role change therefore takes effect the next time the user signs in.

export const ROLES = ["admin", "member"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_PERMISSIONS: Record<Role, readonly string[]> = {
  member: ["analytics:read"],
  admin: ["analytics:read", "billing:manage", "team:manage"],
};

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value);
}

export function permissionsFor(role: string): string[] {
  return isRole(role) ? [...ROLE_PERMISSIONS[role]] : [];
}

/**
 * Emails listed in ADMIN_EMAILS (comma-separated) are created as admins at
 * signup. Signup cannot pick a role, so this is the only way to get an admin
 * account without editing the database. Note: whoever signs up first with
 * that email gets the account, so set it to an address you control.
 */
export function initialRoleFor(email: string): Role {
  const admins = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return admins.includes(email.toLowerCase()) ? "admin" : "member";
}
