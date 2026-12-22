"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { apiRequest, ApiError } from "@/lib/api";
import {
    ALLOWED_IMAGE_TYPES,
    MAX_MENU_IMAGE_BYTES,
    MAX_MENU_IMAGES,
    MENU_CATEGORIES,
    type MenuItem,
} from "@/lib/menu";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { createCheckoutSession } from "@/lib/subscriptions";
import { getVendorStats } from "@/lib/orders";
import { clearMenuDraft, loadMenuDraft, saveMenuDraft } from "@/lib/menuDraft";
import { Button } from "@/components/ui/button";

const inputClass =
    "w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

interface MenuItemFormProps {
    item?: MenuItem;
}

export function MenuItemForm({ item }: MenuItemFormProps) {
    const router = useRouter();
    const isEdit = !!item;
    const [itemName, setItemName] = useState(item?.itemName ?? "");
    const [category, setCategory] = useState(item?.category ?? MENU_CATEGORIES[0]);
    const [description, setDescription] = useState(item?.description ?? "");
    const [price, setPrice] = useState(item ? String(item.price) : "");
    const [location, setLocation] = useState(item?.location ?? "");
    const [files, setFiles] = useState<File[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const previewsRef = useRef<string[]>([]);

    // Draft preservation across Premium Checkout (create mode only).
    const { data: session } = authClient.useSession();
    const draftUserId = session?.user?.id;
    const [restoredImages, setRestoredImages] = useState<string[]>([]);
    const [draftRestored, setDraftRestored] = useState(false);
    const [limitInfo, setLimitInfo] = useState<{ currentCount: number; limit: number } | null>(null);
    const [startingCheckout, setStartingCheckout] = useState(false);
    const [appliedDraftFor, setAppliedDraftFor] = useState<string | null>(null);

    // Restore once per vendor via React's adjust-state-during-render
    // pattern (sessionStorage is client-only; draftUserId is undefined
    // during SSR/session-pending renders, so this only fires client-side).
    if (!isEdit && draftUserId && appliedDraftFor !== draftUserId) {
        setAppliedDraftFor(draftUserId);
        const draft = loadMenuDraft(draftUserId);
        if (draft) {
            if (draft.itemName) setItemName(draft.itemName);
            if (draft.category && MENU_CATEGORIES.includes(draft.category as (typeof MENU_CATEGORIES)[number])) {
                setCategory(draft.category);
            }
            if (draft.description) setDescription(draft.description);
            if (draft.price) setPrice(draft.price);
            if (draft.location) setLocation(draft.location);
            if (draft.imageUrls.length) setRestoredImages(draft.imageUrls);
            if (draft.itemName || draft.description || draft.price || draft.location || draft.imageUrls.length) {
                setDraftRestored(true);
            }
        }
    }

    async function uploadPendingFiles(): Promise<string[]> {
        if (files.length === 0) return restoredImages;
        const form = new FormData();
        for (const file of files) form.append("images", file);
        const data = await apiRequest<{ urls: string[] }>("/vendor/menu-items/images", {
            method: "POST",
            body: form,
        });
        setRestoredImages(data.urls);
        setFiles([]);
        return data.urls;
    }

    // At the Free limit, Submit hands off to Premium Checkout (existing
    // Stripe flow, returnTo = this Add Menu page). The complete draft —
    // including already-uploaded ImgBB URLs — is saved first; files are
    // uploaded now because File objects cannot survive the redirect.
    // Returns true when the browser is navigating to Stripe.
    async function startPremiumCheckout(): Promise<boolean> {
        if (!draftUserId) {
            toast.error("Please sign in again to upgrade.", { id: "menu-upgrade-auth" });
            return false;
        }
        setStartingCheckout(true);
        setError(null);
        try {
            const imageUrls = await uploadPendingFiles();
            saveMenuDraft(draftUserId, {
                itemName,
                category,
                description,
                price,
                location,
                imageUrls,
            });
            toast.info(
                "Free plan allows a maximum of 3 published menu items. Premium is required to submit another item — taking you to checkout.",
                { id: "menu-limit-checkout" }
            );
            const { checkoutUrl } = await createCheckoutSession("/vendor-dashboard/menu-items/new");
            window.location.href = checkoutUrl;
            return true;
        } catch (err) {
            setStartingCheckout(false);
            const message = err instanceof ApiError ? err.message : "Could not start Premium checkout. Please try again.";
            setError(message);
            toast.error(message, { id: "menu-upgrade-error" });
            return false;
        }
    }

    function handleDiscardDraft() {
        if (draftUserId) clearMenuDraft(draftUserId);
        setItemName("");
        setCategory(MENU_CATEGORIES[0]);
        setDescription("");
        setPrice("");
        setLocation("");
        setFiles([]);
        setRestoredImages([]);
        setDraftRestored(false);
        setLimitInfo(null);
        setError(null);
        toast.info("Draft discarded.", { id: "menu-draft-discard" });
    }

    const previews = useMemo(
        () => files.map((f) => URL.createObjectURL(f)),
        [files]
    );
    useEffect(() => {
        previewsRef.current = previews;
    }, [previews]);
    useEffect(() => () => previewsRef.current.forEach((u) => URL.revokeObjectURL(u)), []);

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
        if (submitting || startingCheckout) return; // one action at a time
        setError(null);

        const priceValue = Number(price);
        if (!itemName.trim()) return setError("Item name is required.");
        if (!description.trim()) return setError("Description is required.");
        if (!Number.isFinite(priceValue) || priceValue <= 0) return setError("Price must be a positive number.");
        if (!location.trim()) return setError("Location is required.");
        if (!isEdit && files.length === 0 && restoredImages.length === 0) {
            return setError("At least one menu image is required.");
        }

        setSubmitting(true);
        let redirecting = false;
        try {
            // Fresh eligibility check at click time (create mode only):
            // Free + already 3 published items -> do NOT call the creation
            // API; preserve the draft and start Premium Checkout instead.
            // A stats failure falls through to the API, where the backend
            // enforces the same rule (and the 409 catch below re-routes).
            if (!isEdit) {
                const stats = await getVendorStats().catch(() => null);
                if (stats && !stats.isPremium && stats.activeMenuItems >= 3) {
                    setLimitInfo({ currentCount: stats.activeMenuItems, limit: 3 });
                    redirecting = await startPremiumCheckout();
                    return;
                }
            }

            const form = new FormData();
            form.set("itemName", itemName.trim());
            form.set("category", category);
            form.set("description", description.trim());
            form.set("price", String(priceValue));
            form.set("location", location.trim());
            if (files.length > 0) {
                for (const file of files) form.append("images", file);
            } else if (!isEdit && restoredImages.length > 0) {
                // Restored after Premium Checkout: submit the already-uploaded
                // ImgBB URLs instead of re-uploading the same images.
                form.set("imageUrls", JSON.stringify(restoredImages));
            }

            if (isEdit) {
                await apiRequest(`/vendor/menu-items/${item.id}`, { method: "PUT", body: form });
            } else {
                await apiRequest("/vendor/menu-items", { method: "POST", body: form });
            }
            if (!isEdit && draftUserId) clearMenuDraft(draftUserId);
            toast.success(isEdit ? "Menu item updated." : "Menu item created — awaiting admin approval.", { id: "menu-save" });
            router.push("/vendor-dashboard/menu-items");
            router.refresh();
        } catch (err) {
            const message = err instanceof ApiError
                ? err.message
                : "Could not save this menu item. Please try again.";
            if (err instanceof ApiError && err.code === "FREE_MENU_LIMIT_REACHED") {
                // Race: limit reached between the stats check and creation.
                // Same hand-off: draft preserved, straight to Checkout.
                setLimitInfo({
                    currentCount: err.currentCount ?? 3,
                    limit: err.limit ?? 3,
                });
                setError(null);
                redirecting = await startPremiumCheckout();
            } else {
                setError(message);
                toast.error(message, { id: "menu-save-error" });
            }
        } finally {
            if (!redirecting) {
                setSubmitting(false);
                setStartingCheckout(false);
            }
        }
    }

    return (
        <form onSubmit={handleSubmit} className="flex max-w-2xl flex-col gap-4">
            {error && (
                <p role="alert" className="rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive">
                    {error}
                </p>
            )}

            {draftRestored && !isEdit && (
                <div className="rounded-md bg-green-100 px-4 py-3 text-sm text-green-800" role="status">
                    <p>Your previous entries were restored after Premium checkout. Review them, then submit when ready.</p>
                    <Button type="button" variant="outline" className="mt-2 h-8 px-3 text-xs" onClick={handleDiscardDraft}>
                        Discard saved draft
                    </Button>
                </div>
            )}

            {limitInfo && !isEdit && (
                <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-950/40" role="alert">
                    <p className="font-semibold">Free Menu Limit Reached</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                        You have already used all {limitInfo.limit} menu slots available on your Free plan (
                        {limitInfo.currentCount} of {limitInfo.limit} Free Menu Slots Used). Upgrade to Premium to add
                        unlimited menu items and unlock additional benefits. Your entered information and images will be
                        preserved and restored when you return.
                    </p>
                    <Button
                        type="button"
                        className="mt-3 h-10"
                        disabled={startingCheckout || submitting}
                        onClick={() => void startPremiumCheckout()}
                    >
                        {startingCheckout ? "Starting checkout…" : "Upgrade to Premium — $20"}
                    </Button>
                </div>
            )}

            <label className="flex flex-col gap-1 text-sm">
                Item Name
                <input value={itemName} onChange={(e) => setItemName(e.target.value)} required maxLength={120} className={inputClass} />
            </label>

            <label className="flex flex-col gap-1 text-sm">
                Category
                <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputClass}>
                    {MENU_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                            {c}
                        </option>
                    ))}
                </select>
            </label>

            <label className="flex flex-col gap-1 text-sm">
                Description
                <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    required
                    rows={4}
                    maxLength={2000}
                    className={inputClass}
                />
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-1 text-sm">
                    Price
                    <input
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        required
                        className={inputClass}
                    />
                </label>
                <label className="flex flex-col gap-1 text-sm">
                    Location (area/city)
                    <input value={location} onChange={(e) => setLocation(e.target.value)} required maxLength={120} className={inputClass} />
                </label>
            </div>

            <div className="flex flex-col gap-2 text-sm">
                <span>
                    Item Images {isEdit ? "(optional — choose files to replace current images)" : "(required, up to 5)"}
                </span>
                <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={(e) => handleFiles(e.target.files)}
                    className={inputClass}
                />
                <span className="text-xs text-muted-foreground">JPEG, PNG or WebP, up to 5 MB each.</span>

                {isEdit && item.images.length > 0 && files.length === 0 && (
                    <div>
                        <p className="mb-2 text-xs text-muted-foreground">Current images:</p>
                        <div className="flex flex-wrap gap-2">
                            {item.images.map((src) => (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img key={src} src={src} alt="" className="h-20 w-28 rounded-lg object-cover" />
                            ))}
                        </div>
                    </div>
                )}

                {!isEdit && restoredImages.length > 0 && files.length === 0 && (
                    <div>
                        <p className="mb-2 text-xs text-muted-foreground">Restored images (already uploaded):</p>
                        <div className="flex flex-wrap gap-3">
                            {restoredImages.map((src, index) => (
                                <figure key={src + index} className="flex flex-col items-center gap-1">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img src={src} alt="" className="h-20 w-28 rounded-lg object-cover" />
                                    <Button
                                        type="button"
                                        variant="outline"
                                        className="h-7 px-2 text-xs"
                                        onClick={() => setRestoredImages(restoredImages.filter((_, i) => i !== index))}
                                    >
                                        Remove
                                    </Button>
                                </figure>
                            ))}
                        </div>
                    </div>
                )}

                {files.length > 0 && (
                    <div>
                        <p className="mb-2 text-xs text-muted-foreground">Selected images:</p>
                        <div className="flex flex-wrap gap-3">
                            {files.map((file, index) => (
                                <figure key={file.name + index} className="flex flex-col items-center gap-1">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img src={previews[index]} alt={file.name} className="h-20 w-28 rounded-lg object-cover" />
                                    <figcaption className="max-w-28 truncate text-xs">{file.name}</figcaption>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        className="h-7 px-2 text-xs"
                                        onClick={() => setFiles(files.filter((_, i) => i !== index))}
                                    >
                                        Remove
                                    </Button>
                                </figure>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            <div className="flex gap-2">
                <Button
                    type="submit"
                    disabled={submitting || startingCheckout}
                    className="h-10"
                >
                    {startingCheckout ? "Starting checkout…" : submitting ? "Saving…" : isEdit ? "Save Changes" : "Submit for Approval"}
                </Button>
                <Button type="button" variant="outline" className="h-10" onClick={() => router.push("/vendor-dashboard/menu-items")}>
                    Cancel
                </Button>
            </div>
            {!isEdit && (
                <p className="text-xs text-muted-foreground">
                    New items start as <strong>pending</strong> and appear publicly only after admin approval.
                </p>
            )}
        </form>
    );
}
