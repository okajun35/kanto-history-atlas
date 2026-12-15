import type { RoadSegmentOrigin, RoadSeed, SeedData } from "../seed/schema";

export interface RouteSegmentCatalogEntry {
  scenario_slug: string;
  scenario_region_slug: string;
  scenario_publish_status: "draft" | "published";
  road_slug: string;
  road_name: string;
  road_type: RoadSeed["road_type"];
  period_label: string;
  road_publish_status: "draft" | "published";
  segment_id: string;
  segment_certainty: RoadSeed["segments"][number]["certainty"];
  origin: RoadSegmentOrigin;
  coordinates: [number, number][];
}

function cloneOrigin(origin: RoadSegmentOrigin): RoadSegmentOrigin {
  return origin.kind === "dataset_extract"
    ? { ...origin, vertex_range: [...origin.vertex_range] as [number, number] }
    : { ...origin };
}

export function routeSegmentCatalogFromSeeds(seeds: readonly SeedData[]): RouteSegmentCatalogEntry[] {
  return seeds.flatMap((seed) =>
    (seed.roads ?? []).flatMap((road) =>
      road.segments.map((segment) => ({
        scenario_slug: seed.scenario.slug,
        scenario_region_slug: seed.scenario.region_slug,
        scenario_publish_status: seed.scenario.publish_status ?? "published",
        road_slug: road.slug,
        road_name: road.name,
        road_type: road.road_type,
        period_label: road.period_label,
        road_publish_status: road.publish_status,
        segment_id: segment.id,
        segment_certainty: segment.certainty,
        origin: cloneOrigin(segment.origin),
        coordinates: segment.coordinates.map((coordinate) => [...coordinate] as [number, number]),
      })),
    ),
  );
}

export function findRouteSegmentCatalogEntry(
  entries: readonly RouteSegmentCatalogEntry[],
  scenarioSlug: string,
  roadSlug: string,
  segmentId: string,
): RouteSegmentCatalogEntry | null {
  return (
    entries.find(
      (entry) => entry.scenario_slug === scenarioSlug && entry.road_slug === roadSlug && entry.segment_id === segmentId,
    ) ?? null
  );
}

export function coordinatesWithDirection(coordinates: readonly (readonly [number, number])[], reverse: boolean): [number, number][] {
  const cloned = coordinates.map((coordinate) => [...coordinate] as [number, number]);
  return reverse ? cloned.reverse() : cloned;
}
