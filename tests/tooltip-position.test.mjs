import test from "node:test";
import assert from "node:assert/strict";
import { getTooltipPosition } from "../src/lib/tooltip-position.js";

test("tooltips stay inside the left and right edges of a narrow viewport", () => {
  const viewport = { width: 320, height: 600 };
  const bubble = { width: 260, height: 45 };
  for (const left of [0, 300]) {
    const position = getTooltipPosition({ left, width: 20, top: 30, bottom: 60 }, bubble, viewport);
    assert.ok(position.left >= 12);
    assert.ok(position.left + bubble.width <= viewport.width - 12);
  }
});

test("tooltips flip above a trigger near the bottom", () => {
  const position = getTooltipPosition(
    { left: 100, width: 40, top: 530, bottom: 570 },
    { width: 180, height: 60 },
    { width: 400, height: 600 },
  );
  assert.equal(position.above, true);
  assert.ok(position.top + 60 < 530);
});

test("a tooltip is clamped vertically when neither side has enough room", () => {
  const position = getTooltipPosition(
    { left: 100, width: 40, top: 90, bottom: 120 },
    { width: 180, height: 150 },
    { width: 400, height: 200 },
  );
  assert.ok(position.top >= 12);
  assert.ok(position.top + 150 <= 188);
});
