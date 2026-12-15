import type { Feature, FeatureCollection, LineString, Point } from "geojson";

import type { TerrainProfileOutput } from "../terrain/profileOutputSchema";

export const PROFILE_LINES_LAYER_ID = "profile-lines" as const;

type ProfileLineProperties = {
  kind: "line" | "endpoint" | "name";
  profile_slug: string;
  name_ja: string;
  label: string;
  endpoint_label: "A" | "B" | null;
  selected: boolean;
};

export type ProfileLinesFeatureCollection = FeatureCollection<LineString | Point, ProfileLineProperties>;

export function buildProfileLinesFeatureCollection(
  profiles: readonly Pick<TerrainProfileOutput, "slug" | "name" | "samples" | "geometry">[],
  selectedProfileSlug: string | null = null,
): ProfileLinesFeatureCollection {
  const features: Feature<LineString | Point, ProfileLineProperties>[] = [];
  for (const profile of profiles) {
    const coordinates =
      profile.samples.length >= 2
        ? profile.samples.map((sample) => [sample.lon, sample.lat] as [number, number])
        : profile.geometry.map((point) => [...point] as [number, number]);
    if (coordinates.length < 2) continue;
    const selected = profile.slug === selectedProfileSlug;
    const base = {
      profile_slug: profile.slug,
      name_ja: profile.name.ja,
      selected,
    };
    features.push({
      type: "Feature",
      geometry: { type: "LineString", coordinates },
      properties: { ...base, kind: "line", label: profile.name.ja, endpoint_label: null },
    });
    for (const [endpointLabel, coordinate] of [
      ["A", coordinates[0]],
      ["B", coordinates[coordinates.length - 1]],
    ] as const) {
      features.push({
        type: "Feature",
        geometry: { type: "Point", coordinates: [...coordinate] },
        properties: { ...base, kind: "endpoint", label: endpointLabel, endpoint_label: endpointLabel },
      });
    }
    const midpoint = coordinates[Math.floor((coordinates.length - 1) / 2)];
    features.push({
      type: "Feature",
      geometry: { type: "Point", coordinates: [...midpoint] },
      properties: { ...base, kind: "name", label: profile.name.ja, endpoint_label: null },
    });
  }
  return { type: "FeatureCollection", features };
}

