import test from "node:test";
import assert from "node:assert/strict";
import {
  createStoredZip,
  planDevotionExport,
  wrapDevotionText,
} from "../src/lib/devotion-export.js";

const entry = {
  date: "2026-11-04",
  bible_verse: "1 Peter 4:7-11",
  notes: "A moment of faith.\n\nA little courage for today.",
};
const measure = (text) => Array.from(text).length * 12;

test("devotion wrapping preserves paragraphs, blank lines, and all long-token characters", () => {
  assert.deepEqual(wrapDevotionText("First line\r\n\r\nSecond line", measure, 200), [
    "First line",
    "",
    "Second line",
  ]);
  const longToken = "faith".repeat(300);
  const rows = wrapDevotionText(longToken, measure, 180);
  assert.equal(rows.join(""), longToken);
  assert.ok(rows.every((row) => measure(row) <= 180));
  const family = "👨‍👩‍👧‍👦";
  assert.deepEqual(
    wrapDevotionText(family.repeat(3), (text) => Array.from(text).length, 8),
    [family, family, family],
  );
});

test("normal exports keep the saved date, scripture reference, author, and complete reflection", () => {
  const plan = planDevotionExport(entry, { author: "A Traveller", measure });
  assert.equal(plan.dateLabel, "Wednesday, November 4, 2026");
  assert.deepEqual(plan.referenceLines, [entry.bible_verse]);
  assert.deepEqual(plan.authorLines, ["A reflection by A Traveller"]);
  assert.deepEqual(plan.pages[0].lines, entry.notes.split("\n"));
  assert.equal(plan.pages.length, 1);
  assert.equal(plan.filename, "devotion-2026-11-04-1_Peter_4_7-11");
  assert.throws(
    () => planDevotionExport({ ...entry, date: "2026-02-30" }, { measure }),
    /valid saved date/,
  );
});

test("large reflections paginate within safe canvas bounds without dropping their final line", () => {
  const notes = Array.from({ length: 450 }, (_, index) => `Reflection line ${index + 1}`).join(
    "\n",
  );
  const plan = planDevotionExport({ ...entry, notes }, { author: "A Traveller", measure });
  assert.ok(plan.pages.length > 1);
  assert.deepEqual(
    plan.pages.flatMap((page) => page.lines),
    notes.split("\n"),
  );
  assert.ok(plan.pages.every((page) => page.height <= 4096));
  assert.ok(plan.pages.every((page) => page.height >= plan.bodyY + page.lines.length * 44 + 160));
  assert.equal(plan.pages.at(-1).lines.at(-1), "Reflection line 450");
});

test("the PNG archive has valid ZIP offsets, checksums, directory entries, and preserved bytes", async () => {
  const files = [
    { name: "devotion-01.png", bytes: new TextEncoder().encode("123456789") },
    { name: "devotion-02.png", bytes: new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]) },
  ];
  const blob = createStoredZip(files);
  assert.equal(blob.type, "application/zip");
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const view = new DataView(bytes.buffer);
  const end = bytes.length - 22;
  assert.equal(view.getUint32(end, true), 0x06054b50);
  assert.equal(view.getUint16(end + 8, true), 2);
  const directoryOffset = view.getUint32(end + 16, true);
  assert.equal(directoryOffset + view.getUint32(end + 12, true), end);
  let directory = directoryOffset;
  for (const [index, file] of files.entries()) {
    assert.equal(view.getUint32(directory, true), 0x02014b50);
    const nameLength = view.getUint16(directory + 28, true);
    assert.equal(
      new TextDecoder().decode(bytes.slice(directory + 46, directory + 46 + nameLength)),
      file.name,
    );
    const local = view.getUint32(directory + 42, true);
    assert.equal(view.getUint32(local, true), 0x04034b50);
    assert.equal(view.getUint16(local + 6, true), 0x0800);
    assert.equal(view.getUint16(local + 8, true), 0);
    assert.equal(view.getUint32(local + 18, true), file.bytes.length);
    assert.equal(view.getUint32(local + 14, true), view.getUint32(directory + 16, true));
    if (index === 0) assert.equal(view.getUint32(local + 14, true), 0xcbf43926);
    const dataStart = local + 30 + view.getUint16(local + 26, true);
    assert.deepEqual(bytes.slice(dataStart, dataStart + file.bytes.length), file.bytes);
    directory += 46 + nameLength;
  }
  assert.equal(directory, end);
});
