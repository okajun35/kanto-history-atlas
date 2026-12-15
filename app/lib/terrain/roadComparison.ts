import type { TerrainProfileOutput } from "./profileOutputSchema";

export type RoadComparisonMarkerShape = "circle" | "triangle" | "square" | "diamond";

export interface RoadComparisonSeries {
  profile: TerrainProfileOutput;
  slug: string;
  roadName: string;
  color: string;
  lineDasharray: number[] | null;
  markerShape: RoadComparisonMarkerShape;
  markerSymbol: "○" | "△" | "□" | "◇";
}

export interface RoadComparisonChartSeriesGeometry {
  slug: string;
  linePaths: string[];
  points: Array<{ sampleIndex: number; x: number; y: number; d_m: number; elev_m: number }>;
  endPoint: { sampleIndex: number; x: number; y: number; d_m: number; elev_m: number } | null;
}

export interface RoadComparisonChartGeometry {
  width: number;
  height: number;
  plotLeft: number;
  plotRight: number;
  plotTop: number;
  plotBottom: number;
  xDomain: [number, number];
  yDomain: [number, number];
  xTicks: number[];
  yTicks: number[];
  series: RoadComparisonChartSeriesGeometry[];
  xForDistance(distanceM: number): number;
  yForElevation(elevationM: number): number;
}

export interface RoadComparisonNearestSample {
  profileSlug: string;
  sampleIndex: number;
  distanceM: number;
  point: { x: number; y: number };
  distancePx: number;
}

export interface MeasurementConditionRow {
  key: string;
  label: string;
  value: string;
}

export interface VaryingMeasurementConditionRow {
  key: string;
  label: string;
  values: Array<{ slug: string; value: string }>;
}

const SERIES_COLORS = ["#2563eb", "#b45309", "#047857", "#7c3aed"] as const;
const MARKER_SHAPES: readonly RoadComparisonMarkerShape[] = ["circle", "triangle", "square", "diamond"];
const MARKER_SYMBOLS = ["○", "△", "□", "◇"] as const;

function roundCoordinate(value: number): number {
  return Math.round(value * 100) / 100;
}

function niceTicks(min: number, max: number, targetCount: number): number[] {
  if (!Number.isFinite(min) || !Number.isFinite(max) || max < min) return [];
  if (min === max) return [min];
  const roughStep = (max - min) / Math.max(1, targetCount);
  const magnitude = 10 ** Math.floor(Math.log10(roughStep));
  const normalized = roughStep / magnitude;
  const stepMultiplier = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 2.5 ? 2.5 : normalized <= 5 ? 5 : 10;
  const step = stepMultiplier * magnitude;
  const ticks: number[] = [];
  const first = Math.ceil(min / step - 1e-9) * step;
  for (let tick = first; tick <= max + 1e-9; tick += step) {
    ticks.push(Math.abs(tick) < step / 1e7 ? 0 : Math.round(tick * 1000) / 1000);
  }
  return ticks;
}

function lineDasharrayForCertainty(certainty: "confirmed" | "estimated" | "disputed" | undefined): number[] | null {
  if (certainty === "estimated") return [7, 4];
  if (certainty === "disputed") return [1.5, 3];
  return null;
}

export function assignRoadComparisonSeries(profiles: readonly TerrainProfileOutput[]): RoadComparisonSeries[] {
  return profiles.map((profile, index) => ({
    profile,
    slug: profile.slug,
    roadName: profile.road?.road_name ?? profile.name.ja,
    color: SERIES_COLORS[index % SERIES_COLORS.length],
    lineDasharray: lineDasharrayForCertainty(profile.road?.segment_certainty),
    markerShape: MARKER_SHAPES[index % MARKER_SHAPES.length],
    markerSymbol: MARKER_SYMBOLS[index % MARKER_SYMBOLS.length],
  }));
}

export function buildRoadComparisonChartGeometry(
  series: readonly RoadComparisonSeries[],
  width = 720,
  height = 260,
): RoadComparisonChartGeometry {
  const plotLeft = 58;
  const plotRight = width - 24;
  const plotTop = 16;
  const plotBottom = height - 42;
  const xMax = Math.max(1, ...series.map((entry) => entry.profile.statistics.total_length_m));
  const elevations = series.flatMap((entry) =>
    entry.profile.samples.flatMap((sample) => (sample.elev_m === null ? [] : [sample.elev_m])),
  );
  const rawMin = elevations.length > 0 ? Math.min(...elevations) : 0;
  const rawMax = elevations.length > 0 ? Math.max(...elevations) : 10;
  const range = rawMax - rawMin;
  const padding = Math.max(range === 0 ? 10 : range * 0.08, 3);
  const yMin = rawMin - padding;
  const yMax = rawMax + padding;
  const xForDistance = (distanceM: number) => plotLeft + (distanceM / xMax) * (plotRight - plotLeft);
  const yForElevation = (elevationM: number) => plotBottom - ((elevationM - yMin) / (yMax - yMin)) * (plotBottom - plotTop);

  const chartSeries = series.map((entry) => {
    const linePaths: string[] = [];
    const points: RoadComparisonChartSeriesGeometry["points"] = [];
    let currentPoints: Array<{ x: number; y: number }> = [];
    const flush = () => {
      if (currentPoints.length === 0) return;
      const drawablePoints = currentPoints.length === 1 ? [...currentPoints, currentPoints[0]] : currentPoints;
      linePaths.push(
        drawablePoints
          .map((point, index) => `${index === 0 ? "M" : "L"}${roundCoordinate(point.x)} ${roundCoordinate(point.y)}`)
          .join(" "),
      );
      currentPoints = [];
    };

    entry.profile.samples.forEach((sample, sampleIndex) => {
      if (sample.elev_m === null) {
        flush();
        return;
      }
      const point = {
        sampleIndex,
        x: xForDistance(sample.d_m),
        y: yForElevation(sample.elev_m),
        d_m: sample.d_m,
        elev_m: sample.elev_m,
      };
      points.push(point);
      currentPoints.push({ x: point.x, y: point.y });
    });
    flush();

    return {
      slug: entry.slug,
      linePaths,
      points,
      endPoint: points.at(-1) ?? null,
    };
  });

  return {
    width,
    height,
    plotLeft,
    plotRight,
    plotTop,
    plotBottom,
    xDomain: [0, xMax],
    yDomain: [yMin, yMax],
    xTicks: niceTicks(0, xMax, 5),
    yTicks: niceTicks(yMin, yMax, 4),
    series: chartSeries,
    xForDistance,
    yForElevation,
  };
}

function squaredDistanceToSegment(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
): { distancePx: number; ratio: number; x: number; y: number } {
  const dx = bx - ax;
  const dy = by - ay;
  const lengthSquared = dx * dx + dy * dy;
  const ratio = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lengthSquared));
  const x = ax + dx * ratio;
  const y = ay + dy * ratio;
  return { distancePx: Math.hypot(px - x, py - y), ratio, x, y };
}

export function nearestComparisonSampleAtPoint(
  series: readonly RoadComparisonSeries[],
  chart: RoadComparisonChartGeometry,
  x: number,
  y: number,
  tolerancePx = 24,
): RoadComparisonNearestSample | null {
  let nearest: (RoadComparisonNearestSample & { sortDistancePx: number }) | null = null;

  for (const entry of series) {
    const validSamples = entry.profile.samples.flatMap((sample, sampleIndex) =>
      sample.elev_m === null
        ? []
        : [{ ...sample, sampleIndex, x: chart.xForDistance(sample.d_m), y: chart.yForElevation(sample.elev_m) }],
    );
    if (validSamples.length === 0) continue;

    const candidates: Array<{ distancePx: number; distanceM: number; point: { x: number; y: number } }> = validSamples.map(
      (sample) => ({
        distancePx: Math.hypot(x - sample.x, y - sample.y),
        distanceM: sample.d_m,
        point: { x: sample.x, y: sample.y },
      }),
    );
    if (validSamples.length > 1) {
      for (let index = 1; index < validSamples.length; index += 1) {
        const previous = validSamples[index - 1];
        const current = validSamples[index];
        if (previous.sampleIndex + 1 !== current.sampleIndex) continue;
        const closest = squaredDistanceToSegment(x, y, previous.x, previous.y, current.x, current.y);
        candidates.push({
          distancePx: closest.distancePx,
          distanceM: previous.d_m + (current.d_m - previous.d_m) * closest.ratio,
          point: { x: closest.x, y: closest.y },
        });
      }
    }

    for (const candidate of candidates) {
      let nearestSampleIndex = validSamples[0].sampleIndex;
      let nearestSampleDifference = Number.POSITIVE_INFINITY;
      for (const sample of validSamples) {
        const difference = Math.abs(sample.d_m - candidate.distanceM);
        if (difference < nearestSampleDifference) {
          nearestSampleDifference = difference;
          nearestSampleIndex = sample.sampleIndex;
        }
      }
      if (!nearest || candidate.distancePx < nearest.sortDistancePx) {
        nearest = {
          profileSlug: entry.slug,
          sampleIndex: nearestSampleIndex,
          distanceM: candidate.distanceM,
          point: candidate.point,
          distancePx: candidate.distancePx,
          sortDistancePx: candidate.distancePx,
        };
      }
    }
  }

  if (!nearest || nearest.distancePx > tolerancePx) return null;
  return {
    profileSlug: nearest.profileSlug,
    sampleIndex: nearest.sampleIndex,
    distanceM: nearest.distanceM,
    point: nearest.point,
    distancePx: nearest.distancePx,
  };
}

function endpointKey(profile: TerrainProfileOutput): string {
  return profile.endpoints ? `${profile.endpoints.start.ja}${profile.endpoints.start.en}→${profile.endpoints.end.ja}${profile.endpoints.end.en}` : "";
}

export function comparisonEndpointsDiffer(profiles: readonly TerrainProfileOutput[]): boolean {
  return new Set(profiles.map((profile) => endpointKey(profile))).size > 1;
}

export function comparisonLengthsDiffer(profiles: readonly TerrainProfileOutput[]): boolean {
  const lengths = profiles.map((profile) => profile.statistics.total_length_m);
  return Math.max(...lengths) - Math.min(...lengths) > 0.5;
}

export function comparisonTargetSectionsDiffer(profiles: readonly TerrainProfileOutput[]): boolean {
  return comparisonEndpointsDiffer(profiles) || comparisonLengthsDiffer(profiles);
}

export function comparisonRoadTypesDiffer(profiles: readonly TerrainProfileOutput[]): boolean {
  return new Set(profiles.map((profile) => profile.road?.road_type).filter((value) => value !== undefined)).size > 1;
}

export function uncertainComparisonProfiles(profiles: readonly TerrainProfileOutput[]): TerrainProfileOutput[] {
  return profiles.filter(
    (profile) => profile.road?.segment_certainty === "estimated" || profile.road?.segment_certainty === "disputed",
  );
}

export function comparisonMeasurementConditions(profiles: readonly TerrainProfileOutput[]): {
  common: MeasurementConditionRow[];
  varying: VaryingMeasurementConditionRow[];
} {
  const rowDefinitions: Array<{ key: string; label: string; value(profile: TerrainProfileOutput): string }> = [
    { key: "dataset", label: "DEM", value: (profile) => `${profile.dataset.name.ja}（${profile.dataset.id}）` },
    { key: "resolution", label: "解像度", value: (profile) => `${profile.dataset.resolution_m} m` },
    { key: "sampling_interval", label: "サンプリング間隔", value: (profile) => `${profile.sampling_interval_m} m` },
    { key: "interpolation", label: "補間", value: () => "双線形補間" },
    { key: "smoothing", label: "平滑化", value: () => "なし" },
    { key: "algorithm_version", label: "算法版", value: (profile) => profile.algorithm_version },
    { key: "ellipsoid", label: "楕円体", value: (profile) => profile.ellipsoid.name },
    { key: "accessed_at", label: "DEM 取得日", value: (profile) => profile.accessed_at },
  ];
  const common: MeasurementConditionRow[] = [];
  const varying: VaryingMeasurementConditionRow[] = [];
  for (const row of rowDefinitions) {
    const values = profiles.map((profile) => ({ slug: profile.slug, value: row.value(profile) }));
    if (new Set(values.map((value) => value.value)).size <= 1) {
      common.push({ key: row.key, label: row.label, value: values[0]?.value ?? "" });
    } else {
      varying.push({ key: row.key, label: row.label, values });
    }
  }
  return { common, varying };
}

function formatKm(distanceM: number): string {
  return `${(distanceM / 1000).toFixed(2)} km`;
}

function formatElevation(value: number | null): string {
  return value === null ? "欠損" : `${Math.round(value)} m`;
}

export function comparisonAccessibilitySummary(profiles: readonly TerrainProfileOutput[]): string {
  const seriesText = profiles
    .map((profile) => {
      const roadName = profile.road?.road_name ?? profile.name.ja;
      const start = profile.endpoints?.start.ja ?? "始点不明";
      const end = profile.endpoints?.end.ja ?? "終点不明";
      return `${roadName}: 全長 ${formatKm(profile.statistics.total_length_m)}、最高 ${formatElevation(
        profile.statistics.max_elevation_m,
      )}、最低 ${formatElevation(profile.statistics.min_elevation_m)}、起点 ${start}、終点 ${end}`;
    })
    .join("。");
  const difference = comparisonEndpointsDiffer(profiles)
    ? "起終点の違い: 比較する区間は同じ起点・終点ではありません。"
    : comparisonLengthsDiffer(profiles)
      ? "起終点の違い: 起点・終点の名前は一致していますが、比較する区間の全長が異なります。"
      : "起終点の違い: 各系列の起点・終点の名前は一致しています。";
  return `${seriesText}。${difference}`;
}
