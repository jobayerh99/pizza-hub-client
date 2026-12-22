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
        setError(null);

        const priceValue = Number(price);
        if (!itemName.trim()) return setError("Item name is required.");
        if (!description.trim()) return setError("Description is required.");
        if (!Number.isFinite(priceValue) || priceValue <= 0) return setError("Price must be a positive number.");
        if (!location.trim()) return setError("Location is required.");
        if (!isEdit && files.length === 0) return setError("At least one menu image is required.");

        const form = new FormData();
        form.set("itemName", itemName.trim());
        form.set("category", category);
        form.set("description", description.trim());
        form.set("price", String(priceValue));
        form.set("location", location.trim());
        for (const file of files) form.append("images", file);

        setSubmitting(true);
        try {
            if (isEdit) {
                await apiRequest(`/vendor/menu-items/${item.id}`, { method: "PUT", body: form });
            } else {
                await apiRequest("/vendor/menu-items", { method: "POST", body: form });
            }
            toast.success(isEdit ? "Menu item updated." : "Menu item created — awaiting admin approval.", { id: "menu-save" });
            router.push("/vendor-dashboard/menu-items");
            router.refresh();
        } catch (err) {
            const message = err instanceof ApiError
                ? err.message
                : "Could not save this menu item. Please try again.";
            setError(message);
            toast.error(message, { id: "menu-save-error" });
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <form onSubmit={handleSubmit} className="flex max-w-2xl flex-col gap-4">
            {error && (
                <p role="alert" className="rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive">
                    {error}
                </p>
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
                <Button type="submit" disabled={submitting} className="h-10">
                    {submitting ? "Saving…" : isEdit ? "Save Changes" : "Submit for Approval"}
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
