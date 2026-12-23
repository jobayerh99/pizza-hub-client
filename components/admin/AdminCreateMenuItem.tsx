"use client";

import { useEffect, useState, type FormEvent } from "react";
import { apiRequest, ApiError } from "@/lib/api";
import { getAdminUsers, type AdminUser } from "@/lib/admin";
import {
    ALLOWED_IMAGE_TYPES,
    MAX_MENU_IMAGE_BYTES,
    MAX_MENU_IMAGES,
    MENU_CATEGORIES,
} from "@/lib/menu";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

const inputClass =
    "w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

/**
 * Admin creation of a menu item on behalf of a vendor. Admin actions are
 * NOT subject to the vendor Free-plan 3-item limit (that restriction only
 * applies when vendors add items under their own accounts), and this form
 * never triggers a Premium redirect. Items are created approved.
 */
export function AdminCreateMenuItem({ onCreated }: { onCreated?: () => void }) {
    const [vendors, setVendors] = useState<AdminUser[]>([]);
    const [vendorId, setVendorId] = useState("");
    const [itemName, setItemName] = useState("");
    const [category, setCategory] = useState<string>(MENU_CATEGORIES[0]);
    const [description, setDescription] = useState("");
    const [price, setPrice] = useState("");
    const [location, setLocation] = useState("");
    const [files, setFiles] = useState<File[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        let cancelled = false;
        getAdminUsers({ role: "vendor", limit: 50, page: 1 })
            .then((res) => {
                if (cancelled) return;
                setVendors(res.users);
                if (res.users.length === 1) setVendorId(res.users[0].id);
            })
            .catch(() => {
                if (!cancelled) setVendors([]);
            });
        return () => {
            cancelled = true;
        };
    }, []);

    function handleFiles(selected: FileList | null) {
        if (!selected) return;
        const next = [...files, ...Array.from(selected)];
        if (next.length > MAX_MENU_IMAGES) {
            setError(`You can add at most ${MAX_MENU_IMAGES} images.`);
            return;
        }
        for (const file of next) {
            if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
                setError("Only JPEG, PNG and WebP images are allowed.");
                return;
            }
            if (file.size > MAX_MENU_IMAGE_BYTES) {
                setError("Each image must be 5 MB or smaller.");
                return;
            }
        }
        setError(null);
        setFiles(next);
    }

    async function handleSubmit(event: FormEvent) {
        event.preventDefault();
        if (submitting) return;
        setError(null);
        const priceValue = Number(price);
        if (!vendorId) return setError("Select the vendor this item belongs to.");
        if (!itemName.trim()) return setError("Item name is required.");
        if (!description.trim()) return setError("Description is required.");
        if (!Number.isFinite(priceValue) || priceValue <= 0) return setError("Price must be a positive number.");
        if (!location.trim()) return setError("Location is required.");
        if (files.length === 0) return setError("At least one menu image is required.");

        const form = new FormData();
        form.set("vendorId", vendorId);
        form.set("itemName", itemName.trim());
        form.set("category", category);
        form.set("description", description.trim());
        form.set("price", String(priceValue));
        form.set("location", location.trim());
        for (const file of files) form.append("images", file);

        setSubmitting(true);
        try {
            await apiRequest("/admin/menu-items", { method: "POST", body: form });
            toast.success(`Menu item created for vendor — approved and live.`, { id: "admin-create-item" });
            setItemName("");
            setDescription("");
            setPrice("");
            setLocation("");
            setFiles([]);
            onCreated?.();
        } catch (err) {
            const message = err instanceof ApiError ? err.message : "Could not create this menu item. Please try again.";
            setError(message);
            toast.error(message, { id: "admin-create-item-error" });
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <section className="mt-5 rounded-xl border border-border bg-card p-4" aria-labelledby="admin-create-heading">
            <h2 id="admin-create-heading" className="font-semibold">Add Menu Item for a Vendor</h2>
            <p className="mt-1 text-xs text-muted-foreground">
                Admin-created items are approved immediately and are not subject to the vendor&apos;s Free plan limit.
            </p>
            <form onSubmit={handleSubmit} className="mt-4 grid gap-3 sm:grid-cols-2">
                <label className="flex flex-col gap-1 text-sm">
                    Vendor
                    <select value={vendorId} onChange={(e) => setVendorId(e.target.value)} className={inputClass} required>
                        <option value="">Select a vendor…</option>
                        {vendors.map((v) => (
                            <option key={v.id} value={v.id}>
                                {v.businessName ? `${v.businessName} — ` : ""}{v.name ?? v.email} ({v.subscriptionPlan})
                            </option>
                        ))}
                    </select>
                </label>
                <label className="flex flex-col gap-1 text-sm">
                    Item Name
                    <input value={itemName} onChange={(e) => setItemName(e.target.value)} required maxLength={120} className={inputClass} />
                </label>
                <label className="flex flex-col gap-1 text-sm">
                    Category
                    <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputClass}>
                        {MENU_CATEGORIES.map((c) => (
                            <option key={c} value={c}>{c}</option>
                        ))}
                    </select>
                </label>
                <label className="flex flex-col gap-1 text-sm">
                    Price
                    <input type="number" min="0.01" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} required className={inputClass} />
                </label>
                <label className="flex flex-col gap-1 text-sm sm:col-span-2">
                    Location (area/city)
                    <input value={location} onChange={(e) => setLocation(e.target.value)} required maxLength={120} className={inputClass} />
                </label>
                <label className="flex flex-col gap-1 text-sm sm:col-span-2">
                    Description
                    <textarea value={description} onChange={(e) => setDescription(e.target.value)} required rows={3} maxLength={2000} className={inputClass} />
                </label>
                <div className="flex flex-col gap-1 text-sm sm:col-span-2">
                    <span>Images (required, up to 5)</span>
                    <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        multiple
                        onChange={(e) => handleFiles(e.target.files)}
                        className="text-sm"
                    />
                    <span className="text-xs text-muted-foreground">JPEG, PNG or WebP, up to 5 MB each.</span>
                    {files.length > 0 && (
                        <span className="text-xs text-muted-foreground">
                            {files.length} image{files.length === 1 ? "" : "s"} selected: {files.map((f) => f.name).join(", ")}
                        </span>
                    )}
                </div>
                {error && (
                    <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive sm:col-span-2">{error}</p>
                )}
                <div className="sm:col-span-2">
                    <Button type="submit" disabled={submitting} className="h-10">
                        {submitting ? "Creating…" : "Create Menu Item"}
                    </Button>
                </div>
            </form>
        </section>
    );
}
