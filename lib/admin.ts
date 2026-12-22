import { apiRequest } from "@/lib/api";
import type { Transaction } from "@/lib/subscriptions";

export interface AdminStats {
    totalUsers: number;
    totalVendors: number;
    totalCustomers: number;
    totalAdmins: number;
    totalMenuItems: number;
    pendingMenuItems: number;
    totalTransactions: number;
    usersByRole?: { customer: number; vendor: number; admin: number };
    menuByStatus?: { pending: number; approved: number; rejected: number; inactive: number };
    transactionsByStatus?: { paid: number; pending: number; failed: number; expired: number; refunded: number };
}

export interface AdminUser {
    id: string;
    name: string | null;
    email: string | null;
    image: string | null;
    role: string | null;
    isBlocked: boolean;
    businessName: string | null;
    subscriptionPlan: string;
    storedSubscriptionPlan: string;
    subscriptionExpiresAt: string | null;
    createdAt: string | null;
}

export interface PageMeta {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

function withQuery(path: string, params: Record<string, string | number | undefined>) {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
        if (v !== undefined && v !== "") qs.set(k, String(v));
    }
    const s = qs.toString();
    return s ? `${path}?${s}` : path;
}

export async function getAdminStats(): Promise<AdminStats> {
    return apiRequest<AdminStats>("/admin/dashboard/stats");
}

export async function getAdminUsers(params: {
    search?: string;
    role?: string;
    page?: number;
    limit?: number;
}): Promise<{ users: AdminUser[]; pagination: PageMeta }> {
    return apiRequest(withQuery("/admin/users", params));
}

export async function getAdminUser(id: string): Promise<AdminUser> {
    const data = await apiRequest<{ user: AdminUser }>(`/admin/users/${id}`);
    return data.user;
}

export async function setUserBlocked(id: string, isBlocked: boolean): Promise<AdminUser> {
    const data = await apiRequest<{ user: AdminUser }>(`/admin/users/${id}/block`, {
        method: "PATCH",
        body: { isBlocked },
    });
    return data.user;
}

export async function getAdminTransactions(params: {
    search?: string;
    status?: string;
    plan?: string;
    page?: number;
    limit?: number;
}): Promise<{ transactions: Transaction[]; pagination: PageMeta }> {
    return apiRequest(withQuery("/admin/transactions", params));
}

export async function getAdminTransaction(id: string): Promise<Transaction> {
    const data = await apiRequest<{ transaction: Transaction }>(`/admin/transactions/${id}`);
    return data.transaction;
}
