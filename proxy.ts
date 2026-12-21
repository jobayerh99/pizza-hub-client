import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Next.js 16 Proxy (formerly Middleware). Optimistic guard only: it checks
// for a Better Auth session cookie and redirects anonymous visitors to
// Sign In. It performs NO role authorization and does not fetch protected
// data — role checks happen in server layouts (lib/auth-guard.ts) and,
// authoritatively, in Express (JWT + MongoDB role verification).
//
// Protected prefixes are reserved for the dashboard/profile routes built
// in later phases; none of these routes exist yet, so today this guard
// only fires when those URLs are visited directly.
const PROTECTED_PREFIXES = [
    "/customer-dashboard",
    "/vendor-dashboard",
    "/admin-dashboard",
    "/dashboard",
    "/profile",
    "/menu",
];

function hasSessionCookie(request: NextRequest): boolean {
    return request.cookies
        .getAll()
        .some((cookie) => cookie.name.includes("session_token") && cookie.value);
}

export function proxy(request: NextRequest) {
    const { pathname } = request.nextUrl;
    const isProtected = PROTECTED_PREFIXES.some(
        (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    );
    if (isProtected && !hasSessionCookie(request)) {
        const signInUrl = new URL("/sign-in", request.url);
        signInUrl.searchParams.set("callbackUrl", pathname);
        return NextResponse.redirect(signInUrl);
    }
    return NextResponse.next();
}

export const config = {
    matcher: [
        "/customer-dashboard/:path*",
        "/vendor-dashboard/:path*",
        "/admin-dashboard/:path*",
        "/dashboard/:path*",
        "/profile/:path*",
        "/menu/:path*",
    ],
};
