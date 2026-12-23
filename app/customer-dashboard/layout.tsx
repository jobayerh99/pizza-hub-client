import Link from "next/link";
import { requireSessionRole } from "@/lib/auth-guard";

// Minimum customer guard/layout for Phase 4.
export default async function CustomerDashboardLayout({ children }: { children: React.ReactNode }) {
    await requireSessionRole(["customer"], "/customer-dashboard");
    return (
        <div className="mx-auto w-full max-w-7xl p-6">
            <nav className="mb-6 flex flex-wrap gap-2" aria-label="Customer">
                <Link href="/customer-dashboard" className="rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-muted">
                    Overview
                </Link>
                <Link href="/customer-dashboard/my-orders" className="rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-muted">
                    My Orders
                </Link>
                <Link href="/profile/settings" className="rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-muted">
                    Profile Settings
                </Link>
            </nav>
            {children}
        </div>
    );
}
