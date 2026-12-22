import { apiRequest } from "@/lib/api";

export interface ProfileUser {
    id: string;
    name: string | null;
    email: string | null;
    image: string | null;
    role: string | null;
    isBlocked: boolean;
    businessName: string | null;
    subscriptionPlan: string;
    subscriptionExpiresAt: string | null;
    createdAt: string | null;
}

export interface ProfileUpdate {
    name?: string;
    businessName?: string | null;
    image?: string | null;
}

/** Current user's profile from Express (JWT subject + MongoDB lookup —
 *  identity is never supplied by the client). */
export async function getProfile(): Promise<ProfileUser> {
    const data = await apiRequest<{ user: ProfileUser }>("/profile");
    return data.user;
}

/** Update only allowlisted fields. Protected fields (email, role,
 *  subscription, blocked, Stripe references) are rejected by Express. */
export async function updateProfile(update: ProfileUpdate): Promise<ProfileUser> {
    const data = await apiRequest<{ user: ProfileUser }>("/profile", {
        method: "PATCH",
        body: update,
    });
    return data.user;
}

/** Upload a profile image through Express/ImgBB (key stays server-side).
 *  Does not save by itself — PATCH the returned URL via updateProfile. */
export async function uploadProfileImage(file: File): Promise<string> {
    const form = new FormData();
    form.append("image", file);
    const data = await apiRequest<{ url: string }>("/profile/image", {
        method: "POST",
        body: form,
    });
    return data.url;
}

/** Tell the global Navbar to refetch the trusted Express user so the
 *  avatar/name update immediately after a profile save. */
export function notifyProfileUpdated() {
    window.dispatchEvent(new Event("pizzahub-profile-updated"));
}
