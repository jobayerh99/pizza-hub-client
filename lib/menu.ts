export const MENU_CATEGORIES = [
    "Classic Pizzas",
    "Vegetarian Pizzas",
    "Meat Lovers",
    "Specialty / Gourmet Pizzas",
    "Sides & Appetizers",
    "Beverages & Desserts",
] as const;

export type MenuCategory = (typeof MENU_CATEGORIES)[number];
export type MenuStatus = "pending" | "approved" | "rejected" | "inactive";

export interface MenuVendorSummary {
    id: string;
    name: string | null;
    businessName: string | null;
    image: string | null;
    isPremium: boolean;
}

export interface MenuItem {
    id: string;
    vendorId: string;
    itemName: string;
    category: string;
    description: string;
    price: number;
    location: string;
    images: string[];
    status: MenuStatus;
    isAvailable: boolean;
    isFeatured?: boolean;
    featuredAt?: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    approvedAt: string | null;
    rejectedAt: string | null;
    rejectionReason: string | null;
    vendor: MenuVendorSummary | null;
}

export interface MenuListResponse {
    items: MenuItem[];
    featuredCount?: number;
    featuredLimit?: number;
    pagination?: { page: number; limit: number; total: number; totalPages: number };
}

export const MAX_MENU_IMAGES = 5;
export const MAX_MENU_IMAGE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function formatPrice(price: number): string {
    return `$${price.toFixed(2)}`;
}

export function vendorDisplayName(item: MenuItem): string {
    return item.vendor?.businessName || item.vendor?.name || "PizzaHub Vendor";
}
