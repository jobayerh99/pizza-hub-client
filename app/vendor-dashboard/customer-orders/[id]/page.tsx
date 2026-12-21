"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError } from "@/lib/api";
import { acceptOrder, getVendorOrder, rejectOrder, type Order } from "@/lib/orders";
import { OrderDetailsCard } from "@/components/orders/OrderDetailsCard";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

type Action = "accept" | "reject";

export default function VendorOrderDetailsPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    const router = useRouter();
    const [order, setOrder] = useState<Order | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [notFound, setNotFound] = useState(false);
    const [pendingAction, setPendingAction] = useState<Action | null>(null);
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        let cancelled = false;
        getVendorOrder(id)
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

    async function runAction() {
        if (!order || !pendingAction) return;
        setBusy(true);
        setError(null);
        try {
            const updated =
                pendingAction === "accept" ? await acceptOrder(order.id) : await rejectOrder(order.id);
            setOrder(updated);
            setPendingAction(null);
        } catch (err) {
            setPendingAction(null);
            setError(err instanceof ApiError ? err.message : "Could not update this order.");
        } finally {
            setBusy(false);
        }
    }

    if (notFound) {
        return (
            <main className="text-center">
                <h1 className="text-xl font-semibold">Order not found</h1>
                <p className="mt-2 text-sm text-muted-foreground">This order does not exist or is not for your items.</p>
                <Button variant="outline" className="mt-4" onClick={() => router.push("/vendor-dashboard/customer-orders")}>
                    Back to Customer Orders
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
            <OrderDetailsCard order={order} viewer="vendor" />
            {error && (
                <p role="alert" className="mt-4 rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>
            )}
            <div className="mt-6 flex flex-wrap gap-2">
                {order.status === "pending" && (
                    <>
                        <Button className="bg-green-600 hover:bg-green-700" onClick={() => setPendingAction("accept")}>
                            Accept Order
                        </Button>
                        <Button variant="destructive" onClick={() => setPendingAction("reject")}>
                            Reject Order
                        </Button>
                    </>
                )}
                <Button variant="outline" onClick={() => router.push("/vendor-dashboard/customer-orders")}>
                    Back to Customer Orders
                </Button>
            </div>
            <ConfirmDialog
                open={!!pendingAction}
                title={pendingAction === "accept" ? "Accept this order?" : "Reject this order?"}
                description="This decision is final — processed orders cannot be accepted or rejected again."
                confirmLabel={pendingAction === "accept" ? "Accept Order" : "Reject Order"}
                busy={busy}
                onConfirm={() => void runAction()}
                onCancel={() => setPendingAction(null)}
            />
        </main>
    );
}
