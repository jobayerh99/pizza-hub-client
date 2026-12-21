import type { OrderStatus } from "@/lib/orders";

const styles: Record<OrderStatus, string> = {
    pending: "bg-amber-100 text-amber-800",
    accepted: "bg-green-100 text-green-800",
    rejected: "bg-red-100 text-red-800",
    cancelled: "bg-zinc-200 text-zinc-700",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
    return (
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${styles[status]}`}>
            {status}
        </span>
    );
}
