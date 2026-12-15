import { DEFAULT_REGION_SLUG } from "./defaults";
import { firstScenarioForRegion, type PublicRegistry } from "./publicRegistry";

export type { PublicRegistry } from "./publicRegistry";

export interface AtlasUrlSelection {
  regionSlug: string;
  scenarioSlug: string | null;
  messages: string[];
}

function defaultRegionSlug(registry: PublicRegistry): string {
  if (registry.regions.some((region) => region.slug === DEFAULT_REGION_SLUG)) return DEFAULT_REGION_SLUG;
  return registry.regions[0]?.slug ?? DEFAULT_REGION_SLUG;
}

export function parseAtlasUrlSelection(search: string, registry: PublicRegistry): AtlasUrlSelection {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const messages: string[] = [];
  const fallbackRegionSlug = defaultRegionSlug(registry);
  const regionParam = params.get("region");
  let regionSlug = fallbackRegionSlug;

  if (regionParam !== null) {
    if (registry.regions.some((region) => region.slug === regionParam)) {
      regionSlug = regionParam;
    } else {
      messages.push(`URL の地域 "${regionParam}" は登録されていないため、既定の地域を表示します。`);
    }
  }

  const scenarioParam = params.get("scenario");
  let scenarioSlug = firstScenarioForRegion(registry, regionSlug)?.slug ?? null;
  if (scenarioParam !== null) {
    const requestedScenario = registry.scenarios.find((scenario) => scenario.slug === scenarioParam);
    if (!requestedScenario) {
      messages.push(`URL のシナリオ "${scenarioParam}" は公開されていないため、地域の既定の表示に戻しました。`);
    } else if (requestedScenario.region_slug === regionSlug) {
      scenarioSlug = requestedScenario.slug;
    } else if (regionParam === null) {
      regionSlug = requestedScenario.region_slug;
      scenarioSlug = requestedScenario.slug;
    } else {
      messages.push(
        `URL のシナリオ "${scenarioParam}" は地域 "${regionSlug}" のシナリオではないため、地域の既定の表示に戻しました。`,
      );
      scenarioSlug = firstScenarioForRegion(registry, regionSlug)?.slug ?? null;
    }
  }

  return { regionSlug, scenarioSlug, messages };
}

export function serializeAtlasUrlSelection(
  regionSlug: string,
  scenarioSlug: string | null,
  options: { draftData?: boolean; draftOptOut?: boolean } = {},
): string {
  const params = new URLSearchParams();
  params.set("region", regionSlug);
  if (scenarioSlug !== null) params.set("scenario", scenarioSlug);
  if (options.draftData === true) params.set("drafts", "1");
  else if (options.draftOptOut === true) params.set("drafts", "0");
  return `?${params.toString()}`;
}
