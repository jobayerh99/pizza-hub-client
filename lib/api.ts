// Centralized client for the Express API.
//
// - Base URL: NEXT_PUBLIC_SERVER_URL (Express backend).
// - Auth: a short-lived Better Auth JWT is fetched from the same-origin
//   /api/auth/token endpoint (session cookie) and sent as
//   Authorization: Bearer <token>. Tokens are kept in memory only —
//   never in localStorage/sessionStorage.
// - FormData bodies are sent without a manual Content-Type so the browser
//   sets the multipart boundary; JSON bodies get application/json.

// NEXT_PUBLIC_API_BASE_URL is accepted as an alias (some deployments use
// that name); NEXT_PUBLIC_SERVER_URL is the original project variable.
// NOTE: NEXT_PUBLIC_* values are inlined at BUILD time in production —
// changing them requires a rebuild/redeploy of the frontend.
const API_BASE_URL = (
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    process.env.NEXT_PUBLIC_SERVER_URL ||
    "http://localhost:5000"
).replace(/\/+$/, "");

export type UserRole = "customer" | "vendor" | "admin";

export interface AuthUser {
    id: string;
    name: string;
    email: string;
    image: string | null;
    role: UserRole;
    isBlocked: boolean;
    businessName: string | null;
    subscriptionPlan: "free" | "premium";
    subscriptionExpiresAt: string | null;
}

export class ApiError extends Error {
    status: number;
    /** Machine-readable server error code, e.g. FREE_MENU_LIMIT_REACHED. */
    code?: string;
    limit?: number;
    currentCount?: number;
    upgradeRequired?: boolean;
    /** Payment verification state from the verify endpoint, when present. */
    paymentStatus?: string;

    constructor(
        status: number,
        message: string,
        extra?: { code?: string; limit?: number; currentCount?: number; upgradeRequired?: boolean; paymentStatus?: string }
    ) {
        super(message);
        this.name = "ApiError";
        this.status = status;
        this.code = extra?.code;
        this.limit = extra?.limit;
        this.currentCount = extra?.currentCount;
        this.upgradeRequired = extra?.upgradeRequired;
        this.paymentStatus = extra?.paymentStatus;
    }
}

// Token endpoint of the Better Auth JWT plugin (installed version):
// GET /api/auth/token with the session cookie -> { token }.
async function fetchJwtToken(): Promise<string> {
    const res = await fetch("/api/auth/token", {
        credentials: "include",
        cache: "no-store",
    }).catch(() => {
        throw new ApiError(0, "Could not reach the PizzaHub server. Please make sure the Express backend is running.");
    });
    if (!res.ok) {
        throw new ApiError(res.status, "Your session is missing or expired. Please sign in again.");
    }
    const data = (await res.json()) as { token?: unknown };
    if (typeof data.token !== "string" || !data.token) {
        throw new ApiError(401, "Your session is missing or expired. Please sign in again.");
    }
    return data.token;
}

interface ApiRequestOptions extends Omit<RequestInit, "body"> {
    body?: unknown;
    /** Set false only for endpoints that intentionally allow anonymous calls. */
    authenticated?: boolean;
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
    const { body, authenticated = true, headers, ...init } = options;
    const finalHeaders = new Headers(headers);

    if (authenticated) {
        const token = await fetchJwtToken();
        finalHeaders.set("Authorization", `Bearer ${token}`);
    }

    let finalBody: BodyInit | undefined;
    if (body !== undefined) {
        if (body instanceof FormData) {
            finalBody = body;
        } else {
            finalHeaders.set("Content-Type", "application/json");
            finalBody = JSON.stringify(body);
        }
    }

    const res = await fetch(`${API_BASE_URL}${path}`, {
        ...init,
        headers: finalHeaders,
        body: finalBody,
        cache: "no-store",
    }).catch(() => {
        throw new ApiError(
            0,
            `Could not reach the PizzaHub server at ${API_BASE_URL}. Please make sure the Express backend is running there.`
        );
    });

    const payload = (await res.json().catch(() => null)) as
        | {
              success?: boolean;
              data?: T;
              error?: string;
              code?: string;
              limit?: number;
              currentCount?: number;
              upgradeRequired?: boolean;
              paymentStatus?: string;
          }
        | null;

    if (!res.ok) {
        const message =
            payload?.error ||
            (res.status === 401
                ? "Your session is missing or expired. Please sign in again."
                : `Request failed (${res.status}). Please try again.`);
        throw new ApiError(res.status, message, {
            code: payload?.code,
            limit: payload?.limit,
            currentCount: payload?.currentCount,
            upgradeRequired: payload?.upgradeRequired,
            paymentStatus: payload?.paymentStatus,
        });
    }
    return (payload?.data ?? payload) as T;
}

export interface CurrentUserResponse {
    user: AuthUser;
}

/** Verify the session against Express and return the trusted DB user. */
export async function getCurrentUser(): Promise<AuthUser> {
    const data = await apiRequest<CurrentUserResponse>("/auth/me");
    return data.user;
}
