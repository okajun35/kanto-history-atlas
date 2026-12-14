import { describe, expect, it } from "vitest";

import { buildProfileChartGeometry, nearestProfileSampleIndexAtX } from "../profileChart";

const samples = [
  { d_m: 0, elev_m: 10 },
  { d_m: 10, elev_m: 20 },
  { d_m: 20, elev_m: null },
  { d_m: 30, elev_m: 30 },
  { d_m: 40, elev_m: 5 },
];

describe("buildProfileChartGeometry", () => {
  it("null の前後で線を切り、有効な区間だけ path にする", () => {
    const chart = buildProfileChartGeometry(samples, 640, 220);
    expect(chart.linePaths).toHaveLength(2);
    expect(chart.linePaths[0]).toContain("M");
    expect(chart.linePaths[1]).toContain("L");
    expect(chart.linePaths.join(" ")).not.toContain("NaN");
    expect(chart.areaPaths).toHaveLength(2);
  });

  it("縦軸に標高の余白を持たせ、平坦でも範囲を作る", () => {
    const chart = buildProfileChartGeometry(samples, 640, 220);
    expect(chart.yDomain[0]).toBeLessThan(5);
    expect(chart.yDomain[1]).toBeGreaterThan(30);
    const flat = buildProfileChartGeometry([{ d_m: 0, elev_m: 10 }, { d_m: 10, elev_m: 10 }], 640, 220);
    expect(flat.yDomain[0]).toBeLessThan(10);
    expect(flat.yDomain[1]).toBeGreaterThan(10);
  });

  it("x/y スケール関数と目盛りを返す", () => {
    const chart = buildProfileChartGeometry(samples, 640, 220);
    expect(chart.xForDistance(0)).toBeCloseTo(chart.plotLeft, 6);
    expect(chart.xForDistance(40)).toBeCloseTo(chart.plotRight, 6);
    expect(chart.yForElevation(chart.yDomain[0])).toBeCloseTo(chart.plotBottom, 6);
    expect(chart.yForElevation(chart.yDomain[1])).toBeCloseTo(chart.plotTop, 6);
    expect(chart.xTicks.every((tick) => tick >= 0 && tick <= 40)).toBe(true);
    expect(chart.yTicks.every((tick) => tick >= chart.yDomain[0] && tick <= chart.yDomain[1])).toBe(true);
  });
});

describe("nearestProfileSampleIndexAtX", () => {
  it("グラフ x 位置に最も近い sample を返す", () => {
    const chart = buildProfileChartGeometry(samples, 640, 220);
    expect(nearestProfileSampleIndexAtX(samples, chart, chart.xForDistance(11))).toBe(1);
    expect(nearestProfileSampleIndexAtX(samples, chart, chart.xForDistance(39))).toBe(4);
  });
});
