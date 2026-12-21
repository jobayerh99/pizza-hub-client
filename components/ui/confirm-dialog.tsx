"use client";

import { Button } from "@/components/ui/button";

interface ConfirmDialogProps {
    open: boolean;
    title: string;
    description: string;
    confirmLabel: string;
    busy?: boolean;
    onConfirm: () => void;
    onCancel: () => void;
    children?: React.ReactNode;
}

/** Minimal accessible confirmation modal (no dialog primitive installed). */
export function ConfirmDialog({
    open,
    title,
    description,
    confirmLabel,
    busy = false,
    onConfirm,
    onCancel,
    children,
}: ConfirmDialogProps) {
    if (!open) return null;
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="presentation">
            <div
                role="alertdialog"
                aria-modal="true"
                aria-label={title}
                className="w-full max-w-md rounded-xl bg-background p-6 shadow-lg"
            >
                <h2 className="text-lg font-semibold">{title}</h2>
                <p className="mt-2 text-sm text-muted-foreground">{description}</p>
                {children}
                <div className="mt-6 flex justify-end gap-2">
                    <Button type="button" variant="outline" onClick={onCancel} disabled={busy}>
                        Cancel
                    </Button>
                    <Button type="button" variant="destructive" onClick={onConfirm} disabled={busy}>
                        {busy ? "Working…" : confirmLabel}
                    </Button>
                </div>
            </div>
        </div>
    );
}
