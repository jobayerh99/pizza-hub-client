import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
    // NEXT_PUBLIC_ so the value is available in browser code. When unset,
    // Better Auth defaults to the same origin that served the page, which
    // is where the /api/auth handler lives in this app.
    baseURL: process.env.NEXT_PUBLIC_BETTER_AUTH_URL,
});

export const { signIn, signUp, useSession } = authClient;
