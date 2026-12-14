export const TINT_MISSING_ELEVATION_M = -10000;

const TERRARIUM_STEP_M = 1 / 256;
const TRANSPARENT = "rgba(0,0,0,0)";

export type ElevationColorRampExpression = [
  "interpolate",
  ["linear"],
  ["elevation"],
  ...Array<number | string>,
];

export function buildElevationColorRampExpression(stops: readonly number[], colors: readonly string[]): ElevationColorRampExpression {
  if (stops.length !== colors.length) throw new Error("elevation stops and colors must have the same length");
  if (stops.length < 2) throw new Error("at least two elevation stops are required");
  const firstColor = colors[0];
  const expression: ElevationColorRampExpression = [
    "interpolate",
    ["linear"],
    ["elevation"],
    TINT_MISSING_ELEVATION_M,
    TRANSPARENT,
    TINT_MISSING_ELEVATION_M + TERRARIUM_STEP_M,
    TRANSPARENT,
    TINT_MISSING_ELEVATION_M + 2 * TERRARIUM_STEP_M,
    firstColor,
  ];
  stops.forEach((stop, index) => {
    expression.push(stop, colors[index]);
  });
  return expression;
}

export interface ElevationRampLegendEntry {
  elevation_m: number;
  color: string;
}

export function elevationRampLegend(stops: readonly number[], colors: readonly string[]): ElevationRampLegendEntry[] {
  if (stops.length !== colors.length) throw new Error("elevation stops and colors must have the same length");
  return stops.map((stop, index) => ({ elevation_m: stop, color: colors[index] }));
}
