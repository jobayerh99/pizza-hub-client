import Link from "next/link";
import { requireSessionRole } from "@/lib/auth-guard";

// Minimum admin guard/layout for Phase 3 (full dashboard comes later).
export default async function AdminDashboardLayout({ children }: { children: React.ReactNode }) {
    await requireSessionRole(["admin"], "/admin-dashboard");
    return (
        <div className="mx-auto w-full max-w-7xl p-6">
            <nav className="mb-6 flex flex-wrap gap-2" aria-label="Admin">
                <Link href="/admin-dashboard" className="rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-muted">
                    Overview
                </Link>
                <Link href="/admin-dashboard/users" className="rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-muted">
                    Manage Users
                </Link>
                <Link href="/admin-dashboard/menu-items" className="rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-muted">
                    All Menu Items
                </Link>
                <Link href="/admin-dashboard/menu-items/pending" className="rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-muted">
                    Pending Approval
                </Link>
                <Link href="/admin-dashboard/transactions" className="rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-muted">
                    Transactions
                </Link>
                <Link href="/profile/settings" className="rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-muted">
                    Profile Settings
                </Link>
            </nav>
            {children}
        </div>
    );
}
