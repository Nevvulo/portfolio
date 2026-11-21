import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import type { ThemeMode } from "@/constants/theme";
import { THEME_OVERRIDE_KEY } from "@/lib/theme-boot";

const readOverride = (): ThemeMode | null => {
  try {
    const value = window.localStorage.getItem(THEME_OVERRIDE_KEY);
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null;
  }
};

// Server always renders "dark" (no window to read system preference from), so
// the client's first render must match that exactly to avoid a hydration
// mismatch. The correction to the real theme happens in useLayoutEffect —
// which runs before the browser paints — instead of useEffect, which runs
// after paint and was the source of the visible flash of the wrong theme on
// route transitions that remount this hook (e.g. Pages Router <-> App Router
// boundaries). The CSS tokens never flash: the head boot script has already
// set html[data-theme] by then.
export const useTheme = () => {
  const [theme, setTheme] = useState<ThemeMode>("dark");
  const [componentMounted, setComponentMounted] = useState(false);

  const setMode = useCallback((mode: ThemeMode) => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem("theme", mode);
    } catch {
      /* storage blocked */
    }
    setTheme(mode);
  }, []);

  // An explicit toggle is remembered as an override, which the boot script
  // applies before first paint and which wins over OS changes.
  const toggleTheme = () => {
    const next: ThemeMode = theme === "light" ? "dark" : "light";
    try {
      window.localStorage.setItem(THEME_OVERRIDE_KEY, next);
    } catch {
      /* storage blocked */
    }
    setMode(next);
  };

  useLayoutEffect(() => {
    if (typeof window === "undefined") return;
    // Same resolution as the boot script, so React agrees with html[data-theme]
    const systemLightMode = window.matchMedia?.("(prefers-color-scheme: light)").matches;
    setMode(readOverride() ?? (systemLightMode ? "light" : "dark"));
    setComponentMounted(true);
  }, [setMode]);

  // Follow live OS appearance changes unless the visitor picked a theme.
  useEffect(() => {
    const query = window.matchMedia?.("(prefers-color-scheme: dark)");
    if (!query) return;
    const onChange = (event: MediaQueryListEvent) => {
      if (readOverride()) return;
      setMode(event.matches ? "dark" : "light");
    };
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, [setMode]);

  return [theme, toggleTheme, componentMounted] as const;
};
