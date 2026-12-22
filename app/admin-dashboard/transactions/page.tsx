"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiError } from "@/lib/api";
import { getAdminTransactions } from "@/lib/admin";
import { formatDateTime, formatMoney, type Transaction } from "@/lib/subscriptions";
import { Button } from "@/components/ui/button";

const inputClass =
    "rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

const txnStyles: Record<string, string> = {
    paid: "bg-green-100 text-green-800",
    pending: "bg-amber-100 text-amber-800",
    failed: "bg-red-100 text-red-800",
    expired: "bg-zinc-200 text-zinc-700",
    refunded: "bg-red-100 text-red-800",
    partially_refunded: "bg-orange-100 text-orange-800",
};

export default function AdminTransactionsPage() {
    const [txns, setTxns] = useState<Transaction[]>([]);
    const [totalPages, setTotalPages] = useState(1);
    const [page, setPage] = useState(1);
    const [searchInput, setSearchInput] = useState("");
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState("");
    const [plan, setPlan] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [selected, setSelected] = useState<Transaction | null>(null);

    const load = useCallback(async () => {
        try {
            const res = await getAdminTransactions({
                search: search || undefined,
                status: status || undefined,
                plan: plan || undefined,
                page,
                limit: 10,
            });
            setTxns(res.transactions);
            setTotalPages(res.pagination.totalPages);
            setError(null);
        } catch (err) {
            setError(err instanceof ApiError ? err.message : "Could not load transactions.");
        } finally {
            setLoading(false);
        }
    }, [search, status, plan, page]);

    useEffect(() => {
        const t = setTimeout(() => setSearch(searchInput.trim()), 400);
        return () => clearTimeout(t);
    }, [searchInput]);

    useEffect(() => {
        const t = setTimeout(() => void load(), 0);
        return () => clearTimeout(t);
    }, [load]);

    return (
        <main>
            <h1 className="text-2xl font-bold">Transactions</h1>
            <p className="mt-1 text-sm text-muted-foreground">
                Read-only payment audit trail. Records change only through verified Stripe webhooks — they cannot be
                edited here.
            </p>

            <form onSubmit={(e) => e.preventDefault()} className="mt-5 flex flex-col gap-3 sm:flex-row">
                <input
                    value={searchInput}
                    onChange={(e) => { setSearchInput(e.target.value); setPage(1); }}
                    placeholder="Search vendor name, email or Stripe reference"
                    className={`${inputClass} sm:w-80`}
                    aria-label="Search transactions"
                />
                <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className={inputClass} aria-label="Filter by status">
                    <option value="">All statuses</option>
                    <option value="paid">Paid</option>
                    <option value="pending">Pending</option>
                    <option value="failed">Failed</option>
                    <option value="expired">Expired</option>
                    <option value="refunded">Refunded</option>
                    <option value="partially_refunded">Partially refunded</option>
                </select>
                <select value={plan} onChange={(e) => { setPlan(e.target.value); setPage(1); }} className={inputClass} aria-label="Filter by plan">
                    <option value="">All plans</option>
                    <option value="premium">Premium</option>
                </select>
            </form>

            {error && (
                <p role="alert" className="mt-4 rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>
            )}

            {loading ? (
                <p className="mt-8 text-sm text-muted-foreground">Loading transactions…</p>
            ) : txns.length === 0 ? (
                <p className="mt-8 rounded-xl border border-dashed border-border p-10 text-center text-muted-foreground">
                    No transactions match these filters.
                </p>
            ) : (
                <div className="mt-6 overflow-x-auto rounded-xl border border-border">
                    <table className="w-full min-w-[760px] text-left text-sm">
                        <thead className="bg-muted/50">
                            <tr>
                                <th className="px-4 py-3 font-medium">Vendor</th>
                                <th className="px-4 py-3 font-medium">Amount</th>
                                <th className="px-4 py-3 font-medium">Status</th>
                                <th className="px-4 py-3 font-medium">Premium period</th>
                                <th className="px-4 py-3 font-medium">Date</th>
                                <th className="px-4 py-3 font-medium">Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {txns.map((txn) => (
                                <tr key={txn.id} className="border-t border-border">
                                    <td className="px-4 py-3">
                                        <span className="font-medium">{txn.vendor?.name ?? "—"}</span>
                                        <span className="block text-xs text-muted-foreground">{txn.vendor?.email}</span>
                                    </td>
                                    <td className="px-4 py-3">{formatMoney(txn.amount, txn.currency)}</td>
                                    <td className="px-4 py-3">
                                        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold capitalize ${txnStyles[txn.status] ?? "bg-zinc-200 text-zinc-700"}`}>
                                            {String(txn.status).replace("_", " ")}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-xs">
                                        {txn.verifiedAt ? `Activated ${formatDateTime(txn.verifiedAt)}` : "—"}
                                        {txn.expiresAt && <span className="block">Expires {formatDateTime(txn.expiresAt)}</span>}
                                    </td>
                                    <td className="px-4 py-3">{formatDateTime(txn.createdAt)}</td>
                                    <td className="px-4 py-3">
                                        <Button variant="outline" className="h-8 px-3 text-xs" onClick={() => setSelected(txn)}>
                                            Details
                                        </Button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {totalPages > 1 && (
                <div className="mt-6 flex items-center justify-center gap-3">
                    <Button variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
                    <span className="text-sm">Page {page} of {totalPages}</span>
                    <Button variant="outline" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</Button>
                </div>
            )}

            {selected && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="presentation" onClick={() => setSelected(null)}>
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-label="Transaction details"
                        className="w-full max-w-lg rounded-xl bg-background p-6 shadow-lg"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h2 className="text-lg font-semibold">Transaction details (read-only)</h2>
                        <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
                            {[
                                ["Vendor", selected.vendor?.name ?? "—"],
                                ["Vendor email", selected.vendor?.email ?? "—"],
                                ["Plan", selected.plan],
                                ["Amount", formatMoney(selected.amount, selected.currency)],
                                ["Status", String(selected.status).replace("_", " ")],
                                ["Created", formatDateTime(selected.createdAt)],
                                ["Verified", formatDateTime(selected.verifiedAt)],
                                ["Premium expires", formatDateTime(selected.expiresAt)],
                                ["Stripe session", selected.stripeSessionId ?? "—"],
                                ["Payment intent", selected.stripePaymentIntentId ?? "—"],
                                ["Stripe customer", selected.stripeCustomerId ?? "—"],
                                ["Failure reason", selected.failureReason ?? "—"],
                            ].map(([label, value]) => (
                                <div key={label} className={label.startsWith("Stripe") || label === "Payment intent" ? "sm:col-span-2" : ""}>
                                    <dt className="text-muted-foreground">{label}</dt>
                                    <dd className="font-medium break-all">{value}</dd>
                                </div>
                            ))}
                        </dl>
                        <div className="mt-6 flex justify-end">
                            <Button variant="outline" onClick={() => setSelected(null)}>Close</Button>
                        </div>
                    </div>
                </div>
            )}
        </main>
    );
}
