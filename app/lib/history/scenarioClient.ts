import terrainProfilesJson from "../../data/terrain/profiles.json";
import radialsJson from "../../data/terrain/radials.json";
import { validateSeedData, type SeedRadialSectionReference, type SeedTerrainProfileReference } from "../seed/validate";
import { scenarioDataUrl } from "./draftData";
import type { SeedData } from "../seed/schema";
import type { PublicRegistry } from "./publicRegistry";

type TerrainProfileDefinitionReference = {
  slug: string;
  region_slug: string;
  mode?: "cross_section" | "route";
  geometry?: readonly (readonly [number, number])[];
};

const defaultTerrainProfileDefinitions = terrainProfilesJson.profiles as readonly TerrainProfileDefinitionReference[];

export function terrainProfileReferencesForScenarioValidation(
  registry: PublicRegistry,
  definitions: readonly TerrainProfileDefinitionReference[] = defaultTerrainProfileDefinitions,
): SeedTerrainProfileReference[] {
  const generatedProfileSlugs = new Set(registry.terrain_profiles.map((profile) => profile.slug));
  const terrainProfilesBySlug = new Map(
    definitions.map((profile) => [
      profile.slug,
      {
        slug: profile.slug,
        region_slug: profile.region_slug,
        generated: generatedProfileSlugs.has(profile.slug),
        mode: profile.mode,
        geometry: profile.geometry,
      },
    ]),
  );
  for (const profile of registry.terrain_profiles) {
    const definition = terrainProfilesBySlug.get(profile.slug);
    terrainProfilesBySlug.set(profile.slug, {
      slug: profile.slug,
      region_slug: profile.region_slug,
      generated: true,
      mode: profile.mode,
      geometry: definition?.geometry,
    });
  }
  return [...terrainProfilesBySlug.values()];
}


export function radialSectionReferencesForScenarioValidation(
  registry: PublicRegistry,
  definitions: readonly { slug: string; region_slug: string }[] = radialsJson.radials,
): SeedRadialSectionReference[] {
  const radialSectionsBySlug = new Map(
    definitions.map((radial) => [radial.slug, { slug: radial.slug, region_slug: radial.region_slug }]),
  );
  for (const radial of registry.radial_sections) {
    radialSectionsBySlug.set(radial.slug, { slug: radial.slug, region_slug: radial.region_slug });
  }
  return [...radialSectionsBySlug.values()];
}

function validationMessage(errors: readonly { path: string; message: string }[]): string {
  return errors.map((error) => `${error.path}: ${error.message}`).join("; ");
}

export async function fetchScenarioData(
  scenarioSlug: string,
  registry: PublicRegistry,
  signal?: AbortSignal,
  useDraftData = false,
): Promise<SeedData> {
  const response = await fetch(scenarioDataUrl(scenarioSlug, useDraftData), { signal });
  if (!response.ok) throw new Error(`scenario HTTP ${response.status}`);
  const json: unknown = await response.json();
  const validation = validateSeedData(
    json,
    { regions: registry.regions },
    {
      terrainProfiles: terrainProfileReferencesForScenarioValidation(registry),
      radialSections: radialSectionReferencesForScenarioValidation(registry),
    },
  );
  if (!validation.ok) {
    throw new Error(`scenario validation failed: ${validationMessage(validation.errors)}`);
  }
  return validation.data;
}
