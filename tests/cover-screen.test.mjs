import test from "node:test";
import assert from "node:assert/strict";
import { isCoverKeyboard, isCoverViewport, updateCoverScreen } from "../src/lib/cover-screen.js";

test("cover profiles use CSS viewport dimensions rather than physical display pixels", () => {
  for (const [width, height] of [
    [360, 374],
    [320, 340],
    [384, 400],
  ])
    assert.equal(isCoverViewport({ width, height }), true);
  for (const [width, height] of [
    [720, 748],
    [390, 844],
    [360, 640],
    [320, 480],
    [844, 390],
    [1440, 900],
  ])
    assert.equal(isCoverViewport({ width, height }), false);
});

test("a normal phone does not turn into a cover screen when its keyboard shrinks the viewport", () => {
  const phone = updateCoverScreen(null, { width: 390, height: 844 });
  assert.equal(updateCoverScreen(phone, { width: 390, height: 374, editing: true }).cover, false);
  assert.equal(updateCoverScreen(null, { width: 390, height: 374, editing: true }).cover, false);
});

test("cover mode survives keyboard height changes and exits when the display unfolds", () => {
  const cover = updateCoverScreen(null, { width: 360, height: 374 });
  assert.equal(updateCoverScreen(cover, { width: 360, height: 170, editing: true }).cover, true);
  assert.equal(updateCoverScreen(cover, { width: 360, height: 832, editing: true }).cover, false);
  assert.equal(updateCoverScreen(cover, { width: 412, height: 430, editing: true }).cover, false);
  assert.equal(updateCoverScreen(cover, { width: 768, height: 900 }).cover, false);
});

test("folding and invalid resize samples preserve a usable profile", () => {
  const phone = updateCoverScreen(null, { width: 412, height: 915 });
  const folded = updateCoverScreen(phone, { width: 360, height: 374 });
  assert.equal(folded.cover, true);
  assert.equal(updateCoverScreen(folded, { width: 0, height: 0 }), folded);
  assert.equal(updateCoverScreen(folded, { width: 390, height: 844 }).cover, false);
});

test("blur before the keyboard finishes closing does not briefly switch profiles", () => {
  const phone = updateCoverScreen(null, { width: 390, height: 844 });
  const phoneTyping = updateCoverScreen(phone, { width: 390, height: 374, editing: true });
  assert.equal(updateCoverScreen(phoneTyping, { width: 390, height: 374 }).cover, false);
  assert.equal(updateCoverScreen(phoneTyping, { width: 390, height: 844 }).cover, false);
  const cover = updateCoverScreen(null, { width: 360, height: 374 });
  const coverTyping = updateCoverScreen(cover, { width: 360, height: 170, editing: true });
  assert.equal(updateCoverScreen(coverTyping, { width: 360, height: 170 }).cover, true);
  assert.equal(updateCoverScreen(coverTyping, { width: 360, height: 374 }).cover, true);
});

test("cover keyboard chrome changes only after a real viewport shrink and persists through blur", () => {
  const cover = updateCoverScreen(null, { width: 360, height: 374 });
  const focused = updateCoverScreen(cover, { width: 360, height: 374, editing: true });
  assert.equal(isCoverKeyboard(focused, { height: 374 }), false);
  assert.equal(isCoverKeyboard(focused, { height: 295 }), false);
  assert.equal(isCoverKeyboard(focused, { height: 294 }), true);
  const typing = updateCoverScreen(focused, { width: 360, height: 220, editing: true });
  assert.equal(isCoverKeyboard(typing, { height: 220 }), true);
  const blurred = updateCoverScreen(typing, { width: 360, height: 220 });
  assert.equal(isCoverKeyboard(blurred, { height: 220 }), true);
  const closing = updateCoverScreen(blurred, { width: 360, height: 300 });
  assert.equal(isCoverKeyboard(closing, { height: 300, open: true }), true);
  const restored = updateCoverScreen(closing, { width: 360, height: 374 });
  assert.equal(isCoverKeyboard(restored, { height: 374 }), false);
  assert.equal(isCoverKeyboard(typing, { height: 220, scale: 1.5 }), false);
});
