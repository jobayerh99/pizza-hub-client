"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ApiError } from "@/lib/api";
import { getVendorStats } from "@/lib/orders";
import {
    cancelPremiumAccess,
    createCheckoutSession,
    safeReturnTo,
    formatDateTime,
    formatMoney,
    getMyTransactions,
    getSubscription,
    remainingDays,
    type SubscriptionState,
    type Transaction,
} from "@/lib/subscriptions";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

const txnStyles: Record<string, string> = {
    paid: "bg-green-100 text-green-800",
    pending: "bg-amber-100 text-amber-800",
    failed: "bg-red-100 text-red-800",
    expired: "bg-zinc-200 text-zinc-700",
    refunded: "bg-red-100 text-red-800",
    partially_refunded: "bg-orange-100 text-orange-800",
};

export default function VendorSubscriptionPage() {
    const [sub, setSub] = useState<SubscriptionState | null>(null);
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [activeItems, setActiveItems] = useState<number | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    // Dedicated upgrade state + ref guard: the ref blocks a second click
    // in the same tick (before React disables the button), so exactly one
    // Checkout Session request is made. On success the state stays set
    // while the browser navigates to Stripe — no loading flicker back.
    const [upgrading, setUpgrading] = useState(false);
    const upgradingRef = useRef(false);
    // Post-payment return path (e.g. Add Menu Item after hitting the Free
    // limit). Read after mount (browser-only) and validated against the
    // same-origin allowlist; the server re-validates before use.
    const [returnTo, setReturnTo] = useState<string | null>(null);
    useEffect(() => {
        const t = setTimeout(() => {
            const raw = new URLSearchParams(window.location.search).get("returnTo");
            setReturnTo(safeReturnTo(raw));
        }, 0);
        return () => clearTimeout(t);
    }, []);
    const [confirmingCancel, setConfirmingCancel] = useState(false);

    const load = useCallback(async () => {
        try {
            const [s, txns, stats] = await Promise.all([
                getSubscription(),
                getMyTransactions(),
                getVendorStats(),
            ]);
            setSub(s);
            setTransactions(txns);
            setActiveItems(stats.activeMenuItems);
            setError(null);
        } catch (err) {
            setError(err instanceof ApiError ? err.message : "Could not load subscription information.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const t = setTimeout(() => void load(), 0);
        return () => clearTimeout(t);
    }, [load]);

    async function handleUpgrade() {
        if (upgradingRef.current) return;
        upgradingRef.current = true;
        setUpgrading(true);
        setError(null);
        try {
            const { checkoutUrl } = await createCheckoutSession(returnTo ?? undefined);
            window.location.href = checkoutUrl;
        } catch (err) {
            upgradingRef.current = false;
            setUpgrading(false);
            const message = err instanceof ApiError ? err.message : "Could not start checkout. Please try again.";
            setError(message);
            toast.error(message, { id: "upgrade-error" });
        }
    }

    async function handleCancelAccess() {
        setBusy(true);
        setError(null);
        try {
            await cancelPremiumAccess();
            setNotice("Premium access cancelled. Your menu items are preserved; the Free plan limit (3 active items) now applies. The original payment is not automatically refunded.");
            setConfirmingCancel(false);
            await load();
        } catch (err) {
            setConfirmingCancel(false);
            setError(err instanceof ApiError ? err.message : "Could not cancel Premium access.");
        } finally {
            setBusy(false);
        }
    }

    if (loading) return <main className="text-sm text-muted-foreground">Loading subscription…</main>;

    const daysLeft = remainingDays(sub?.subscriptionExpiresAt ?? null);
    const latestPaid = transactions.find((t) => t.status === "paid" || t.status === "refunded" || t.status === "partially_refunded");

    return (
        <main>
            <h1 className="text-2xl font-bold">Subscription</h1>

            {notice && <p role="status" className="mt-4 rounded-md bg-green-100 px-4 py-3 text-sm text-green-800">{notice}</p>}
            {error && (
                <p role="alert" className="mt-4 rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>
            )}

            {returnTo === "/vendor-dashboard/menu-items/new" && !sub?.isPremiumActive && (
                <p className="mt-4 rounded-md bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200" role="status">
                    You reached the Free plan limit of 3 published menu items. After subscribing, you will be returned to
                    the Add Menu Item page with your entered information preserved.
                </p>
            )}

            <section className="mt-6 rounded-xl border border-border bg-card p-5" aria-label="Current plan">
                <div className="flex flex-wrap items-center gap-3">
                    <span className="text-lg font-semibold capitalize">{sub?.isPremiumActive ? "Premium" : "Free"} plan</span>
                    <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-semibold capitalize">{sub?.status}</span>
                    {sub?.isPremiumActive && (
                        <span className="rounded-full bg-amber-500 px-2.5 py-1 text-xs font-semibold text-white">Premium badge active</span>
                    )}
                </div>

                {sub?.isPremiumActive ? (
                    <>
                    {sub.premiumCancelledAt && (
                        <p className="mt-3 text-sm text-amber-800">Cancellation requested — Premium stays active until {formatDateTime(sub.subscriptionExpiresAt)}, then your plan returns to Free. No further action is needed.</p>
                    )}
                    {sub.status === "past_due" && (
                        <p className="mt-3 text-sm text-red-700">Your latest recurring payment failed (past due). Premium remains only until the current period ends; update your payment method with Stripe to keep Premium.</p>
                    )}
                    <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                        <div><dt className="text-muted-foreground">Premium expires</dt><dd className="font-medium">{formatDateTime(sub.subscriptionExpiresAt)}</dd></div>
                        <div><dt className="text-muted-foreground">Remaining Premium time</dt><dd className="font-medium">{daysLeft !== null ? `${daysLeft} day${daysLeft === 1 ? "" : "s"}` : "—"}</dd></div>
                        <div><dt className="text-muted-foreground">Activated (latest payment)</dt><dd className="font-medium">{formatDateTime(latestPaid?.verifiedAt ?? latestPaid?.periodStart ?? null)}</dd></div>
                        <div><dt className="text-muted-foreground">Payment</dt><dd className="font-medium">{latestPaid ? formatMoney(latestPaid.amount, latestPaid.currency) : "—"}</dd></div>
                    </dl>
                    </>
                ) : (
                    <div className="mt-4 text-sm">
                        <p>
                            Free plan allows up to <strong>3 active menu items</strong>. You currently have{" "}
                            <strong>{activeItems ?? "…"}</strong> active
                            {activeItems !== null ? ` (${Math.max(0, 3 - activeItems)} remaining capacity)` : ""}.
                        </p>
                        <p className="mt-2 text-muted-foreground">
                            Premium ($20 one-time payment) unlocks unlimited active menu items, the Premium badge and
                            featured placement for <strong>one full year</strong> from verified payment.
                        </p>
                        {sub?.status === "cancelled" && <p className="mt-2">Your previous Premium access was cancelled on {formatDateTime(sub.premiumCancelledAt)}.</p>}
                        {sub?.status === "expired" && <p className="mt-2">Your previous Premium period expired on {formatDateTime(sub.subscriptionExpiresAt)}. You can purchase again below.</p>}
                        {sub?.status === "pending" && <p className="mt-2">A payment is awaiting Stripe confirmation. Refresh this page in a moment.</p>}
                    </div>
                )}

                <div className="mt-5 flex flex-wrap gap-2">
                    {!sub?.isPremiumActive && (
                        <Button disabled={busy || upgrading} onClick={() => void handleUpgrade()} className="h-10">
                            {upgrading ? "Starting checkout…" : "Upgrade to Premium — $20"}
                        </Button>
                    )}
                    {sub?.isPremiumActive && !sub.premiumCancelledAt && (
                        <Button variant="destructive" className="h-10" onClick={() => setConfirmingCancel(true)}>
                            Cancel Premium Access
                        </Button>
                    )}
                    <Button variant="outline" className="h-10" onClick={() => void load()}>
                        Refresh status
                    </Button>
                </div>
            </section>

            <section className="mt-8" aria-labelledby="history-heading">
                <h2 id="history-heading" className="text-lg font-semibold">Payment history</h2>
                {transactions.length === 0 ? (
                    <p className="mt-3 rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">
                        No payments yet.
                    </p>
                ) : (
                    <ul className="mt-4 flex flex-col gap-3">
                        {transactions.map((txn) => (
                            <li key={txn.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4">
                                <div>
                                    <p className="font-medium">
                                        Premium (1 year) · {formatMoney(txn.amount, txn.currency)}
                                    </p>
                                    <p className="text-sm text-muted-foreground">
                                        {formatDateTime(txn.createdAt)}
                                        {txn.expiresAt ? ` · Expires ${formatDateTime(txn.expiresAt)}` : ""}
                                    </p>
                                    {txn.failureReason && <p className="text-sm text-red-700">{txn.failureReason}</p>}
                                </div>
                                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${txnStyles[txn.status] ?? "bg-zinc-200 text-zinc-700"}`}>
                                    {txn.status.replace("_", " ")}
                                </span>
                            </li>
                        ))}
                    </ul>
                )}
            </section>

            <ConfirmDialog
                open={confirmingCancel}
                title="Cancel Premium access?"
                description="Premium access ends immediately and your plan returns to Free limits. Your existing menu items are preserved. Cancelling access does NOT automatically refund your original $20 payment — refunds, if eligible, are handled through Stripe."
                confirmLabel="Cancel Premium Access"
                busy={busy}
                onConfirm={() => void handleCancelAccess()}
                onCancel={() => setConfirmingCancel(false)}
            />
        </main>
    );
}
