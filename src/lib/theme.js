export function toggleTheme({ root = document.documentElement, storage = localStorage } = {}) {
  const dark = !root.classList.contains("dark");
  root.classList.toggle("dark", dark);
  storage.setItem("theme", dark ? "dark" : "light");
  return dark;
}
