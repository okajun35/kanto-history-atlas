import { describe, expect, it } from "vitest";

import { selectTerrainProfileSummaries } from "../generatedProfileData";
import { routeCatalogEntry, routeProfileInput } from "./routeFixtures";
import type { TerrainProfileDefinition } from "../terrainProfiles";

function crossSectionDefinition(): TerrainProfileDefinition {
  return {
    slug: "test-cross-section",
    region_slug: "hakone",
    mode: "cross_section",
    road_slug: null,
    name: { ja: "テスト用の直線断面", en: "Test cross section" },
    description: { ja: "検証用の直線断面です。", en: "A test cross section." },
    keywords: ["テスト断面"],
    geometry: [
      [139.1, 35.2],
      [139.101, 35.2],
    ],
    dataset_id: "gsi-dem10b",
    sampling_interval_m: 20,
  };
}

describe("selectTerrainProfileSummaries", () => {
  it("draft の道または draft のシナリオの route 断面は公開 registry に載せず、drafts registry には載せる", () => {
    for (const entry of [
      routeCatalogEntry({ road_publish_status: "draft" }),
      routeCatalogEntry({ scenario_publish_status: "draft" }),
    ]) {
      const definitions = [crossSectionDefinition(), routeProfileInput() as TerrainProfileDefinition];
      const generatedSlugs = new Set(["test-cross-section", "test-route-profile"]);
      expect(selectTerrainProfileSummaries(definitions, generatedSlugs, [entry], { includeDraftProfiles: false })).toEqual([
        {
          slug: "test-cross-section",
          region_slug: "hakone",
          mode: "cross_section",
          name: { ja: "テスト用の直線断面", en: "Test cross section" },
        },
      ]);
      expect(
        selectTerrainProfileSummaries(definitions, generatedSlugs, [entry], { includeDraftProfiles: true }).map(
          (summary) => summary.slug,
        ),
      ).toEqual(["test-cross-section", "test-route-profile"]);
    }
  });

  it("published の route 断面と cross_section は公開 registry に載せる", () => {
    const definitions = [crossSectionDefinition(), routeProfileInput() as TerrainProfileDefinition];
    const generatedSlugs = new Set(["test-cross-section", "test-route-profile"]);
    expect(
      selectTerrainProfileSummaries(definitions, generatedSlugs, [routeCatalogEntry()], { includeDraftProfiles: false }).map(
        (summary) => summary.slug,
      ),
    ).toEqual(["test-cross-section", "test-route-profile"]);
  });

  it("生成 JSON が無い断面はどちらの registry にも載せない", () => {
    const definitions = [routeProfileInput() as TerrainProfileDefinition];
    expect(
      selectTerrainProfileSummaries(definitions, new Set(), [routeCatalogEntry()], { includeDraftProfiles: true }),
    ).toEqual([]);
  });
});
