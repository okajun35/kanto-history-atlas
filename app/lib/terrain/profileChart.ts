export interface ProfileChartSample {
  d_m: number;
  elev_m: number | null;
}

export interface ProfileChartGeometry {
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
  linePaths: string[];
  areaPaths: string[];
  xForDistance(distanceM: number): number;
  yForElevation(elevationM: number): number;
}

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

export function buildProfileChartGeometry(
  samples: readonly ProfileChartSample[],
  width = 640,
  height = 220,
  yDomainOverride?: readonly [number, number],
): ProfileChartGeometry {
  const plotLeft = 48;
  const plotRight = width - 14;
  const plotTop = 12;
  const plotBottom = height - 30;
  const xMax = Math.max(1, samples.at(-1)?.d_m ?? 1);
  const elevations = samples.map((sample) => sample.elev_m).filter((value): value is number => value !== null);
  const rawMin = elevations.length > 0 ? Math.min(...elevations) : 0;
  const rawMax = elevations.length > 0 ? Math.max(...elevations) : 10;
  const range = rawMax - rawMin;
  const padding = Math.max(range === 0 ? 10 : range * 0.08, 3);
  const validOverride =
    yDomainOverride !== undefined &&
    Number.isFinite(yDomainOverride[0]) &&
    Number.isFinite(yDomainOverride[1]) &&
    yDomainOverride[1] > yDomainOverride[0]
      ? yDomainOverride
      : null;
  const yMin = validOverride ? validOverride[0] : rawMin - padding;
  const yMax = validOverride ? validOverride[1] : rawMax + padding;
  const xForDistance = (distanceM: number) => plotLeft + (distanceM / xMax) * (plotRight - plotLeft);
  const yForElevation = (elevationM: number) => plotBottom - ((elevationM - yMin) / (yMax - yMin)) * (plotBottom - plotTop);

  const linePaths: string[] = [];
  const areaPaths: string[] = [];
  let currentPoints: Array<{ x: number; y: number }> = [];
  const flush = () => {
    if (currentPoints.length === 0) return;
    const points = currentPoints.length === 1 ? [...currentPoints, currentPoints[0]] : currentPoints;
    const linePath = points
      .map((point, index) => `${index === 0 ? "M" : "L"}${roundCoordinate(point.x)} ${roundCoordinate(point.y)}`)
      .join(" ");
    linePaths.push(linePath);
    const first = points[0];
    const last = points[points.length - 1];
    areaPaths.push(
      `${linePath} L${roundCoordinate(last.x)} ${roundCoordinate(plotBottom)} L${roundCoordinate(first.x)} ${roundCoordinate(plotBottom)} Z`,
    );
    currentPoints = [];
  };

  for (const sample of samples) {
    if (sample.elev_m === null) {
      flush();
      continue;
    }
    currentPoints.push({ x: xForDistance(sample.d_m), y: yForElevation(sample.elev_m) });
  }
  flush();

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
    linePaths,
    areaPaths,
    xForDistance,
    yForElevation,
  };
}

export function nearestProfileSampleIndexAtX(
  samples: readonly ProfileChartSample[],
  chart: ProfileChartGeometry,
  x: number,
): number | null {
  if (samples.length === 0) return null;
  const clampedX = Math.max(chart.plotLeft, Math.min(chart.plotRight, x));
  const distance = ((clampedX - chart.plotLeft) / (chart.plotRight - chart.plotLeft)) * chart.xDomain[1];
  let nearestIndex = 0;
  let nearestDistance = Number.POSITIVE_INFINITY;
  samples.forEach((sample, index) => {
    const difference = Math.abs(sample.d_m - distance);
    if (difference < nearestDistance) {
      nearestDistance = difference;
      nearestIndex = index;
    }
  });
  return nearestIndex;
}
