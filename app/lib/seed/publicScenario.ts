import type { SeedData } from "./schema";

export function buildPublicScenario(seed: SeedData): SeedData {
  const publishedSiteSlugs = new Set(
    seed.sites.filter((site) => site.publish_status === "published").map((site) => site.slug),
  );
  const publishedEventSlugs = new Set(
    seed.events.filter((event) => event.publish_status === "published").map((event) => event.slug),
  );

  const compareText = (left: string, right: string) => (left < right ? -1 : left > right ? 1 : 0);

  const sites = seed.sites
    .filter((site) => publishedSiteSlugs.has(site.slug))
    .map((site) => ({ ...site }))
    .sort((left, right) => compareText(left.slug, right.slug));
  const events = seed.events
    .filter((event) => publishedEventSlugs.has(event.slug))
    .map((event) => ({ ...event }))
    .sort((left, right) => compareText(left.start_date, right.start_date) || compareText(left.slug, right.slug));
  const steps = seed.steps
    .filter((step) => step.event_slug === null || publishedEventSlugs.has(step.event_slug))
    .map((step) => ({ ...step, camera: { ...step.camera, center: [...step.camera.center] as [number, number] } }))
    .sort((a, b) => a.seq - b.seq);
  const publishedStepSlugs = new Set(steps.flatMap((step) => (step.slug === undefined ? [] : [step.slug])));
  const claims = seed.claims
    .filter((claim) =>
      claim.entity_type === "site"
        ? publishedSiteSlugs.has(claim.entity_slug)
        : claim.entity_type === "event"
          ? publishedEventSlugs.has(claim.entity_slug)
          : publishedStepSlugs.has(claim.entity_slug),
    )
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

  const usedSourceSlugs = new Set(claims.map((claim) => claim.source_slug));
  const sources = seed.sources
    .filter((source) => usedSourceSlugs.has(source.slug))
    .map((source) => ({ ...source }))
    .sort((left, right) => compareText(left.slug, right.slug));

  return {
    scenario: {
      ...seed.scenario,
      default_camera: {
        ...seed.scenario.default_camera,
        center: [...seed.scenario.default_camera.center] as [number, number],
      },
    },
    sources,
    sites,
    events,
    steps,
    claims,
  };
}
