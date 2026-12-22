import type { SeedData } from "./schema";

function compareText(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

export function scenarioPublishStatus(seed: Pick<SeedData, "scenario">): "draft" | "published" {
  return seed.scenario.publish_status ?? "published";
}

export function isScenarioPublished(seed: Pick<SeedData, "scenario">): boolean {
  return scenarioPublishStatus(seed) === "published";
}

function cloneCamera<T extends { center: [number, number] }>(camera: T): T {
  return { ...camera, center: [...camera.center] as [number, number] };
}

function sortClaims(claims: SeedData["claims"]): SeedData["claims"] {
  return claims
    .map((claim) => ({ ...claim, aspect: claim.aspect ?? null }))
    .sort(
      (left, right) =>
        compareText(left.entity_type, right.entity_type) ||
        compareText(left.entity_slug, right.entity_slug) ||
        compareText(left.source_slug, right.source_slug) ||
        compareText(left.locator, right.locator) ||
        compareText(left.assertion, right.assertion) ||
        compareText(left.certainty, right.certainty) ||
        compareText(left.aspect ?? "", right.aspect ?? "") ||
        compareText(left.claim_type, right.claim_type) ||
        compareText(left.profile_slug ?? "", right.profile_slug ?? ""),
    );
}

function sortSites(sites: SeedData["sites"]): SeedData["sites"] {
  return sites.map((site) => ({ ...site })).sort((left, right) => compareText(left.slug, right.slug));
}

function sortEvents(events: SeedData["events"]): SeedData["events"] {
  return events
    .map((event) => ({ ...event }))
    .sort((left, right) => compareText(left.start_date, right.start_date) || compareText(left.slug, right.slug));
}

function sortSteps(steps: SeedData["steps"]): SeedData["steps"] {
  return steps
    .map((step) => ({ ...step, camera: cloneCamera(step.camera) }))
    .sort((left, right) => left.seq - right.seq);
}

function sortRoads(roads: NonNullable<SeedData["roads"]>): NonNullable<SeedData["roads"]> {
  return roads
    .map((road) => ({
      ...road,
      segments: road.segments.map((segment) => ({
        ...segment,
        coordinates: segment.coordinates.map((coordinate) => [...coordinate] as [number, number]),
        origin:
          segment.origin.kind === "dataset_extract"
            ? { ...segment.origin, vertex_range: [...segment.origin.vertex_range] as [number, number] }
            : { ...segment.origin },
      })),
    }))
    .sort((left, right) => compareText(left.slug, right.slug));
}

function cloneScenario(scenario: SeedData["scenario"]): SeedData["scenario"] {
  return {
    ...scenario,
    default_camera: cloneCamera(scenario.default_camera),
  };
}

export function selectPublishedScenarios(seeds: readonly SeedData[]): SeedData[] {
  return seeds.filter((seed) => isScenarioPublished(seed));
}

export function buildPublicScenario(seed: SeedData): SeedData {
  const publishedSiteSlugs = new Set(
    seed.sites.filter((site) => site.publish_status === "published").map((site) => site.slug),
  );
  const publishedEventSlugs = new Set(
    seed.events.filter((event) => event.publish_status === "published").map((event) => event.slug),
  );

  const sites = sortSites(seed.sites.filter((site) => publishedSiteSlugs.has(site.slug)));
  const events = sortEvents(seed.events.filter((event) => publishedEventSlugs.has(event.slug)));
  const steps = sortSteps(seed.steps.filter((step) => step.event_slug === null || publishedEventSlugs.has(step.event_slug)));
  const publishedStepSlugs = new Set(steps.flatMap((step) => (step.slug === undefined ? [] : [step.slug])));
  const publishedRoadSlugs = new Set(
    (seed.roads ?? []).filter((road) => road.publish_status === "published").map((road) => road.slug),
  );
  const claims = sortClaims(
    seed.claims.filter((claim) =>
      claim.entity_type === "site"
        ? publishedSiteSlugs.has(claim.entity_slug)
        : claim.entity_type === "event"
          ? publishedEventSlugs.has(claim.entity_slug)
          : claim.entity_type === "step"
            ? publishedStepSlugs.has(claim.entity_slug)
            : publishedRoadSlugs.has(claim.entity_slug),
    ),
  );

  const usedSourceSlugs = new Set(claims.map((claim) => claim.source_slug));
  for (const step of steps) {
    for (const beat of step.scene?.beats ?? []) {
      for (const sourceSlug of beat.source_slugs) usedSourceSlugs.add(sourceSlug);
    }
  }
  const sources = seed.sources
    .filter((source) => usedSourceSlugs.has(source.slug))
    .map((source) => ({ ...source }))
    .sort((left, right) => compareText(left.slug, right.slug));

  const result: SeedData = {
    scenario: cloneScenario(seed.scenario),
    sources,
    sites,
    events,
    steps,
    claims,
  };
  if (seed.roads !== undefined) {
    result.roads = sortRoads(seed.roads.filter((road) => publishedRoadSlugs.has(road.slug)));
  }
  return result;
}

export function buildDraftScenario(seed: SeedData): SeedData {
  const result: SeedData = {
    scenario: cloneScenario(seed.scenario),
    sources: seed.sources.map((source) => ({ ...source })).sort((left, right) => compareText(left.slug, right.slug)),
    sites: sortSites(seed.sites),
    events: sortEvents(seed.events),
    steps: sortSteps(seed.steps),
    claims: sortClaims(seed.claims),
  };
  if (seed.roads !== undefined) result.roads = sortRoads(seed.roads);
  return result;
}
