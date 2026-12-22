"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiError } from "@/lib/api";
import { getAdminUser, getAdminUsers, setUserBlocked, type AdminUser } from "@/lib/admin";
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
    const [details, setDetails] = useState<AdminUser | null>(null);
    const [busy, setBusy] = useState(false);

    async function openDetails(user: AdminUser) {
        setError(null);
        try {
            setDetails(await getAdminUser(user.id));
        } catch (err) {
            setError(err instanceof ApiError ? err.message : "Could not load user details.");
        }
    }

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
                                        <span className="flex items-center gap-2">
                                            {user.image ? (
                                                // eslint-disable-next-line @next/next/no-img-element
                                                <img src={user.image} alt="" className="h-8 w-8 rounded-full object-cover" />
                                            ) : (
                                                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-muted text-xs font-semibold">{(user.name ?? "?").slice(0, 1).toUpperCase()}</span>
                                            )}
                                            <span className="font-medium">{user.name ?? "—"}</span>
                                        </span>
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
                                        <span className="flex gap-2">
                                            <Button variant="outline" className="h-8 px-3 text-xs" onClick={() => void openDetails(user)}>Details</Button>
                                            {user.role !== "admin" && (
                                                <Button
                                                    variant={user.isBlocked ? "outline" : "destructive"}
                                                    className="h-8 px-3 text-xs"
                                                    onClick={() => setTarget(user)}
                                                >
                                                    {user.isBlocked ? "Unblock" : "Block"}
                                                </Button>
                                            )}
                                        </span>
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

            {details && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="presentation" onClick={() => setDetails(null)}>
                    <div role="dialog" aria-modal="true" aria-label="User details" className="w-full max-w-lg rounded-xl bg-background p-6 shadow-lg" onClick={(e) => e.stopPropagation()}>
                        <h2 className="text-lg font-semibold">User details</h2>
                        <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
                            {[
                                ["Name", details.name ?? "—"],
                                ["Email", details.email ?? "—"],
                                ["Role", details.role ?? "—"],
                                ["Business", details.businessName ?? "—"],
                                ["Plan", details.subscriptionPlan],
                                ["Plan expires", formatDateTime(details.subscriptionExpiresAt)],
                                ["Registered", formatDateTime(details.createdAt)],
                                ["Status", details.isBlocked ? "Blocked" : "Active"],
                            ].map(([label, value]) => (
                                <div key={label}>
                                    <dt className="text-muted-foreground">{label}</dt>
                                    <dd className="font-medium break-all">{value}</dd>
                                </div>
                            ))}
                        </dl>
                        <div className="mt-6 flex justify-end">
                            <Button variant="outline" onClick={() => setDetails(null)}>Close</Button>
                        </div>
                    </div>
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
