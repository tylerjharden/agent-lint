import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { collectFromPaths } from "../dist/collect-paths.js";
import { DEFAULT_IGNORE } from "../dist/config.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function makeTree() {
  const dir = mkdtempSync(join(tmpdir(), "agent-lint-collect-"));
  for (const rel of [
    "src/index.ts",
    "src/dist/helper.ts",
    "src/coverage/metrics.ts",
    "dist/compiled.js",
    "coverage/report.js",
    "node_modules/pkg/index.js",
  ]) {
    const full = join(dir, rel);
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, "export const x = 1;\n", "utf8");
  }
  return dir;
}

test("DEFAULT_IGNORE prunes top-level ignored dirs while keeping nested source dirs", () => {
  const dir = makeTree();
  try {
    const files = collectFromPaths(["."], dir, DEFAULT_IGNORE).sort();
    assert.deepEqual(files, [
      join(dir, "src", "coverage", "metrics.ts"),
      join(dir, "src", "dist", "helper.ts"),
      join(dir, "src", "index.ts"),
    ]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("empty ignore list does not silently skip dist or coverage directories", () => {
  const dir = makeTree();
  try {
    const files = collectFromPaths(["."], dir, []).sort();
    assert.ok(files.includes(join(dir, "dist", "compiled.js")));
    assert.ok(files.includes(join(dir, "coverage", "report.js")));
    assert.ok(files.includes(join(dir, "src", "dist", "helper.ts")));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("collect-paths does not hardcode SKIP_DIR_NAMES duplicating DEFAULT_IGNORE", () => {
  const source = readFileSync(join(root, "src", "collect-paths.ts"), "utf8");
  assert.doesNotMatch(source, /\bSKIP_DIR_NAMES\b/);
});
