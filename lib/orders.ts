import { apiRequest } from "@/lib/api";
import type { MenuItem } from "@/lib/menu";

export type OrderStatus = "pending" | "accepted" | "rejected" | "cancelled";

export interface OrderUserSummary {
    id: string;
    name: string | null;
    businessName: string | null;
    image: string | null;
    isPremium: boolean;
    email?: string | null;
}

export interface OrderItemSummary {
    id: string;
    itemName: string;
    category: string;
    price: number;
    location: string;
    images: string[];
    status: string | null;
    isAvailable: boolean | null;
}

export interface OrderStatusEvent {
    status: OrderStatus;
    changedAt: string | null;
    changedBy: string | null;
    actorRole: "customer" | "vendor" | string | null;
}

export interface Order {
    id: string;
    itemId: string;
    vendorId: string;
    customerId: string;
    deliveryDate: string | null;
    deliveryAddress: string;
    message: string;
    status: OrderStatus;
    createdAt: string | null;
    updatedAt: string | null;
    cancelledAt: string | null;
    decidedAt: string | null;
    statusHistory?: OrderStatusEvent[];
    statusHistorySource?: "stored" | "derived";
    item: OrderItemSummary | null;
    vendor: OrderUserSummary | null;
    customer: OrderUserSummary | null;
}

export interface OrderListResponse {
    items: Order[];
    pagination: { page: number; limit: number; total: number; totalPages: number };
}

export interface CreateOrderInput {
    itemId: string;
    deliveryDate: string;
    deliveryAddress: string;
    message?: string;
}

export interface CustomerStats {
    total: number;
    pending: number;
    accepted: number;
    rejected: number;
    cancelled: number;
}

export interface VendorStats {
    totalMenuItems: number;
    activeMenuItems: number;
    pendingOrders: number;
    acceptedOrders: number;
    rejectedOrders: number;
    cancelledOrders: number;
    totalOrders: number;
    subscriptionPlan: "free" | "premium";
    subscriptionExpiresAt: string | null;
    isPremium: boolean;
    menuByStatus?: { pending: number; approved: number; rejected: number; inactive: number };
}

function withQuery(path: string, params: Record<string, string | number | undefined>) {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
        if (v !== undefined && v !== "") qs.set(k, String(v));
    }
    const s = qs.toString();
    return s ? `${path}?${s}` : path;
}

export async function createOrder(input: CreateOrderInput): Promise<Order> {
    const data = await apiRequest<{ order: Order }>("/orders", { method: "POST", body: input });
    return data.order;
}

export async function getMyOrders(params: { status?: string; page?: number; limit?: number } = {}): Promise<OrderListResponse> {
    return apiRequest<OrderListResponse>(withQuery("/orders", params));
}

export async function getMyOrder(id: string): Promise<Order> {
    const data = await apiRequest<{ order: Order }>(`/orders/${id}`);
    return data.order;
}

export async function cancelOrder(id: string): Promise<Order> {
    const data = await apiRequest<{ order: Order }>(`/orders/${id}/cancel`, { method: "PATCH", body: {} });
    return data.order;
}

export async function getVendorOrders(params: { status?: string; search?: string; page?: number; limit?: number } = {}): Promise<OrderListResponse> {
    return apiRequest<OrderListResponse>(withQuery("/vendor/orders", params));
}

export async function getVendorOrder(id: string): Promise<Order> {
    const data = await apiRequest<{ order: Order }>(`/vendor/orders/${id}`);
    return data.order;
}

export async function acceptOrder(id: string): Promise<Order> {
    const data = await apiRequest<{ order: Order }>(`/vendor/orders/${id}/accept`, { method: "PATCH", body: {} });
    return data.order;
}

export async function rejectOrder(id: string): Promise<Order> {
    const data = await apiRequest<{ order: Order }>(`/vendor/orders/${id}/reject`, { method: "PATCH", body: {} });
    return data.order;
}

export async function getCustomerStats(): Promise<CustomerStats> {
    return apiRequest<CustomerStats>("/customer/dashboard/stats");
}

export async function getVendorStats(): Promise<VendorStats> {
    return apiRequest<VendorStats>("/vendor/dashboard/stats");
}

export function formatDeliveryDate(value: string | null): string {
    if (!value) return "Not set";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return value;
    return d.toISOString().slice(0, 10);
}

export function todayLocalDateKey(): string {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export type { MenuItem };
