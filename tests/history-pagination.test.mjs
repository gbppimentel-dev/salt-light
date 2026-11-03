import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../src/api/db.js", import.meta.url), "utf8");
const makeAdapter = new Function(
  "supabase",
  "demoEntity",
  "isDemo",
  "DEMO_USER",
  source
    .slice(source.indexOf("async function getCurrentUser"))
    .replace("export { db };", "")
    .replace("export default db;", "return db;"),
);

test("goals, reflections, and activity load complete histories beyond the 1,000-row response cap", async () => {
  for (const entity of ["Goal", "Devotion", "ActivityLog"]) {
    const ranges = [],
      filters = [],
      orders = [];
    const rows = Array.from({ length: 2503 }, (_, i) => ({ id: String(i), user_id: "owner" }));
    const query = {
      select() {
        return this;
      },
      order(key) {
        orders.push(key);
        return this;
      },
      eq(key, value) {
        filters.push([key, value]);
        return this;
      },
      async range(from, to) {
        ranges.push([from, to]);
        return { data: rows.slice(from, to + 1), error: null };
      },
    };
    const db = makeAdapter(
      { from: () => query },
      () => ({}),
      () => false,
      {},
    );
    const actual = await db.entities[entity].filter({ user_id: "owner" });
    assert.equal(actual.length, 2503, entity);
    assert.deepEqual(ranges, [
      [0, 999],
      [1000, 1999],
      [2000, 2999],
    ]);
    assert.deepEqual(filters, [["user_id", "owner"]]);
    assert.deepEqual(orders, ["created_at", "id"]);
  }
});

test("a failed history page rejects rather than silently showing partial totals", async () => {
  const query = {
    select() {
      return this;
    },
    order() {
      return this;
    },
    eq() {
      return this;
    },
    async range(from) {
      return from
        ? { data: null, error: new Error("offline") }
        : { data: Array(1000).fill({}), error: null };
    },
  };
  const db = makeAdapter(
    { from: () => query },
    () => ({}),
    () => false,
    {},
  );
  await assert.rejects(db.entities.Devotion.filter({ user_id: "owner" }), /offline/);
});
