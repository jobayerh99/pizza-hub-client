"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { apiRequest, ApiError } from "@/lib/api";
import type { MenuItem } from "@/lib/menu";
import { MenuItemForm } from "@/components/menu/MenuItemForm";
import { Button } from "@/components/ui/button";

export default function EditMenuItemPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    const [item, setItem] = useState<MenuItem | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [notFound, setNotFound] = useState(false);

    useEffect(() => {
        let cancelled = false;
        apiRequest<{ item: MenuItem }>(`/vendor/menu-items/${id}`)
            .then((res) => {
                if (!cancelled) setItem(res.item);
            })
            .catch((err: unknown) => {
                if (cancelled) return;
                if (err instanceof ApiError && err.status === 404) setNotFound(true);
                else setError(err instanceof ApiError ? err.message : "Could not load this menu item.");
            });
        return () => {
            cancelled = true;
        };
    }, [id]);

    if (notFound) {
        return (
            <main className="text-center">
                <h1 className="text-xl font-semibold">Menu item not found</h1>
                <p className="mt-2 text-sm text-muted-foreground">It may belong to another vendor or no longer exist.</p>
                <Link href="/vendor-dashboard/menu-items" className="mt-4 inline-block">
                    <Button variant="outline">Back to My Menu Items</Button>
                </Link>
            </main>
        );
    }

    if (error) {
        return (
            <main>
                <p role="alert" className="rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>
            </main>
        );
    }

    if (!item) {
        return <main className="text-sm text-muted-foreground">Loading menu item…</main>;
    }

    return (
        <main>
            <h1 className="mb-6 text-2xl font-bold">Edit Menu Item</h1>
            {item.status === "approved" && (
                <p className="mb-4 max-w-2xl rounded-md bg-amber-100 px-4 py-3 text-sm text-amber-900">
                    Changing details (name, category, description, price, location or images) will return this
                    approved item to <strong>pending</strong> for admin review.
                </p>
            )}
            <MenuItemForm item={item} />
        </main>
    );
}
