import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { parse } from "@babel/parser";

const files = fs.readdirSync("src", { recursive: true }).filter((file) => /\.(js|jsx)$/.test(file));

test("every application module parses", () => {
  for (const file of files)
    assert.doesNotThrow(
      () =>
        parse(fs.readFileSync(`src/${file}`, "utf8"), { sourceType: "module", plugins: ["jsx"] }),
      file,
    );
});
