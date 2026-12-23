import Link from "next/link";
import { requireSessionRole } from "@/lib/auth-guard";

// Minimum vendor guard/layout for Phase 3 (full dashboard comes later).
export default async function VendorDashboardLayout({ children }: { children: React.ReactNode }) {
    await requireSessionRole(["vendor"], "/vendor-dashboard");
    return (
        <div className="mx-auto w-full max-w-7xl p-6">
            <nav className="mb-6 flex flex-wrap gap-2" aria-label="Vendor">
                <Link href="/vendor-dashboard" className="rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-muted">
                    Overview
                </Link>
                <Link href="/vendor-dashboard/menu-items" className="rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-muted">
                    My Menu Items
                </Link>
                <Link href="/vendor-dashboard/menu-items/new" className="rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-muted">
                    Add Menu Item
                </Link>
                <Link href="/vendor-dashboard/customer-orders" className="rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-muted">
                    Customer Orders
                </Link>
                <Link href="/vendor-dashboard/subscription" className="rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-muted">
                    Subscription
                </Link>
                <Link href="/profile/settings" className="rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-muted">
                    Profile Settings
                </Link>
            </nav>
            {children}
        </div>
    );
}
