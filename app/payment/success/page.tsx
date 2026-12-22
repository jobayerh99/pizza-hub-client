"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { getSubscription, safeReturnTo, type SubscriptionState } from "@/lib/subscriptions";
import { notifyProfileUpdated } from "@/lib/profile";
import { Button } from "@/components/ui/button";

// Premium is activated ONLY by the signed Stripe webhook updating the
// backend. This page polls the subscription status and truthfully shows
// "verifying" until Express reports Premium active — the Checkout
// success redirect alone proves nothing. Polling is finite (~2 min);
// the manual Refresh button restarts a fresh polling window.
const MAX_ATTEMPTS = 60;
const POLL_MS = 2000;

export default function PaymentSuccessPage() {
    const router = useRouter();
    const [sub, setSub] = useState<SubscriptionState | null>(null);
    const [checking, setChecking] = useState(true);
    const [timedOut, setTimedOut] = useState(false);
    const [pollRun, setPollRun] = useState(0);
    const attempts = useRef(0);
    const redirected = useRef(false);

    // Read once on the client (avoids a useSearchParams Suspense boundary);
    // validated against the same-origin allowlist before any use.
    const [returnTo] = useState<string | null>(() =>
        typeof window === "undefined"
            ? null
            : safeReturnTo(new URLSearchParams(window.location.search).get("returnTo"))
    );
    const isAddMenuReturn = returnTo === "/vendor-dashboard/menu-items/new";

    const check = useCallback(async () => {
        setChecking(true);
        try {
            const state = await getSubscription();
            setSub(state);
            return state.isPremiumActive;
        } catch {
            return false;
        } finally {
            setChecking(false);
        }
    }, []);

    useEffect(() => {
        let cancelled = false;
        attempts.current = 0;
        const tick = async () => {
            attempts.current += 1;
            const active = await check();
            if (cancelled) return;
            if (active) {
                clearInterval(timer);
                if (redirected.current) return;
                redirected.current = true;
                // Refresh client-side user state (Navbar + dashboards)
                // without a logout/login cycle.
                notifyProfileUpdated();
                void authClient.getSession().catch(() => undefined);
                router.refresh();
                if (isAddMenuReturn) {
                    toast.success(
                        "Payment successful! Your Premium plan is now active. You can continue submitting your menu item.",
                        { id: "premium-activated-add-menu" }
                    );
                    router.replace(returnTo);
                } else {
                    toast.success("Payment successful! Your Premium plan is now active.", {
                        id: "premium-activated",
                    });
                }
                return;
            }
            if (attempts.current >= MAX_ATTEMPTS) {
                clearInterval(timer);
                if (!cancelled) setTimedOut(true);
            }
        };
        const timer = setInterval(tick, POLL_MS);
        void tick();
        return () => {
            cancelled = true;
            clearInterval(timer);
        };
    }, [check, pollRun, isAddMenuReturn, returnTo, router]);

    function restartPolling() {
        redirected.current = false;
        setTimedOut(false);
        setPollRun((v) => v + 1);
    }

    return (
        <main className="mx-auto w-full max-w-xl p-6 text-center">
            {sub?.isPremiumActive && !isAddMenuReturn ? (
                <>
                    <h1 className="text-2xl font-bold">Premium is active</h1>
                    <p className="mt-3 text-sm text-muted-foreground">
                        Stripe webhook confirmation received. Your one year of Premium runs until{" "}
                        {sub.subscriptionExpiresAt ? new Date(sub.subscriptionExpiresAt).toLocaleDateString() : "—"}.
                    </p>
                    <Link href="/vendor-dashboard/subscription" className="mt-6 inline-block">
                        <Button className="h-10">Go to Subscription</Button>
                    </Link>
                </>
            ) : (
                <>
                    <h1 className="text-2xl font-bold" role="status">
                        {timedOut ? "Payment verification is still pending" : "Verifying your payment..."}
                    </h1>
                    <p className="mt-3 text-sm text-muted-foreground">
                        {timedOut ? (
                            <>
                                We have not received Stripe&apos;s signed webhook confirmation yet, so Premium has{" "}
                                <strong>not</strong> been activated by this page. Webhooks can be delayed or may not be
                                configured for this server — check your Subscription page, or refresh the status. If you
                                completed a payment, it will activate automatically once Stripe delivers the webhook.
                            </>
                        ) : (
                            <>
                                We are waiting for Stripe&apos;s signed webhook confirmation before activating Premium.
                                This page never activates Premium by itself. This usually takes a few seconds.
                                {isAddMenuReturn && " Once confirmed you will return to the Add Menu page with your entered information restored."}
                            </>
                        )}
                    </p>
                    <div className="mt-6 flex flex-wrap justify-center gap-2">
                        <Button onClick={restartPolling} disabled={checking} className="h-10">
                            {checking ? "Checking…" : timedOut ? "Refresh status" : "Check again"}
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
