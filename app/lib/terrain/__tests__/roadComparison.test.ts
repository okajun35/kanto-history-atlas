import { describe, expect, it } from "vitest";

import { GRS80 } from "../geodesy";
import { computeProfileStatistics } from "../profileComputation";
import {
  assignRoadComparisonSeries,
  buildRoadComparisonChartGeometry,
  comparisonAccessibilitySummary,
  comparisonEndpointsDiffer,
  comparisonLengthsDiffer,
  comparisonMeasurementConditions,
  comparisonRoadTypesDiffer,
  comparisonTargetSectionsDiffer,
  nearestComparisonSampleAtPoint,
} from "../roadComparison";
import type { TerrainProfileOutput } from "../profileOutputSchema";

interface SampleInput {
  d_m: number;
  elev_m: number | null;
}

function makeRouteProfile(options: {
  slug: string;
  roadSlug: string;
  roadName: string;
  certainty: "confirmed" | "estimated" | "disputed";
  roadType: "edo_highway" | "medieval_road" | "ancient_road" | "other";
  samples: SampleInput[];
  startName?: string;
  endName?: string;
  startNameEn?: string;
  endNameEn?: string;
  samplingIntervalM?: number;
}): TerrainProfileOutput {
  const samples = options.samples.map((sample, index) => ({
    d_m: sample.d_m,
    lon: 139.1 + index * 0.001,
    lat: 35.2,
    elev_m: sample.elev_m,
  }));
  const statistics = computeProfileStatistics(samples, 100);
  const endpoints = {
    start: { ja: options.startName ?? `${options.roadName}の始点`, en: options.startNameEn ?? `${options.roadName} start` },
    end: { ja: options.endName ?? `${options.roadName}の終点`, en: options.endNameEn ?? `${options.roadName} end` },
  };
  return {
    slug: options.slug,
    region_slug: "hakone",
    mode: "route",
    road_slug: options.roadSlug,
    scenario_slug: "test-scenario",
    segment_id: "main-segment",
    reverse: false,
    endpoints,
    name: { ja: `${options.roadName}の断面`, en: `${options.roadName} profile` },
    description: { ja: "実在の街道を表さない検証用データ", en: "Fictional test data" },
    keywords: [options.roadName],
    geometry: [
      [139.1, 35.2],
      [139.101, 35.2],
    ],
    dataset_id: "gsi-dem10b",
    sampling_interval_m: options.samplingIntervalM ?? 20,
    dataset: {
      id: "gsi-dem10b",
      provider: "gsi",
      name: { ja: "DEM10B", en: "DEM10B" },
      resolution_m: 10,
      survey_period: { ja: "地域により異なります", en: "Varies by area" },
      attribution: "国土地理院「地理院タイル（標高タイル（基盤地図情報数値標高モデル））」を加工して作成",
      license_url: "https://maps.gsi.go.jp/development/ichiran.html",
      tile_urls: {
        png: "https://cyberjapandata.gsi.go.jp/xyz/dem_png/{z}/{x}/{y}.png",
        text: "https://cyberjapandata.gsi.go.jp/xyz/dem/{z}/{x}/{y}.txt",
      },
      png_zoom_range: { min: 1, max: 14 },
      text_zoom: 14,
      ellipsoid: GRS80,
    },
    accessed_at: "2026-12-15",
    algorithm_version: "profile-v1",
    interpolation: "bilinear",
    smoothing: "none",
    slope_window_m: 100,
    ellipsoid: GRS80,
    samples,
    statistics,
    road: {
      scenario_slug: "test-scenario",
      road_slug: options.roadSlug,
      segment_id: "main-segment",
      road_name: options.roadName,
      road_type: options.roadType,
      period_label: "検証用の時代",
      segment_certainty: options.certainty,
      origin: { kind: "points_connected", note: "実在の経路を表さない検証用の点列" },
      reverse: false,
      geometry_hash: "test-hash",
    },
  };
}

function profileA(): TerrainProfileOutput {
  return makeRouteProfile({
    slug: "route-a",
    roadSlug: "road-a",
    roadName: "検証用の道A",
    certainty: "confirmed",
    roadType: "medieval_road",
    startName: "検証用の北",
    endName: "検証用の南",
    samples: [
      { d_m: 0, elev_m: 100 },
      { d_m: 100, elev_m: 120 },
      { d_m: 200, elev_m: null },
      { d_m: 300, elev_m: 150 },
      { d_m: 400, elev_m: 170 },
    ],
  });
}

function profileB(): TerrainProfileOutput {
  return makeRouteProfile({
    slug: "route-b",
    roadSlug: "road-b",
    roadName: "検証用の道B",
    certainty: "estimated",
    roadType: "edo_highway",
    startName: "検証用の東",
    endName: "検証用の西",
    samples: [
      { d_m: 0, elev_m: 80 },
      { d_m: 150, elev_m: 140 },
      { d_m: 300, elev_m: 110 },
    ],
  });
}

describe("assignRoadComparisonSeries", () => {
  it("確実性に対応した線種と、系列ごとの記号を割り当てる", () => {
    const disputed = makeRouteProfile({
      slug: "route-c",
      roadSlug: "road-c",
      roadName: "検証用の道C",
      certainty: "disputed",
      roadType: "ancient_road",
      samples: [
        { d_m: 0, elev_m: 10 },
        { d_m: 100, elev_m: 20 },
      ],
    });
    const fourth = makeRouteProfile({
      slug: "route-d",
      roadSlug: "road-d",
      roadName: "検証用の道D",
      certainty: "confirmed",
      roadType: "other",
      samples: [
        { d_m: 0, elev_m: 10 },
        { d_m: 100, elev_m: 20 },
      ],
    });
    const series = assignRoadComparisonSeries([profileA(), profileB(), disputed, fourth]);
    expect(series.map((entry) => entry.markerSymbol)).toEqual(["○", "△", "□", "◇"]);
    expect(series[0].lineDasharray).toBeNull();
    expect(series[1].lineDasharray).toEqual([7, 4]);
    expect(series[2].lineDasharray).toEqual([1.5, 3]);
    expect(new Set(series.map((entry) => entry.color)).size).toBeGreaterThanOrEqual(3);
  });
});

describe("buildRoadComparisonChartGeometry", () => {
  it("横軸を全系列の最大実距離、縦軸を全系列共通の標高範囲にする", () => {
    const series = assignRoadComparisonSeries([profileA(), profileB()]);
    const chart = buildRoadComparisonChartGeometry(series, 720, 260);
    expect(chart.xDomain).toEqual([0, 400]);
    expect(chart.yDomain[0]).toBeLessThan(80);
    expect(chart.yDomain[1]).toBeGreaterThan(170);
    expect(chart.xForDistance(400)).toBeCloseTo(chart.plotRight, 6);
    expect(chart.xForDistance(300)).toBeLessThan(chart.plotRight);
    expect(chart.yForElevation(chart.yDomain[0])).toBeCloseTo(chart.plotBottom, 6);
    expect(chart.yForElevation(chart.yDomain[1])).toBeCloseTo(chart.plotTop, 6);
  });

  it("欠損で線を切り、系列ごとの path を返す", () => {
    const series = assignRoadComparisonSeries([profileA(), profileB()]);
    const chart = buildRoadComparisonChartGeometry(series, 720, 260);
    const a = chart.series.find((entry) => entry.slug === "route-a");
    const b = chart.series.find((entry) => entry.slug === "route-b");
    expect(a?.linePaths).toHaveLength(2);
    expect(b?.linePaths).toHaveLength(1);
    expect(a?.linePaths.join(" ")).not.toContain("NaN");
  });

  it("ポインタ位置に最も近い系列の sample を返す", () => {
    const series = assignRoadComparisonSeries([profileA(), profileB()]);
    const chart = buildRoadComparisonChartGeometry(series, 720, 260);
    const nearA = nearestComparisonSampleAtPoint(
      series,
      chart,
      chart.xForDistance(100),
      chart.yForElevation(120),
      24,
    );
    expect(nearA).toMatchObject({ profileSlug: "route-a", sampleIndex: 1 });
    const nearB = nearestComparisonSampleAtPoint(
      series,
      chart,
      chart.xForDistance(150),
      chart.yForElevation(140),
      24,
    );
    expect(nearB).toMatchObject({ profileSlug: "route-b", sampleIndex: 1 });
  });
});

describe("comparison warnings and conditions", () => {
  it("起終点や対象距離の違いを判定する", () => {
    expect(comparisonEndpointsDiffer([profileA(), profileB()])).toBe(true);
    expect(comparisonTargetSectionsDiffer([profileA(), profileB()])).toBe(true);

    const sameA = profileA();
    const sameB = { ...profileA(), slug: "route-a-copy", road_slug: "road-a-copy" };
    expect(comparisonEndpointsDiffer([sameA, sameB])).toBe(false);
    expect(comparisonTargetSectionsDiffer([sameA, sameB])).toBe(false);

    const sameNamesShorter = makeRouteProfile({
      slug: "route-a-short",
      roadSlug: "road-a-short",
      roadName: "検証用の道A短区間",
      certainty: "confirmed",
      roadType: "medieval_road",
      startName: "検証用の北",
      endName: "検証用の南",
      startNameEn: "検証用の道A start",
      endNameEn: "検証用の道A end",
      samples: [
        { d_m: 0, elev_m: 100 },
        { d_m: 100, elev_m: 120 },
        { d_m: 200, elev_m: 130 },
      ],
    });
    expect(comparisonEndpointsDiffer([sameA, sameNamesShorter])).toBe(false);
    expect(comparisonLengthsDiffer([sameA, sameNamesShorter])).toBe(true);
    expect(comparisonTargetSectionsDiffer([sameA, sameNamesShorter])).toBe(true);
    expect(comparisonAccessibilitySummary([sameA, sameNamesShorter])).toContain("全長が異なります");
  });

  it("road_type が異なる比較を判定する", () => {
    expect(comparisonRoadTypesDiffer([profileA(), profileB()])).toBe(true);
    const sameType = { ...profileB(), road: { ...profileB().road!, road_type: "medieval_road" as const } };
    expect(comparisonRoadTypesDiffer([profileA(), sameType])).toBe(false);
  });

  it("計測条件が同じなら共通、違うなら系列ごとの差として返す", () => {
    const differentInterval = makeRouteProfile({
      slug: "route-b",
      roadSlug: "road-b",
      roadName: "検証用の道B",
      certainty: "estimated",
      roadType: "edo_highway",
      samplingIntervalM: 50,
      samples: [
        { d_m: 0, elev_m: 80 },
        { d_m: 300, elev_m: 110 },
      ],
    });
    const conditions = comparisonMeasurementConditions([profileA(), differentInterval]);
    expect(conditions.common.some((row) => row.label === "DEM")).toBe(true);
    expect(conditions.common.some((row) => row.label === "補間")).toBe(true);
    const varyingSampling = conditions.varying.find((row) => row.label === "サンプリング間隔");
    expect(varyingSampling?.values).toEqual([
      { slug: "route-a", value: "20 m" },
      { slug: "route-b", value: "50 m" },
    ]);
  });

  it("読み上げ用の要約に全長・最高・最低と起終点の違いを入れる", () => {
    const summary = comparisonAccessibilitySummary([profileA(), profileB()]);
    expect(summary).toContain("検証用の道A");
    expect(summary).toContain("全長 0.40 km");
    expect(summary).toContain("最高 170 m");
    expect(summary).toContain("最低 100 m");
    expect(summary).toContain("検証用の北");
    expect(summary).toContain("比較する区間は同じ起点・終点ではありません");
  });
});
