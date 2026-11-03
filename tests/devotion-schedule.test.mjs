import assert from "node:assert/strict";
import test from "node:test";
import {
  CHURCH_DEVOTION_PLANS,
  getChurchReading,
  initialDevotionReading,
} from "../src/lib/devotion-schedule.js";
import { parsePassage } from "../src/lib/bible-reader.js";

test("each published month covers every calendar day with a valid passage", () => {
  for (const [month, plan] of Object.entries(CHURCH_DEVOTION_PLANS)) {
    const [year, number] = month.split("-").map(Number);
    assert.equal(plan.readings.length, new Date(year, number, 0).getDate());
    for (const reference of plan.readings) assert.ok(parsePassage(reference), reference);
  }
});
test("church readings advance by local date and use the confirmed chapter corrections", () => {
  assert.equal(getChurchReading(new Date(2026, 10, 3, 0, 1)).reference, "1 Peter 4:1-6");
  assert.equal(getChurchReading(new Date(2026, 10, 3, 23, 59)).reference, "1 Peter 4:1-6");
  assert.equal(getChurchReading("2026-11-16").reference, "2 Peter 3:8-13");
  assert.equal(getChurchReading("2026-11-17").reference, "2 Peter 3:14-18");
  assert.equal(getChurchReading("2026-11-30").reference, "1 John 4:1-6");
  assert.equal(getChurchReading("2026-12-01"), null);
  assert.equal(getChurchReading("2026-11-00"), null);
  assert.equal(getChurchReading("2026-11-31"), null);
});
test("a fresh devotion uses the locked church passage, while custom drafts and saved entries survive", () => {
  const scheduled = getChurchReading("2026-11-03");
  const fresh = initialDevotionReading({ scheduled, initialVerse: "Psalms 23:1-3" });
  assert.equal(fresh.passage.reference, scheduled.reference);
  assert.equal(fresh.custom, false);
  for (const draft of [
    { notes: "My draft", verse: "John 3:16" },
    { customPassage: true, verse: "John 3:16" },
  ]) {
    const restored = initialDevotionReading({ scheduled, draft });
    assert.equal(restored.custom, true);
    assert.equal(restored.passage.reference, "John 3:16");
  }
  const relocked = initialDevotionReading({
    scheduled,
    draft: { customPassage: false, verse: "John 3:16", notes: "Keep my words" },
  });
  assert.equal(relocked.custom, false);
  assert.equal(relocked.passage.reference, scheduled.reference);
  assert.equal(
    initialDevotionReading({ scheduled, initialVerse: "Micah 6:8", editing: true }).passage
      .reference,
    "Micah 6:8",
  );
});
