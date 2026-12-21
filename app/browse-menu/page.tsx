"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { apiRequest, ApiError } from "@/lib/api";
import { MENU_CATEGORIES, type MenuListResponse } from "@/lib/menu";
import { MenuCard } from "@/components/menu/MenuCard";
import { Button } from "@/components/ui/button";

const inputClass =
    "rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

type SortValue = "newest" | "price_asc" | "price_desc";

function BrowseMenuContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const [searchInput, setSearchInput] = useState(searchParams.get("search") ?? "");
    const [data, setData] = useState<MenuListResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const category = searchParams.get("category") ?? "";
    const location = searchParams.get("location") ?? "";
    const minPrice = searchParams.get("minPrice") ?? "";
    const maxPrice = searchParams.get("maxPrice") ?? "";
    const sort = (searchParams.get("sort") as SortValue | null) ?? "newest";
    const page = Number.parseInt(searchParams.get("page") ?? "1", 10) || 1;
    const search = searchParams.get("search") ?? "";

    // Fetch from Express on every applied filter/page change (server-side
    // search, filtering, sorting and pagination).
    useEffect(() => {
        let cancelled = false;
        const qs = new URLSearchParams();
        if (search) qs.set("search", search);
        if (category) qs.set("category", category);
        if (location) qs.set("location", location);
        if (minPrice) qs.set("minPrice", minPrice);
        if (maxPrice) qs.set("maxPrice", maxPrice);
        qs.set("sort", sort);
        qs.set("page", String(page));
        qs.set("limit", "12");
        // Deferred into a microtask so state updates are not synchronous
        // within the effect body.
        Promise.resolve()
            .then(() => {
                if (!cancelled) {
                    setLoading(true);
                    setError(null);
                }
                return apiRequest<MenuListResponse>(`/menu?${qs.toString()}`, { authenticated: false });
            })
            .then((res) => {
                if (!cancelled) setData(res);
            })
            .catch((err: unknown) => {
                if (!cancelled) setError(err instanceof ApiError ? err.message : "Could not load the menu.");
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [search, category, location, minPrice, maxPrice, sort, page]);

    // Debounce the free-text search into the URL (single source of truth).
    useEffect(() => {
        if (searchInput === search) return;
        const t = setTimeout(() => updateParams({ search: searchInput, page: "1" }), 400);
        return () => clearTimeout(t);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [searchInput]);

    function updateParams(updates: Record<string, string>) {
        const next = new URLSearchParams(searchParams.toString());
        for (const [key, value] of Object.entries(updates)) {
            if (value) next.set(key, value);
            else next.delete(key);
        }
        router.replace(`/browse-menu?${next.toString()}`, { scroll: false });
    }

    const pagination = data?.pagination;
    const locations = [...new Set((data?.items ?? []).map((i) => i.location))];

    return (
        <main className="mx-auto w-full max-w-7xl p-6">
            <h1 className="text-3xl font-bold">Browse Menu</h1>
            <p className="mt-1 text-sm text-muted-foreground">
                Approved, available pizzas, sides, beverages and desserts from PizzaHub vendors.
            </p>

            <form
                className="mt-6 grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-3"
                onSubmit={(e) => e.preventDefault()}
            >
                <label className="flex flex-col gap-1 text-sm">
                    Search by name
                    <input
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                        placeholder="e.g. Margherita"
                        className={inputClass}
                    />
                </label>
                <label className="flex flex-col gap-1 text-sm">
                    Category
                    <select
                        value={category}
                        onChange={(e) => updateParams({ category: e.target.value, page: "1" })}
                        className={inputClass}
                    >
                        <option value="">All categories</option>
                        {MENU_CATEGORIES.map((c) => (
                            <option key={c} value={c}>
                                {c}
                            </option>
                        ))}
                    </select>
                </label>
                <label className="flex flex-col gap-1 text-sm">
                    Location
                    <input
                        value={location}
                        onChange={(e) => updateParams({ location: e.target.value, page: "1" })}
                        placeholder="Area or city"
                        className={inputClass}
                        list="browse-locations"
                    />
                    <datalist id="browse-locations">
                        {locations.map((l) => (
                            <option key={l} value={l} />
                        ))}
                    </datalist>
                </label>
                <label className="flex flex-col gap-1 text-sm">
                    Min price
                    <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={minPrice}
                        onChange={(e) => updateParams({ minPrice: e.target.value, page: "1" })}
                        className={inputClass}
                    />
                </label>
                <label className="flex flex-col gap-1 text-sm">
                    Max price
                    <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={maxPrice}
                        onChange={(e) => updateParams({ maxPrice: e.target.value, page: "1" })}
                        className={inputClass}
                    />
                </label>
                <label className="flex flex-col gap-1 text-sm">
                    Sort by
                    <select
                        value={sort}
                        onChange={(e) => updateParams({ sort: e.target.value, page: "1" })}
                        className={inputClass}
                    >
                        <option value="newest">Newest first</option>
                        <option value="price_asc">Price: Low to High</option>
                        <option value="price_desc">Price: High to Low</option>
                    </select>
                </label>
            </form>

            {error && (
                <p role="alert" className="mt-6 rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive">
                    {error}
                </p>
            )}

            {loading ? (
                <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" aria-label="Loading menu">
                    {Array.from({ length: 8 }).map((_, i) => (
                        <div key={i} className="animate-pulse rounded-xl border border-border bg-muted/40">
                            <div className="aspect-[4/3] bg-muted" />
                            <div className="space-y-2 p-4">
                                <div className="h-4 w-2/3 rounded bg-muted" />
                                <div className="h-3 w-1/2 rounded bg-muted" />
                                <div className="h-9 w-full rounded bg-muted" />
                            </div>
                        </div>
                    ))}
                </div>
            ) : data && data.items.length === 0 ? (
                <p className="mt-10 rounded-xl border border-dashed border-border p-10 text-center text-muted-foreground">
                    No approved menu items match your filters yet. Try a different search.
                </p>
            ) : (
                <>
                    <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {(data?.items ?? []).map((item) => (
                            <MenuCard key={item.id} item={item} />
                        ))}
                    </div>
                    {pagination && pagination.totalPages > 1 && (
                        <nav className="mt-8 flex items-center justify-center gap-3" aria-label="Menu pages">
                            <Button
                                variant="outline"
                                disabled={page <= 1}
                                onClick={() => updateParams({ page: String(page - 1) })}
                            >
                                Previous
                            </Button>
                            <span className="text-sm">
                                Page {pagination.page} of {pagination.totalPages} ({pagination.total} items)
                            </span>
                            <Button
                                variant="outline"
                                disabled={page >= pagination.totalPages}
                                onClick={() => updateParams({ page: String(page + 1) })}
                            >
                                Next
                            </Button>
                        </nav>
                    )}
                </>
            )}
        </main>
    );
}

export default function BrowseMenuPage() {
    return (
        <Suspense fallback={<main className="p-6 text-sm text-muted-foreground">Loading menu…</main>}>
            <BrowseMenuContent />
        </Suspense>
    );
}
