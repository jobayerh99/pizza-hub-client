export interface StatBarDatum {
    label: string;
    value: number;
}

/** Accessible horizontal bar chart over server-computed statistics.
 *  Values come from Express/MongoDB aggregations — nothing is derived
 *  from incomplete client-side lists or fabricated. Renders an honest
 *  empty state when every value is zero. */
export function StatBars({ title, data }: { title: string; data: StatBarDatum[] }) {
    const max = Math.max(0, ...data.map((d) => d.value));
    const total = data.reduce((sum, d) => sum + d.value, 0);

    return (
        <section className="rounded-xl border border-border bg-card p-5" aria-labelledby={`chart-${title.replace(/\s+/g, "-").toLowerCase()}`}>
            <h3 id={`chart-${title.replace(/\s+/g, "-").toLowerCase()}`} className="text-base font-semibold">{title}</h3>
            {total === 0 ? (
                <p className="mt-3 text-sm text-muted-foreground">No data yet — values will appear here as activity grows.</p>
            ) : (
                <ul className="mt-4 flex flex-col gap-3">
                    {data.map((datum) => (
                        <li key={datum.label} className="text-sm">
                            <span className="flex items-center justify-between gap-3">
                                <span className="text-muted-foreground">{datum.label}</span>
                                <span className="font-medium" aria-label={`${datum.label}: ${datum.value}`}>
                                    {datum.value}
                                </span>
                            </span>
                            <span className="mt-1 block h-2.5 overflow-hidden rounded-full bg-muted" role="img" aria-label={`${datum.label} ${datum.value} of ${max}`}>
                                <span
                                    className="block h-full rounded-full bg-primary transition-[width] duration-500"
                                    style={{ width: `${max > 0 ? Math.max(4, Math.round((datum.value / max) * 100)) : 0}%` }}
                                />
                            </span>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
