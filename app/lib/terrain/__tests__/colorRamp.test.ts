import { describe, expect, it } from "vitest";

import { buildElevationColorRampExpression, elevationRampLegend, TINT_MISSING_ELEVATION_M } from "../colorRamp";

const stops = [0, 15, 30, 50];
const colors = ["#f7fcb9", "#addd8e", "#78c679", "#245b4e"];

describe("buildElevationColorRampExpression", () => {
  it("欠損の番兵値を透明にし、地域の標高区切りを使う", () => {
    const expression = buildElevationColorRampExpression(stops, colors);
    expect(expression[0]).toBe("interpolate");
    expect(expression[2]).toEqual(["elevation"]);
    expect(expression[3]).toBe(TINT_MISSING_ELEVATION_M);
    expect(expression[4]).toBe("rgba(0,0,0,0)");
    expect(expression[7]).toBeCloseTo(TINT_MISSING_ELEVATION_M + 2 / 256, 10);
    expect(expression[8]).toBe(colors[0]);
    expect(expression.slice(9)).toEqual([0, colors[0], 15, colors[1], 30, colors[2], 50, colors[3]]);
    expect(expression).not.toContain("white");
    expect(expression).not.toContain("#ffffff");
  });

  it("入力の数が合わない場合はエラーにする", () => {
    expect(() => buildElevationColorRampExpression([0, 10], ["#000000"])).toThrow(/same length|同じ数/);
  });
});

describe("elevationRampLegend", () => {
  it("凡例に標高と色を対応づける", () => {
    expect(elevationRampLegend(stops, colors)).toEqual([
      { elevation_m: 0, color: "#f7fcb9" },
      { elevation_m: 15, color: "#addd8e" },
      { elevation_m: 30, color: "#78c679" },
      { elevation_m: 50, color: "#245b4e" },
    ]);
  });
});
