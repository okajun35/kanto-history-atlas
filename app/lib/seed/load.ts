import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import type { RegionRegistry } from "../history/regions";
import { validateSeedData, type SeedData, type SeedValidationOptions, type ValidationIssue } from "./validate";

export type LoadedSeedData = {
  fileName: string;
  filePath: string;
  data: SeedData;
};

export type LoadSeedError = ValidationIssue & {
  fileName: string;
};

export type LoadSeedResult =
  | { ok: true; seeds: LoadedSeedData[]; errors: [] }
  | { ok: false; errors: LoadSeedError[] };

export function loadSeedDataFiles(
  seedDir: string,
  regionRegistry: RegionRegistry,
  validationOptions: SeedValidationOptions = {},
): LoadSeedResult {
  const errors: LoadSeedError[] = [];
  const seeds: LoadedSeedData[] = [];

  let fileNames: string[];
  try {
    fileNames = readdirSync(seedDir)
      .filter((fileName) => fileName.endsWith(".json"))
      .sort();
  } catch (error) {
    return {
      ok: false,
      errors: [
        {
          fileName: "(seed directory)",
          path: seedDir,
          message: error instanceof Error ? error.message : String(error),
        },
      ],
    };
  }

  for (const fileName of fileNames) {
    const filePath = path.join(seedDir, fileName);
    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(readFileSync(filePath, "utf8"));
    } catch (error) {
      errors.push({
        fileName,
        path: "(json)",
        message: error instanceof Error ? error.message : String(error),
      });
      continue;
    }

    const validation = validateSeedData(parsedJson, regionRegistry, validationOptions);
    if (!validation.ok) {
      errors.push(...validation.errors.map((error) => ({ ...error, fileName })));
      continue;
    }
    seeds.push({ fileName, filePath, data: validation.data });
  }

  const seenScenarioSlugs = new Map<string, string>();
  for (const seed of seeds) {
    const slug = seed.data.scenario.slug;
    const firstFileName = seenScenarioSlugs.get(slug);
    if (firstFileName !== undefined) {
      errors.push({
        fileName: seed.fileName,
        path: "scenario.slug",
        message: `scenario slug "${slug}" は ${firstFileName} と重複しています`,
      });
    } else {
      seenScenarioSlugs.set(slug, seed.fileName);
    }
  }

  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, seeds, errors: [] };
}

export function formatLoadSeedErrors(errors: readonly LoadSeedError[]): string {
  return errors.map((error) => `${error.fileName}: ${error.path}: ${error.message}`).join("\n");
}
