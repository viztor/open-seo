// Alchemy applies a flat directory of .sql files. drizzle-kit 0.31 keeps its
// journal in drizzle/sqlite/meta, and Alchemy refuses that pre-v1 layout, so
// the deploy reads a flat copy instead. Run before every Alchemy deploy (the
// deploy scripts do); the copy is generated, not committed.
import { cpSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import path from "node:path";

const source = "drizzle/sqlite";
const target = "drizzle/sqlite-deploy";

rmSync(target, { recursive: true, force: true });
mkdirSync(target, { recursive: true });

const files = readdirSync(source, { withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name.endsWith(".sql"))
  .map((entry) => entry.name)
  .sort();

if (files.length === 0) {
  throw new Error(`No .sql migrations found in ${source}`);
}

for (const file of files) {
  cpSync(path.join(source, file), path.join(target, file));
}

console.log(`Synced ${files.length} D1 migrations to ${target}`);
