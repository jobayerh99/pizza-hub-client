import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
    return (
        <main className="mx-auto flex w-full max-w-xl flex-col items-center p-6 py-20 text-center">
            <p aria-hidden="true" className="text-5xl">🍕</p>
            <h1 className="mt-4 text-2xl font-bold">Page not found</h1>
            <p className="mt-3 text-sm text-muted-foreground">
                The page you are looking for does not exist or may have moved.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
                <Link href="/">
                    <Button className="h-10">Go to Home</Button>
                </Link>
                <Link href="/browse-menu">
                    <Button variant="outline" className="h-10">Browse Menu</Button>
                </Link>
            </div>
        </main>
    );
}
