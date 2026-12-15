import type { RadialMarkerOutput, RadialRayOutput, RadialSectionOutput } from "./radialOutputSchema";

export interface SkylineMarkerLayout {
  site_slug: string;
  name: string;
  azimuth_deg: number;
  x: number;
  lane: number;
  symbol: string;
}

export interface SkylineChartGeometry {
  width: number;
  height: number;
  plotLeft: number;
  plotRight: number;
  plotTop: number;
  plotBottom: number;
  yDomain: [number, number];
  zeroY: number;
  linePaths: string[];
  yTicks: number[];
  markers: SkylineMarkerLayout[];
  xForAzimuth(azimuthDeg: number): number;
  yForAngle(angleDeg: number): number;
}

function rounded(value: number): number {
  return Math.round(value * 100) / 100;
}

export function buildSkylineChartGeometry(
  rays: readonly Pick<RadialRayOutput, "azimuth_deg" | "statistics">[],
  width = 640,
  height = 240,
  markers: readonly Pick<RadialMarkerOutput, "site_slug" | "name" | "site_type" | "azimuth_deg">[] = [],
): SkylineChartGeometry {
  const plotLeft = 44;
  const plotRight = width - 14;
  const plotBottom = height - 34;
  const angles = rays.flatMap((ray) => (ray.statistics.max_elevation_angle_deg === null ? [] : [ray.statistics.max_elevation_angle_deg]));
  const rawMin = angles.length === 0 ? 0 : Math.min(0, ...angles);
  const rawMax = angles.length === 0 ? 1 : Math.max(1, ...angles);
  const padding = Math.max(0.4, (rawMax - rawMin) * 0.08);
  const yMin = rawMin - padding;
  const yMax = rawMax + padding;
  const xForAzimuth = (azimuthDeg: number) => plotLeft + (azimuthDeg / 360) * (plotRight - plotLeft);

  const sortedMarkers = [...markers].sort((left, right) => left.azimuth_deg - right.azimuth_deg);
  const laneLastX: number[] = [];
  const minimumSeparationPx = 72;
  const markerLayouts = sortedMarkers.map((marker) => {
    const x = xForAzimuth(marker.azimuth_deg);
    let lane = laneLastX.findIndex((lastX) => x - lastX >= minimumSeparationPx);
    if (lane === -1) lane = laneLastX.length;
    laneLastX[lane] = x;
    return {
      site_slug: marker.site_slug,
      name: marker.name,
      azimuth_deg: marker.azimuth_deg,
      x,
      lane,
      symbol: marker.site_type === "kiridoshi" || marker.site_type === "切通" ? "∧" : "◦",
    };
  });
  const maxMarkerLane = markerLayouts.reduce((maximum, marker) => Math.max(maximum, marker.lane), 0);
  const plotTop = 34 + Math.max(0, maxMarkerLane - 1) * 12;
  const yForAngle = (angleDeg: number) => plotBottom - ((angleDeg - yMin) / (yMax - yMin)) * (plotBottom - plotTop);

  const sortedRays = [...rays].sort((left, right) => left.azimuth_deg - right.azimuth_deg);
  const linePaths: string[] = [];
  let currentPath: string[] = [];
  const flush = () => {
    if (currentPath.length > 0) linePaths.push(currentPath.join(" "));
    currentPath = [];
  };
  for (const ray of sortedRays) {
    const angle = ray.statistics.max_elevation_angle_deg;
    if (angle === null) {
      flush();
      continue;
    }
    const command = currentPath.length === 0 ? "M" : "L";
    currentPath.push(`${command}${rounded(xForAzimuth(ray.azimuth_deg))} ${rounded(yForAngle(angle))}`);
  }
  flush();

  const yTicks: number[] = [];
  const tickStep = Math.max(1, Math.ceil((yMax - yMin) / 4));
  for (let tick = Math.ceil(yMin / tickStep) * tickStep; tick <= yMax; tick += tickStep) yTicks.push(tick);

  return {
    width,
    height,
    plotLeft,
    plotRight,
    plotTop,
    plotBottom,
    yDomain: [yMin, yMax],
    zeroY: yForAngle(0),
    linePaths,
    yTicks,
    markers: markerLayouts,
    xForAzimuth,
    yForAngle,
  };
}

export function cardinalDirectionLabel(azimuthDeg: number): string {
  const labels = ["北", "北東", "東", "南東", "南", "南西", "西", "北西"];
  const normalized = ((azimuthDeg % 360) + 360) % 360;
  return labels[Math.round(normalized / 45) % 8];
}

function formatAzimuth(azimuthDeg: number): string {
  return `${Math.round(azimuthDeg * 10) / 10}度（${cardinalDirectionLabel(azimuthDeg)}）`;
}

export function summarizeRadialSection(radial: Pick<RadialSectionOutput, "statistics" | "rays">): string {
  const parts: string[] = [];
  const stats = radial.statistics;
  if (stats.highest_max_elevation_angle_deg !== null && stats.highest_max_elevation_angle_azimuth_deg !== null) {
    parts.push(
      `最も高く見える方位は ${formatAzimuth(stats.highest_max_elevation_angle_azimuth_deg)}で、仰角は ${stats.highest_max_elevation_angle_deg.toFixed(1)}度です。`,
    );
  }
  if (stats.lowest_max_elevation_angle_deg !== null && stats.lowest_max_elevation_angle_azimuth_deg !== null) {
    parts.push(
      `最も低く見える方位は ${formatAzimuth(stats.lowest_max_elevation_angle_azimuth_deg)}で、仰角は ${stats.lowest_max_elevation_angle_deg.toFixed(1)}度です。`,
    );
  }
  if (stats.missing_ray_azimuths_deg.length > 0) {
    parts.push(`${stats.missing_ray_azimuths_deg.map(formatAzimuth).join("、")}では有効な標高データがありません。`);
  }
  const partialMissing = radial.rays
    .filter((ray) => !stats.missing_ray_azimuths_deg.includes(ray.azimuth_deg) && ray.statistics.missing_sample_count > 0)
    .map((ray) => ray.azimuth_deg);
  if (partialMissing.length > 0) {
    parts.push(`${partialMissing.map((azimuth) => `${azimuth}度`).join("、")}では一部の標高データが欠損しています。`);
  }
  return parts.join(" ");
}
