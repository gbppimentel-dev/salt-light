import test from "node:test";
import assert from "node:assert/strict";
import { toggleTheme } from "../src/lib/theme.js";

function environment(dark = false) {
  const classes = new Set(dark ? ["dark", "login-viewport"] : ["login-viewport"]);
  const saved = new Map();
  return {
    classes,
    saved,
    root: {
      classList: {
        contains: (name) => classes.has(name),
        toggle(name, enabled) {
          if (enabled) classes.add(name);
          else classes.delete(name);
        },
      },
    },
    storage: { setItem: (key, value) => saved.set(key, value) },
  };
}

test("changing theme updates the document and saved preference together", () => {
  const view = environment();
  assert.equal(toggleTheme(view), true);
  assert.equal(view.classes.has("dark"), true);
  assert.equal(view.saved.get("theme"), "dark");
  assert.equal(view.classes.has("login-viewport"), true);
});

test("separate controls read the current theme instead of stale component state", () => {
  const view = environment(true);
  assert.equal(toggleTheme(view), false);
  assert.equal(view.saved.get("theme"), "light");
  assert.equal(toggleTheme(view), true);
  assert.equal(view.saved.get("theme"), "dark");
  assert.equal(toggleTheme(view), false);
  assert.equal(view.classes.has("dark"), false);
});
