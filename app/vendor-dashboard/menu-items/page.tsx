"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { apiRequest, ApiError, getCurrentUser, type AuthUser } from "@/lib/api";
import { formatPrice, type MenuItem, type MenuListResponse, type MenuStatus } from "@/lib/menu";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

const statusStyles: Record<MenuStatus, string> = {
    pending: "bg-amber-100 text-amber-800",
    approved: "bg-green-100 text-green-800",
    rejected: "bg-red-100 text-red-800",
    inactive: "bg-zinc-200 text-zinc-700",
};

export default function VendorMenuItemsPage() {
    const [me, setMe] = useState<AuthUser | null>(null);
    const [items, setItems] = useState<MenuItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const [busyId, setBusyId] = useState<string | null>(null);
    const [toDelete, setToDelete] = useState<MenuItem | null>(null);

    const load = useCallback(async () => {
        try {
            const [currentUser, res] = await Promise.all([
                getCurrentUser(),
                apiRequest<MenuListResponse>("/vendor/menu-items?limit=50"),
            ]);
            setMe(currentUser);
            setItems(res.items);
            setError(null);
        } catch (err) {
            setError(err instanceof ApiError ? err.message : "Could not load your menu items.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const t = setTimeout(() => void load(), 0);
        return () => clearTimeout(t);
    }, [load]);

    async function toggleAvailability(item: MenuItem) {
        setBusyId(item.id);
        setError(null);
        setNotice(null);
        try {
            await apiRequest(`/vendor/menu-items/${item.id}/availability`, {
                method: "PATCH",
                body: { isAvailable: !item.isAvailable },
            });
            setNotice(`"${item.itemName}" is now ${item.isAvailable ? "unavailable" : "available"}.`);
            await load();
        } catch (err) {
            setError(err instanceof ApiError ? err.message : "Could not update availability.");
        } finally {
            setBusyId(null);
        }
    }

    async function confirmDelete() {
        if (!toDelete) return;
        setBusyId(toDelete.id);
        setError(null);
        try {
            await apiRequest(`/vendor/menu-items/${toDelete.id}`, { method: "DELETE" });
            setNotice(`"${toDelete.itemName}" deleted.`);
            setToDelete(null);
            await load();
        } catch (err) {
            setError(err instanceof ApiError ? err.message : "Could not delete this item.");
        } finally {
            setBusyId(null);
        }
    }

    const activeCount = items.filter((i) => i.status === "approved" && i.isAvailable).length;
    const isPremium = me?.subscriptionPlan === "premium";

    return (
        <main>
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-2xl font-bold">My Menu Items</h1>
                <Link href="/vendor-dashboard/menu-items/new">
                    <Button className="h-9">Add Menu Item</Button>
                </Link>
            </div>

            <p className="mt-2 text-sm text-muted-foreground" role="status">
                {isPremium
                    ? "Premium plan — unlimited active menu items."
                    : `Free plan — ${activeCount} of 3 active menu items used. Deactivate an item or upgrade to Premium to activate more.`}
            </p>

            {notice && <p className="mt-4 rounded-md bg-green-100 px-4 py-3 text-sm text-green-800">{notice}</p>}
            {error && (
                <p role="alert" className="mt-4 rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive">
                    {error}
                </p>
            )}

            {loading ? (
                <p className="mt-8 text-sm text-muted-foreground">Loading your menu items…</p>
            ) : items.length === 0 ? (
                <p className="mt-8 rounded-xl border border-dashed border-border p-10 text-center text-muted-foreground">
                    You have not added any menu items yet.
                </p>
            ) : (
                <ul className="mt-6 flex flex-col gap-4">
                    {items.map((item) => (
                        <li key={item.id} className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={item.images[0]} alt="" className="h-20 w-28 shrink-0 rounded-lg object-cover" />
                            <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-semibold">{item.itemName}</span>
                                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${statusStyles[item.status]}`}>
                                        {item.status}
                                    </span>
                                    {!item.isAvailable && item.status === "approved" && (
                                        <span className="text-xs text-muted-foreground">Unavailable</span>
                                    )}
                                </div>
                                <p className="text-sm text-muted-foreground">
                                    {item.category} · {formatPrice(item.price)} · {item.location}
                                </p>
                                {item.status === "rejected" && item.rejectionReason && (
                                    <p className="text-sm text-red-700">Reason: {item.rejectionReason}</p>
                                )}
                                {item.status === "approved" && (
                                    <p className="text-xs text-muted-foreground">
                                        Editing details sends this item back to pending for admin review.
                                    </p>
                                )}
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {item.status === "approved" && (
                                    <Button
                                        variant="outline"
                                        className="h-9"
                                        disabled={busyId === item.id}
                                        onClick={() => void toggleAvailability(item)}
                                    >
                                        {item.isAvailable ? "Make Unavailable" : "Make Available"}
                                    </Button>
                                )}
                                <Link href={`/vendor-dashboard/menu-items/${item.id}/edit`}>
                                    <Button variant="outline" className="h-9">Edit</Button>
                                </Link>
                                <Button variant="destructive" className="h-9" onClick={() => setToDelete(item)}>
                                    Delete
                                </Button>
                            </div>
                        </li>
                    ))}
                </ul>
            )}

            <ConfirmDialog
                open={!!toDelete}
                title="Delete menu item?"
                description={`"${toDelete?.itemName ?? ""}" will be permanently deleted. This cannot be undone.`}
                confirmLabel="Delete"
                busy={busyId === toDelete?.id}
                onConfirm={() => void confirmDelete()}
                onCancel={() => setToDelete(null)}
            />
        </main>
    );
}
