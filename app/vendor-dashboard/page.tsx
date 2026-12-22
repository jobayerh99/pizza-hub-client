"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ApiError } from "@/lib/api";
import { getVendorStats, type VendorStats } from "@/lib/orders";
import { Button } from "@/components/ui/button";
import { StatBars } from "@/components/dashboard/StatBars";

export default function VendorOverviewPage() {
    const [stats, setStats] = useState<VendorStats | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let cancelled = false;
        getVendorStats()
            .then((s) => {
                if (!cancelled) setStats(s);
            })
            .catch((err: unknown) => {
                if (!cancelled) setError(err instanceof ApiError ? err.message : "Could not load dashboard statistics.");
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, []);

    const cards: { label: string; value: number | undefined; hint?: string }[] = [
        { label: "Total menu items", value: stats?.totalMenuItems },
        { label: "Active menu items", value: stats?.activeMenuItems, hint: stats && !stats.isPremium ? "Free plan limit: 3" : undefined },
        { label: "Pending customer orders", value: stats?.pendingOrders },
        { label: "Accepted orders", value: stats?.acceptedOrders },
    ];

    return (
        <main>
            <h1 className="text-2xl font-bold">Vendor Overview</h1>

            {error && (
                <p role="alert" className="mt-4 rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>
            )}

            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {cards.map((card) => (
                    <div key={card.label} className="rounded-xl border border-border bg-card p-5">
                        <p className="text-sm text-muted-foreground">{card.label}</p>
                        <p className="mt-1 text-3xl font-bold">{loading ? "…" : (card.value ?? 0)}</p>
                        {card.hint && <p className="mt-1 text-xs text-muted-foreground">{card.hint}</p>}
                    </div>
                ))}
            </div>

            <div className="mt-6 grid gap-4 lg:grid-cols-2">
                <StatBars
                    title="Menu items by review status"
                    data={[
                        { label: "Approved", value: stats?.menuByStatus?.approved ?? 0 },
                        { label: "Pending", value: stats?.menuByStatus?.pending ?? 0 },
                        { label: "Rejected", value: stats?.menuByStatus?.rejected ?? 0 },
                        { label: "Inactive", value: stats?.menuByStatus?.inactive ?? 0 },
                    ]}
                />
                <StatBars
                    title="Customer orders by status"
                    data={[
                        { label: "Pending", value: stats?.pendingOrders ?? 0 },
                        { label: "Accepted", value: stats?.acceptedOrders ?? 0 },
                        { label: "Rejected", value: stats?.rejectedOrders ?? 0 },
                        { label: "Cancelled", value: stats?.cancelledOrders ?? 0 },
                    ]}
                />
            </div>

            <div className="mt-6 rounded-xl border border-border bg-card p-5">
                <p className="text-sm text-muted-foreground">Current subscription plan</p>
                <p className="mt-1 text-lg font-semibold capitalize">
                    {loading ? "…" : stats?.isPremium ? "Premium" : "Free"}
                    {stats?.subscriptionExpiresAt && stats.subscriptionPlan === "premium"
                        ? ` (expires ${new Date(stats.subscriptionExpiresAt).toLocaleDateString()})`
                        : ""}
                </p>
                {stats && !stats.isPremium && stats.activeMenuItems >= 3 && (
                    <p className="mt-3 text-sm text-muted-foreground" role="status">
                        Free Menu Limit Reached — {stats.activeMenuItems} of 3 Free Menu Slots Used.{" "}
                        <Link href="/vendor-dashboard/subscription" className="font-medium text-primary underline">
                            Upgrade to Premium — $20
                        </Link>{" "}
                        for unlimited menu items.
                    </p>
                )}
                <div className="mt-4 flex flex-wrap gap-2">
                    <Link href="/vendor-dashboard/customer-orders">
                        <Button variant="outline" className="h-9">Customer Orders</Button>
                    </Link>
                    <Link href="/vendor-dashboard/menu-items">
                        <Button variant="outline" className="h-9">My Menu Items</Button>
                    </Link>
                </div>
            </div>
        </main>
    );
}
