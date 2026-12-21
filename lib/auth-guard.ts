// Server-side route guard for future protected layouts (dashboards in
// Phase 3+). Import ONLY from Server Components / Route Handlers.
// This checks the Better Auth session on the server; Express still
// re-verifies every API call with JWT + MongoDB role checks.

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import type { UserRole } from "@/lib/api";

export async function requireSessionRole(roles: UserRole[]) {
    const data = await auth.api.getSession({
        headers: await headers(),
    });
    if (!data?.session) {
        redirect("/sign-in");
    }
    const { session, user } = data;
    const role = (user as { role?: unknown }).role;
    if (typeof role !== "string" || !roles.includes(role as UserRole)) {
        redirect("/");
    }
    return { session, user, role: role as UserRole };
}
