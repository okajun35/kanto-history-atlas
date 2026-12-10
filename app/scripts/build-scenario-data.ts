import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { formatLoadSeedErrors, loadSeedDataFiles } from "../lib/seed/load";
import { buildPublicScenario } from "../lib/seed/publicScenario";

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const seedDir = path.join(appRoot, "data", "seed");
const outputDir = path.join(appRoot, "public", "data", "scenarios");

const result = loadSeedDataFiles(seedDir);
if (!result.ok) {
  console.error(`シードデータの検証に失敗しました。\n${formatLoadSeedErrors(result.errors)}`);
  process.exitCode = 1;
} else {
  mkdirSync(outputDir, { recursive: true });
  for (const seed of result.seeds) {
    const outputPath = path.join(outputDir, `${seed.data.scenario.slug}.json`);
    writeFileSync(outputPath, `${JSON.stringify(buildPublicScenario(seed.data), null, 2)}\n`, "utf8");
    console.log(`generated ${path.relative(appRoot, outputPath)}`);
  }
}
