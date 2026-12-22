import { describe, expect, it } from "vitest";

import { probeKiridoshiOrientations, renderKiridoshiProbeMarkdown, type KiridoshiProbeSiteResult } from "../kiridoshiProbe";

describe("probeKiridoshiOrientations", () => {
  it("中心に近い両側の平均の高さ差の小さい方が最も大きい 15 度方位を選ぶ", () => {
    const result = probeKiridoshiOrientations({
      centerElevation: 50,
      sampleOffset: (azimuthDeg, signedDistanceM) => {
        const distance = Math.abs(signedDistanceM);
        if (azimuthDeg === 90) return 50 + Math.min(distance / 5, 24);
        if (azimuthDeg === 60) return 50 + Math.min(distance / 5, signedDistanceM > 0 ? 30 : 8);
        return 51 - distance / 10;
      },
    });

    expect(result.selected).toMatchObject({ azimuth_deg: 90, score_m: 5.5 });
    expect(result.selected?.forward.max_elevation_diff_m).toBe(24);
    expect(result.selected?.backward.max_elevation_diff_m).toBe(24);
    expect(result.directions).toHaveLength(24);
  });

  it("片側が中心より高くならない方位は断面を作らない", () => {
    const result = probeKiridoshiOrientations({
      centerElevation: 50,
      sampleOffset: (_azimuthDeg, signedDistanceM) => (signedDistanceM > 0 ? 60 : 40),
    });

    expect(result.selected).toBeNull();
    expect(result.reason).toContain("両側");
  });


  it("断面の向きは中心に近い側面の平均的な高まりで決め、遠方の高所に引きずられない", () => {
    const result = probeKiridoshiOrientations({
      centerElevation: 50,
      sampleOffset: (azimuthDeg, signedDistanceM) => {
        const distance = Math.abs(signedDistanceM);
        if (azimuthDeg === 0) return distance <= 50 ? 51 : 150;
        if (azimuthDeg === 90) return 55;
        return 40;
      },
    });

    expect(result.selected?.azimuth_deg).toBe(90);
  });

  it("遠方だけが高く、中心に近い側面の平均が中心以下なら断面を作らない", () => {
    const result = probeKiridoshiOrientations({
      centerElevation: 50,
      sampleOffset: (_azimuthDeg, signedDistanceM) => {
        const distance = Math.abs(signedDistanceM);
        if (signedDistanceM < 0 && distance <= 50) return 45;
        return 60;
      },
    });

    expect(result.selected).toBeNull();
  });

  it("欠測を数え、欠測を 0 m にしない", () => {
    const result = probeKiridoshiOrientations({
      centerElevation: 50,
      sampleOffset: (azimuthDeg, signedDistanceM) => {
        if (azimuthDeg === 0 && signedDistanceM === 10) return null;
        return 55;
      },
    });

    const north = result.directions.find((direction) => direction.azimuth_deg === 0);
    expect(north?.forward.missing_count).toBe(1);
    expect(north?.forward.max_elevation_diff_m).toBe(5);
    expect(result.selected?.azimuth_deg).toBe(15);
  });
});

describe("renderKiridoshiProbeMarkdown", () => {
  it("地点・中心標高・方位・左右の高さ差・欠測を表に出す", () => {
    const results: KiridoshiProbeSiteResult[] = [
      {
        slug: "kiridoshi-test",
        name: "試験切通",
        lon: 139.5,
        lat: 35.3,
        center_elevation_m: 50.12,
        selected_azimuth_deg: 90,
        score_m: 20.25,
        forward: { max_distance_m: 75, max_elevation_m: 70.37, max_elevation_diff_m: 20.25, near_mean_elevation_diff_m: 12.1, near_max_elevation_diff_m: 20.25, missing_count: 0, valid_count: 30, sample_count: 30 },
        backward: { max_distance_m: 80, max_elevation_m: 72.37, max_elevation_diff_m: 22.25, near_mean_elevation_diff_m: 13.1, near_max_elevation_diff_m: 22.25, missing_count: 1, valid_count: 29, sample_count: 30 },
        geometry: [
          [139.4, 35.3],
          [139.6, 35.3],
        ],
        reason: null,
      },
    ];
    const markdown = renderKiridoshiProbeMarkdown(results);
    expect(markdown).toContain("kiridoshi-test");
    expect(markdown).toContain("50.1");
    expect(markdown).toContain("90");
    expect(markdown).toContain("20.3");
    expect(markdown).toContain("22.3");
    expect(markdown).toContain("1/60");
    expect(markdown).toContain("15 度ごと");
    expect(markdown).toContain("## 結果の概要");
    expect(markdown).toContain("npx tsx scripts/probe-kiridoshi-cross-sections.ts");
    expect(markdown).toContain("高さ精度（標準偏差）");
    expect(markdown).toContain("選定スコア");
  });
});
