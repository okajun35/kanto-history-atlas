import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import type { Region } from "../history/regions";
import type { PublicTerrainProfileSummary } from "../history/publicRegistry";
import type { SeedTerrainProfileReference } from "../seed/validate";
import { terrainProfileValidationReferences } from "./generatedProfiles";
import { terrainProfileOutputSchema } from "./profileOutputSchema";
import { formatTerrainValidationErrors, validateTerrainDatasets, zodIssues } from "./terrainDatasets";
import { validateTerrainProfiles } from "./terrainProfiles";

export interface GeneratedTerrainProfileData {
  summaries: PublicTerrainProfileSummary[];
  references: SeedTerrainProfileReference[];
}

export type GeneratedTerrainProfileResult =
  | { ok: true; data: GeneratedTerrainProfileData }
  | { ok: false; message: string };

export function loadGeneratedTerrainProfileData(options: {
  regions: readonly Region[];
  terrainDatasetsPath: string;
  terrainProfilesPath: string;
  generatedTerrainProfilesDir: string;
}): GeneratedTerrainProfileResult {
  const datasets = validateTerrainDatasets(JSON.parse(readFileSync(options.terrainDatasetsPath, "utf8")));
  if (!datasets.ok) {
    return { ok: false, message: `地形データセット定義の検証に失敗しました。\n${formatTerrainValidationErrors(datasets.errors)}` };
  }
  const profiles = validateTerrainProfiles(JSON.parse(readFileSync(options.terrainProfilesPath, "utf8")), {
    regions: options.regions,
    datasets: datasets.data.datasets,
  });
  if (!profiles.ok) {
    return { ok: false, message: `地形断面定義の検証に失敗しました。\n${formatTerrainValidationErrors(profiles.errors)}` };
  }

  const summaries: PublicTerrainProfileSummary[] = [];
  for (const definition of profiles.data.profiles) {
    const outputPath = path.join(options.generatedTerrainProfilesDir, `${definition.slug}.json`);
    if (!existsSync(outputPath)) continue;
    const parsed = terrainProfileOutputSchema.safeParse(JSON.parse(readFileSync(outputPath, "utf8")));
    if (!parsed.success) {
      return {
        ok: false,
        message: `生成済み断面 ${definition.slug} の検証に失敗しました。\n${zodIssues(parsed.error)
          .map((issue) => `${issue.path}: ${issue.message}`)
          .join("\n")}`,
      };
    }
    if (parsed.data.slug !== definition.slug || parsed.data.region_slug !== definition.region_slug || parsed.data.mode !== definition.mode) {
      return { ok: false, message: `生成済み断面 ${definition.slug} の基本項目が定義と一致しません` };
    }
    summaries.push({
      slug: definition.slug,
      region_slug: definition.region_slug,
      mode: definition.mode,
      name: definition.name,
    });
  }

  return {
    ok: true,
    data: {
      summaries,
      references: terrainProfileValidationReferences(profiles.data.profiles, options.generatedTerrainProfilesDir),
    },
  };
}
