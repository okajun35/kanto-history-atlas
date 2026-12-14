import { describe, expect, it } from "vitest";

import { GRS80, vincentyDirect, vincentyInverse, type Ellipsoid } from "../geodesy";

const INTERNATIONAL_1924: Ellipsoid = {
  name: "International 1924",
  semi_major_axis_m: 6378388,
  inverse_flattening: 297,
};

// Vincenty の論文にある Flinders Peak から Buninyong への既知の値。
const FLINDERS_PEAK: [number, number] = [144 + 25 / 60 + 29.5244 / 3600, -(37 + 57 / 60 + 3.7203 / 3600)];
const BUNINYONG: [number, number] = [143 + 55 / 60 + 35.3839 / 3600, -(37 + 39 / 60 + 10.1561 / 3600)];

describe("vincentyInverse", () => {
  it("論文の既知の測地距離と初期方位角に一致する", () => {
    // よく引用される 54972.271 m は、実際には GRS80/WGS84 系の扁平率で一致する。
    // International 1924 では約 54974.372 m になり、この違いは最終報告でも明記する。
    const result = vincentyInverse(FLINDERS_PEAK, BUNINYONG, GRS80);
    expect(result.distance_m).toBeCloseTo(54972.271, 2);
    expect(result.initial_bearing_deg).toBeCloseTo(306 + 52 / 60 + 5.37 / 3600, 4);
  });

  it("International 1924 を明示した場合はその楕円体の距離を返す", () => {
    const result = vincentyInverse(FLINDERS_PEAK, BUNINYONG, INTERNATIONAL_1924);
    expect(result.distance_m).toBeCloseTo(54974.372, 2);
  });

  it("同一地点では距離 0 を返す", () => {
    const result = vincentyInverse([139.55, 35.32], [139.55, 35.32], GRS80);
    expect(result.distance_m).toBe(0);
  });

  it("収束しない対蹠点付近ではエラーにする", () => {
    expect(() => vincentyInverse([0, 0], [180, 0], GRS80)).toThrow(/converge|収束/i);
  });
});

describe("vincentyDirect", () => {
  it("論文の距離・方位角から終点を復元する", () => {
    const inverse = vincentyInverse(FLINDERS_PEAK, BUNINYONG, INTERNATIONAL_1924);
    const direct = vincentyDirect(FLINDERS_PEAK, inverse.distance_m, inverse.initial_bearing_deg, INTERNATIONAL_1924);
    expect(direct.lon).toBeCloseTo(BUNINYONG[0], 7);
    expect(direct.lat).toBeCloseTo(BUNINYONG[1], 7);
  });

  it("GRS80 の短距離で逆解法と往復一致する", () => {
    const start: [number, number] = [139.53, 35.322];
    const direct = vincentyDirect(start, 1000, 90, GRS80);
    const inverse = vincentyInverse(start, [direct.lon, direct.lat], GRS80);
    expect(inverse.distance_m).toBeCloseTo(1000, 6);
    expect(inverse.initial_bearing_deg).toBeCloseTo(90, 6);
  });
});
