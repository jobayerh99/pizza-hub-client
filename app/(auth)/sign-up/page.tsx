"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { signIn, signUp } from "@/lib/auth-client";
import { getCurrentUser, type UserRole } from "@/lib/api";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

const inputClass =
    "w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

type PublicRole = Extract<UserRole, "customer" | "vendor">;

export default function SignUpPage() {
    const router = useRouter();
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [role, setRole] = useState<PublicRole>("customer");
    const [businessName, setBusinessName] = useState("");
    const [imageUrl, setImageUrl] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    function validatePassword(value: string): string | null {
        if (value.length < 6) return "Password must be at least 6 characters.";
        if (!/[A-Z]/.test(value)) return "Password must include at least one uppercase letter.";
        if (!/[a-z]/.test(value)) return "Password must include at least one lowercase letter.";
        return null;
    }

    async function handleSubmit(event: FormEvent) {
        event.preventDefault();
        setError(null);
        const passwordError = validatePassword(password);
        if (passwordError) {
            setError(passwordError);
            return;
        }
        setSubmitting(true);
        try {
            // `role`/`businessName` are PizzaHub additional fields; the
            // server validates the role (customer|vendor only) and ignores
            // protected fields. Cast because the client hasn't inferred
            // server additional fields.
            const { error } = await signUp.email({
                name,
                email,
                password,
                image: imageUrl.trim() || undefined,
                role,
                businessName: role === "vendor" ? businessName.trim() || undefined : undefined,
            } as Parameters<typeof signUp.email>[0]);
            if (error) {
                const message = error.message || "Sign up failed. Please try again.";
                setError(message);
                toast.error(message, { id: "sign-up-error" });
                return;
            }
            // Verify against Express: confirms the trusted MongoDB role.
            // Signup itself already succeeded if this step fails — report
            // that accurately instead of a generic reachability error.
            let currentUser;
            try {
                currentUser = await getCurrentUser();
            } catch (verifyErr) {
                const detail =
                    verifyErr instanceof Error ? verifyErr.message : "server verification failed";
                setError(`Account created and you are signed in, but PizzaHub server verification failed: ${detail}`);
                return;
            }
            if (currentUser.role !== role) {
                setError("Account created, but its role could not be confirmed. Please sign in.");
                return;
            }
            toast.success("Account created — welcome to PizzaHub!", { id: "sign-up-success" });
            router.push("/");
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
        // Google sign-up uses the server-side default role (customer).
        // Vendor accounts must register with email/password above so the
        // role is validated server-side.
        const { error } = await signIn.social({ provider: "google", callbackURL: "/" });
        if (error) setError(error.message || "Google sign-in could not be started.");
    }

    return (
        <main className="flex min-h-svh items-center justify-center p-6">
            <form onSubmit={handleSubmit} className="flex w-full max-w-sm flex-col gap-4">
                <h1 className="text-2xl font-semibold">Create your PizzaHub account</h1>

                <label className="flex flex-col gap-1 text-sm">
                    Full Name
                    <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className={inputClass}
                        autoComplete="name"
                    />
                </label>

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
                        autoComplete="new-password"
                    />
                </label>
                <p className="text-xs text-muted-foreground">
                    At least 6 characters, with one uppercase and one lowercase letter.
                </p>

                <label className="flex items-center gap-2 text-sm">
                    <input
                        type="checkbox"
                        checked={showPassword}
                        onChange={(e) => setShowPassword(e.target.checked)}
                    />
                    Show password
                </label>

                <fieldset className="flex flex-col gap-2 text-sm">
                    <legend className="mb-1">Account Role</legend>
                    <label className="flex items-center gap-2">
                        <input
                            type="radio"
                            name="role"
                            value="customer"
                            checked={role === "customer"}
                            onChange={() => setRole("customer")}
                        />
                        Customer — order pizza
                    </label>
                    <label className="flex items-center gap-2">
                        <input
                            type="radio"
                            name="role"
                            value="vendor"
                            checked={role === "vendor"}
                            onChange={() => setRole("vendor")}
                        />
                        Vendor — sell on PizzaHub
                    </label>
                </fieldset>

                {role === "vendor" && (
                    <label className="flex flex-col gap-1 text-sm">
                        Business Name (optional)
                        <input
                            type="text"
                            value={businessName}
                            onChange={(e) => setBusinessName(e.target.value)}
                            className={inputClass}
                            autoComplete="organization"
                        />
                    </label>
                )}

                <label className="flex flex-col gap-1 text-sm">
                    Profile Image URL (optional)
                    <input
                        type="url"
                        value={imageUrl}
                        onChange={(e) => setImageUrl(e.target.value)}
                        className={inputClass}
                        placeholder="https://…"
                    />
                </label>

                {error && (
                    <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                        {error}
                    </p>
                )}

                <Button type="submit" disabled={submitting} className="h-10">
                    {submitting ? "Creating account…" : "Sign Up"}
                </Button>

                <Button type="button" variant="outline" onClick={handleGoogle} className="h-10">
                    Continue with Google
                </Button>

                <p className="text-sm text-muted-foreground">
                    Already have an account?{" "}
                    <a href="/sign-in" className="underline">
                        Sign in
                    </a>
                </p>
            </form>
        </main>
    );
}
