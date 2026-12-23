"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, Menu, X } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { getCurrentUser, type AuthUser } from "@/lib/api";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";

const DASHBOARD_BY_ROLE: Record<string, string> = {
    customer: "/customer-dashboard",
    vendor: "/vendor-dashboard",
    admin: "/admin-dashboard",
};

export function Navbar() {
    const router = useRouter();
    const pathname = usePathname();
    const { data: session, isPending } = authClient.useSession();
    const [me, setMe] = useState<AuthUser | null>(null);
    const [premiumActive, setPremiumActive] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    const sessionUser = session?.user as
        | { id: string; name?: string; image?: string | null; role?: string }
        | undefined;
    const role = me?.role ?? sessionUser?.role ?? null;
    const displayName = me?.name ?? sessionUser?.name ?? "Account";
    const avatarUrl = me?.image ?? sessionUser?.image ?? null;
    const dashboardPath = role ? DASHBOARD_BY_ROLE[role] : null;

    // Trusted role/profile refresh whenever the session identity changes
    // (and whenever the profile page reports an update, so the Navbar
    // avatar/name refresh immediately without a reload or re-login).
    const sessionUserId = sessionUser?.id;
    useEffect(() => {
        if (!sessionUserId) {
            const t = setTimeout(() => { setMe(null); setPremiumActive(false); }, 0);
            return () => clearTimeout(t);
        }
        let cancelled = false;
        const refresh = () => {
            getCurrentUser()
                .then((u) => {
                    if (cancelled) return;
                    setMe(u);
                    setPremiumActive(
                        u.subscriptionPlan === "premium" &&
                        !!u.subscriptionExpiresAt &&
                        new Date(u.subscriptionExpiresAt).getTime() > Date.now()
                    );
                })
                .catch(() => {
                    if (cancelled) return;
                    setMe(null);
                    setPremiumActive(false);
                });
        };
        refresh();
        window.addEventListener("pizzahub-profile-updated", refresh);
        return () => {
            cancelled = true;
            window.removeEventListener("pizzahub-profile-updated", refresh);
        };
    }, [sessionUserId]);

    // Close menus on navigation (React's adjust-state-during-render
    // pattern for derived-from-prop state).
    const [prevPathname, setPrevPathname] = useState(pathname);
    if (prevPathname !== pathname) {
        setPrevPathname(pathname);
        setMobileOpen(false);
        setDropdownOpen(false);
    }

    useEffect(() => {
        function onClick(event: MouseEvent) {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setDropdownOpen(false);
            }
        }
        function onKey(event: KeyboardEvent) {
            if (event.key === "Escape") {
                setDropdownOpen(false);
                setMobileOpen(false);
            }
        }
        document.addEventListener("mousedown", onClick);
        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("mousedown", onClick);
            document.removeEventListener("keydown", onKey);
        };
    }, []);

    async function handleSignOut() {
        await authClient.signOut();
        toast.success("Signed out. See you soon!", { id: "sign-out" });
        setMe(null);
        setDropdownOpen(false);
        router.push("/");
        router.refresh();
    }

    const linkClass = (href: string, activeOverride?: boolean) =>
        `rounded-md px-3 py-2 text-sm font-medium transition hover:bg-muted ${
            (activeOverride ?? pathname === href) ? "bg-muted text-foreground" : "text-foreground/80"
        }`;

    return (
        <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur">
            {/* 1fr/auto/1fr grid: the middle column is centered against the
                full navbar width (not just the leftover space).
                Mobile (<md): hamburger left, brand centered, actions right.
                Desktop (md+): brand left, nav links centered, actions right.
                Explicit grid placement keeps each item in its column at
                every width, so the centered element never shifts when the
                side columns change width (e.g. logged in vs out). */}
            <div className="mx-auto grid h-16 w-full max-w-7xl grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1 px-2 min-[400px]:gap-2 min-[400px]:px-3 sm:gap-3 sm:px-6">
                <Button
                    variant="outline"
                    size="icon"
                    className="col-start-1 row-start-1 justify-self-start md:hidden"
                    aria-label={mobileOpen ? "Close menu" : "Open menu"}
                    aria-expanded={mobileOpen}
                    onClick={() => setMobileOpen((v) => !v)}
                >
                    {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
                </Button>

                <Link href="/" className="col-start-2 row-start-1 flex items-center gap-1.5 justify-self-center whitespace-nowrap text-sm font-bold text-primary min-[400px]:gap-2 min-[400px]:text-base sm:text-lg md:col-start-1 md:justify-self-start" aria-label="PizzaHub home">
                    <span aria-hidden="true">🍕</span> PizzaHub
                </Link>

                <nav className="hidden items-center justify-self-center gap-1 md:col-start-2 md:row-start-1 md:flex" aria-label="Primary">
                    <Link href="/" className={linkClass("/")}>Home</Link>
                    <Link href="/browse-menu" className={linkClass("/browse-menu")}>Browse Menu</Link>
                    {dashboardPath && (
                        <Link href={dashboardPath} className={linkClass(dashboardPath, pathname.startsWith(dashboardPath))}>
                            Dashboard
                        </Link>
                    )}
                </nav>

                <div className="col-start-3 row-start-1 flex items-center gap-2 justify-self-end">
                    <ThemeToggle />
                    {!isPending && !session && (
                        <div className="hidden items-center gap-2 md:flex">
                            <Link href="/sign-in">
                                <Button variant="outline" className="h-9">Sign In</Button>
                            </Link>
                            <Link href="/sign-up">
                                <Button className="h-9">Sign Up</Button>
                            </Link>
                        </div>
                    )}
                    {session && (
                        <div className="relative" ref={dropdownRef}>
                            <button
                                type="button"
                                className="flex items-center gap-1 rounded-full border border-border py-1 pl-1 pr-1.5 text-sm font-medium hover:bg-muted min-[400px]:gap-2 min-[400px]:pr-2"
                                aria-haspopup="menu"
                                aria-expanded={dropdownOpen}
                                onClick={() => setDropdownOpen((v) => !v)}
                            >
                                {avatarUrl ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img src={avatarUrl} alt="" className="h-8 w-8 rounded-full object-cover" />
                                ) : (
                                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                                        {displayName.slice(0, 1).toUpperCase()}
                                    </span>
                                )}
                                <span className="hidden max-w-28 truncate sm:block">{displayName}</span>
                                {premiumActive && (
                                    <span className="hidden rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white sm:block">
                                        Premium
                                    </span>
                                )}
                                <ChevronDown className="hidden h-4 w-4 min-[400px]:block" aria-hidden="true" />
                            </button>
                            {dropdownOpen && (
                                <div
                                    role="menu"
                                    className="absolute right-0 top-full z-50 mt-2 w-56 rounded-xl border border-border bg-background p-2 shadow-lg"
                                >
                                    <div className="px-3 py-2">
                                        <p className="truncate text-sm font-semibold">{displayName}</p>
                                        {role && <p className="text-xs capitalize text-muted-foreground">{role}</p>}
                                        {premiumActive && (
                                            <p className="mt-1">
                                                <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                                                    Premium
                                                </span>
                                            </p>
                                        )}
                                    </div>
                                    {dashboardPath && (
                                        <Link href={dashboardPath} role="menuitem" className="block rounded-md px-3 py-2 text-sm hover:bg-muted">
                                            Dashboard
                                        </Link>
                                    )}
                                    <Link href="/profile/settings" role="menuitem" className="block rounded-md px-3 py-2 text-sm hover:bg-muted">
                                        Profile Settings
                                    </Link>
                                    <button
                                        type="button"
                                        role="menuitem"
                                        className="block w-full rounded-md px-3 py-2 text-left text-sm text-destructive hover:bg-muted"
                                        onClick={() => void handleSignOut()}
                                    >
                                        Logout
                                    </button>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {mobileOpen && (
                <nav className="border-t border-border px-4 py-3 md:hidden" aria-label="Mobile">
                    <div className="flex flex-col gap-1">
                        <Link href="/" className={linkClass("/")}>Home</Link>
                        <Link href="/browse-menu" className={linkClass("/browse-menu")}>Browse Menu</Link>
                        {session && dashboardPath && (
                            <Link href={dashboardPath} className={linkClass(dashboardPath)}>Dashboard</Link>
                        )}
                        {session && (
                            <Link href="/profile/settings" className={linkClass("/profile/settings", pathname.startsWith("/profile"))}>Profile Settings</Link>
                        )}
                        {!session && (
                            <>
                                <Link href="/sign-in" className={linkClass("/sign-in")}>Sign In</Link>
                                <Link href="/sign-up" className={linkClass("/sign-up")}>Sign Up</Link>
                            </>
                        )}
                        {session && (
                            <button
                                type="button"
                                className="rounded-md px-3 py-2 text-left text-sm font-medium text-destructive hover:bg-muted"
                                onClick={() => void handleSignOut()}
                            >
                                Logout
                            </button>
                        )}
                    </div>
                </nav>
            )}
        </header>
    );
}
