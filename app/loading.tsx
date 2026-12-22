export default function Loading() {
    return (
        <main className="mx-auto w-full max-w-7xl p-6" aria-busy="true" aria-label="Loading page">
            <div className="h-8 w-48 animate-pulse rounded-md bg-muted" />
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {["a", "b", "c", "d"].map((k) => (
                    <div key={k} className="h-28 animate-pulse rounded-xl border border-border bg-muted/60" />
                ))}
            </div>
            <div className="mt-6 h-64 animate-pulse rounded-xl border border-border bg-muted/60" />
            <p className="sr-only">Loading…</p>
        </main>
    );
}
