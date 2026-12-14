import type { Feature, FeatureCollection, LineString } from "geojson";

import type { RoadSeed, StepSeed } from "./seed/schema";

export interface RoadFeatureProperties {
  road_slug: string;
  road_name: string;
  road_type: RoadSeed["road_type"];
  segment_id: string;
  certainty: RoadSeed["segments"][number]["certainty"];
}

export type RoadsFeatureCollection = FeatureCollection<LineString, RoadFeatureProperties>;

export function buildRoadsFeatureCollection(roads: readonly RoadSeed[]): RoadsFeatureCollection {
  const features: Array<Feature<LineString, RoadFeatureProperties>> = roads.flatMap((road) =>
    road.segments.map((segment) => ({
      type: "Feature",
      geometry: {
        type: "LineString",
        coordinates: segment.coordinates.map((coordinate) => [...coordinate] as [number, number]),
      },
      properties: {
        road_slug: road.slug,
        road_name: road.name,
        road_type: road.road_type,
        segment_id: segment.id,
        certainty: segment.certainty,
      },
    })),
  );
  return { type: "FeatureCollection", features };
}

export function roadsForDisplay(roads: readonly RoadSeed[], currentStep: Pick<StepSeed, "road_slugs"> | null | undefined): RoadSeed[] {
  if (currentStep?.road_slugs !== undefined) {
    const roadsBySlug = new Map(roads.map((road) => [road.slug, road]));
    return currentStep.road_slugs.flatMap((slug) => {
      const road = roadsBySlug.get(slug);
      return road ? [road] : [];
    });
  }
  return roads.filter((road) => road.publish_status === "published");
}

export function usesRoisEdoRoadDataset(roads: readonly RoadSeed[]): boolean {
  return roads.some((road) =>
    road.segments.some((segment) => segment.origin.kind === "dataset_extract" && segment.origin.dataset === "rois-edo-road-v4"),
  );
}
