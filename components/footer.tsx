import Link from "next/link";

// Contact/social values are configurable placeholders (example domain and
// platform homepages) — replace with the project's real public profiles
// before production launch. Nothing here invents a street address/phone.
const SUPPORT_EMAIL = "support@pizzahub.example";

export function Footer() {
    const year = new Date().getFullYear();
    return (
        <footer className="mt-16 border-t border-border bg-muted/40">
            <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-3">
                <div>
                    <p className="flex items-center gap-2 text-lg font-bold text-primary">
                        <span aria-hidden="true">🍕</span> PizzaHub
                    </p>
                    <p className="mt-2 text-sm text-muted-foreground">
                        Pizza ordering &amp; delivery platform connecting customers with local pizza vendors —
                        browse approved menus, place orders, and track vendor confirmation.
                    </p>
                </div>

                <nav aria-label="Footer">
                    <p className="font-semibold">Explore</p>
                    <ul className="mt-3 flex flex-col gap-2 text-sm">
                        <li><Link href="/" className="hover:underline">Home</Link></li>
                        <li><Link href="/browse-menu" className="hover:underline">Browse Menu</Link></li>
                        <li><Link href="/sign-in" className="hover:underline">Sign In</Link></li>
                        <li><Link href="/sign-up" className="hover:underline">Sign Up</Link></li>
                    </ul>
                </nav>

                <div>
                    <p className="font-semibold">Contact &amp; follow</p>
                    <p className="mt-3 text-sm">
                        Email:{" "}
                        <a href={`mailto:${SUPPORT_EMAIL}`} className="text-primary underline">
                            {SUPPORT_EMAIL}
                        </a>
                    </p>
                    <ul className="mt-3 flex gap-4 text-sm">
                        <li><a href="https://x.com" target="_blank" rel="noreferrer" className="hover:underline">X</a></li>
                        <li><a href="https://www.facebook.com" target="_blank" rel="noreferrer" className="hover:underline">Facebook</a></li>
                        <li><a href="https://www.instagram.com" target="_blank" rel="noreferrer" className="hover:underline">Instagram</a></li>
                        <li><a href="https://www.linkedin.com" target="_blank" rel="noreferrer" className="hover:underline">LinkedIn</a></li>
                    </ul>
                </div>
            </div>
            <div className="border-t border-border py-4 text-center text-xs text-muted-foreground">
                © {year} PizzaHub. All rights reserved.
            </div>
        </footer>
    );
}
