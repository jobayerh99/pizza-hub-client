"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { getSubscription, type SubscriptionState } from "@/lib/subscriptions";
import { Button } from "@/components/ui/button";

// Premium is activated ONLY by the signed Stripe webhook updating the
// backend. This page polls the subscription status and truthfully shows
// "processing" until Express reports Premium active — the Checkout
// success redirect alone proves nothing.
export default function PaymentSuccessPage() {
    const [sub, setSub] = useState<SubscriptionState | null>(null);
    const [checking, setChecking] = useState(true);
    const attempts = useRef(0);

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
        const tick = async () => {
            attempts.current += 1;
            const active = await check();
            if (cancelled || active || attempts.current >= 15) {
                clearInterval(timer);
            }
        };
        const timer = setInterval(tick, 3000);
        void tick();
        return () => {
            cancelled = true;
            clearInterval(timer);
        };
    }, [check]);

    return (
        <main className="mx-auto w-full max-w-xl p-6 text-center">
            {sub?.isPremiumActive ? (
                <>
                    <h1 className="text-2xl font-bold">Premium is active 🎉</h1>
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
                    <h1 className="text-2xl font-bold">Payment processing…</h1>
                    <p className="mt-3 text-sm text-muted-foreground">
                        We are waiting for Stripe&apos;s signed webhook confirmation before activating Premium.
                        This page never activates Premium by itself. If you just completed Checkout, this can take
                        a few seconds — use Refresh to check again.
                    </p>
                    <div className="mt-6 flex justify-center gap-2">
                        <Button onClick={() => { attempts.current = 0; void check(); }} disabled={checking} className="h-10">
                            {checking ? "Checking…" : "Refresh status"}
                        </Button>
                        <Link href="/vendor-dashboard/subscription">
                            <Button variant="outline" className="h-10">Go to Subscription</Button>
                        </Link>
                    </div>
                </>
            )}
        </main>
    );
}
