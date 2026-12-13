import { useSyncExternalStore } from "react";

export type Theme = "dark" | "light";

function getTheme(): Theme {
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

export function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem("marketing.theme", theme);
  } catch {
    // The visual preference still works when browser storage is unavailable.
  }
  window.dispatchEvent(new Event("marketing-theme-change"));
}

function subscribe(callback: () => void) {
  function sync(event: StorageEvent) {
    if (event.key !== "marketing.theme") return;
    document.documentElement.dataset.theme = event.newValue === "light" ? "light" : "dark";
    callback();
  }
  window.addEventListener("storage", sync);
  window.addEventListener("marketing-theme-change", callback);
  return () => {
    window.removeEventListener("storage", sync);
    window.removeEventListener("marketing-theme-change", callback);
  };
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, getTheme, () => "dark" as Theme);

  function toggleTheme() {
    const next: Theme = getTheme() === "light" ? "dark" : "light";
    applyTheme(next);
  }

  return { theme, toggleTheme };
}
