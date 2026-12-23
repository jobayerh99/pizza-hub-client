"use client";

import { useCallback, useEffect, useState } from "react";
import { apiRequest, ApiError } from "@/lib/api";
import {
    MENU_CATEGORIES,
    formatPrice,
    vendorDisplayName,
    type MenuItem,
    type MenuListResponse,
    type MenuStatus,
} from "@/lib/menu";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { AdminCreateMenuItem } from "@/components/admin/AdminCreateMenuItem";

const inputClass =
    "rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

const statusStyles: Record<MenuStatus, string> = {
    pending: "bg-amber-100 text-amber-800",
    approved: "bg-green-100 text-green-800",
    rejected: "bg-red-100 text-red-800",
    inactive: "bg-zinc-200 text-zinc-700",
};

type Action = "approve" | "reject" | "inactivate" | "reactivate" | "delete" | "feature" | "unfeature";

const FEATURED_LIMIT = 8;

export function AdminMenuItems({ fixedStatus }: { fixedStatus?: MenuStatus }) {
    const [items, setItems] = useState<MenuItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState<string>(fixedStatus ?? "");
    const [category, setCategory] = useState("");
    const [location, setLocation] = useState("");
    const [busyId, setBusyId] = useState<string | null>(null);
    const [pendingAction, setPendingAction] = useState<{ item: MenuItem; action: Action } | null>(null);
    const [rejectReason, setRejectReason] = useState("");
    const [featuredCount, setFeaturedCount] = useState(0);

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        const qs = new URLSearchParams({ limit: "50", page: "1" });
        if (fixedStatus) qs.set("status", fixedStatus);
        else if (status) qs.set("status", status);
        if (category) qs.set("category", category);
        if (location.trim()) qs.set("location", location.trim());
        if (search.trim()) qs.set("search", search.trim());
        try {
            const res = await apiRequest<MenuListResponse>(`/admin/menu-items?${qs.toString()}`);
            setItems(res.items);
            if (typeof res.featuredCount === "number") setFeaturedCount(res.featuredCount);
        } catch (err) {
            setError(err instanceof ApiError ? err.message : "Could not load menu items.");
        } finally {
            setLoading(false);
        }
    }, [fixedStatus, status, category, location, search]);

    useEffect(() => {
        const t = setTimeout(() => void load(), 350);
        return () => clearTimeout(t);
    }, [load]);

    async function runAction() {
        if (!pendingAction) return;
        const { item, action } = pendingAction;
        setBusyId(item.id);
        setError(null);
        setNotice(null);
        try {
            if (action === "approve") await apiRequest(`/admin/menu-items/${item.id}/approve`, { method: "POST", body: {} });
            else if (action === "reject") await apiRequest(`/admin/menu-items/${item.id}/reject`, { method: "POST", body: { reason: rejectReason } });
            else if (action === "delete") await apiRequest(`/admin/menu-items/${item.id}`, { method: "DELETE" });
            else if (action === "feature") await apiRequest(`/admin/menu-items/${item.id}/feature`, { method: "POST", body: {} });
            else if (action === "unfeature") await apiRequest(`/admin/menu-items/${item.id}/unfeature`, { method: "POST", body: {} });
            else await apiRequest(`/admin/menu-items/${item.id}/status`, { method: "PATCH", body: { status: action === "inactivate" ? "inactive" : "approved" } });
            setNotice(`"${item.itemName}" — action completed.`);
            const successText =
                action === "delete" ? `"${item.itemName}" deleted.` :
                action === "feature" ? `"${item.itemName}" added to Featured Menu.` :
                action === "unfeature" ? `"${item.itemName}" removed from Featured Menu.` :
                action === "approve" ? `"${item.itemName}" approved.` :
                action === "reject" ? `"${item.itemName}" rejected.` :
                action === "inactivate" ? `"${item.itemName}" inactivated.` :
                `"${item.itemName}" reactivated.`;
            toast.success(successText, { id: `admin-menu-${action}` });
            setPendingAction(null);
            setRejectReason("");
            await load();
        } catch (err) {
            setPendingAction(null);
            const message = err instanceof ApiError ? err.message : "Action failed. Please try again.";
            setError(message);
            toast.error(message, { id: "admin-menu-error" });
            if (err instanceof ApiError && err.code === "FEATURED_MENU_LIMIT_REACHED") {
                toast.info(`Featured Items: ${err.currentCount ?? featuredCount}/${err.limit ?? FEATURED_LIMIT}`, { id: "featured-limit-count" });
                void load();
            }
        } finally {
            setBusyId(null);
        }
    }

    const dialogText: Record<Action, { title: string; description: string; label: string }> = {
        approve: { title: "Approve menu item?", description: "This item will become publicly visible if available (subject to the vendor's plan limit).", label: "Approve" },
        reject: { title: "Reject menu item?", description: "The vendor will see your reason on their menu list. This item stays hidden from the public.", label: "Reject" },
        inactivate: { title: "Inactivate menu item?", description: "It will immediately disappear from public listings until reactivated by an admin.", label: "Inactivate" },
        reactivate: { title: "Reactivate menu item?", description: "It returns to approved status (subject to the vendor's plan limit).", label: "Reactivate" },
        delete: { title: "Delete menu item?", description: "This permanently deletes the item. This cannot be undone.", label: "Delete" },
        feature: { title: "Feature this menu item?", description: `It will appear in the homepage Featured Menu (maximum ${FEATURED_LIMIT} featured items).`, label: "Feature Item" },
        unfeature: { title: "Remove from Featured Menu?", description: "It will no longer appear in the homepage Featured Menu, freeing a featured slot.", label: "Remove from Featured" },
    };

    return (
        <main>
            <h1 className="text-2xl font-bold">
                {fixedStatus === "pending" ? "Pending Menu Approvals" : "Manage Menu Items"}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground" role="status">
                Featured Items: {featuredCount}/{FEATURED_LIMIT}
                {featuredCount >= FEATURED_LIMIT && " — limit reached; remove a featured item to feature another."}
            </p>

            {!fixedStatus && <AdminCreateMenuItem onCreated={() => void load()} />}

            <form onSubmit={(e) => e.preventDefault()} className="mt-5 grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4">
                <label className="flex flex-col gap-1 text-sm">
                    Search name
                    <input value={search} onChange={(e) => setSearch(e.target.value)} className={inputClass} placeholder="Item name" />
                </label>
                {!fixedStatus && (
                    <label className="flex flex-col gap-1 text-sm">
                        Status
                        <select value={status} onChange={(e) => setStatus(e.target.value)} className={inputClass}>
                            <option value="">All statuses</option>
                            <option value="pending">Pending</option>
                            <option value="approved">Approved</option>
                            <option value="rejected">Rejected</option>
                            <option value="inactive">Inactive</option>
                        </select>
                    </label>
                )}
                <label className="flex flex-col gap-1 text-sm">
                    Category
                    <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputClass}>
                        <option value="">All categories</option>
                        {MENU_CATEGORIES.map((c) => (
                            <option key={c} value={c}>{c}</option>
                        ))}
                    </select>
                </label>
                <label className="flex flex-col gap-1 text-sm">
                    Location
                    <input value={location} onChange={(e) => setLocation(e.target.value)} className={inputClass} placeholder="Area or city" />
                </label>
            </form>

            {notice && <p className="mt-4 rounded-md bg-green-100 px-4 py-3 text-sm text-green-800">{notice}</p>}
            {error && (
                <p role="alert" className="mt-4 rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>
            )}

            {loading ? (
                <p className="mt-8 text-sm text-muted-foreground">Loading menu items…</p>
            ) : items.length === 0 ? (
                <p className="mt-8 rounded-xl border border-dashed border-border p-10 text-center text-muted-foreground">
                    No menu items match these filters.
                </p>
            ) : (
                <ul className="mt-6 flex flex-col gap-4">
                    {items.map((item) => (
                        <li key={item.id} className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 lg:flex-row lg:items-center">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={item.images[0]} alt="" className="h-20 w-28 shrink-0 rounded-lg object-cover" />
                            <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-semibold">{item.itemName}</span>
                                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${statusStyles[item.status]}`}>{item.status}</span>
                                    <span className="text-xs text-muted-foreground">{item.isAvailable ? "Available" : "Unavailable"}</span>
                                    {item.vendor?.isPremium && (
                                        <span className="rounded-full bg-amber-500 px-2 py-0.5 text-xs font-semibold text-white">Premium</span>
                                    )}
                                    {item.isFeatured && (
                                        <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">Featured</span>
                                    )}
                                </div>
                                <p className="text-sm text-muted-foreground">
                                    {item.category} · {formatPrice(item.price)} · {item.location} · Vendor: {vendorDisplayName(item)}
                                </p>
                                <p className="line-clamp-2 text-sm text-muted-foreground">{item.description}</p>
                                {item.status === "rejected" && item.rejectionReason && (
                                    <p className="text-sm text-red-700">Rejection reason: {item.rejectionReason}</p>
                                )}
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {item.status === "pending" && (
                                    <>
                                        <Button className="h-9 bg-green-600 hover:bg-green-700" disabled={busyId === item.id} onClick={() => setPendingAction({ item, action: "approve" })}>Approve</Button>
                                        <Button variant="destructive" className="h-9" disabled={busyId === item.id} onClick={() => setPendingAction({ item, action: "reject" })}>Reject</Button>
                                    </>
                                )}
                                {item.status === "approved" && (
                                    <>
                                        <Button variant="outline" className="h-9" disabled={busyId === item.id} onClick={() => setPendingAction({ item, action: "inactivate" })}>Inactivate</Button>
                                        {item.isFeatured ? (
                                            <Button variant="outline" className="h-9" disabled={busyId === item.id} onClick={() => setPendingAction({ item, action: "unfeature" })}>Remove from Featured</Button>
                                        ) : (
                                            <Button
                                                variant="outline"
                                                className="h-9"
                                                disabled={busyId === item.id || featuredCount >= FEATURED_LIMIT}
                                                title={featuredCount >= FEATURED_LIMIT ? `Featured limit reached (${featuredCount}/${FEATURED_LIMIT})` : undefined}
                                                onClick={() => setPendingAction({ item, action: "feature" })}
                                            >
                                                Feature
                                            </Button>
                                        )}
                                    </>
                                )}
                                {item.status === "inactive" && (
                                    <Button variant="outline" className="h-9" disabled={busyId === item.id} onClick={() => setPendingAction({ item, action: "reactivate" })}>Reactivate</Button>
                                )}
                                <Button variant="destructive" className="h-9" disabled={busyId === item.id} onClick={() => setPendingAction({ item, action: "delete" })}>Delete</Button>
                            </div>
                        </li>
                    ))}
                </ul>
            )}

            <ConfirmDialog
                open={!!pendingAction}
                title={pendingAction ? dialogText[pendingAction.action].title : ""}
                description={pendingAction ? `${dialogText[pendingAction.action].description} Item: "${pendingAction.item.itemName}".` : ""}
                confirmLabel={pendingAction ? dialogText[pendingAction.action].label : "Confirm"}
                busy={busyId === pendingAction?.item.id}
                onConfirm={() => void runAction()}
                onCancel={() => { setPendingAction(null); setRejectReason(""); }}
            >
                {pendingAction?.action === "reject" && (
                    <label className="mt-4 flex flex-col gap-1 text-sm">
                        Rejection reason (optional)
                        <input value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} maxLength={500} className={inputClass} placeholder="e.g. Image does not show the actual item" />
                    </label>
                )}
            </ConfirmDialog>
        </main>
    );
}
