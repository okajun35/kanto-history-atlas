import { z } from "zod";

import type { SeedData } from "../seed/schema";
import { SLUG_PATTERN } from "../seed/schema";
import { regionSchema, validateRegionRegistry, type Region, type RegionValidationIssue } from "./regions";

const slugSchema = z.string().regex(SLUG_PATTERN);

export const publicScenarioSummarySchema = z
  .object({
    slug: slugSchema,
    title: z.string().min(1),
    summary: z.string(),
    region_slug: slugSchema,
    start_year: z.number().int(),
    end_year: z.number().int(),
    publish_status: z.enum(["draft", "published"]).optional(),
  })
  .strict();

export const publicTerrainProfileSummarySchema = z
  .object({
    slug: slugSchema,
    region_slug: slugSchema,
    mode: z.enum(["cross_section", "route"]),
    name: z.object({ ja: z.string().min(1), en: z.string().min(1) }).strict(),
  })
  .strict();

export const publicRadialSectionSummarySchema = z
  .object({
    slug: slugSchema,
    region_slug: slugSchema,
    name: z.object({ ja: z.string().min(1), en: z.string().min(1) }).strict(),
  })
  .strict();

export const publicRegistrySchema = z
  .object({
    regions: z.array(regionSchema).min(1),
    scenarios: z.array(publicScenarioSummarySchema),
    terrain_profiles: z.array(publicTerrainProfileSummarySchema),
    radial_sections: z.array(publicRadialSectionSummarySchema).default([]),
  })
  .strict();

export type PublicScenarioSummary = z.output<typeof publicScenarioSummarySchema>;
export type PublicTerrainProfileSummary = z.output<typeof publicTerrainProfileSummarySchema>;
export type PublicRadialSectionSummary = z.output<typeof publicRadialSectionSummarySchema>;
export type PublicRegistry = {
  regions: Region[];
  scenarios: PublicScenarioSummary[];
  terrain_profiles: PublicTerrainProfileSummary[];
  radial_sections: PublicRadialSectionSummary[];
};

export type PublicRegistryValidationResult =
  | { ok: true; data: PublicRegistry; errors: [] }
  | { ok: false; errors: RegionValidationIssue[] };

function formatZodPath(path: PropertyKey[]): string {
  let formatted = "";
  for (const part of path) {
    if (typeof part === "number") {
      formatted += `[${part}]`;
    } else {
      formatted += formatted.length === 0 ? String(part) : `.${String(part)}`;
    }
  }
  return formatted.length === 0 ? "(root)" : formatted;
}

function zodIssues(error: z.ZodError): RegionValidationIssue[] {
  return error.issues.map((issue) => ({
    path: formatZodPath(issue.path),
    message: issue.message,
  }));
}

export function validatePublicRegistry(input: unknown): PublicRegistryValidationResult {
  const parsed = publicRegistrySchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: zodIssues(parsed.error) };

  const regionValidation = validateRegionRegistry({ regions: parsed.data.regions });
  if (!regionValidation.ok) return regionValidation;

  const errors: RegionValidationIssue[] = [];
  const regionSlugs = new Set(parsed.data.regions.map((region) => region.slug));
  const seenScenarioSlugs = new Map<string, number>();
  parsed.data.scenarios.forEach((scenario, index) => {
    const firstIndex = seenScenarioSlugs.get(scenario.slug);
    if (firstIndex === undefined) {
      seenScenarioSlugs.set(scenario.slug, index);
    } else {
      errors.push({
        path: `scenarios[${index}].slug`,
        message: `scenario slug "${scenario.slug}" は scenarios[${firstIndex}] と重複しています`,
      });
    }
    if (!regionSlugs.has(scenario.region_slug)) {
      errors.push({
        path: `scenarios[${index}].region_slug`,
        message: `region_slug "${scenario.region_slug}" は地域レジストリに登録されていません`,
      });
    }
  });

  const seenRadialSectionSlugs = new Map<string, number>();
  parsed.data.radial_sections.forEach((radial, index) => {
    const firstIndex = seenRadialSectionSlugs.get(radial.slug);
    if (firstIndex === undefined) {
      seenRadialSectionSlugs.set(radial.slug, index);
    } else {
      errors.push({
        path: `radial_sections[${index}].slug`,
        message: `radial section slug "${radial.slug}" は radial_sections[${firstIndex}] と重複しています`,
      });
    }
    if (!regionSlugs.has(radial.region_slug)) {
      errors.push({
        path: `radial_sections[${index}].region_slug`,
        message: `region_slug "${radial.region_slug}" は地域レジストリに登録されていません`,
      });
    }
  });

  const seenTerrainProfileSlugs = new Map<string, number>();
  parsed.data.terrain_profiles.forEach((profile, index) => {
    const firstIndex = seenTerrainProfileSlugs.get(profile.slug);
    if (firstIndex === undefined) {
      seenTerrainProfileSlugs.set(profile.slug, index);
    } else {
      errors.push({
        path: `terrain_profiles[${index}].slug`,
        message: `terrain profile slug "${profile.slug}" は terrain_profiles[${firstIndex}] と重複しています`,
      });
    }
    if (!regionSlugs.has(profile.region_slug)) {
      errors.push({
        path: `terrain_profiles[${index}].region_slug`,
        message: `region_slug "${profile.region_slug}" は地域レジストリに登録されていません`,
      });
    }
  });

  if (errors.length > 0) return { ok: false, errors };
  return {
    ok: true,
    data: {
      regions: regionValidation.data.regions,
      scenarios: parsed.data.scenarios,
      terrain_profiles: parsed.data.terrain_profiles,
      radial_sections: parsed.data.radial_sections,
    },
    errors: [],
  };
}

export function buildPublicRegistry(
  regions: Region[],
  publicScenarios: readonly SeedData[],
  terrainProfiles: readonly PublicTerrainProfileSummary[] = [],
  radialSections: readonly PublicRadialSectionSummary[] = [],
): PublicRegistry {
  return {
    regions,
    terrain_profiles: [...terrainProfiles],
    radial_sections: [...radialSections],
    scenarios: publicScenarios.map((seed) => ({
      slug: seed.scenario.slug,
      title: seed.scenario.title,
      summary: seed.scenario.summary,
      region_slug: seed.scenario.region_slug,
      start_year: seed.scenario.start_year,
      end_year: seed.scenario.end_year,
      ...(seed.scenario.publish_status === undefined ? {} : { publish_status: seed.scenario.publish_status }),
    })),
  };
}

export function firstScenarioForRegion(
  registry: Pick<PublicRegistry, "scenarios">,
  regionSlug: string,
): PublicScenarioSummary | null {
  return registry.scenarios.find((scenario) => scenario.region_slug === regionSlug) ?? null;
}
