import { formatDeliveryDate, type Order } from "@/lib/orders";
import { formatPrice } from "@/lib/menu";
import { OrderStatusBadge } from "@/components/orders/OrderStatusBadge";
import { OrderTimeline } from "@/components/orders/OrderTimeline";

export function OrderDetailsCard({ order, viewer }: { order: Order; viewer: "customer" | "vendor" }) {
    const rows: [string, string][] = [
        ["Order ID", order.id],
        ["Delivery date", formatDeliveryDate(order.deliveryDate)],
        ["Delivery address", order.deliveryAddress],
        ["Additional message", order.message || "—"],
        ["Requested on", order.createdAt ? new Date(order.createdAt).toLocaleString() : "—"],
    ];
    if (viewer === "vendor") {
        rows.splice(
            1,
            0,
            ["Customer", order.customer?.name ?? "—"],
            ["Customer email", order.customer?.email ?? "—"]
        );
    } else {
        rows.splice(1, 0, [
            "Vendor",
            order.vendor?.businessName || order.vendor?.name || "—",
        ]);
    }

    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 sm:flex-row">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                    src={order.item?.images?.[0] ?? ""}
                    alt=""
                    className="h-36 w-full shrink-0 rounded-lg bg-muted object-cover sm:w-52"
                />
                <div>
                    <div className="flex flex-wrap items-center gap-2">
                        <h1 className="text-2xl font-bold">{order.item?.itemName ?? "Menu item"}</h1>
                        <OrderStatusBadge status={order.status} />
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                        {order.item?.category} · {order.item ? formatPrice(order.item.price) : "—"} · {order.item?.location ?? "—"}
                    </p>
                    {viewer === "vendor" && (
                        <p className="text-sm text-muted-foreground">
                            Vendor: {order.vendor?.businessName || order.vendor?.name || "—"}
                        </p>
                    )}
                </div>
            </div>

            <dl className="grid gap-3 rounded-xl border border-border bg-card p-5 text-sm sm:grid-cols-2">
                {rows.map(([label, value]) => (
                    <div key={label} className={label === "Delivery address" || label === "Additional message" ? "sm:col-span-2" : ""}>
                        <dt className="text-muted-foreground">{label}</dt>
                        <dd className="mt-0.5 font-medium break-words">{value}</dd>
                    </div>
                ))}
                {order.status === "cancelled" && order.cancelledAt && (
                    <div>
                        <dt className="text-muted-foreground">Cancelled on</dt>
                        <dd className="mt-0.5 font-medium">{new Date(order.cancelledAt).toLocaleString()}</dd>
                    </div>
                )}
                {(order.status === "accepted" || order.status === "rejected") && order.decidedAt && (
                    <div>
                        <dt className="text-muted-foreground">Vendor decision on</dt>
                        <dd className="mt-0.5 font-medium">{new Date(order.decidedAt).toLocaleString()}</dd>
                    </div>
                )}
            </dl>

            <OrderTimeline order={order} />
        </div>
    );
}
