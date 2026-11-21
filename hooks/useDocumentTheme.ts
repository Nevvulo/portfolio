import { useLayoutEffect } from "react";
import type { ThemeMode } from "@/constants/theme";

/**
 * Keeps `html[data-theme]` and `color-scheme` in sync with the React theme.
 * The head boot script (lib/theme-boot.ts) sets both before first paint; this
 * only takes over once `mounted` is true, so the SSR-default "dark" state
 * never overwrites a light boot.
 */
export function useDocumentTheme(mode: ThemeMode, mounted: boolean): void {
  useLayoutEffect(() => {
    if (!mounted) return;
    const root = document.documentElement;
    if (root.dataset.theme !== mode) root.dataset.theme = mode;
    if (root.style.colorScheme !== mode) root.style.colorScheme = mode;
  }, [mode, mounted]);
}
