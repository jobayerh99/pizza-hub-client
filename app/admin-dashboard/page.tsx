"use client";

import { useEffect, useState } from "react";
import { ApiError } from "@/lib/api";
import { getAdminStats, type AdminStats } from "@/lib/admin";
import { StatBars } from "@/components/dashboard/StatBars";

export default function AdminOverviewPage() {
    const [stats, setStats] = useState<AdminStats | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let cancelled = false;
        getAdminStats()
            .then((s) => {
                if (!cancelled) setStats(s);
            })
            .catch((err: unknown) => {
                if (!cancelled) setError(err instanceof ApiError ? err.message : "Could not load admin statistics.");
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, []);

    const cards: { label: string; value: number | undefined }[] = [
        { label: "Total registered users", value: stats?.totalUsers },
        { label: "Vendors", value: stats?.totalVendors },
        { label: "Customers", value: stats?.totalCustomers },
        { label: "Admins", value: stats?.totalAdmins },
        { label: "Total menu items", value: stats?.totalMenuItems },
        { label: "Pending menu items", value: stats?.pendingMenuItems },
        { label: "Total transactions", value: stats?.totalTransactions },
    ];

    return (
        <main>
            <h1 className="text-2xl font-bold">Admin Overview</h1>
            {error && (
                <p role="alert" className="mt-4 rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>
            )}
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {cards.map((card) => (
                    <div key={card.label} className="rounded-xl border border-border bg-card p-5">
                        <p className="text-sm text-muted-foreground">{card.label}</p>
                        <p className="mt-1 text-3xl font-bold">{loading ? "…" : (card.value ?? 0)}</p>
                    </div>
                ))}
            </div>

            <div className="mt-6 grid gap-4 lg:grid-cols-3">
                <StatBars
                    title="Users by role"
                    data={[
                        { label: "Customers", value: stats?.usersByRole?.customer ?? stats?.totalCustomers ?? 0 },
                        { label: "Vendors", value: stats?.usersByRole?.vendor ?? stats?.totalVendors ?? 0 },
                        { label: "Admins", value: stats?.usersByRole?.admin ?? stats?.totalAdmins ?? 0 },
                    ]}
                />
                <StatBars
                    title="Menu items by status"
                    data={[
                        { label: "Approved", value: stats?.menuByStatus?.approved ?? 0 },
                        { label: "Pending", value: stats?.menuByStatus?.pending ?? 0 },
                        { label: "Rejected", value: stats?.menuByStatus?.rejected ?? 0 },
                        { label: "Inactive", value: stats?.menuByStatus?.inactive ?? 0 },
                    ]}
                />
                <StatBars
                    title="Transactions by status"
                    data={[
                        { label: "Paid", value: stats?.transactionsByStatus?.paid ?? 0 },
                        { label: "Pending", value: stats?.transactionsByStatus?.pending ?? 0 },
                        { label: "Failed", value: stats?.transactionsByStatus?.failed ?? 0 },
                        { label: "Expired", value: stats?.transactionsByStatus?.expired ?? 0 },
                        { label: "Refunded", value: stats?.transactionsByStatus?.refunded ?? 0 },
                    ]}
                />
            </div>
        </main>
    );
}
