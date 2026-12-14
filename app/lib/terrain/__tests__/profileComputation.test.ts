import { describe, expect, it } from "vitest";

import { GRS80, vincentyInverse } from "../geodesy";
import { computeProfileStatistics, planProfileSamples } from "../profileComputation";

describe("planProfileSamples", () => {
  it("各区間の始点から一定間隔で点を置き、終点を含める", () => {
    const start: [number, number] = [139.53, 35.322];
    const end: [number, number] = [139.58, 35.322];
    const total = vincentyInverse(start, end, GRS80).distance_m;
    const samples = planProfileSamples([start, end], 100, GRS80);

    expect(samples[0]).toMatchObject({ d_m: 0, lon: start[0], lat: start[1] });
    expect(samples.at(-1)?.lon).toBeCloseTo(end[0], 8);
    expect(samples.at(-1)?.lat).toBeCloseTo(end[1], 8);
    expect(samples.at(-1)?.d_m).toBeCloseTo(total, 6);
    expect(samples).toHaveLength(Math.floor(total / 100) + 2);
    for (let index = 1; index < samples.length - 1; index += 1) {
      expect(samples[index].d_m).toBeCloseTo(index * 100, 5);
    }
  });

  it("複数区間では接続点を重複させず、距離を累積する", () => {
    const geometry: [number, number][] = [
      [139, 35],
      [139.01, 35],
      [139.01, 35.01],
    ];
    const first = vincentyInverse(geometry[0], geometry[1], GRS80).distance_m;
    const second = vincentyInverse(geometry[1], geometry[2], GRS80).distance_m;
    const samples = planProfileSamples(geometry, 100, GRS80);
    expect(samples.at(-1)?.d_m).toBeCloseTo(first + second, 5);
    const distances = samples.map((sample) => sample.d_m);
    expect(new Set(distances).size).toBe(distances.length);
  });
});

describe("computeProfileStatistics", () => {
  it("最高・最低・累積上昇下降を計算し、欠損をまたがない", () => {
    const statistics = computeProfileStatistics(
      [
        { d_m: 0, elev_m: 10 },
        { d_m: 10, elev_m: 15 },
        { d_m: 20, elev_m: null },
        { d_m: 30, elev_m: 20 },
        { d_m: 40, elev_m: 25 },
        { d_m: 50, elev_m: 5 },
      ],
      100,
    );
    expect(statistics.total_length_m).toBe(50);
    expect(statistics.min_elevation_m).toBe(5);
    expect(statistics.min_elevation_d_m).toBe(50);
    expect(statistics.max_elevation_m).toBe(25);
    expect(statistics.max_elevation_d_m).toBe(40);
    expect(statistics.relief_m).toBe(20);
    expect(statistics.start_elevation_m).toBe(10);
    expect(statistics.end_elevation_m).toBe(5);
    expect(statistics.cumulative_ascent_m).toBe(10);
    expect(statistics.cumulative_descent_m).toBe(20);
    expect(statistics.missing_sample_count).toBe(1);
    expect(statistics.missing_ranges).toEqual([{ start_d_m: 20, end_d_m: 20 }]);
  });

  it("有効な標高差が平坦だけのとき累積上昇・下降は null ではなく 0 にする", () => {
    const statistics = computeProfileStatistics([
      { d_m: 0, elev_m: 10 },
      { d_m: 10, elev_m: 10 },
      { d_m: 20, elev_m: null },
      { d_m: 30, elev_m: 10 },
    ], 100);
    expect(statistics.cumulative_ascent_m).toBe(0);
    expect(statistics.cumulative_descent_m).toBe(0);
  });

  it("100m 窓で最大傾斜を求め、欠損のある窓は使わない", () => {
    const samples: Array<{ d_m: number; elev_m: number | null }> = Array.from({ length: 21 }, (_, index) => ({
      d_m: index * 10,
      elev_m: index <= 10 ? index * 2 : 20,
    }));
    samples[15].elev_m = null;
    const statistics = computeProfileStatistics(samples, 100);
    expect(statistics.max_slope?.absolute_percent).toBeCloseTo(20, 5);
    expect(statistics.max_slope?.start_d_m).toBe(0);
    expect(statistics.max_slope?.end_d_m).toBe(100);
  });

  it("下りが最も急な場合は方向と符号を保持する", () => {
    const samples = Array.from({ length: 11 }, (_, index) => ({ d_m: index * 10, elev_m: 100 - index * 2 }));
    const statistics = computeProfileStatistics(samples, 100);
    expect(statistics.max_slope?.direction).toBe("downhill");
    expect(statistics.max_slope?.percent).toBeLessThan(0);
    expect(statistics.max_slope?.absolute_percent).toBeCloseTo(20, 5);
  });

  it("有効な連続サンプルがない場合は累積量と最大傾斜を null にする", () => {
    const statistics = computeProfileStatistics(
      [
        { d_m: 0, elev_m: 10 },
        { d_m: 10, elev_m: null },
        { d_m: 20, elev_m: 12 },
      ],
      100,
    );
    expect(statistics.cumulative_ascent_m).toBeNull();
    expect(statistics.cumulative_descent_m).toBeNull();
    expect(statistics.max_slope).toBeNull();
  });
});
