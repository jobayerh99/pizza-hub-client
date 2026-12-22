"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { ApiError } from "@/lib/api";
import {
    getProfile,
    notifyProfileUpdated,
    updateProfile,
    uploadProfileImage,
    type ProfileUser,
} from "@/lib/profile";
import { Button } from "@/components/ui/button";

const inputClass =
    "w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";
const readOnlyClass =
    "w-full rounded-md border border-input bg-muted/50 px-3 py-2 text-sm text-muted-foreground";

export default function ProfileSettingsPage() {
    const router = useRouter();
    const { data: session, isPending: sessionPending } = authClient.useSession();
    const [profile, setProfile] = useState<ProfileUser | null>(null);
    const [name, setName] = useState("");
    const [businessName, setBusinessName] = useState("");
    const [imageUrl, setImageUrl] = useState<string | null>(null);
    const [file, setFile] = useState<File | null>(null);
    const [preview, setPreview] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const userId = session?.user?.id;

    useEffect(() => {
        if (sessionPending) return;
        if (!userId) {
            router.replace("/sign-in?callbackUrl=/profile/settings");
            return;
        }
        let cancelled = false;
        getProfile()
            .then((p) => {
                if (cancelled) return;
                setProfile(p);
                setName(p.name ?? "");
                setBusinessName(p.businessName ?? "");
                setImageUrl(p.image);
            })
            .catch((err: unknown) => {
                if (!cancelled) {
                    setError(err instanceof ApiError ? err.message : "Could not load your profile.");
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [sessionPending, userId, router]);

    function applyProfile(p: ProfileUser) {
        setProfile(p);
        setName(p.name ?? "");
        setBusinessName(p.businessName ?? "");
        setImageUrl(p.image);
        setFile(null);
        setPreview(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
    }

    function handleCancel() {
        if (!profile) return;
        applyProfile(profile);
        setError(null);
        toast.info("Changes discarded.", { id: "profile-cancel" });
    }

    function handleFileChange(next: File | null) {
        setFile(next);
        if (preview) URL.revokeObjectURL(preview);
        setPreview(next ? URL.createObjectURL(next) : null);
    }

    async function handleSave() {
        setSaving(true);
        setError(null);
        try {
            let image = imageUrl;
            if (file) {
                image = await uploadProfileImage(file);
                toast.success("Profile image uploaded.", { id: "profile-image" });
            }
            const update: { name: string; image: string | null; businessName?: string | null } = {
                name: name.trim(),
                image,
            };
            if (profile?.role === "vendor") {
                update.businessName = businessName.trim() || null;
            }
            const updated = await updateProfile(update);
            applyProfile(updated);
            notifyProfileUpdated();
            toast.success("Profile updated.", { id: "profile-save" });
        } catch (err) {
            const message = err instanceof ApiError ? err.message : "Could not save your profile. Please try again.";
            setError(message);
            toast.error(message, { id: "profile-save-error" });
        } finally {
            setSaving(false);
        }
    }

    if (sessionPending || loading) {
        return <main className="mx-auto w-full max-w-2xl p-6 text-sm text-muted-foreground">Loading profile…</main>;
    }

    const dashboardPath =
        profile?.role === "vendor"
            ? "/vendor-dashboard"
            : profile?.role === "admin"
              ? "/admin-dashboard"
              : "/customer-dashboard";

    return (
        <main className="mx-auto w-full max-w-2xl p-6">
            <h1 className="text-2xl font-bold">Profile Settings</h1>
            <p className="mt-1 text-sm text-muted-foreground">
                Update your name{profile?.role === "vendor" ? ", business name" : ""} and profile image. Email,
                role{profile?.role === "vendor" ? " and subscription" : ""} are protected and cannot be changed here.
            </p>

            {error && (
                <p role="alert" className="mt-4 rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>
            )}

            <section className="mt-6 flex flex-col gap-4 rounded-xl border border-border bg-card p-5" aria-label="Profile information">
                <div className="flex items-center gap-4">
                    {preview || imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={preview ?? imageUrl ?? ""} alt="Profile" className="h-20 w-20 rounded-full object-cover" />
                    ) : (
                        <span className="flex h-20 w-20 items-center justify-center rounded-full bg-primary text-2xl font-bold text-primary-foreground" aria-hidden="true">
                            {(name || profile?.name || "?").slice(0, 1).toUpperCase()}
                        </span>
                    )}
                    <div className="flex flex-col gap-2">
                        <label className="text-sm font-medium" htmlFor="profile-image-input">
                            Profile image
                        </label>
                        <input
                            id="profile-image-input"
                            ref={fileInputRef}
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            className="text-sm"
                            onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
                        />
                        <p className="text-xs text-muted-foreground">JPEG, PNG or WebP, up to 5 MB. Uploaded on Save.</p>
                        {(imageUrl || preview) && (
                            <Button
                                type="button"
                                variant="outline"
                                className="h-8 w-fit px-3 text-xs"
                                onClick={() => { setImageUrl(null); handleFileChange(null); }}
                            >
                                Remove image
                            </Button>
                        )}
                    </div>
                </div>

                <label className="flex flex-col gap-1 text-sm font-medium">
                    Full name
                    <input value={name} onChange={(e) => setName(e.target.value)} className={inputClass} autoComplete="name" maxLength={120} />
                </label>

                {profile?.role === "vendor" && (
                    <label className="flex flex-col gap-1 text-sm font-medium">
                        Business name
                        <input value={businessName} onChange={(e) => setBusinessName(e.target.value)} className={inputClass} autoComplete="organization" maxLength={120} placeholder="Optional" />
                    </label>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                        <p className="text-sm font-medium">Email (read-only)</p>
                        <p className={`${readOnlyClass} mt-1`} aria-readonly="true">{profile?.email ?? "—"}</p>
                    </div>
                    <div>
                        <p className="text-sm font-medium">Role (read-only)</p>
                        <p className={`${readOnlyClass} mt-1 capitalize`} aria-readonly="true">{profile?.role ?? "—"}</p>
                    </div>
                </div>

                {profile?.role === "vendor" && (
                    <div className="rounded-lg bg-muted/50 p-3 text-sm">
                        <p>
                            <span className="font-medium capitalize">{profile.subscriptionPlan}</span> plan
                            {profile.subscriptionExpiresAt
                                ? ` — expires ${new Date(profile.subscriptionExpiresAt).toLocaleDateString()}`
                                : ""}
                        </p>
                        <Link href="/vendor-dashboard/subscription" className="text-primary underline">
                            Manage subscription
                        </Link>
                    </div>
                )}

                <div className="flex flex-wrap gap-2">
                    <Button onClick={() => void handleSave()} disabled={saving || !name.trim()} className="h-10">
                        {saving ? "Saving…" : "Save changes"}
                    </Button>
                    <Button type="button" variant="outline" onClick={handleCancel} disabled={saving} className="h-10">
                        Cancel / reset
                    </Button>
                    <Link href={dashboardPath}>
                        <Button type="button" variant="outline" className="h-10">Go to Dashboard</Button>
                    </Link>
                </div>
            </section>
        </main>
    );
}
