// Add Menu form draft persistence across the Stripe Checkout redirect.
//
// The draft lives in sessionStorage (per authenticated vendor, expiring
// after 24h) and stores only text fields + already-uploaded ImgBB image
// URLs. Browser File objects cannot survive a redirect, so when a Free
// vendor at the limit starts Checkout, the form first uploads its files
// via POST /vendor/menu-items/images and stores the returned URLs here;
// on return the form restores fields and submits those URLs (the backend
// only accepts ImgBB-hosted URLs for this path). No tokens, secrets, or
// payment data are ever stored. The draft is cleared only after a
// successful menu creation, an explicit discard, or expiry.

export interface MenuDraft {
    itemName: string;
    category: string;
    description: string;
    price: string;
    location: string;
    imageUrls: string[];
}

const KEY_PREFIX = "pizzahub:add-menu-draft:";
const TTL_MS = 24 * 60 * 60 * 1000;

function keyFor(userId: string) {
    return `${KEY_PREFIX}${userId}`;
}

export function saveMenuDraft(userId: string, draft: MenuDraft): void {
    try {
        sessionStorage.setItem(
            keyFor(userId),
            JSON.stringify({ savedAt: Date.now(), draft })
        );
    } catch {
        // Storage unavailable (private mode/quota): draft simply won't persist.
    }
}

export function loadMenuDraft(userId: string): MenuDraft | null {
    try {
        const raw = sessionStorage.getItem(keyFor(userId));
        if (!raw) return null;
        const parsed = JSON.parse(raw) as { savedAt?: unknown; draft?: Partial<MenuDraft> };
        if (
            typeof parsed.savedAt !== "number" ||
            Date.now() - parsed.savedAt > TTL_MS ||
            !parsed.draft ||
            typeof parsed.draft !== "object"
        ) {
            clearMenuDraft(userId);
            return null;
        }
        const d = parsed.draft;
        return {
            itemName: typeof d.itemName === "string" ? d.itemName : "",
            category: typeof d.category === "string" ? d.category : "",
            description: typeof d.description === "string" ? d.description : "",
            price: typeof d.price === "string" ? d.price : "",
            location: typeof d.location === "string" ? d.location : "",
            imageUrls: Array.isArray(d.imageUrls)
                ? d.imageUrls.filter((u): u is string => typeof u === "string" && u.startsWith("https://"))
                : [],
        };
    } catch {
        return null;
    }
}

export function clearMenuDraft(userId: string): void {
    try {
        sessionStorage.removeItem(keyFor(userId));
    } catch {
        // ignore
    }
}
