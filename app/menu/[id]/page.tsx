"use client";

import { use, useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { apiRequest, ApiError, getCurrentUser } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { formatPrice, vendorDisplayName, type MenuItem } from "@/lib/menu";
import { Button } from "@/components/ui/button";

// Private menu details page (Phase 3). Ordering is added in Phase 4 —
// intentionally no order button here yet.
export default function MenuDetailsPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    const router = useRouter();
    const { data: session, isPending } = authClient.useSession();
    const [item, setItem] = useState<MenuItem | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [notFound, setNotFound] = useState(false);
    const [selectedImage, setSelectedImage] = useState(0);

    useEffect(() => {
        if (isPending) return;
        if (!session) {
            router.replace(`/sign-in?callbackUrl=${encodeURIComponent(`/menu/${id}`)}`);
            return;
        }
        let cancelled = false;
        // Verify the session against Express (JWT + DB user) before
        // fetching, so stale cookies fail closed.
        getCurrentUser()
            .then(() => apiRequest<{ item: MenuItem }>(`/menu/${id}`))
            .then((res) => {
                if (!cancelled) setItem(res.item);
            })
            .catch((err: unknown) => {
                if (cancelled) return;
                if (err instanceof ApiError && err.status === 404) setNotFound(true);
                else if (err instanceof ApiError && err.status === 401) {
                    router.replace(`/sign-in?callbackUrl=${encodeURIComponent(`/menu/${id}`)}`);
                } else {
                    setError(err instanceof ApiError ? err.message : "Could not load this menu item.");
                }
            });
        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id, isPending, !!session]);

    if (isPending || (!item && !error && !notFound)) {
        return (
            <main className="mx-auto w-full max-w-5xl p-6" aria-label="Loading menu item">
                <div className="animate-pulse">
                    <div className="aspect-[16/9] rounded-2xl bg-muted" />
                    <div className="mt-6 h-8 w-1/3 rounded bg-muted" />
                    <div className="mt-3 h-4 w-2/3 rounded bg-muted" />
                </div>
            </main>
        );
    }

    if (notFound) {
        return (
            <main className="mx-auto w-full max-w-3xl p-6 text-center">
                <h1 className="text-2xl font-semibold">Menu item not found</h1>
                <p className="mt-2 text-sm text-muted-foreground">
                    This item does not exist or is not currently available.
                </p>
                <Button variant="outline" className="mt-6" onClick={() => router.push("/browse-menu")}>
                    Back to Browse Menu
                </Button>
            </main>
        );
    }

    if (error || !item) {
        return (
            <main className="mx-auto w-full max-w-3xl p-6">
                <p role="alert" className="rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive">
                    {error ?? "Could not load this menu item."}
                </p>
            </main>
        );
    }

    const mainImage = item.images[selectedImage] ?? item.images[0];

    return (
        <main className="mx-auto w-full max-w-5xl p-6">
            <div className="relative aspect-[16/9] overflow-hidden rounded-2xl bg-muted">
                {mainImage ? (
                    <Image src={mainImage} alt={item.itemName} fill sizes="(max-width: 1024px) 100vw, 1024px" className="object-cover" />
                ) : (
                    <div className="flex h-full items-center justify-center text-muted-foreground">No image</div>
                )}
                {item.vendor?.isPremium && (
                    <span className="absolute left-4 top-4 rounded-full bg-amber-500 px-3 py-1 text-xs font-semibold text-white shadow">
                        Premium Vendor
                    </span>
                )}
            </div>

            {item.images.length > 1 && (
                <div className="mt-3 flex gap-3">
                    {item.images.map((src, index) => (
                        <button
                            key={src + index}
                            type="button"
                            onClick={() => setSelectedImage(index)}
                            className={`relative h-20 w-28 overflow-hidden rounded-lg border-2 ${index === selectedImage ? "border-primary" : "border-transparent"}`}
                            aria-label={`View image ${index + 1}`}
                        >
                            <Image src={src} alt="" fill sizes="112px" className="object-cover" />
                        </button>
                    ))}
                </div>
            )}

            <div className="mt-6 flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold">{item.itemName}</h1>
                    <p className="mt-1 text-sm uppercase tracking-wide text-muted-foreground">{item.category}</p>
                </div>
                <p className="text-2xl font-bold text-primary">{formatPrice(item.price)}</p>
            </div>

            <p className="mt-4 leading-relaxed">{item.description}</p>

            <dl className="mt-6 grid gap-3 rounded-xl border border-border bg-card p-4 text-sm sm:grid-cols-2">
                <div>
                    <dt className="text-muted-foreground">Location</dt>
                    <dd className="font-medium">{item.location}</dd>
                </div>
                <div>
                    <dt className="text-muted-foreground">Vendor</dt>
                    <dd className="font-medium">
                        {vendorDisplayName(item)}
                        {item.vendor?.isPremium ? " · Premium" : ""}
                    </dd>
                </div>
                <div>
                    <dt className="text-muted-foreground">Availability</dt>
                    <dd className="font-medium">{item.isAvailable ? "Available" : "Currently unavailable"}</dd>
                </div>
                <div>
                    <dt className="text-muted-foreground">Status</dt>
                    <dd className="font-medium capitalize">{item.status}</dd>
                </div>
            </dl>

            {/* Phase 4 integration point: customer ordering will be added
                here once the orders API exists. No placeholder button. */}
            <p className="mt-6 text-sm text-muted-foreground">
                Online ordering for this item opens in the next development phase.
            </p>
        </main>
    );
}
