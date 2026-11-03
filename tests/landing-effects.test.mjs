import test from "node:test";
import assert from "node:assert/strict";
import { startLandingEffects } from "../src/lib/landing-effects.js";

function createHarness(finePointer = true) {
  const view = new EventTarget();
  const document = new EventTarget();
  const pointer = Object.assign(new EventTarget(), { matches: finePointer });
  const frames = new Map();
  const animations = [];
  const cursor = { style: {} };
  let nextFrame = 0;
  let time = 0;
  document.defaultView = view;
  view.matchMedia = () => pointer;
  view.requestAnimationFrame = (callback) => {
    frames.set(++nextFrame, callback);
    return nextFrame;
  };
  view.cancelAnimationFrame = (id) => frames.delete(id);
  const bursts = Array.from({ length: 4 }, () => ({
    style: {},
    children: Array.from({ length: 8 }, () => ({
      animate() {
        const animation = {
          active: false,
          cancel() {
            this.active = false;
          },
          play() {
            this.active = true;
          },
        };
        animations.push(animation);
        return animation;
      },
    })),
  }));
  const stop = startLandingEffects({
    ownerDocument: document,
    querySelector: () => cursor,
    querySelectorAll: () => bursts,
  });
  return {
    view,
    document,
    pointer,
    frames,
    animations,
    cursor,
    stop,
    fire(type, properties = {}, target = view) {
      target.dispatchEvent(
        Object.assign(new Event(type), { pointerType: "mouse", button: 0, ...properties }),
      );
    },
    tick(milliseconds = 1000 / 60) {
      time += milliseconds;
      const callbacks = [...frames.values()];
      frames.clear();
      callbacks.forEach((callback) => callback(time));
    },
  };
}

test("pointer bursts share one frame and stop scheduling when the cursor settles", () => {
  const harness = createHarness();
  try {
    for (let i = 0; i < 1000; i++) harness.fire("pointermove", { clientX: i, clientY: i / 2 });
    assert.equal(harness.frames.size, 1);
    for (let i = 0; i < 120 && harness.frames.size; i++) harness.tick();
    assert.equal(harness.frames.size, 0);
    assert.equal(harness.cursor.style.transform, "translate3d(999px, 499.5px, 0) scale(1)");
    assert.equal(harness.cursor.style.opacity, "1");
  } finally {
    harness.stop();
  }
});

test("rapid clicks reuse a bounded particle pool", () => {
  const harness = createHarness();
  try {
    for (let i = 0; i < 100; i++) harness.fire("pointerdown", { clientX: i, clientY: i });
    assert.equal(harness.animations.length, 32);
    assert.equal(harness.frames.size, 0);
  } finally {
    harness.stop();
  }
  assert.ok(harness.animations.every((animation) => !animation.active));
});

test("touch and coarse pointers do not schedule cursor or click animations", () => {
  const harness = createHarness(false);
  try {
    harness.fire("pointermove", { clientX: 20, clientY: 30 });
    harness.fire("pointerdown", { clientX: 20, clientY: 30 });
    harness.fire("change", { matches: true }, harness.pointer);
    harness.fire("pointermove", { pointerType: "touch", clientX: 20, clientY: 30 });
    harness.fire("pointerdown", { pointerType: "touch", clientX: 20, clientY: 30 });
    assert.equal(harness.frames.size, 0);
    assert.equal(harness.animations.length, 0);
  } finally {
    harness.stop();
  }
});

test("hidden tabs and unmounted pages cancel work and detach pointer listeners", () => {
  const harness = createHarness();
  harness.fire("pointermove", { clientX: 10, clientY: 20 });
  harness.fire("pointerdown", { clientX: 10, clientY: 20 });
  harness.document.hidden = true;
  harness.fire("visibilitychange", {}, harness.document);
  assert.equal(harness.frames.size, 0);
  assert.equal(harness.cursor.style.opacity, "0");
  assert.ok(harness.animations.every((animation) => !animation.active));
  harness.fire("pointermove", { clientX: 100, clientY: 200 });
  harness.fire("pointerdown", { clientX: 100, clientY: 200 });
  assert.equal(harness.frames.size, 0);
  assert.ok(harness.animations.every((animation) => !animation.active));
  harness.document.hidden = false;
  harness.stop();
  harness.fire("pointermove", { clientX: 100, clientY: 200 });
  harness.fire("pointerdown", { clientX: 100, clientY: 200 });
  assert.equal(harness.frames.size, 0);
  assert.ok(harness.animations.every((animation) => !animation.active));
});
