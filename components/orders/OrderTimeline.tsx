import { Ban, CheckCircle2, ClipboardList, XCircle } from "lucide-react";
import type { Order, OrderStatus } from "@/lib/orders";

const META: Record<OrderStatus, { label: string; description: string; Icon: typeof ClipboardList }> = {
    pending: {
        label: "Order placed",
        description: "Waiting for the vendor to confirm your order.",
        Icon: ClipboardList,
    },
    accepted: {
        label: "Vendor accepted",
        description: "The vendor confirmed your order.",
        Icon: CheckCircle2,
    },
    rejected: {
        label: "Vendor rejected",
        description: "The vendor could not accept this order.",
        Icon: XCircle,
    },
    cancelled: {
        label: "Order cancelled",
        description: "This order was cancelled before vendor confirmation.",
        Icon: Ban,
    },
};

function formatWhen(value: string | null): string {
    if (!value) return "Time not recorded";
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? value : d.toLocaleString();
}

/** Order lifecycle from Express-recorded statusHistory. Orders without
 *  stored history arrive with a timeline derived by the server only from
 *  existing timestamps (statusHistorySource="derived") — we label that
 *  honestly instead of inventing acceptance/cancellation times. */
export function OrderTimeline({ order }: { order: Order }) {
    const events = order.statusHistory ?? [];
    const lastStatus = events.length ? events[events.length - 1].status : order.status;

    return (
        <section className="rounded-xl border border-border bg-card p-5" aria-labelledby="timeline-heading">
            <h2 id="timeline-heading" className="text-base font-semibold">Order status timeline</h2>
            {order.statusHistorySource === "derived" && (
                <p className="mt-1 text-xs text-muted-foreground">
                    This order predates detailed status history; times below are derived from its recorded timestamps.
                </p>
            )}
            {events.length === 0 ? (
                <p className="mt-3 text-sm text-muted-foreground">No status events recorded for this order.</p>
            ) : (
                <ol className="mt-4 flex flex-col">
                    {events.map((event, index) => {
                        const meta = META[event.status] ?? META.pending;
                        const Icon = meta.Icon;
                        const isLast = index === events.length - 1;
                        const isCurrent = isLast && event.status === order.status && event.status === lastStatus;
                        return (
                            <li key={`${event.status}-${event.changedAt ?? index}`} className="relative flex gap-3 pb-5 last:pb-0">
                                {!isLast && <span aria-hidden="true" className="absolute left-[15px] top-9 h-[calc(100%-2rem)] w-px bg-border" />}
                                <span
                                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${
                                        isCurrent ? "border-primary bg-primary text-primary-foreground" : "border-border bg-muted text-muted-foreground"
                                    }`}
                                >
                                    <Icon className="h-4 w-4" aria-hidden="true" />
                                </span>
                                <div>
                                    <p className="text-sm font-medium">
                                        {meta.label}
                                        {isCurrent && <span className="ml-2 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">Current</span>}
                                    </p>
                                    <p className="text-sm text-muted-foreground">{meta.description}</p>
                                    <p className="mt-0.5 text-xs text-muted-foreground">
                                        {formatWhen(event.changedAt)}
                                        {event.actorRole ? ` · by ${event.actorRole}` : ""}
                                    </p>
                                </div>
                            </li>
                        );
                    })}
                </ol>
            )}
        </section>
    );
}
