import { useCallback, useEffect, useState } from "react";

const THEME_KEY = "app-theme";

const normalizeTheme = (value) => (value === "light" ? "light" : "dark");

const getStoredTheme = () => {
  if (typeof window === "undefined") {
    return "dark";
  }

  return normalizeTheme(window.localStorage.getItem(THEME_KEY));
};

export default function useAppTheme() {
  const [theme, setThemeState] = useState(getStoredTheme);

  const setTheme = useCallback((nextTheme) => {
    setThemeState((prevTheme) => {
      const resolvedTheme =
        typeof nextTheme === "function" ? nextTheme(prevTheme) : nextTheme;
      const normalizedTheme = normalizeTheme(resolvedTheme);

      if (typeof window !== "undefined") {
        window.localStorage.setItem(THEME_KEY, normalizedTheme);
        if (typeof window.CustomEvent === "function") {
          window.dispatchEvent(
            new CustomEvent("app-theme:updated", {
              detail: { theme: normalizedTheme },
            }),
          );
        }
      }

      return normalizedTheme;
    });
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prevTheme) => (prevTheme === "dark" ? "light" : "dark"));
  }, [setTheme]);

  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key === THEME_KEY) {
        setThemeState(normalizeTheme(event.newValue));
      }
    };

    const handleThemeUpdated = (event) => {
      setThemeState(normalizeTheme(event?.detail?.theme));
    };

    window.addEventListener("storage", handleStorage);
    window.addEventListener("app-theme:updated", handleThemeUpdated);

    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("app-theme:updated", handleThemeUpdated);
    };
  }, []);

  return { theme, setTheme, toggleTheme, isDark: theme === "dark" };
}
