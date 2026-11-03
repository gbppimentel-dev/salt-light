import test from "node:test";
import assert from "node:assert/strict";
import { celebrate, subscribeCelebrations } from "../src/lib/celebrations.js";

globalThis.window = new EventTarget();

test("a reward earned before the celebration surface mounts is delivered once", async () => {
  celebrate({ kind: "completed", title: "First Quest" });
  const events = [];
  const stop = subscribeCelebrations((event) => events.push(event));
  await Promise.resolve();
  assert.equal(events.length, 1);
  assert.equal(events[0].title, "First Quest");
  assert.ok(events[0].key);
  celebrate({ kind: "milestone", ids: ["goals_1"] });
  assert.equal(events.length, 2);
  assert.deepEqual(events[1].ids, ["goals_1"]);
  stop();
});
test("strict-mode subscription replay preserves queued awards without duplicating them", async () => {
  celebrate({ kind: "milestone", ids: ["goals_25"] });
  const discarded = [],
    events = [];
  const cleanup = subscribeCelebrations((event) => discarded.push(event));
  cleanup();
  const stop = subscribeCelebrations((event) => events.push(event));
  await Promise.resolve();
  assert.equal(discarded.length, 0);
  assert.equal(events.length, 1);
  assert.deepEqual(events[0].ids, ["goals_25"]);
  stop();
});
test("manual preview events use the same surface and removed subscribers stay removed", async () => {
  const old = [],
    current = [];
  const remove = subscribeCelebrations((event) => old.push(event));
  await Promise.resolve();
  remove();
  const stop = subscribeCelebrations((event) => current.push(event));
  window.dispatchEvent(
    new CustomEvent("salt-light:celebrate", {
      detail: { kind: "milestone", preview: true, ids: ["goals_1"] },
    }),
  );
  assert.equal(old.length, 0);
  assert.equal(current.length, 1);
  assert.equal(current[0].preview, true);
  stop();
});
