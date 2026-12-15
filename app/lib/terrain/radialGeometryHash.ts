import { createHash } from "node:crypto";

import type { RadialSectionDefinition } from "./radialDefinitions";

export function radialGeometryHash(
  definition: RadialSectionDefinition,
  markerCoordinates: readonly { site_slug: string; lon: number; lat: number }[],
): string {
  const canonical = {
    slug: definition.slug,
    region_slug: definition.region_slug,
    name: definition.name,
    description: definition.description,
    center: definition.center,
    center_label: definition.center_label,
    azimuth_step_deg: definition.azimuth_step_deg,
    radius_m: definition.radius_m,
    dataset_id: definition.dataset_id,
    sampling_interval_m: definition.sampling_interval_m,
    marker_scenario_slug: definition.marker_scenario_slug ?? null,
    marker_site_slugs: definition.marker_site_slugs ?? [],
    markers: markerCoordinates.map((marker) => ({ site_slug: marker.site_slug, lon: marker.lon, lat: marker.lat })),
  };
  return createHash("sha256").update(JSON.stringify(canonical)).digest("hex");
}
