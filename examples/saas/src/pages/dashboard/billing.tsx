import type { MiddlewareContext, MiddlewareNext, RouteProps } from "@thexjs/core";
import { CreditCard, DollarSign } from "lucide-react";

// Permission gate: requires `billing:manage`. Only the admin role holds it
// (see lib/rbac.ts), so this page exercises the permission path rather than
// the role path used by /dashboard/team.
// Members get 403; signed-out users are redirected to /login by _middleware.
// The guard is imported inside the function so lib/auth stays server-only.
export async function middleware(ctx: MiddlewareContext, next: MiddlewareNext) {
  const { auth } = await import("../../lib/auth");
  return auth.requirePermission("billing:manage")(ctx, next);
}

export default function BillingPage(_props: RouteProps) {
  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground">Billing</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Requires the <code>billing:manage</code> permission.
        </p>
      </div>
      <div className="rounded-2xl border border-border bg-card p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <CreditCard className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-medium text-foreground">Pro plan</p>
            <p className="text-xs text-muted-foreground">Renews monthly</p>
          </div>
          <div className="ml-auto flex items-center gap-1 text-lg font-bold text-foreground">
            <DollarSign className="h-4 w-4" />
            49
          </div>
        </div>
      </div>
    </div>
  );
}
