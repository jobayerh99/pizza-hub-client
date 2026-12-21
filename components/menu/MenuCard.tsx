import Image from "next/image";
import Link from "next/link";
import { formatPrice, vendorDisplayName, type MenuItem } from "@/lib/menu";
import { Button } from "@/components/ui/button";

export function MenuCard({ item }: { item: MenuItem }) {
    const image = item.images[0];
    return (
        <article className="overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-sm transition hover:shadow-md">
            <div className="relative aspect-[4/3] bg-muted">
                {image ? (
                    <Image
                        src={image}
                        alt={item.itemName}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-cover"
                        unoptimized={false}
                    />
                ) : (
                    <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                        No image
                    </div>
                )}
                {item.vendor?.isPremium && (
                    <span className="absolute left-3 top-3 rounded-full bg-amber-500 px-2.5 py-1 text-xs font-semibold text-white shadow">
                        Premium
                    </span>
                )}
            </div>
            <div className="flex flex-col gap-2 p-4">
                <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold leading-tight">{item.itemName}</h3>
                    <span className="font-bold text-primary">{formatPrice(item.price)}</span>
                </div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">{item.category}</p>
                <p className="text-sm text-muted-foreground">
                    {item.location} · {vendorDisplayName(item)}
                </p>
                <Link href={`/menu/${item.id}`} className="mt-2">
                    <Button variant="outline" className="h-9 w-full">
                        View Details
                    </Button>
                </Link>
            </div>
        </article>
    );
}
