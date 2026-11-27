import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const pages = readdirSync("src/app", { recursive: true }).filter((p) =>
  /(?:^|\/)(?:page|layout)\.tsx$/.test(p),
);
for (const path of pages) {
  test(path + " loads typed portfolio data on the server", () => {
    const code = readFileSync(join("src/app", path), "utf8");
    assert.doesNotMatch(code, /["']use client["']/);
    assert.match(code, /get(?:Portfolio|Arcade|TvSettings|VisitorLetter)\(\)/);
    assert.doesNotMatch(code, /\bfetch\(|\buseEffect\(/);
  });
}
