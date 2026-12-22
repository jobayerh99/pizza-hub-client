"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ApiError } from "@/lib/api";
import { cancelOrder, getMyOrder, type Order } from "@/lib/orders";
import { OrderDetailsCard } from "@/components/orders/OrderDetailsCard";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

export default function CustomerOrderDetailsPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    const router = useRouter();
    const [order, setOrder] = useState<Order | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [notFound, setNotFound] = useState(false);
    const [confirming, setConfirming] = useState(false);
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        let cancelled = false;
        getMyOrder(id)
            .then((o) => {
                if (!cancelled) setOrder(o);
            })
            .catch((err: unknown) => {
                if (cancelled) return;
                if (err instanceof ApiError && err.status === 404) setNotFound(true);
                else setError(err instanceof ApiError ? err.message : "Could not load this order.");
            });
        return () => {
            cancelled = true;
        };
    }, [id]);

    async function confirmCancel() {
        if (!order) return;
        setBusy(true);
        setError(null);
        try {
            const updated = await cancelOrder(order.id);
            setOrder(updated);
            setConfirming(false);
            toast.success("Order cancelled.", { id: "order-cancel" });
        } catch (err) {
            setConfirming(false);
            const message = err instanceof ApiError ? err.message : "Could not cancel this order.";
            setError(message);
            toast.error(message, { id: "order-cancel-error" });
        } finally {
            setBusy(false);
        }
    }

    if (notFound) {
        return (
            <main className="text-center">
                <h1 className="text-xl font-semibold">Order not found</h1>
                <p className="mt-2 text-sm text-muted-foreground">This order does not exist or is not yours.</p>
                <Button variant="outline" className="mt-4" onClick={() => router.push("/customer-dashboard/my-orders")}>
                    Back to My Orders
                </Button>
            </main>
        );
    }
    if (error && !order) {
        return (
            <main>
                <p role="alert" className="rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>
            </main>
        );
    }
    if (!order) {
        return <main className="text-sm text-muted-foreground">Loading order…</main>;
    }

    return (
        <main>
            <OrderDetailsCard order={order} viewer="customer" />
            {error && (
                <p role="alert" className="mt-4 rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>
            )}
            <div className="mt-6 flex flex-wrap gap-2">
                {order.status === "pending" && (
                    <Button variant="destructive" onClick={() => setConfirming(true)}>
                        Cancel Order
                    </Button>
                )}
                <Link href="/customer-dashboard/my-orders">
                    <Button variant="outline">Back to My Orders</Button>
                </Link>
            </div>
            <ConfirmDialog
                open={confirming}
                title="Cancel this order?"
                description="This pending order will be cancelled and the vendor will no longer see it as awaiting a decision."
                confirmLabel="Cancel Order"
                busy={busy}
                onConfirm={() => void confirmCancel()}
                onCancel={() => setConfirming(false)}
            />
        </main>
    );
}
