import test from "node:test";
import assert from "node:assert/strict";
import { getSwipeTarget } from "../src/lib/swipe-row.js";

const row = { width: 360, drawerWidth: 180, fullSwipe: true };

test("a deliberate full swipe commits, but a quick short flick only reveals actions", () => {
  assert.equal(getSwipeTarget({ ...row, offset: -240 }), "commit");
  assert.equal(getSwipeTarget({ ...row, offset: -35, velocity: -1800 }), "open");
  assert.equal(getSwipeTarget({ ...row, offset: -20 }), "closed");
});

test("cancelled gestures and a swipe in the opposite direction never complete a goal", () => {
  assert.equal(getSwipeTarget({ ...row, offset: -300, cancelled: true }), "closed");
  assert.equal(getSwipeTarget({ ...row, offset: 100 }), "closed");
});

test("rows without a completion action never commit, even when swiped across their width", () => {
  assert.equal(getSwipeTarget({ ...row, fullSwipe: false, drawerWidth: 60, offset: -350 }), "open");
  assert.equal(
    getSwipeTarget({ width: 140, drawerWidth: 180, fullSwipe: true, offset: -140 }),
    "open",
  );
});

test("a closing flick settles the drawer rather than accidentally committing", () => {
  assert.equal(getSwipeTarget({ ...row, offset: -150, velocity: 1200 }), "closed");
  assert.equal(getSwipeTarget({ ...row, offset: -180, velocity: 0 }), "open");
});
