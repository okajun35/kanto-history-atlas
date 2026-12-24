import { existsSync } from "node:fs";
import path from "node:path";

import type { SeedTerrainProfileReference } from "../seed/validate";
import type { TerrainProfileDefinition } from "./terrainProfiles";

export function terrainProfileValidationReferences(
  definitions: readonly TerrainProfileDefinition[],
  generatedProfilesDir: string,
): SeedTerrainProfileReference[] {
  return definitions.map((definition) => ({
    slug: definition.slug,
    region_slug: definition.region_slug,
    generated: existsSync(path.join(generatedProfilesDir, `${definition.slug}.json`)),
    mode: definition.mode,
    geometry: definition.geometry?.map((point) => [...point] as [number, number]),
  }));
}
