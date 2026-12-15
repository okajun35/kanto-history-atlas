import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import type { Region } from "../history/regions";
import type { PublicRadialSectionSummary } from "../history/publicRegistry";
import type { SeedRadialSectionReference } from "../seed/validate";
import { validateRadialDefinitions, type RadialSectionDefinition } from "./radialDefinitions";
import type { RadialMarkerScenarioReference } from "./radialMarkers";
import { radialSectionOutputSchema } from "./radialOutputSchema";
import { selectRadialSectionSummaries } from "./radialRegistry";
import { formatTerrainValidationErrors, validateTerrainDatasets, zodIssues } from "./terrainDatasets";

export interface GeneratedRadialSectionData {
  summaries: PublicRadialSectionSummary[];
  references: SeedRadialSectionReference[];
  definitions: RadialSectionDefinition[];
}

export type GeneratedRadialSectionResult =
  | { ok: true; data: GeneratedRadialSectionData }
  | { ok: false; message: string };

export function loadGeneratedRadialSectionData(options: {
  regions: readonly Region[];
  terrainDatasetsPath: string;
  terrainRadialsPath: string;
  generatedTerrainRadialsDir: string;
  markerScenarios?: readonly RadialMarkerScenarioReference[];
  includeDraftDependencies?: boolean;
}): GeneratedRadialSectionResult {
  const datasets = validateTerrainDatasets(JSON.parse(readFileSync(options.terrainDatasetsPath, "utf8")));
  if (!datasets.ok) {
    return { ok: false, message: `地形データセット定義の検証に失敗しました。\n${formatTerrainValidationErrors(datasets.errors)}` };
  }
  const radials = validateRadialDefinitions(JSON.parse(readFileSync(options.terrainRadialsPath, "utf8")), {
    regions: options.regions,
    datasets: datasets.data.datasets,
    markerScenarios: options.markerScenarios,
  });
  if (!radials.ok) {
    return { ok: false, message: `全方位断面定義の検証に失敗しました。\n${formatTerrainValidationErrors(radials.errors)}` };
  }

  const generatedSlugs = new Set<string>();
  for (const definition of radials.data.radials) {
    const outputPath = path.join(options.generatedTerrainRadialsDir, `${definition.slug}.json`);
    if (!existsSync(outputPath)) continue;
    const parsed = radialSectionOutputSchema.safeParse(JSON.parse(readFileSync(outputPath, "utf8")));
    if (!parsed.success) {
      return {
        ok: false,
        message: `生成済み全方位断面 ${definition.slug} の検証に失敗しました。\n${zodIssues(parsed.error)
          .map((issue) => `${issue.path}: ${issue.message}`)
          .join("\n")}`,
      };
    }
    if (parsed.data.slug !== definition.slug || parsed.data.region_slug !== definition.region_slug) {
      return { ok: false, message: `生成済み全方位断面 ${definition.slug} の基本項目が定義と一致しません` };
    }
    generatedSlugs.add(definition.slug);
  }

  return {
    ok: true,
    data: {
      summaries: selectRadialSectionSummaries(radials.data.radials, generatedSlugs, options.markerScenarios ?? [], {
        includeDraftDependencies: options.includeDraftDependencies ?? false,
      }),
      references: radials.data.radials.map((definition) => ({ slug: definition.slug, region_slug: definition.region_slug })),
      definitions: radials.data.radials,
    },
  };
}
