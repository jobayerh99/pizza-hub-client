import { apiRequest } from "@/lib/api";

export type SubscriptionStatus = "active" | "pending" | "cancelled" | "expired" | "free" | "past_due";
export type TransactionStatus =
    | "pending"
    | "paid"
    | "failed"
    | "expired"
    | "refunded"
    | "partially_refunded";

export interface Transaction {
    id: string;
    vendorId: string;
    plan: string;
    amount: number | null;
    currency: string;
    status: TransactionStatus | string;
    stripeSessionId: string | null;
    stripeSubscriptionId: string | null;
    stripePaymentIntentId: string | null;
    stripeCustomerId: string | null;
    stripeInvoiceId: string | null;
    verifiedAt: string | null;
    periodStart: string | null;
    periodEnd: string | null;
    expiresAt: string | null;
    cancelledAt: string | null;
    refundedAmount?: number | null;
    failureReason: string | null;
    createdAt: string | null;
    vendor?: { id: string; name: string | null; email: string | null; businessName: string | null } | null;
}

export interface SubscriptionState {
    subscriptionPlan: "free" | "premium";
    isPremiumActive: boolean;
    status: SubscriptionStatus;
    subscriptionExpiresAt: string | null;
    premiumCancelledAt: string | null;
    stripeSubscriptionId?: string | null;
    stripeSubscriptionStatus?: string | null;
    latestTransaction: Transaction | null;
}

export async function getSubscription(): Promise<SubscriptionState> {
    return apiRequest<SubscriptionState>("/vendor/subscription");
}

export type PaymentVerificationStatus = "paid" | "pending" | "failed";

export interface VerifyCheckoutResult extends SubscriptionState {
    paymentStatus: PaymentVerificationStatus;
}

/** Ask the backend to verify this Checkout Session directly with Stripe
 *  and (if paid + owned) activate Premium through the same idempotent
 *  service the webhook uses. Never trusts the browser's claim. */
export async function verifyCheckoutSession(sessionId: string): Promise<VerifyCheckoutResult> {
    return apiRequest<VerifyCheckoutResult>("/vendor/subscription/verify-checkout-session", {
        method: "POST",
        body: { sessionId },
    });
}

/** Start Premium Checkout. `returnTo` (validated server-side against an
 *  allowlist of same-origin paths) is where the vendor lands after
 *  payment/cancellation — e.g. the Add Menu page with a saved draft. */
export async function createCheckoutSession(returnTo?: string): Promise<{ checkoutUrl: string; sessionId: string }> {
    return apiRequest<{ checkoutUrl: string; sessionId: string; reused?: boolean }>(
        "/vendor/subscription/create-checkout-session",
        { method: "POST", body: returnTo ? { returnTo } : {} }
    );
}

/** Same-origin allowlist shared by success/cancel return handling. The
 *  server re-validates; this keeps the client from following arbitrary
 *  query-string redirects. */
export const ALLOWED_RETURN_PATHS = new Set([
    "/vendor-dashboard/menu-items/new",
    "/vendor-dashboard/subscription",
    "/vendor-dashboard",
    "/customer-dashboard",
]);

export function safeReturnTo(value: string | null | undefined): string | null {
    if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return null;
    return ALLOWED_RETURN_PATHS.has(value) ? value : null;
}

export async function cancelPremiumAccess(): Promise<SubscriptionState> {
    return apiRequest<SubscriptionState>("/vendor/subscription/cancel", { method: "PATCH", body: {} });
}

export async function getMyTransactions(): Promise<Transaction[]> {
    const data = await apiRequest<{ transactions: Transaction[] }>("/vendor/subscription/transactions");
    return data.transactions;
}

export function formatMoney(amount: number | null, currency: string): string {
    if (amount === null) return "—";
    return `${currency.toUpperCase()} ${amount.toFixed(2)}`;
}

export function formatDateTime(value: string | null): string {
    if (!value) return "—";
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? value : d.toLocaleString();
}

export function remainingDays(expiresAt: string | null): number | null {
    if (!expiresAt) return null;
    const ms = new Date(expiresAt).getTime() - Date.now();
    if (ms <= 0) return 0;
    return Math.ceil(ms / (1000 * 60 * 60 * 24));
}
