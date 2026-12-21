"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiError } from "@/lib/api";
import { getAdminUsers, setUserBlocked, type AdminUser } from "@/lib/admin";
import { formatDateTime } from "@/lib/subscriptions";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

const inputClass =
    "rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

export default function AdminUsersPage() {
    const [users, setUsers] = useState<AdminUser[]>([]);
    const [totalPages, setTotalPages] = useState(1);
    const [page, setPage] = useState(1);
    const [searchInput, setSearchInput] = useState("");
    const [search, setSearch] = useState("");
    const [role, setRole] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const [target, setTarget] = useState<AdminUser | null>(null);
    const [busy, setBusy] = useState(false);

    const load = useCallback(async () => {
        try {
            const res = await getAdminUsers({ search: search || undefined, role: role || undefined, page, limit: 10 });
            setUsers(res.users);
            setTotalPages(res.pagination.totalPages);
            setError(null);
        } catch (err) {
            setError(err instanceof ApiError ? err.message : "Could not load users.");
        } finally {
            setLoading(false);
        }
    }, [search, role, page]);

    useEffect(() => {
        const t = setTimeout(() => setSearch(searchInput.trim()), 400);
        return () => clearTimeout(t);
    }, [searchInput]);

    useEffect(() => {
        const t = setTimeout(() => void load(), 0);
        return () => clearTimeout(t);
    }, [load]);

    async function confirmBlockToggle() {
        if (!target) return;
        setBusy(true);
        setError(null);
        try {
            const updated = await setUserBlocked(target.id, !target.isBlocked);
            setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
            setNotice(`${updated.name ?? updated.email} ${updated.isBlocked ? "blocked" : "unblocked"}.`);
            setTarget(null);
        } catch (err) {
            setTarget(null);
            setError(err instanceof ApiError ? err.message : "Could not update this user.");
        } finally {
            setBusy(false);
        }
    }

    return (
        <main>
            <h1 className="text-2xl font-bold">Manage Users</h1>
            <p className="mt-1 text-sm text-muted-foreground">
                Roles can only be assigned outside this page (never through public signup). Blocking removes
                access to protected features immediately.
            </p>

            <form onSubmit={(e) => e.preventDefault()} className="mt-5 flex flex-col gap-3 sm:flex-row">
                <input
                    value={searchInput}
                    onChange={(e) => { setSearchInput(e.target.value); setPage(1); }}
                    placeholder="Search by name or email"
                    className={`${inputClass} sm:w-72`}
                    aria-label="Search users"
                />
                <select value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }} className={inputClass} aria-label="Filter by role">
                    <option value="">All roles</option>
                    <option value="customer">Customer</option>
                    <option value="vendor">Vendor</option>
                    <option value="admin">Admin</option>
                </select>
            </form>

            {notice && <p role="status" className="mt-4 rounded-md bg-green-100 px-4 py-3 text-sm text-green-800">{notice}</p>}
            {error && (
                <p role="alert" className="mt-4 rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>
            )}

            {loading ? (
                <p className="mt-8 text-sm text-muted-foreground">Loading users…</p>
            ) : users.length === 0 ? (
                <p className="mt-8 rounded-xl border border-dashed border-border p-10 text-center text-muted-foreground">
                    No users match these filters.
                </p>
            ) : (
                <div className="mt-6 overflow-x-auto rounded-xl border border-border">
                    <table className="w-full min-w-[720px] text-left text-sm">
                        <thead className="bg-muted/50">
                            <tr>
                                <th className="px-4 py-3 font-medium">User</th>
                                <th className="px-4 py-3 font-medium">Role</th>
                                <th className="px-4 py-3 font-medium">Plan</th>
                                <th className="px-4 py-3 font-medium">Registered</th>
                                <th className="px-4 py-3 font-medium">Status</th>
                                <th className="px-4 py-3 font-medium">Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {users.map((user) => (
                                <tr key={user.id} className="border-t border-border">
                                    <td className="px-4 py-3">
                                        <span className="font-medium">{user.name ?? "—"}</span>
                                        <span className="block text-xs text-muted-foreground">{user.email}</span>
                                        {user.businessName && <span className="block text-xs text-muted-foreground">{user.businessName}</span>}
                                    </td>
                                    <td className="px-4 py-3 capitalize">{user.role}</td>
                                    <td className="px-4 py-3 capitalize">
                                        {user.subscriptionPlan}
                                        {user.subscriptionExpiresAt && user.role === "vendor"
                                            ? <span className="block text-xs normal-case text-muted-foreground">exp. {formatDateTime(user.subscriptionExpiresAt)}</span>
                                            : null}
                                    </td>
                                    <td className="px-4 py-3">{formatDateTime(user.createdAt)}</td>
                                    <td className="px-4 py-3">
                                        {user.isBlocked ? (
                                            <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-800">Blocked</span>
                                        ) : (
                                            <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-800">Active</span>
                                        )}
                                    </td>
                                    <td className="px-4 py-3">
                                        {user.role !== "admin" && (
                                            <Button
                                                variant={user.isBlocked ? "outline" : "destructive"}
                                                className="h-8 px-3 text-xs"
                                                onClick={() => setTarget(user)}
                                            >
                                                {user.isBlocked ? "Unblock" : "Block"}
                                            </Button>
                                        )}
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

            <ConfirmDialog
                open={!!target}
                title={target?.isBlocked ? "Unblock user?" : "Block user?"}
                description={
                    target?.isBlocked
                        ? `${target.name ?? target.email} will regain access to protected features.`
                        : `${target?.name ?? target?.email} will immediately lose access to protected features. Their records are preserved.`
                }
                confirmLabel={target?.isBlocked ? "Unblock" : "Block User"}
                busy={busy}
                onConfirm={() => void confirmBlockToggle()}
                onCancel={() => setTarget(null)}
            />
        </main>
    );
}
