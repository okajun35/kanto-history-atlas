import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { seedDataSchema } from "../seed/schema";

export interface RadialMarkerSiteReference {
  site_slug: string;
  name?: string;
  site_type?: string;
  lon: number;
  lat: number;
  publish_status: "draft" | "published";
}

export interface RadialMarkerScenarioReference {
  scenario_slug: string;
  region_slug: string;
  publish_status: "draft" | "published";
  sites: RadialMarkerSiteReference[];
}

type SeedLike = {
  scenario: { slug: string; region_slug: string; publish_status?: "draft" | "published" };
  sites: Array<{ slug: string; name: string; site_type: string; lon: number; lat: number; publish_status: "draft" | "published" }>;
};

export function radialMarkerCatalogFromSeeds(seeds: readonly SeedLike[]): RadialMarkerScenarioReference[] {
  return seeds.map((seed) => ({
    scenario_slug: seed.scenario.slug,
    region_slug: seed.scenario.region_slug,
    publish_status: seed.scenario.publish_status ?? "published",
    sites: seed.sites.map((site) => ({
      site_slug: site.slug,
      name: site.name,
      site_type: site.site_type,
      lon: site.lon,
      lat: site.lat,
      publish_status: site.publish_status,
    })),
  }));
}

export function loadRadialMarkerCatalogFromSeedFiles(seedDir: string): RadialMarkerScenarioReference[] {
  let fileNames: string[];
  try {
    fileNames = readdirSync(seedDir)
      .filter((fileName) => fileName.endsWith(".json"))
      .sort();
  } catch {
    return [];
  }

  return fileNames.flatMap((fileName) => {
    try {
      const parsed = seedDataSchema.safeParse(JSON.parse(readFileSync(path.join(seedDir, fileName), "utf8")));
      return parsed.success ? radialMarkerCatalogFromSeeds([parsed.data]) : [];
    } catch {
      return [];
    }
  });
}
