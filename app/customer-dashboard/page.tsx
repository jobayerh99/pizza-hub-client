"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ApiError } from "@/lib/api";
import {
    formatDeliveryDate,
    getCustomerStats,
    getMyOrders,
    type CustomerStats,
    type Order,
} from "@/lib/orders";
import { OrderStatusBadge } from "@/components/orders/OrderStatusBadge";
import { StatBars } from "@/components/dashboard/StatBars";
import { Button } from "@/components/ui/button";

export default function CustomerOverviewPage() {
    const [stats, setStats] = useState<CustomerStats | null>(null);
    const [recent, setRecent] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;
        Promise.all([getCustomerStats(), getMyOrders({ limit: 5 })])
            .then(([s, list]) => {
                if (cancelled) return;
                setStats(s);
                setRecent(list.items);
            })
            .catch((err: unknown) => {
                if (!cancelled) setError(err instanceof ApiError ? err.message : "Could not load your dashboard.");
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, []);

    const cards: { label: string; value: number | undefined }[] = [
        { label: "Total orders", value: stats?.total },
        { label: "Pending", value: stats?.pending },
        { label: "Accepted", value: stats?.accepted },
        { label: "Rejected", value: stats?.rejected },
    ];

    return (
        <main>
            <h1 className="text-2xl font-bold">Customer Overview</h1>

            {error && (
                <p role="alert" className="mt-4 rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive">
                    {error}
                </p>
            )}

            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {cards.map((card) => (
                    <div key={card.label} className="rounded-xl border border-border bg-card p-5">
                        <p className="text-sm text-muted-foreground">{card.label}</p>
                        <p className="mt-1 text-3xl font-bold">{loading ? "…" : (card.value ?? 0)}</p>
                    </div>
                ))}
            </div>

            <div className="mt-6">
                <StatBars
                    title="Your orders by status"
                    data={[
                        { label: "Pending", value: stats?.pending ?? 0 },
                        { label: "Accepted", value: stats?.accepted ?? 0 },
                        { label: "Rejected", value: stats?.rejected ?? 0 },
                        { label: "Cancelled", value: stats?.cancelled ?? 0 },
                    ]}
                />
            </div>

            <section className="mt-10" aria-labelledby="recent-heading">
                <div className="flex items-center justify-between">
                    <h2 id="recent-heading" className="text-lg font-semibold">
                        Recent orders
                    </h2>
                    <Link href="/customer-dashboard/my-orders" className="text-sm font-medium text-primary underline">
                        View all orders
                    </Link>
                </div>
                {loading ? (
                    <p className="mt-4 text-sm text-muted-foreground">Loading your orders…</p>
                ) : recent.length === 0 ? (
                    <p className="mt-4 rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">
                        You have not placed any orders yet.{" "}
                        <Link href="/browse-menu" className="underline">
                            Browse the menu
                        </Link>
                    </p>
                ) : (
                    <ul className="mt-4 flex flex-col gap-3">
                        {recent.map((order) => (
                            <li key={order.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4">
                                <div>
                                    <p className="font-medium">{order.item?.itemName ?? "Menu item"}</p>
                                    <p className="text-sm text-muted-foreground">
                                        Delivery {formatDeliveryDate(order.deliveryDate)} ·{" "}
                                        {order.vendor?.businessName || order.vendor?.name || "Vendor"}
                                    </p>
                                </div>
                                <div className="flex items-center gap-3">
                                    <OrderStatusBadge status={order.status} />
                                    <Link href={`/customer-dashboard/my-orders/${order.id}`}>
                                        <Button variant="outline" className="h-9">Details</Button>
                                    </Link>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </section>
        </main>
    );
}
