"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import {
    CheckCircle2,
    ClipboardList,
    Clock3,
    Info,
    LayoutGrid,
    Pizza,
    Search,
    ShieldCheck,
    Store,
} from "lucide-react";
import { apiRequest, ApiError } from "@/lib/api";
import { MENU_CATEGORIES, type MenuListResponse } from "@/lib/menu";
import { MenuCard } from "@/components/menu/MenuCard";
import { Button } from "@/components/ui/button";
import heroPizza from "./images/mrwashingt0n-pepperoni-pizza-8714517_1920.jpg";

// Homepage: database-driven featured items (Premium vendors prioritized
// server-side) + official category shortcuts + the Phase 6 "Why Choose
// PizzaHub?" and "How PizzaHub Works" sections (content limited to
// features the platform actually implements).

function FadeIn({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
    const reduceMotion = useReducedMotion();
    if (reduceMotion) return <>{children}</>;
    return (
        <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.45, delay, ease: "easeOut" }}
        >
            {children}
        </motion.div>
    );
}

const WHY_CHOOSE = [
    {
        Icon: Store,
        title: "Multiple pizza vendors",
        text: "Discover pizzas from different local vendors in one place, each with its own approved menu.",
    },
    {
        Icon: LayoutGrid,
        title: "Diverse categories",
        text: "Classics, vegetarian, meat lovers, specialty pizzas, sides, beverages and desserts.",
    },
    {
        Icon: ClipboardList,
        title: "Simple online ordering",
        text: "Pick a menu item, choose a delivery date, and submit your order in a few steps.",
    },
    {
        Icon: ShieldCheck,
        title: "Reviewed vendors & menus",
        text: "Menu items are reviewed by PizzaHub admins before they appear publicly.",
    },
    {
        Icon: Info,
        title: "Transparent menu information",
        text: "Prices, locations, categories and vendor details are shown on every menu item.",
    },
    {
        Icon: Clock3,
        title: "Clear order status",
        text: "Follow your order from placed to vendor-confirmed in your customer dashboard timeline.",
    },
];

const HOW_IT_WORKS = [
    {
        Icon: Search,
        title: "Explore Menu",
        text: "Browse approved pizzas, sides, beverages and desserts by category, search and price.",
    },
    {
        Icon: Pizza,
        title: "Choose Your Favorite Pizza",
        text: "Open a menu item to see its price, location and vendor before you order.",
    },
    {
        Icon: ClipboardList,
        title: "Submit Your Order",
        text: "Choose a delivery date, add your address and message, then place the order.",
    },
    {
        Icon: CheckCircle2,
        title: "Vendor Confirms Your Order",
        text: "The vendor accepts or rejects your order; you can track the status in My Orders.",
    },
];
export default function Page() {
    const [items, setItems] = useState<MenuListResponse["items"] | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;
        apiRequest<MenuListResponse>("/menu/featured?limit=8", { authenticated: false })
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
            <section className="grid items-center gap-6 rounded-2xl bg-gradient-to-r from-red-700 via-orange-600 to-amber-500 p-8 text-white sm:p-12 lg:grid-cols-2">
                <div>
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
                </div>
                <div className="relative hidden aspect-[4/3] overflow-hidden rounded-xl lg:block">
                    <Image
                        src={heroPizza}
                        alt="Freshly baked pepperoni pizza"
                        fill
                        sizes="(min-width: 1024px) 50vw, 100vw"
                        className="object-cover transition-transform duration-500 ease-out hover:scale-105 motion-reduce:transition-none motion-reduce:hover:scale-100"
                        priority
                    />
                </div>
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
                    <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" aria-busy="true" aria-label="Loading featured items">
                        {[0, 1, 2, 3].map((i) => (
                            <div key={i} className="overflow-hidden rounded-xl border border-border bg-card">
                                <div className="aspect-[4/3] animate-pulse bg-muted" />
                                <div className="flex flex-col gap-2 p-4">
                                    <div className="h-4 w-3/4 animate-pulse rounded bg-muted" />
                                    <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
                                    <div className="mt-2 h-9 animate-pulse rounded-md bg-muted" />
                                </div>
                            </div>
                        ))}
                        <span className="sr-only">Loading featured items…</span>
                    </div>
                ) : items && items.length === 0 ? (
                    <p className="mt-4 rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">
                        No featured items are available yet.
                    </p>
                ) : (
                    <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {(items ?? []).slice(0, 8).map((item) => (
                            <MenuCard key={item.id} item={item} />
                        ))}
                    </div>
                )}
            </section>

            <section className="mt-16" aria-labelledby="why-heading">
                <FadeIn>
                    <h2 id="why-heading" className="text-center text-2xl font-semibold sm:text-3xl">
                        Why Choose PizzaHub?
                    </h2>
                    <p className="mx-auto mt-2 max-w-2xl text-center text-sm text-muted-foreground">
                        One platform to discover, order and follow your pizza — directly from local vendors.
                    </p>
                </FadeIn>
                <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {WHY_CHOOSE.map((item, index) => (
                        <FadeIn key={item.title} delay={index * 0.06}>
                            <div className="h-full rounded-xl border border-border bg-card p-5">
                                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                                    <item.Icon className="h-5 w-5" aria-hidden="true" />
                                </span>
                                <h3 className="mt-3 font-semibold">{item.title}</h3>
                                <p className="mt-1 text-sm text-muted-foreground">{item.text}</p>
                            </div>
                        </FadeIn>
                    ))}
                </div>
            </section>

            <section className="mt-16" aria-labelledby="how-heading">
                <FadeIn>
                    <h2 id="how-heading" className="text-center text-2xl font-semibold sm:text-3xl">
                        How PizzaHub Works
                    </h2>
                </FadeIn>
                <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {HOW_IT_WORKS.map((step, index) => (
                        <FadeIn key={step.title} delay={index * 0.08}>
                            <li className="h-full rounded-xl border border-border bg-card p-5 text-center">
                                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground">
                                    <step.Icon className="h-6 w-6" aria-hidden="true" />
                                </span>
                                <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                    Step {index + 1}
                                </p>
                                <h3 className="mt-1 font-semibold">{step.title}</h3>
                                <p className="mt-1 text-sm text-muted-foreground">{step.text}</p>
                            </li>
                        </FadeIn>
                    ))}
                </ol>
                <div className="mt-8 text-center">
                    <Link href="/browse-menu">
                        <Button className="h-11 px-6">Start Exploring the Menu</Button>
                    </Link>
                </div>
            </section>
        </main>
    );
}
