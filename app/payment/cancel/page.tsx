import Link from "next/link";
import { Button } from "@/components/ui/button";

// Checkout was cancelled before payment — no Premium was activated and
// no successful transaction exists for that attempt.
export default function PaymentCancelPage() {
    return (
        <main className="mx-auto w-full max-w-xl p-6 text-center">
            <h1 className="text-2xl font-bold">Checkout cancelled</h1>
            <p className="mt-3 text-sm text-muted-foreground">
                You cancelled the Premium Checkout before paying, so Premium was <strong>not</strong> activated
                and no charge was made through that Checkout session. Your current plan is unchanged.
            </p>
            <Link href="/vendor-dashboard/subscription" className="mt-6 inline-block">
                <Button className="h-10">Back to Subscription</Button>
            </Link>
        </main>
    );
}
