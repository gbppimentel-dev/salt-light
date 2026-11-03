import test from "node:test";
import assert from "node:assert/strict";
import {
  afterNextPaint,
  dismissLoadingScreen,
  waitForLandingAssets,
} from "../src/lib/landing-startup.js";

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((accept, fail) => {
    resolve = accept;
    reject = fail;
  });
  return { promise, resolve, reject };
}

const flush = () => new Promise((resolve) => setImmediate(resolve));

function createHarness() {
  const fontFiles = deferred();
  const fontLayout = deferred();
  const logo = deferred();
  const timers = new Map();
  const frames = new Map();
  let id = 0;
  let time = 0;
  let entries = 0;
  const view = {
    setTimeout(callback, delay) {
      timers.set(++id, { callback, time: time + delay });
      return id;
    },
    clearTimeout(timer) {
      timers.delete(timer);
    },
    requestAnimationFrame(callback) {
      frames.set(++id, callback);
      return id;
    },
    cancelAnimationFrame(frame) {
      frames.delete(frame);
    },
  };
  const options = {
    fonts: { load: () => fontFiles.promise, ready: fontLayout.promise },
    image: { decode: () => logo.promise },
    view,
    minimumDuration: 650,
    onReady: () => entries++,
  };

  return {
    fontFiles,
    fontLayout,
    logo,
    timers,
    frames,
    view,
    options,
    get entries() {
      return entries;
    },
    tick(milliseconds) {
      time += milliseconds;
      for (const [timer, task] of timers) {
        if (task.time > time) continue;
        timers.delete(timer);
        task.callback();
      }
    },
    paint() {
      const callbacks = [...frames.values()];
      frames.clear();
      callbacks.forEach((callback) => callback(time));
    },
    async loadAssets() {
      fontFiles.resolve();
      fontLayout.resolve();
      logo.resolve();
      await flush();
    },
  };
}

test("cached assets still preserve the loader's minimum display time", async () => {
  const harness = createHarness();
  const stop = waitForLandingAssets(harness.options);
  await harness.loadAssets();
  harness.tick(649);
  assert.equal(harness.entries, 0);
  harness.tick(1);
  assert.equal(harness.entries, 1);
  harness.tick(2000);
  assert.equal(harness.entries, 1);
  stop();
});

test("slow fonts and logo decoding cannot expose an unsettled page", async () => {
  const harness = createHarness();
  const stop = waitForLandingAssets(harness.options);
  harness.tick(2000);
  await flush();
  assert.equal(harness.entries, 0);
  harness.fontFiles.resolve();
  await flush();
  assert.equal(harness.entries, 0);
  harness.fontLayout.resolve();
  await flush();
  assert.equal(harness.entries, 0);
  harness.logo.resolve();
  await flush();
  assert.equal(harness.entries, 1);
  stop();
});

test("failed assets allow the page to enter with browser fallbacks", async () => {
  const harness = createHarness();
  const stop = waitForLandingAssets(harness.options);
  await flush();
  harness.fontFiles.reject(new Error("Font unavailable"));
  harness.fontLayout.resolve();
  harness.logo.reject(new Error("Image unavailable"));
  await flush();
  assert.equal(harness.entries, 0);
  harness.tick(650);
  assert.equal(harness.entries, 1);
  stop();
});

test("effect cleanup and Strict Mode remounts cannot trigger a stale entrance", async () => {
  const harness = createHarness();
  const stopFirst = waitForLandingAssets(harness.options);
  stopFirst();
  assert.equal(harness.timers.size, 0);
  const stopSecond = waitForLandingAssets(harness.options);
  await harness.loadAssets();
  harness.tick(650);
  assert.equal(harness.entries, 1);
  stopSecond();
  assert.equal(harness.timers.size, 0);
});

test("the loader handoff waits until the prepared page has had a paint", () => {
  const harness = createHarness();
  let handedOff = false;
  const stop = afterNextPaint(harness.view, () => (handedOff = true));
  assert.equal(handedOff, false);
  harness.paint();
  assert.equal(handedOff, false);
  harness.paint();
  assert.equal(handedOff, true);
  assert.equal(harness.frames.size, 0);
  stop();
});

test("unmounting between animation frames cancels the loader handoff", () => {
  const harness = createHarness();
  let handoffs = 0;
  const stop = afterNextPaint(harness.view, () => handoffs++);
  harness.paint();
  stop();
  harness.paint();
  assert.equal(handoffs, 0);
  assert.equal(harness.frames.size, 0);
});

function createLoader(harness) {
  return Object.assign(new EventTarget(), {
    ownerDocument: { defaultView: harness.view },
    dataset: {},
    style: {},
  });
}

function endTransition(element, propertyName = "opacity", target = element) {
  const event = Object.assign(new Event("transitionend"), { propertyName });
  Object.defineProperty(event, "target", { value: target });
  element.dispatchEvent(event);
}

test("the faded loader stays hidden before React removes it and after cleanup", () => {
  const harness = createHarness();
  const loader = createLoader(harness);
  let exits = 0;
  const stop = dismissLoadingScreen(loader, () => {
    assert.equal(loader.style.visibility, "hidden");
    assert.equal(loader.dataset.exiting, "true");
    exits++;
  });
  assert.equal(loader.dataset.exiting, "true");
  assert.equal(exits, 0);
  endTransition(loader);
  assert.equal(exits, 1);
  assert.equal(harness.timers.size, 0);
  stop();
  endTransition(loader);
  harness.tick(1000);
  assert.equal(exits, 1);
  assert.equal(loader.dataset.exiting, "true");
  assert.equal(loader.style.visibility, "hidden");
});

test("child transitions and other animated properties cannot finish the loader fade", () => {
  const harness = createHarness();
  const loader = createLoader(harness);
  let exits = 0;
  const stop = dismissLoadingScreen(loader, () => exits++);
  endTransition(loader, "opacity", {});
  endTransition(loader, "transform");
  assert.equal(exits, 0);
  harness.tick(450);
  endTransition(loader);
  assert.equal(exits, 1);
  stop();
});

test("missing transition events still remove the loader without restoring its visibility", () => {
  const harness = createHarness();
  const loader = createLoader(harness);
  let exits = 0;
  const stop = dismissLoadingScreen(loader, () => exits++);
  harness.tick(599);
  assert.equal(exits, 0);
  harness.tick(1);
  assert.equal(exits, 1);
  assert.equal(loader.style.visibility, "hidden");
  endTransition(loader);
  assert.equal(exits, 1);
  stop();
});

test("cancelled loader exits detach listeners and cannot update an unmounted page", () => {
  const harness = createHarness();
  const loader = createLoader(harness);
  let exits = 0;
  const stop = dismissLoadingScreen(loader, () => exits++);
  stop();
  endTransition(loader);
  harness.tick(1000);
  assert.equal(exits, 0);
  assert.equal(harness.timers.size, 0);
  assert.equal(loader.dataset.exiting, "true");
});

test("reduced motion finishes the loader without waiting for a transition event", () => {
  const harness = createHarness();
  const loader = createLoader(harness);
  let exits = 0;
  const stop = dismissLoadingScreen(loader, () => exits++, true);
  harness.tick(0);
  assert.equal(exits, 1);
  assert.equal(loader.style.visibility, "hidden");
  assert.equal(harness.timers.size, 0);
  stop();
});
