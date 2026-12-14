export type ThemeName = "dark" | "light";

const KEY = "sounding-theme";

export function themeBootScript(): string {
  return `try{var t=localStorage.getItem("${KEY}");if(t!=="light")t="dark";document.documentElement.dataset.theme=t;document.documentElement.style.colorScheme=t;}catch(e){}`;
}

export function readTheme(): ThemeName {
  if (typeof document === "undefined") return "dark";
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

export function applyTheme(theme: ThemeName) {
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", theme === "light" ? "#f5efe6" : "#221f1d");
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    // Private mode can block storage. The toggle still applies for this visit.
  }
  window.dispatchEvent(new Event("sounding-theme"));
}

export function toggleTheme() {
  applyTheme(readTheme() === "light" ? "dark" : "light");
}
