-- Each user has exactly one role. Roles map to permissions in lib/rbac.ts.
ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'member';
