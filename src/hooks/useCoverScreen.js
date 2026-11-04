import { useLayoutEffect, useSyncExternalStore } from "react";
import { isCoverKeyboard, updateCoverScreen } from "@/lib/cover-screen";

let state = null;
let stopListening = null;
let editorScrollFrame = 0;
const subscribers = new Set();
const editableSelector =
  'textarea, input:not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]):not([type="range"]):not([type="color"]), [contenteditable="true"], [contenteditable=""]';

function activeEditor() {
  const active = document.activeElement;
  return active?.matches(editableSelector) ? active : active?.closest('[contenteditable="true"]');
}

function revealEditor() {
  cancelAnimationFrame(editorScrollFrame);
  editorScrollFrame = requestAnimationFrame(() => {
    editorScrollFrame = requestAnimationFrame(() => {
      if (document.documentElement.dataset.coverKeyboard !== "true") return;
      const editor = activeEditor();
      if (!editor) return;
      editor.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
      const top =
        Math.max(
          document.querySelector(".workspace-header")?.getBoundingClientRect().bottom || 0,
          window.visualViewport?.offsetTop || 0,
        ) + 8;
      const offset = editor.getBoundingClientRect().top - top;
      if (offset < 0) window.scrollBy({ top: offset, behavior: "instant" });
    });
  });
}

function viewport() {
  const width = document.documentElement.clientWidth || window.innerWidth;
  const height = Math.max(window.innerHeight, document.documentElement.clientHeight);
  const visual = window.visualViewport;
  const editing =
    Boolean(activeEditor()) ||
    Boolean(visual && height - visual.height > 100 && visual.scale === 1);
  return { width, height, editing };
}

function syncDocument(cover) {
  const root = document.documentElement;
  if (cover) {
    root.dataset.coverScreen = "true";
    const visual = window.visualViewport;
    const height = visual?.scale === 1 ? visual.height : window.innerHeight;
    const top = visual?.scale === 1 ? visual.offsetTop : 0;
    root.style.setProperty("--cover-viewport-height", `${height}px`);
    root.style.setProperty("--cover-viewport-top", `${top}px`);
    const keyboard = isCoverKeyboard(state, {
      height,
      scale: visual?.scale || 1,
      open: root.dataset.coverKeyboard === "true",
    });
    if (keyboard) {
      const opening = root.dataset.coverKeyboard !== "true";
      root.dataset.coverKeyboard = "true";
      if (opening) revealEditor();
    } else {
      delete root.dataset.coverKeyboard;
      cancelAnimationFrame(editorScrollFrame);
    }
  } else {
    delete root.dataset.coverScreen;
    delete root.dataset.coverKeyboard;
    cancelAnimationFrame(editorScrollFrame);
    root.style.removeProperty("--cover-viewport-height");
    root.style.removeProperty("--cover-viewport-top");
  }
}

function refresh() {
  const before = state?.cover;
  state = updateCoverScreen(state, viewport());
  syncDocument(state.cover);
  if (before !== state.cover) subscribers.forEach((notify) => notify());
}

function getSnapshot() {
  if (!stopListening) state = updateCoverScreen(state, viewport());
  return Boolean(state?.cover);
}

function subscribe(notify) {
  subscribers.add(notify);
  if (!stopListening) {
    window.addEventListener("resize", refresh);
    window.addEventListener("orientationchange", refresh);
    window.visualViewport?.addEventListener("resize", refresh);
    window.visualViewport?.addEventListener("scroll", refresh);
    document.addEventListener("focusin", refresh);
    document.addEventListener("focusout", refresh);
    stopListening = () => {
      window.removeEventListener("resize", refresh);
      window.removeEventListener("orientationchange", refresh);
      window.visualViewport?.removeEventListener("resize", refresh);
      window.visualViewport?.removeEventListener("scroll", refresh);
      document.removeEventListener("focusin", refresh);
      document.removeEventListener("focusout", refresh);
    };
    refresh();
  }
  return () => {
    subscribers.delete(notify);
    if (!subscribers.size) {
      stopListening?.();
      stopListening = null;
      syncDocument(false);
    }
  };
}

export default function useCoverScreen() {
  const cover = useSyncExternalStore(subscribe, getSnapshot, () => false);
  useLayoutEffect(() => syncDocument(cover), [cover]);
  return cover;
}
