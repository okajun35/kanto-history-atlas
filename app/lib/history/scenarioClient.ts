import terrainProfilesJson from "../../data/terrain/profiles.json";
import { validateSeedData, type SeedTerrainProfileReference } from "../seed/validate";
import { scenarioDataUrl } from "./draftData";
import type { SeedData } from "../seed/schema";
import type { PublicRegistry } from "./publicRegistry";

export function terrainProfileReferencesForScenarioValidation(
  registry: PublicRegistry,
  definitions: readonly { slug: string; region_slug: string }[] = terrainProfilesJson.profiles,
): SeedTerrainProfileReference[] {
  const generatedProfileSlugs = new Set(registry.terrain_profiles.map((profile) => profile.slug));
  const terrainProfilesBySlug = new Map(
    definitions.map((profile) => [
      profile.slug,
      { slug: profile.slug, region_slug: profile.region_slug, generated: generatedProfileSlugs.has(profile.slug) },
    ]),
  );
  for (const profile of registry.terrain_profiles) {
    terrainProfilesBySlug.set(profile.slug, { slug: profile.slug, region_slug: profile.region_slug, generated: true });
  }
  return [...terrainProfilesBySlug.values()];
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
    { terrainProfiles: terrainProfileReferencesForScenarioValidation(registry) },
  );
  if (!validation.ok) {
    throw new Error(`scenario validation failed: ${validationMessage(validation.errors)}`);
  }
  return validation.data;
}
