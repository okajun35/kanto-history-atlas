import type { Feature, FeatureCollection, LineString, Point } from "geojson";

import type { RadialSectionOutput } from "./radialOutputSchema";

type RadialMapProperties = {
  kind: "center" | "ray" | "marker";
  label?: string;
  azimuth_deg?: number;
  selected?: boolean;
  site_slug?: string;
  name?: string;
  distance_m?: number;
};

export type RadialMapFeatureCollection = FeatureCollection<LineString | Point, RadialMapProperties>;

export function buildRadialMapFeatureCollection(
  radial: Pick<RadialSectionOutput, "center" | "center_label" | "rays" | "markers">,
  selectedAzimuthDeg: number | null,
): RadialMapFeatureCollection {
  const features: Feature<LineString | Point, RadialMapProperties>[] = [
    {
      type: "Feature",
      geometry: { type: "Point", coordinates: [...radial.center] },
      properties: { kind: "center", label: radial.center_label.ja },
    },
  ];

  for (const ray of radial.rays) {
    features.push({
      type: "Feature",
      geometry: {
        type: "LineString",
        coordinates: ray.samples.map((sample) => [sample.lon, sample.lat]),
      },
      properties: {
        kind: "ray",
        azimuth_deg: ray.azimuth_deg,
        selected: selectedAzimuthDeg !== null && Math.abs(ray.azimuth_deg - selectedAzimuthDeg) < 1e-6,
      },
    });
  }

  for (const marker of radial.markers) {
    features.push({
      type: "Feature",
      geometry: {
        type: "LineString",
        coordinates: [
          [...radial.center],
          [marker.lon, marker.lat],
        ],
      },
      properties: {
        kind: "marker",
        site_slug: marker.site_slug,
        name: marker.name,
        azimuth_deg: marker.azimuth_deg,
        distance_m: marker.distance_m,
      },
    });
  }

  return { type: "FeatureCollection", features };
}
