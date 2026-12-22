"use client";

import { Toaster } from "sonner";
import { useTheme } from "next-themes";

/** Global toast surface (Phase 6). Theme-aware via next-themes; toasts
 *  are for outcome feedback only — destructive actions still use
 *  confirmation dialogs, and inline role="alert" errors stay as the
 *  persistent, screen-reader-friendly record. */
export function AppToaster() {
    const { resolvedTheme } = useTheme();
    return (
        <Toaster
            position="top-right"
            theme={resolvedTheme === "dark" ? "dark" : "light"}
            richColors
            closeButton
            duration={4000}
            toastOptions={{ duration: 4000 }}
        />
    );
}
