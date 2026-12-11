import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

interface PackageMetadata {
  version: string;
  homepage?: string;
}

function readPackageMetadata(): PackageMetadata {
  const here = dirname(fileURLToPath(import.meta.url));
  const raw = readFileSync(join(here, "..", "package.json"), "utf8");
  const parsed = JSON.parse(raw) as { version?: string; homepage?: string };
  return {
    version: parsed.version ?? "0.0.0",
    homepage: parsed.homepage,
  };
}

export function packageVersion(): string {
  return readPackageMetadata().version;
}

export function packageHomepage(): string | undefined {
  return readPackageMetadata().homepage;
}
