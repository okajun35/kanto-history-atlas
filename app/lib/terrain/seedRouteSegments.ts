import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { seedDataSchema } from "../seed/schema";
import { routeSegmentCatalogFromSeeds, type RouteSegmentCatalogEntry } from "./routeSegments";

export function loadRouteSegmentCatalogFromSeedFiles(seedDir: string): RouteSegmentCatalogEntry[] {
  let fileNames: string[];
  try {
    fileNames = readdirSync(seedDir)
      .filter((fileName) => fileName.endsWith(".json"))
      .sort();
  } catch {
    return [];
  }

  const seeds = fileNames.flatMap((fileName) => {
    try {
      const parsed = seedDataSchema.safeParse(JSON.parse(readFileSync(path.join(seedDir, fileName), "utf8")));
      return parsed.success ? [parsed.data] : [];
    } catch {
      return [];
    }
  });
  return routeSegmentCatalogFromSeeds(seeds);
}
