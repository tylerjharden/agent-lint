import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { formatSarif, reportFromError, reportFromFindings } from "../dist/report.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

test("SARIF driver metadata stays synced with package.json", () => {
  const report = reportFromFindings([], ["cognitive"], { cyclomatic: 10, cognitive: 15 });
  const sarif = JSON.parse(formatSarif(report, root));
  const driver = sarif.runs[0].tool.driver;

  assert.equal(driver.name, pkg.name);
  assert.equal(driver.version, pkg.version);
  assert.equal(driver.informationUri, pkg.homepage);
});

test("SARIF marks error reports as unsuccessful invocations", () => {
  const report = reportFromError("broken config", [], { cyclomatic: 10, cognitive: 15 });
  const sarif = JSON.parse(formatSarif(report, root));
  const invocation = sarif.runs[0].invocations[0];

  assert.equal(invocation.executionSuccessful, false);
  assert.equal(invocation.exitCode, 2);
  assert.equal(invocation.exitCodeDescription, "broken config");
});
