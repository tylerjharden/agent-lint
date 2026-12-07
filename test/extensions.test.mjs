import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import * as extensions from "../dist/extensions.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

test("extension sets only contain normalized lowercase dot-prefixed entries", () => {
  for (const [name, set] of [
    ["ESLINT_EXTENSIONS", extensions.ESLINT_EXTENSIONS],
    ["LIZARD_EXTENSIONS", extensions.LIZARD_EXTENSIONS],
  ]) {
    for (const ext of set) {
      assert.ok(ext.startsWith("."), `${name} entry must start with '.': ${ext}`);
      assert.equal(ext, ext.toLowerCase(), `${name} entry must be lowercase: ${ext}`);
    }
  }
  assert.equal(extensions.isLizardFile("analysis.R"), true);
  assert.equal(extensions.isLizardFile("analysis.r"), true);
  for (const ext of extensions.ESLINT_EXTENSIONS) {
    assert.equal(extensions.LIZARD_EXTENSIONS.has(ext), true, `LIZARD_EXTENSIONS missing ${ext}`);
  }
});

test("ESLINT_FILE_GLOB is derived from ESLINT_EXTENSIONS", () => {
  const expected = `**/*.{${[...extensions.ESLINT_EXTENSIONS].map((ext) => ext.slice(1)).join(",")}}`;
  assert.equal(extensions.ESLINT_FILE_GLOB, expected);
});

test("ESLint runners derive file globs from extensions.ts instead of hardcoding them", () => {
  const runnersDir = join(root, "src", "runners");
  for (const name of readdirSync(runnersDir)) {
    if (!name.endsWith(".ts")) {
      continue;
    }
    const source = readFileSync(join(runnersDir, name), "utf8");
    assert.doesNotMatch(
      source,
      /\*\*\/\*\.\{[^}]*js[^}]*ts[^}]*\}/,
      `${name} hardcodes a JS/TS file glob instead of importing ESLINT_FILE_GLOB`,
    );
  }
});
