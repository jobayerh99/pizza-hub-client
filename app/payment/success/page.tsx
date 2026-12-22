"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { ApiError } from "@/lib/api";
import { safeReturnTo, verifyCheckoutSession, type VerifyCheckoutResult } from "@/lib/subscriptions";
import { notifyProfileUpdated } from "@/lib/profile";
import { Button } from "@/components/ui/button";

// Payment confirmation flow (backend-verified, never trusts the redirect):
// 1. POST the Checkout Session ID to Express, which re-retrieves the
//    session from Stripe and verifies ownership/payment server-side.
// 2. If paid, Express activates Premium through the same idempotent
//    service as the webhook (whichever arrives first wins; the other
//    returns the already-paid state without extending expiry).
// 3. Polling is a SEQUENTIAL finite loop (no overlapping requests, no
//    setState flicker): pending retries every 2.5s up to ~2 minutes,
//    hard failures stop immediately, success stops and refreshes the
//    client session/Navbar.
const MAX_ATTEMPTS = 48;
const RETRY_MS = 2500;

type Phase = "verifying" | "success" | "pending" | "failed";

export default function PaymentSuccessPage() {
    const router = useRouter();
    const redirected = useRef(false);
    const failureToastShown = useRef(false);

    // HYDRATION: the initial render must be byte-identical on server and
    // client. Therefore NOTHING here may read `window`/search params
    // during render: `phase` starts at the deterministic "verifying" and
    // the session params start null on BOTH sides. They are populated in
    // a mount effect (after hydration), and only then may the UI branch
    // on them (e.g. missing session -> "failed", Add-Menu return text).
    const [params, setParams] = useState<{ sessionId: string | null; returnTo: string | null } | null>(null);
    const sessionId = params?.sessionId ?? null;
    const returnTo = params?.returnTo ?? null;
    const isAddMenuReturn = returnTo === "/vendor-dashboard/menu-items/new";

    const [phase, setPhase] = useState<Phase>("verifying");
    const [result, setResult] = useState<VerifyCheckoutResult | null>(null);
    const [payingAttention, setPayingAttention] = useState(false); // manual retry in flight (stable label; no text flicker)
    const [runId, setRunId] = useState(0);

    // Read browser-only search params AFTER mount (post-hydration).
    useEffect(() => {
        let cancelled = false;
        const t = setTimeout(() => {
            if (cancelled) return;
            const search = new URLSearchParams(window.location.search);
            setParams({
                sessionId: search.get("session_id"),
                returnTo: safeReturnTo(search.get("returnTo")),
            });
        }, 0);
        return () => {
            cancelled = true;
            clearTimeout(t);
        };
    }, []);

    useEffect(() => {
        if (!params) return; // params not readable until after mount
        if (!sessionId) {
            const t = setTimeout(() => setPhase("failed"), 0);
            return () => clearTimeout(t);
        }
        let cancelled = false;
        let timer: ReturnType<typeof setTimeout> | null = null;

        const succeed = (data: VerifyCheckoutResult) => {
            if (cancelled) return;
            setResult(data);
            setPhase("success");
            setPayingAttention(false);
            if (redirected.current) return;
            redirected.current = true;
            notifyProfileUpdated();
            void authClient.getSession().catch(() => undefined);
            router.refresh();
            if (isAddMenuReturn && returnTo) {
                toast.success(
                    "Payment successful! Your Premium plan is now active. You can continue submitting your menu item.",
                    { id: "premium-activated-add-menu" }
                );
                router.replace(returnTo);
            } else {
                toast.success("Payment successful! Your Premium plan is now active.", { id: "premium-activated" });
            }
        };

        const failHard = (message: string) => {
            if (cancelled) return;
            setPhase("failed");
            setPayingAttention(false);
            if (!failureToastShown.current) {
                failureToastShown.current = true;
                toast.error(message, { id: "payment-verify-failed" });
            }
        };

        const attempt = async (attemptNumber: number) => {
            if (cancelled) return;
            try {
                const data = await verifyCheckoutSession(sessionId);
                if (cancelled) return;
                if (data.paymentStatus === "paid" && data.isPremiumActive) {
                    succeed(data);
                    return;
                }
                setResult(data);
                if (data.paymentStatus === "failed") {
                    failHard("Payment verification failed. Premium was not activated.");
                    return;
                }
                // pending: schedule next sequential attempt (never overlap)
                if (attemptNumber >= MAX_ATTEMPTS) {
                    setPhase("pending");
                    setPayingAttention(false);
                    return;
                }
                timer = setTimeout(() => void attempt(attemptNumber + 1), RETRY_MS);
            } catch (err) {
                if (cancelled) return;
                const apiErr = err instanceof ApiError ? err : null;
                const hardFail =
                    apiErr?.paymentStatus === "failed" ||
                    apiErr?.code === "SESSION_NOT_FOUND" ||
                    apiErr?.code === "SESSION_NOT_OWNED" ||
                    apiErr?.code === "INVALID_SESSION_ID" ||
                    apiErr?.code === "PAYMENT_NOT_VERIFIED";
                if (hardFail) {
                    failHard(apiErr?.message ?? "Payment verification failed. Premium was not activated.");
                    return;
                }
                // Transient (network/Stripe unavailable/401 refresh): keep polling within budget.
                if (attemptNumber >= MAX_ATTEMPTS) {
                    setPhase("pending");
                    setPayingAttention(false);
                    return;
                }
                timer = setTimeout(() => void attempt(attemptNumber + 1), RETRY_MS);
            }
        };

        void attempt(1);
        return () => {
            cancelled = true;
            if (timer) clearTimeout(timer);
        };
    }, [params, sessionId, runId, isAddMenuReturn, returnTo, router]);

    function retry() {
        redirected.current = false;
        failureToastShown.current = false;
        setPhase("verifying");
        setPayingAttention(true);
        setRunId((v) => v + 1);
    }

    return (
        <main className="mx-auto w-full max-w-xl p-6 text-center">
            {phase === "success" && !isAddMenuReturn ? (
                <>
                    <h1 className="text-2xl font-bold" role="status">Premium is active</h1>
                    <p className="mt-3 text-sm text-muted-foreground">
                        Payment verified by the backend. Your one year of Premium runs until{" "}
                        {result?.subscriptionExpiresAt ? new Date(result.subscriptionExpiresAt).toLocaleDateString() : "—"}.
                    </p>
                    <Link href="/vendor-dashboard/subscription" className="mt-6 inline-block">
                        <Button className="h-10">Go to Subscription</Button>
                    </Link>
                </>
            ) : phase === "failed" ? (
                <>
                    <h1 className="text-2xl font-bold" role="alert">Payment could not be verified</h1>
                    <p className="mt-3 text-sm text-muted-foreground">
                        {!sessionId
                            ? "No Checkout Session was found for this return. If you paid, open your Subscription page — a verified Stripe webhook will still activate Premium automatically."
                            : "Premium was not activated. If you completed a payment, the Stripe webhook may still deliver it shortly; otherwise please check again or contact support with your Checkout Session ID."}
                    </p>
                    <div className="mt-6 flex flex-wrap justify-center gap-2">
                        {sessionId && (
                            <Button onClick={retry} disabled={payingAttention} className="h-10">
                                Check payment status again
                            </Button>
                        )}
                        <Link href="/vendor-dashboard/subscription">
                            <Button variant="outline" className="h-10">Go to Subscription</Button>
                        </Link>
                        {isAddMenuReturn && (
                            <Link href="/vendor-dashboard/menu-items/new">
                                <Button variant="outline" className="h-10">Back to Add Menu</Button>
                            </Link>
                        )}
                    </div>
                </>
            ) : (
                <>
                    <h1 className="text-2xl font-bold" role="status">
                        {phase === "pending" ? "Payment verification is still pending" : "Verifying your payment..."}
                    </h1>
                    <p className="mt-3 text-sm text-muted-foreground" aria-busy={phase === "verifying"}>
                        {phase === "pending" ? (
                            <>
                                We have not confirmed this payment with Stripe yet, so Premium has <strong>not</strong> been
                                shown as active. If Stripe delivers its webhook shortly, activation happens automatically —
                                refresh the status or check your Subscription page.
                            </>
                        ) : (
                            <>
                                Asking the server to verify your payment directly with Stripe. This page never activates
                                Premium by itself.
                                {isAddMenuReturn && " Once confirmed you will return to the Add Menu page with your entered information restored."}
                            </>
                        )}
                    </p>
                    <div className="mt-6 flex flex-wrap justify-center gap-2">
                        <Button onClick={retry} disabled={payingAttention} aria-busy={payingAttention} className="h-10">
                            Check payment status again
                        </Button>
                        <Link href="/vendor-dashboard/subscription">
                            <Button variant="outline" className="h-10">Go to Subscription</Button>
                        </Link>
                        {isAddMenuReturn && (
                            <Link href="/vendor-dashboard/menu-items/new">
                                <Button variant="outline" className="h-10">Back to Add Menu</Button>
                            </Link>
                        )}
                    </div>
                </>
            )}
        </main>
    );
}
