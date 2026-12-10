import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { formatLoadSeedErrors, loadSeedDataFiles } from "../lib/seed/load";
import { buildSeedSql } from "../lib/seed/sql";

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const seedDir = path.join(appRoot, "data", "seed");
const outputDir = path.join(appRoot, "seeds");

const result = loadSeedDataFiles(seedDir);
if (!result.ok) {
  console.error(`シードデータの検証に失敗しました。\n${formatLoadSeedErrors(result.errors)}`);
  process.exitCode = 1;
} else {
  mkdirSync(outputDir, { recursive: true });
  for (const seed of result.seeds) {
    const outputPath = path.join(outputDir, `${seed.data.scenario.slug}.sql`);
    writeFileSync(outputPath, buildSeedSql(seed.data), "utf8");
    console.log(`generated ${path.relative(appRoot, outputPath)}`);
  }
}
