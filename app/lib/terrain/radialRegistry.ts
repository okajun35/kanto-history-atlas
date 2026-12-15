import type { PublicRadialSectionSummary } from "../history/publicRegistry";
import type { RadialSectionDefinition } from "./radialDefinitions";
import type { RadialMarkerScenarioReference } from "./radialMarkers";

export function radialSectionIsPubliclyVisible(
  definition: RadialSectionDefinition,
  markerScenarios: readonly RadialMarkerScenarioReference[],
): boolean {
  if (definition.marker_scenario_slug === undefined) return true;
  const scenario = markerScenarios.find((candidate) => candidate.scenario_slug === definition.marker_scenario_slug);
  return scenario?.publish_status === "published";
}

export function selectRadialSectionSummaries(
  definitions: readonly RadialSectionDefinition[],
  generatedSlugs: ReadonlySet<string>,
  markerScenarios: readonly RadialMarkerScenarioReference[],
  options: { includeDraftDependencies: boolean },
): PublicRadialSectionSummary[] {
  return definitions
    .filter((definition) => generatedSlugs.has(definition.slug))
    .filter((definition) => options.includeDraftDependencies || radialSectionIsPubliclyVisible(definition, markerScenarios))
    .map((definition) => ({
      slug: definition.slug,
      region_slug: definition.region_slug,
      name: definition.name,
    }));
}
