"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ApiError } from "@/lib/api";
import { acceptOrder, formatDeliveryDate, getVendorOrders, rejectOrder, type Order } from "@/lib/orders";
import { OrderStatusBadge } from "@/components/orders/OrderStatusBadge";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

const FILTERS = ["all", "pending", "accepted", "rejected", "cancelled"] as const;
type Action = "accept" | "reject";

export default function VendorCustomerOrdersPage() {
    const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");
    const [searchInput, setSearchInput] = useState("");
    const [search, setSearch] = useState("");
    const [items, setItems] = useState<Order[]>([]);
    const [totalPages, setTotalPages] = useState(1);
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const [pendingAction, setPendingAction] = useState<{ order: Order; action: Action } | null>(null);
    const [busy, setBusy] = useState(false);

    const load = useCallback(async () => {
        try {
            const res = await getVendorOrders({
                status: filter === "all" ? undefined : filter,
                search: search || undefined,
                page,
                limit: 10,
            });
            setItems(res.items);
            setTotalPages(res.pagination.totalPages);
            setError(null);
        } catch (err) {
            setError(err instanceof ApiError ? err.message : "Could not load customer orders.");
        } finally {
            setLoading(false);
        }
    }, [filter, search, page]);

    useEffect(() => {
        const t = setTimeout(() => setSearch(searchInput.trim()), 400);
        return () => clearTimeout(t);
    }, [searchInput]);

    useEffect(() => {
        const t = setTimeout(() => void load(), 0);
        return () => clearTimeout(t);
    }, [load]);

    async function runAction() {
        if (!pendingAction) return;
        setBusy(true);
        setError(null);
        try {
            if (pendingAction.action === "accept") await acceptOrder(pendingAction.order.id);
            else await rejectOrder(pendingAction.order.id);
            const notice = pendingAction.action === "accept"
                ? `Order for "${pendingAction.order.item?.itemName ?? "item"}" accepted.`
                : `Order for "${pendingAction.order.item?.itemName ?? "item"}" rejected.`;
            setNotice(notice);
            toast.success(notice, { id: `vendor-order-${pendingAction.action}` });
            setPendingAction(null);
            await load();
        } catch (err) {
            setPendingAction(null);
            const message = err instanceof ApiError ? err.message : "Could not update this order.";
            setError(message);
            toast.error(message, { id: "vendor-order-error" });
        } finally {
            setBusy(false);
        }
    }

    return (
        <main>
            <h1 className="text-2xl font-bold">Customer Orders</h1>
            <p className="mt-1 text-sm text-muted-foreground">
                Orders placed on your menu items. Only pending orders can be accepted or rejected, and only once.
            </p>

            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter by status">
                    {FILTERS.map((f) => (
                        <Button
                            key={f}
                            variant={filter === f ? "default" : "outline"}
                            className="h-9 capitalize"
                            onClick={() => { setFilter(f); setPage(1); }}
                        >
                            {f}
                        </Button>
                    ))}
                </div>
                <input
                    value={searchInput}
                    onChange={(e) => { setSearchInput(e.target.value); setPage(1); }}
                    placeholder="Search customer or item name"
                    className="rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring sm:ml-auto sm:w-64"
                    aria-label="Search customer orders"
                />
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
                    No customer orders found{filter !== "all" ? ` with status "${filter}"` : ""}.
                </p>
            ) : (
                <>
                    <ul className="mt-6 flex flex-col gap-4">
                        {items.map((order) => (
                            <li key={order.id} className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={order.item?.images?.[0] ?? ""} alt="" className="h-20 w-28 shrink-0 rounded-lg bg-muted object-cover" />
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="font-semibold">{order.item?.itemName ?? "Menu item"}</span>
                                        <OrderStatusBadge status={order.status} />
                                    </div>
                                    <p className="text-sm">
                                        Customer: {order.customer?.name ?? "—"}
                                        {order.customer?.email ? ` (${order.customer.email})` : ""}
                                    </p>
                                    <p className="text-sm text-muted-foreground">
                                        Delivery {formatDeliveryDate(order.deliveryDate)} · {order.deliveryAddress}
                                    </p>
                                    {order.message && <p className="text-sm text-muted-foreground">“{order.message}”</p>}
                                    <p className="text-xs text-muted-foreground">
                                        Requested {order.createdAt ? new Date(order.createdAt).toLocaleString() : "—"}
                                    </p>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    <Link href={`/vendor-dashboard/customer-orders/${order.id}`}>
                                        <Button variant="outline" className="h-9">View Details</Button>
                                    </Link>
                                    {order.status === "pending" && (
                                        <>
                                            <Button
                                                className="h-9 bg-green-600 hover:bg-green-700"
                                                onClick={() => setPendingAction({ order, action: "accept" })}
                                            >
                                                Accept
                                            </Button>
                                            <Button
                                                variant="destructive"
                                                className="h-9"
                                                onClick={() => setPendingAction({ order, action: "reject" })}
                                            >
                                                Reject
                                            </Button>
                                        </>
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
                open={!!pendingAction}
                title={pendingAction?.action === "accept" ? "Accept this order?" : "Reject this order?"}
                description={
                    pendingAction?.action === "accept"
                        ? "The customer will see this order as accepted. This decision cannot be changed."
                        : "This order will be marked rejected and the customer can place a new order. This decision cannot be changed."
                }
                confirmLabel={pendingAction?.action === "accept" ? "Accept Order" : "Reject Order"}
                busy={busy}
                onConfirm={() => void runAction()}
                onCancel={() => setPendingAction(null)}
            />
        </main>
    );
}
