"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { signIn, useSession } from "@/lib/auth-client";
import { getCurrentUser, type UserRole } from "@/lib/api";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

const inputClass =
    "w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

function safeCallbackUrl(value: string | null): string | null {
    // Only allow same-site absolute paths (no protocol-relative "//host",
    // no backslash tricks, never back to the auth pages themselves).
    if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return null;
    const path = value.split(/[?#]/)[0];
    if (path === "/sign-in" || path === "/sign-up") return null;
    return value;
}

function roleDestination(role: UserRole | string): string {
    if (role === "vendor") return "/vendor-dashboard";
    if (role === "admin") return "/admin-dashboard";
    return "/";
}

export default function SignInPage() {
    const router = useRouter();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);
    // Requested post-login destination (`callbackUrl` or `redirectTo`),
    // read after mount so SSR and first client render stay identical.
    const [requestedDestination, setRequestedDestination] = useState<string | null>(null);
    useEffect(() => {
        const t = setTimeout(() => {
            const params = new URLSearchParams(window.location.search);
            setRequestedDestination(
                safeCallbackUrl(params.get("callbackUrl")) ?? safeCallbackUrl(params.get("redirectTo"))
            );
        }, 0);
        return () => clearTimeout(t);
    }, []);

    // Already authenticated: leave the sign-in page immediately for the
    // requested destination (validated above) or the role dashboard.
    const { data: existingSession, isPending: sessionPending } = useSession();
    useEffect(() => {
        if (sessionPending || !existingSession?.user) return;
        const role = (existingSession.user as { role?: unknown }).role;
        const dest =
            requestedDestination ??
            (typeof role === "string" ? roleDestination(role) : "/");
        router.replace(dest);
    }, [existingSession, sessionPending, requestedDestination, router]);

    async function handleSubmit(event: FormEvent) {
        event.preventDefault();
        setError(null);
        setSubmitting(true);
        try {
            const { error } = await signIn.email({ email, password });
            if (error) {
                const message = error.message || "Sign in failed. Please check your email and password.";
                setError(message);
                toast.error(message, { id: "sign-in-error" });
                return;
            }
            // Confirm the session against Express and read the trusted
            // MongoDB role before navigating. If THIS step fails, sign-in
            // itself already succeeded — say so accurately instead of
            // blaming the whole sign-in.
            let currentUser;
            try {
                currentUser = await getCurrentUser();
            } catch (verifyErr) {
                const detail =
                    verifyErr instanceof Error ? verifyErr.message : "server verification failed";
                setError(`You are signed in, but PizzaHub server verification failed: ${detail}`);
                return;
            }
            toast.success("Signed in successfully.", { id: "sign-in-success" });
            // Valid internal destination wins; otherwise the role dashboard.
            router.push(requestedDestination ?? roleDestination(currentUser.role));
            router.refresh();
        } catch (err) {
            setError(
                err instanceof Error && err.message
                    ? err.message
                    : "Could not reach the server. Please try again."
            );
        } finally {
            setSubmitting(false);
        }
    }

    async function handleGoogle() {
        setError(null);
        const { error } = await signIn.social({ provider: "google", callbackURL: requestedDestination ?? "/" });
        if (error) setError(error.message || "Google sign-in could not be started.");
    }

    return (
        <main className="flex min-h-svh items-center justify-center p-6">
            <form onSubmit={handleSubmit} className="flex w-full max-w-sm flex-col gap-4">
                <h1 className="text-2xl font-semibold">Sign in to PizzaHub</h1>

                <label className="flex flex-col gap-1 text-sm">
                    Email
                    <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className={inputClass}
                        autoComplete="email"
                    />
                </label>

                <label className="flex flex-col gap-1 text-sm">
                    Password
                    <input
                        type={showPassword ? "text" : "password"}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className={inputClass}
                        autoComplete="current-password"
                    />
                </label>

                <label className="flex items-center gap-2 text-sm">
                    <input
                        type="checkbox"
                        checked={showPassword}
                        onChange={(e) => setShowPassword(e.target.checked)}
                    />
                    Show password
                </label>

                {error && (
                    <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                        {error}
                    </p>
                )}

                <Button type="submit" disabled={submitting} className="h-10">
                    {submitting ? "Signing in…" : "Sign In"}
                </Button>

                <Button type="button" variant="outline" onClick={handleGoogle} className="h-10">
                    Continue with Google
                </Button>

                <p className="text-sm text-muted-foreground">
                    New to PizzaHub?{" "}
                    <a href="/sign-up" className="underline">
                        Create an account
                    </a>
                </p>
            </form>
        </main>
    );
}
