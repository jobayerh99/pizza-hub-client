"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ApiError } from "@/lib/api";
import { cancelOrder, formatDeliveryDate, getMyOrders, type Order } from "@/lib/orders";
import { OrderStatusBadge } from "@/components/orders/OrderStatusBadge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

const FILTERS = ["all", "pending", "accepted", "rejected", "cancelled"] as const;

export default function MyOrdersPage() {
    const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");
    const [items, setItems] = useState<Order[]>([]);
    const [totalPages, setTotalPages] = useState(1);
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const [toCancel, setToCancel] = useState<Order | null>(null);
    const [busy, setBusy] = useState(false);

    const load = useCallback(async () => {
        try {
            const res = await getMyOrders({
                status: filter === "all" ? undefined : filter,
                page,
                limit: 10,
            });
            setItems(res.items);
            setTotalPages(res.pagination.totalPages);
            setError(null);
        } catch (err) {
            setError(err instanceof ApiError ? err.message : "Could not load your orders.");
        } finally {
            setLoading(false);
        }
    }, [filter, page]);

    useEffect(() => {
        const t = setTimeout(() => void load(), 0);
        return () => clearTimeout(t);
    }, [load]);

    async function confirmCancel() {
        if (!toCancel) return;
        setBusy(true);
        setError(null);
        try {
            await cancelOrder(toCancel.id);
            setNotice(`Order for "${toCancel.item?.itemName ?? "item"}" cancelled.`);
            setToCancel(null);
            await load();
        } catch (err) {
            setToCancel(null);
            setError(err instanceof ApiError ? err.message : "Could not cancel this order.");
        } finally {
            setBusy(false);
        }
    }

    return (
        <main>
            <h1 className="text-2xl font-bold">My Orders</h1>

            <div className="mt-5 flex flex-wrap gap-2" role="tablist" aria-label="Filter orders by status">
                {FILTERS.map((f) => (
                    <Button
                        key={f}
                        variant={filter === f ? "default" : "outline"}
                        className="h-9 capitalize"
                        onClick={() => {
                            setFilter(f);
                            setPage(1);
                        }}
                    >
                        {f}
                    </Button>
                ))}
            </div>

            {notice && <p role="status" className="mt-4 rounded-md bg-green-100 px-4 py-3 text-sm text-green-800">{notice}</p>}
            {error && (
                <p role="alert" className="mt-4 rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>
            )}

            {loading ? (
                <div className="mt-8 flex flex-col gap-3" aria-label="Loading orders">
                    {Array.from({ length: 3 }).map((_, i) => (
                        <div key={i} className="h-24 animate-pulse rounded-xl bg-muted/50" />
                    ))}
                </div>
            ) : items.length === 0 ? (
                <p className="mt-8 rounded-xl border border-dashed border-border p-10 text-center text-muted-foreground">
                    No orders found{filter !== "all" ? ` with status "${filter}"` : ""}.{" "}
                    <Link href="/browse-menu" className="underline">Browse the menu</Link>
                </p>
            ) : (
                <>
                    <ul className="mt-6 flex flex-col gap-4">
                        {items.map((order) => (
                            <li key={order.id} className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                    src={order.item?.images?.[0] ?? ""}
                                    alt=""
                                    className="h-20 w-28 shrink-0 rounded-lg bg-muted object-cover"
                                />
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="font-semibold">{order.item?.itemName ?? "Menu item"}</span>
                                        <OrderStatusBadge status={order.status} />
                                    </div>
                                    <p className="text-sm text-muted-foreground">
                                        {order.item?.category} · Vendor: {order.vendor?.businessName || order.vendor?.name || "—"}
                                    </p>
                                    <p className="text-sm text-muted-foreground">
                                        Delivery {formatDeliveryDate(order.deliveryDate)} · {order.deliveryAddress}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Requested {order.createdAt ? new Date(order.createdAt).toLocaleString() : "—"}
                                    </p>
                                </div>
                                <div className="flex gap-2">
                                    <Link href={`/customer-dashboard/my-orders/${order.id}`}>
                                        <Button variant="outline" className="h-9">View Details</Button>
                                    </Link>
                                    {order.status === "pending" && (
                                        <Button variant="destructive" className="h-9" onClick={() => setToCancel(order)}>
                                            Cancel Order
                                        </Button>
                                    )}
                                </div>
                            </li>
                        ))}
                    </ul>
                    {totalPages > 1 && (
                        <div className="mt-6 flex items-center justify-center gap-3">
                            <Button variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
                            <span className="text-sm">Page {page} of {totalPages}</span>
                            <Button variant="outline" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</Button>
                        </div>
                    )}
                </>
            )}

            <ConfirmDialog
                open={!!toCancel}
                title="Cancel this order?"
                description={`The order for "${toCancel?.item?.itemName ?? "this item"}" is still pending and can be cancelled. This frees the delivery slot for a new order.`}
                confirmLabel="Cancel Order"
                busy={busy}
                onConfirm={() => void confirmCancel()}
                onCancel={() => setToCancel(null)}
            />
        </main>
    );
}
