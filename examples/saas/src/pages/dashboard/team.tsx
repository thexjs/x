import type { MiddlewareContext, MiddlewareNext, RouteProps } from "@thexjs/core";
import { Shield, Users } from "lucide-react";

// Role gate: requires the `admin` role. Members get 403; signed-out users are
// redirected to /login by the folder _middleware before this runs.
// The guard is imported inside the function so lib/auth stays server-only.
export async function middleware(ctx: MiddlewareContext, next: MiddlewareNext) {
  const { auth } = await import("../../lib/auth");
  return auth.requireRole("admin")(ctx, next);
}

const members = [
  { name: "Sarah Chen", email: "sarah@example.com", role: "admin" },
  { name: "Mike Johnson", email: "mike@example.com", role: "member" },
  { name: "Emily Davis", email: "emily@example.com", role: "member" },
];

export default function TeamPage(_props: RouteProps) {
  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground">Team</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Visible to the <code>admin</code> role only.
        </p>
      </div>
      <div className="rounded-2xl border border-border bg-card">
        <div className="flex items-center gap-3 border-b border-border px-6 py-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Users className="h-5 w-5" />
          </div>
          <h3 className="text-lg font-semibold text-card-foreground">Members</h3>
        </div>
        <ul className="divide-y divide-border">
          {members.map((m) => (
            <li key={m.email} className="flex items-center justify-between px-6 py-4">
              <div>
                <p className="text-sm font-medium text-foreground">{m.name}</p>
                <p className="text-xs text-muted-foreground">{m.email}</p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-foreground">
                <Shield className="h-3 w-3" />
                {m.role}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
