import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { inflateSync } from "node:zlib";
import { JOB_TREE, SKILLS, EQUIPMENT } from "../src/lib/game-data.js";
import { ACHIEVEMENTS } from "../src/lib/achievements.js";

const catalog = [...JOB_TREE, ...SKILLS, ...EQUIPMENT];

test("every RPG catalog entry has its own optimized artwork", async () => {
  const paths = new Set();
  const hashes = new Set();
  for (const entry of catalog) {
    assert.match(entry.icon, /^\/rpg\/v2\/(jobs|skills|equipment)\/[a-z_]+\.png$/, entry.id);
    assert.ok(!paths.has(entry.icon), `${entry.id}: distinct asset path`);
    paths.add(entry.icon);
    const data = await readFile(new URL(`../public${entry.icon}`, import.meta.url));
    assert.equal(data.subarray(1, 4).toString(), "PNG", entry.id);
    const width = data.readUInt32BE(16);
    const height = data.readUInt32BE(20);
    assert.equal(Math.max(width, height), 256, `${entry.id}: optimized dimensions`);
    assert.ok(width > 0 && height > 0, `${entry.id}: valid aspect ratio`);
    assert.ok([2, 6].includes(data[25]), `${entry.id}: supported color format`);
    if (!entry.icon.includes("/skills/"))
      assert.equal(data[25], 6, `${entry.id}: transparent background support`);
    assert.ok(data.length < 250_000, `${entry.id}: bounded download size`);
    const hash = createHash("sha256").update(data).digest("hex");
    assert.ok(!hashes.has(hash), `${entry.id}: unique illustration`);
    hashes.add(hash);
  }
  assert.equal(paths.size, 127);
});

test("skill tiles have an opaque sage corner for clean circular clipping", async () => {
  for (const skill of SKILLS) {
    const data = await readFile(new URL(`../public${skill.icon}`, import.meta.url));
    const chunks = [];
    for (let offset = 8; offset + 12 <= data.length;) {
      const length = data.readUInt32BE(offset);
      if (data.toString("ascii", offset + 4, offset + 8) === "IDAT")
        chunks.push(data.subarray(offset + 8, offset + 8 + length));
      offset += length + 12;
    }
    assert.equal(data[24], 8, `${skill.id}: 8-bit color`);
    assert.equal(data[28], 0, `${skill.id}: non-interlaced PNG`);
    const firstRow = inflateSync(Buffer.concat(chunks));
    // At the first pixel, every PNG filter has zero-valued neighbors.
    const [red, green, blue] = firstRow.subarray(1, 4);
    const alpha = data[25] === 6 ? firstRow[4] : 255;
    assert.equal(alpha, 255, `${skill.id}: opaque background`);
    assert.ok(green > red && green > blue, `${skill.id}: sage background`);
  }
});

test("achievements have their own distinct optimized badge artwork", async () => {
  const icons = new Set(catalog.map((entry) => entry.icon));
  const coreHashes = new Set(
    await Promise.all(
      catalog.map(async (entry) =>
        createHash("sha256")
          .update(await readFile(new URL(`../public${entry.icon}`, import.meta.url)))
          .digest("hex"),
      ),
    ),
  );
  const paths = new Set();
  const hashes = new Set();
  for (const achievement of ACHIEVEMENTS) {
    assert.match(achievement.icon, /^\/rpg\/v2\/achievements\/[a-z0-9_]+\.(png|svg)$/);
    assert.ok(!icons.has(achievement.icon), `${achievement.id}: dedicated badge`);
    assert.ok(!paths.has(achievement.icon), `${achievement.id}: unique path`);
    const data = await readFile(new URL(`../public${achievement.icon}`, import.meta.url));
    if (achievement.icon.endsWith(".svg")) {
      const svg = data.toString();
      assert.match(svg, /<svg[^>]*viewBox="0 0 128 144"/);
      assert.match(svg, /<title>[^<]+<\/title>/);
      assert.ok(!/<(?:script|image|foreignObject)|onload|javascript:/i.test(svg));
      assert.ok(data.length < 10000, `${achievement.id}: bounded vector asset`);
    } else {
      assert.equal(data.subarray(1, 4).toString(), "PNG");
      assert.equal(Math.max(data.readUInt32BE(16), data.readUInt32BE(20)), 256);
      assert.equal(data[25], 6, `${achievement.id}: transparent background support`);
    }
    assert.ok(data.length < 250_000, `${achievement.id}: optimized file size`);
    const hash = createHash("sha256").update(data).digest("hex");
    assert.ok(!hashes.has(hash), `${achievement.id}: distinct badge file`);
    assert.ok(!coreHashes.has(hash), `${achievement.id}: original achievement artwork`);
    hashes.add(hash);
    paths.add(achievement.icon);
  }
  assert.equal(ACHIEVEMENTS.filter((item) => item.icon.endsWith(".png")).length, 68);
  assert.ok(ACHIEVEMENTS.length > 100);
});
