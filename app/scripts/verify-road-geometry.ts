import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { EdoRoadDatasetReader, ROIS_EDO_ROAD_V4_DATASET } from "../lib/roads/dataset";
import { verifyDatasetExtracts } from "../lib/roads/verify";
import { seedDataSchema, type SeedData } from "../lib/seed/schema";

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const seedDir = path.join(appRoot, "data", "seed");
const defaultGpkgPath = path.join(appRoot, "data-src", "geopackage", "edo-road-v4.gpkg");

function gpkgPathFromArgs(argv: readonly string[]): string {
  const index = argv.indexOf("--gpkg");
  if (index < 0) return defaultGpkgPath;
  const value = argv[index + 1];
  if (!value) throw new Error("--gpkg に値がありません");
  return value;
}

function loadSeedFiles(): SeedData[] {
  return readdirSync(seedDir)
    .filter((fileName) => fileName.endsWith(".json"))
    .sort()
    .map((fileName) => {
      const parsed = seedDataSchema.safeParse(JSON.parse(readFileSync(path.join(seedDir, fileName), "utf8")));
      if (!parsed.success) throw new Error(`${fileName} の seed schema 検証に失敗しました: ${parsed.error.message}`);
      return parsed.data;
    });
}

function main(): void {
  const gpkgPath = gpkgPathFromArgs(process.argv.slice(2));
  if (!existsSync(gpkgPath)) {
    console.warn(`警告: GeoPackage ${gpkgPath} がないため、歴史街道ジオメトリ検証をスキップします。`);
    return;
  }

  const reader = new EdoRoadDatasetReader(gpkgPath);
  try {
    const result = verifyDatasetExtracts(loadSeedFiles(), (dataset, feature) => {
      if (dataset !== ROIS_EDO_ROAD_V4_DATASET) throw new Error(`未対応の dataset "${dataset}" です`);
      return reader.getFeature(feature)?.vertices ?? null;
    });
    if (result.ok) {
      console.log(`歴史街道ジオメトリ検証: ${result.checkedCount} 区間を確認し、すべて一致しました。`);
      return;
    }
    console.error(`歴史街道ジオメトリ検証: ${result.mismatchCount} 件の不一致があります。`);
    for (const mismatch of result.mismatches) {
      console.error(`- ${mismatch.scenarioSlug}/${mismatch.roadSlug}/${mismatch.segmentId} (${mismatch.feature}): ${mismatch.message}`);
    }
    process.exitCode = 1;
  } finally {
    reader.close();
  }
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
