import { computeProfileStatistics } from "./profileComputation";
import { terrainProfileOutputSchema, type TerrainProfileOutput } from "./profileOutputSchema";
import type { RadialSectionOutput } from "./radialOutputSchema";
import { cardinalDirectionLabel } from "./skylineChart";

function azimuthText(azimuthDeg: number): string {
  return `${Math.round(azimuthDeg * 10) / 10}`;
}

export function terrainProfileForRadialRay(radial: RadialSectionOutput, azimuthDeg: number): TerrainProfileOutput | null {
  const ray = radial.rays.find((candidate) => Math.abs(candidate.azimuth_deg - azimuthDeg) < 1e-6);
  if (!ray || ray.samples.length < 2) return null;
  const samples = ray.samples.map((sample) => ({
    d_m: Math.round(sample.d_m),
    lon: sample.lon,
    lat: sample.lat,
    elev_m: sample.elev_m,
  }));
  const azimuth = azimuthText(ray.azimuth_deg);
  const direction = cardinalDirectionLabel(ray.azimuth_deg);
  const output = {
    slug: `${radial.slug}-ray-${azimuth.replaceAll(".", "-")}`,
    region_slug: radial.region_slug,
    mode: "cross_section" as const,
    road_slug: null,
    name: {
      ja: `${radial.name.ja} ${direction}（${azimuth}度）の光線`,
      en: `${radial.name.en}, ray at ${azimuth} degrees`,
    },
    description: {
      ja: `${radial.center_label.ja}から${direction}（${azimuth}度）へ伸びる光線の断面です。`,
      en: `Elevation along the ray extending ${azimuth} degrees from the center.`,
    },
    keywords: ["全方位断面", "光線", radial.slug],
    geometry: [
      [ray.samples[0].lon, ray.samples[0].lat],
      [ray.samples[ray.samples.length - 1].lon, ray.samples[ray.samples.length - 1].lat],
    ],
    dataset_id: radial.dataset_id,
    sampling_interval_m: radial.sampling_interval_m,
    dataset: radial.dataset,
    accessed_at: radial.accessed_at,
    algorithm_version: radial.algorithm_version,
    interpolation: "bilinear" as const,
    smoothing: "none" as const,
    slope_window_m: 100,
    ellipsoid: radial.ellipsoid,
    samples,
    statistics: computeProfileStatistics(samples, 100),
  };
  return terrainProfileOutputSchema.parse(output);
}
