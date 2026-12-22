"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Visible light/dark toggle. System preference remains the default
 *  (ThemeProvider defaultTheme="system"); toggling persists the choice. */
export function ThemeToggle() {
    const { resolvedTheme, setTheme } = useTheme();
    const [mounted, setMounted] = useState(false);

    useEffect(() => setMounted(true), []);

    const isDark = mounted && resolvedTheme === "dark";

    return (
        <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Toggle dark mode"
            title="Toggle dark mode"
            onClick={() => setTheme(isDark ? "light" : "dark")}
        >
            {mounted && isDark ? <Sun className="h-4 w-4" /> : <span className="flex h-4 w-4 items-center justify-center"><Moon className="h-4 w-4" /></span>}
        </Button>
    );
}
