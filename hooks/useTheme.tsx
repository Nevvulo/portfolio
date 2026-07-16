import { useCallback, useLayoutEffect, useState } from "react";

// Server always renders "dark" (no window to read system preference from), so
// the client's first render must match that exactly to avoid a hydration
// mismatch. The correction to the real system theme happens in
// useLayoutEffect — which runs before the browser paints — instead of
// useEffect, which runs after paint and was the source of the visible flash
// of the wrong theme on route transitions that remount this hook (e.g.
// Pages Router <-> App Router boundaries).
export const useTheme = () => {
  const [theme, setTheme] = useState("dark");
  const [componentMounted, setComponentMounted] = useState(false);

  const setMode = useCallback((mode: string) => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem("theme", mode);
    setTheme(mode);
  }, []);

  const toggleTheme = () => {
    if (theme === "light") {
      setMode("dark");
    } else {
      setMode("light");
    }
  };

  useLayoutEffect(() => {
    if (typeof window === "undefined") return;
    const systemDarkMode = window.matchMedia?.("(prefers-color-scheme: dark)").matches;

    if (systemDarkMode) {
      setComponentMounted(true);
      setMode("dark");
      return;
    }
    setMode("light");
    setComponentMounted(true);
  }, [setMode]);

  return [theme, toggleTheme, componentMounted];
};
