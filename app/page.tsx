"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiRequest, ApiError } from "@/lib/api";
import { MENU_CATEGORIES, type MenuListResponse } from "@/lib/menu";
import { MenuCard } from "@/components/menu/MenuCard";
import { Button } from "@/components/ui/button";

// Homepage (Phase 3 scope): database-driven featured items (Premium
// vendors prioritized server-side) + official category shortcuts.
// The "Why Choose PizzaHub?" / extra-section blocks belong to the later
// homepage/UI phase and are intentionally not invented here.
export default function Page() {
    const [items, setItems] = useState<MenuListResponse["items"] | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;
        apiRequest<MenuListResponse>("/menu/featured?limit=6", { authenticated: false })
            .then((res) => {
                if (!cancelled) setItems(res.items);
            })
            .catch((err: unknown) => {
                if (!cancelled) setError(err instanceof ApiError ? err.message : "Could not load featured items.");
            });
        return () => {
            cancelled = true;
        };
    }, []);

    return (
        <main className="mx-auto w-full max-w-7xl p-6">
            <section className="rounded-2xl bg-gradient-to-r from-red-700 via-orange-600 to-amber-500 p-8 text-white sm:p-12">
                <h1 className="max-w-2xl text-3xl font-bold sm:text-4xl">
                    Hot &amp; Fresh Pizza Delivered to Your Door
                </h1>
                <p className="mt-3 max-w-xl text-white/90">
                    Browse approved pizzas, sides, beverages and desserts from local PizzaHub vendors.
                </p>
                <Link href="/browse-menu" className="mt-6 inline-block">
                    <Button className="h-10 bg-white text-orange-700 hover:bg-white/90">
                        Explore Pizza Menu
                    </Button>
                </Link>
            </section>

            <section className="mt-10" aria-labelledby="categories-heading">
                <h2 id="categories-heading" className="text-2xl font-semibold">
                    Pizza Categories
                </h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {MENU_CATEGORIES.map((category) => (
                        <Link
                            key={category}
                            href={`/browse-menu?category=${encodeURIComponent(category)}`}
                            className="rounded-xl border border-border bg-card p-4 font-medium transition hover:border-primary hover:shadow-sm"
                        >
                            {category}
                        </Link>
                    ))}
                </div>
            </section>

            <section className="mt-10" aria-labelledby="featured-heading">
                <div className="flex items-end justify-between gap-4">
                    <h2 id="featured-heading" className="text-2xl font-semibold">
                        Featured Menu Items
                    </h2>
                    <Link href="/browse-menu" className="text-sm font-medium text-primary underline">
                        View all
                    </Link>
                </div>
                {error && (
                    <p role="alert" className="mt-4 rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive">
                        {error}
                    </p>
                )}
                {items === null && !error ? (
                    <p className="mt-4 text-sm text-muted-foreground">Loading featured items…</p>
                ) : items && items.length === 0 ? (
                    <p className="mt-4 rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">
                        No featured items are available yet.
                    </p>
                ) : (
                    <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {(items ?? []).map((item) => (
                            <MenuCard key={item.id} item={item} />
                        ))}
                    </div>
                )}
            </section>
        </main>
    );
}
