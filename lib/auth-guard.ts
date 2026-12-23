// Server-side route guard for future protected layouts (dashboards in
// Phase 3+). Import ONLY from Server Components / Route Handlers.
// This checks the Better Auth session on the server; Express still
// re-verifies every API call with JWT + MongoDB role checks.

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import type { UserRole } from "@/lib/api";

export async function requireSessionRole(roles: UserRole[]) {
    const requestHeaders = await headers();
    let data: Awaited<ReturnType<typeof auth.api.getSession>> = null;
    try {
        data = await auth.api.getSession({ headers: requestHeaders });
    } catch (firstError) {
        // Production failure mode observed 2026-12-23: getSession throws
        // during RSC layout rendering (surfacing as React error #441 and
        // the generic error boundary) instead of returning null. Log the
        // safe error details server-side (name/message only — never
        // cookies, tokens, or secrets) and retry once bypassing the
        // cookie cache, which is the most common RSC-only failure path.
        console.error(
            "[auth-guard] getSession failed, retrying without cookie cache:",
            firstError instanceof Error ? `${firstError.name}: ${firstError.message}` : String(firstError)
        );
        try {
            data = await auth.api.getSession({
                headers: requestHeaders,
                query: { disableCookieCache: true },
            } as Parameters<typeof auth.api.getSession>[0]);
        } catch (secondError) {
            console.error(
                "[auth-guard] getSession retry also failed, redirecting to sign-in:",
                secondError instanceof Error ? `${secondError.name}: ${secondError.message}` : String(secondError)
            );
            redirect("/sign-in");
        }
    }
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
