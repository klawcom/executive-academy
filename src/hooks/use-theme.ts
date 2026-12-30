import { useCallback, useEffect, useState } from "react";

export type AppTheme = "glass" | "dark";
export const THEME_STORAGE_KEY = "ea-theme";

/** Runs before first paint so the saved theme never flashes. */
export const THEME_BOOT_SCRIPT = `try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");if(t==="dark")document.documentElement.classList.add("dark")}catch(e){}`;

export function applyTheme(theme: AppTheme) {
  document.documentElement.classList.toggle("dark", theme === "dark");
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Storage can be unavailable (private mode); the theme still applies for this visit.
  }
  window.dispatchEvent(new CustomEvent("ea-theme", { detail: theme }));
}

export function useTheme(): { theme: AppTheme; setTheme: (theme: AppTheme) => void } {
  const [theme, setThemeState] = useState<AppTheme>("glass");

  useEffect(() => {
    setThemeState(document.documentElement.classList.contains("dark") ? "dark" : "glass");
    const onChange = (event: Event) => setThemeState((event as CustomEvent<AppTheme>).detail);
    window.addEventListener("ea-theme", onChange);
    return () => window.removeEventListener("ea-theme", onChange);
  }, []);

  const setTheme = useCallback((next: AppTheme) => applyTheme(next), []);
  return { theme, setTheme };
}
