import Link from "next/link";
import { Button } from "@/components/ui/button";
import { safeReturnTo } from "@/lib/subscriptions";

// Checkout was cancelled before payment — no Premium was activated and
// no successful transaction exists for that attempt. When the vendor
// came from the Add Menu page, the saved form draft is still in
// sessionStorage on that device and is restored there.
export default async function PaymentCancelPage({
    searchParams,
}: {
    searchParams: Promise<{ returnTo?: string | string[] }>;
}) {
    const params = await searchParams;
    const raw = Array.isArray(params.returnTo) ? params.returnTo[0] : params.returnTo;
    const returnTo = safeReturnTo(raw);
    const isAddMenuReturn = returnTo === "/vendor-dashboard/menu-items/new";

    return (
        <main className="mx-auto w-full max-w-xl p-6 text-center">
            <h1 className="text-2xl font-bold">Checkout cancelled</h1>
            <p className="mt-3 text-sm text-muted-foreground">
                You cancelled the Premium Checkout before paying, so Premium was <strong>not</strong> activated
                and no charge was made through that Checkout session. Your current plan is unchanged.
            </p>
            {isAddMenuReturn && (
                <p className="mt-3 text-sm text-muted-foreground">
                    Your entered menu information is still saved on this device — head back to the Add Menu page
                    to review it and retry whenever you are ready.
                </p>
            )}
            <div className="mt-6 flex flex-wrap justify-center gap-2">
                {isAddMenuReturn && (
                    <Link href="/vendor-dashboard/menu-items/new">
                        <Button className="h-10">Back to Add Menu</Button>
                    </Link>
                )}
                <Link href="/vendor-dashboard/subscription">
                    <Button variant={isAddMenuReturn ? "outline" : "default"} className="h-10">Back to Subscription</Button>
                </Link>
            </div>
        </main>
    );
}
