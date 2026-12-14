import { describe, expect, it } from "vitest";

import { verifyDatasetExtracts } from "../verify";
import type { SeedData } from "../../seed/schema";

function seedWithCoordinates(coordinates: [number, number][]): SeedData {
  return {
    scenario: {
      slug: "verify-road-test",
      region_slug: "hakone",
      title: "検証用",
      summary: "架空",
      start_year: 1600,
      end_year: 1900,
      default_camera: { center: [139.03, 35.23], zoom: 11 },
    },
    sources: [],
    sites: [],
    events: [],
    steps: [],
    claims: [],
    roads: [
      {
        slug: "test-road",
        name: "テスト用の街道",
        road_type: "edo_highway",
        period_label: "江戸時代",
        valid_from_year: 1601,
        valid_to_year: 1868,
        description: "架空",
        publish_status: "published",
        segments: [
          {
            id: "main",
            certainty: "confirmed",
            coordinates,
            origin: { kind: "dataset_extract", dataset: "rois-edo-road-v4", feature: "R001", vertex_range: [1, 2] },
          },
        ],
      },
    ],
  };
}

const sourceVertices: [number, number][] = [
  [139.0, 35.0],
  [139.01, 35.01],
  [139.02, 35.02],
];

describe("verifyDatasetExtracts", () => {
  it("vertex_range から再抽出した座標とシードが一致すれば ok", () => {
    const result = verifyDatasetExtracts([seedWithCoordinates(sourceVertices.slice(1, 3))], () => sourceVertices);
    expect(result).toMatchObject({ ok: true, checkedCount: 1, mismatchCount: 0 });
    expect(result.mismatches).toEqual([]);
  });

  it("座標を小数第 7 位で丸めた比較では同じ値を一致とみなす", () => {
    const slightlyDifferent: [number, number][] = [
      [139.010000000001, 35.010000000001],
      [139.02, 35.02],
    ];
    const result = verifyDatasetExtracts([seedWithCoordinates(slightlyDifferent)], () => sourceVertices);
    expect(result.ok).toBe(true);
  });

  it("座標列の不一致・範囲外・feature 不明を mismatch として返す", () => {
    const mismatch = verifyDatasetExtracts([seedWithCoordinates([sourceVertices[1], [139.03, 35.03]])], () => sourceVertices);
    expect(mismatch.ok).toBe(false);
    expect(mismatch.mismatches[0]).toMatchObject({ roadSlug: "test-road", segmentId: "main" });

    const outOfRangeSeed = seedWithCoordinates(sourceVertices.slice(1, 3));
    const origin = outOfRangeSeed.roads?.[0].segments[0].origin;
    if (origin?.kind === "dataset_extract") origin.vertex_range = [1, 99];
    const outOfRange = verifyDatasetExtracts([outOfRangeSeed], () => sourceVertices);
    expect(outOfRange.ok).toBe(false);
    expect(outOfRange.mismatches[0].message).toContain("頂点");

    const missing = verifyDatasetExtracts([seedWithCoordinates(sourceVertices.slice(1, 3))], () => null);
    expect(missing.ok).toBe(false);
    expect(missing.mismatches[0].message).toContain("R001");
  });

  it("points_connected の区間は検証対象にしない", () => {
    const seed = seedWithCoordinates(sourceVertices.slice(1, 3));
    seed.roads![0].segments[0].origin = { kind: "points_connected", note: "架空の点" };
    const result = verifyDatasetExtracts([seed], () => null);
    expect(result).toMatchObject({ ok: true, checkedCount: 0, mismatchCount: 0 });
  });
});
