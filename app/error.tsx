"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
    return (
        <main className="mx-auto flex w-full max-w-xl flex-col items-center p-6 py-20 text-center">
            <h1 className="text-2xl font-bold">Something went wrong</h1>
            <p className="mt-3 text-sm text-muted-foreground">
                This page could not be loaded. Your account and orders are unaffected — please try again.
                If the problem keeps happening, return to the homepage.
            </p>
            <div className="mt-6 flex gap-2">
                <Button onClick={() => reset()} className="h-10">Try again</Button>
                <Link href="/">
                    <Button variant="outline" className="h-10">Go to Home</Button>
                </Link>
            </div>
        </main>
    );
}
