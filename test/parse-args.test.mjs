import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { parseArgs } from "../dist/parse-args.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

test("treats arguments after -- as literal paths, not flags or commands", () => {
  const withDashPath = parseArgs(["all", "--", "-weird.ts"]);
  assert.equal(withDashPath.command, "all");
  assert.deepEqual(withDashPath.paths, ["-weird.ts"]);

  const withFlagLikePath = parseArgs(["--", "--help"]);
  assert.equal(withFlagLikePath.help, false);
  assert.equal(withFlagLikePath.command, "all");
  assert.deepEqual(withFlagLikePath.paths, ["--help"]);

  const withCommandNamePath = parseArgs(["--", "complexity"]);
  assert.equal(withCommandNamePath.command, "all");
  assert.deepEqual(withCommandNamePath.paths, ["complexity"]);
});

test("parses subcommands after value-taking flags without consuming flag values", () => {
  const args = parseArgs([
    "--config",
    "complexity",
    "--stdin-file-path",
    "cognitive",
    "--format",
    "json",
    "--max-cyclomatic",
    "12",
    "--max-cognitive",
    "18",
    "cognitive",
    "src",
  ]);
  assert.equal(args.command, "cognitive");
  assert.equal(args.configPath, "complexity");
  assert.equal(args.stdinFilePath, "cognitive");
  assert.equal(args.format, "json");
  assert.equal(args.maxCyclomatic, 12);
  assert.equal(args.maxCognitive, 18);
  assert.deepEqual(args.paths, ["src"]);
});

test("rejects conflicting stdin modes and invalid option values", () => {
  assert.throws(() => parseArgs(["--stdin", "--stdin-code"]), /not both/);
  assert.throws(() => parseArgs(["--max-cyclomatic", "0"]), /positive integer/);
  assert.throws(() => parseArgs(["--format", "xml"]), /Unknown format/);
  assert.throws(() => parseArgs(["--config"]), /Missing value/);
});

test("parse-args keeps a single flag definition table without FLAGS_WITH_VALUE", () => {
  const source = readFileSync(join(root, "src", "parse-args.ts"), "utf8");
  assert.doesNotMatch(source, /\bFLAGS_WITH_VALUE\b/);
});
