// Server-side route guard for future protected layouts (dashboards in
// Phase 3+). Import ONLY from Server Components / Route Handlers.
// This checks the Better Auth session on the server; Express still
// re-verifies every API call with JWT + MongoDB role checks.

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import type { UserRole } from "@/lib/api";

type SessionData = Awaited<ReturnType<typeof auth.api.getSession>>;

export async function requireSessionRole(roles: UserRole[], intendedPath?: string) {
    const signInWithReturn = intendedPath
        ? `/sign-in?callbackUrl=${encodeURIComponent(intendedPath)}`
        : "/sign-in";
    const requestHeaders = await headers();

    // Session validation must never crash the segment: in production,
    // getSession occasionally throws during RSC layout rendering
    // (intermittent cold/stale Mongo connections from serverless page
    // functions; surfaced as React error #441 / error boundary).
    // Retry a bounded number of times — first plain, then bypassing the
    // cookie cache / session refresh writes — logging only safe error
    // details (name/message; never cookies, tokens, or secrets), and
    // only then fall back to the sign-in redirect (with return path).
    const attempts: Array<Parameters<typeof auth.api.getSession>[0]> = [
        { headers: requestHeaders },
        {
            headers: requestHeaders,
            query: { disableCookieCache: true },
        } as Parameters<typeof auth.api.getSession>[0],
        {
            headers: requestHeaders,
            query: { disableCookieCache: true, disableRefresh: true },
        } as Parameters<typeof auth.api.getSession>[0],
    ];
    let data: SessionData = null;
    let lastError: unknown = null;
    for (let attempt = 0; attempt < attempts.length; attempt++) {
        try {
            data = await auth.api.getSession(attempts[attempt]);
            lastError = null;
            break;
        } catch (err) {
            lastError = err;
            console.error(
                `[auth-guard] getSession attempt ${attempt + 1}/${attempts.length} failed:`,
                err instanceof Error ? `${err.name}: ${err.message}` : String(err)
            );
            if (attempt < attempts.length - 1) {
                await new Promise((r) => setTimeout(r, 250));
            }
        }
    }
    if (lastError) {
        redirect(signInWithReturn);
    }
    if (!data?.session) {
        redirect(signInWithReturn);
    }
    const { session, user } = data;
    const role = (user as { role?: unknown }).role;
    if (typeof role !== "string" || !roles.includes(role as UserRole)) {
        redirect("/");
    }
    return { session, user, role: role as UserRole };
}
