import { describe, expect, it, vi } from "vitest";

import regionsJson from "../../data/regions.json";
import { parseTextToCommands } from "../commandParser";
import { validateRegionRegistry, type Region } from "../history/regions";
import { MapController, validateMapCommand, type MapCommandValidationContext } from "../mapCommands";

const regionValidation = validateRegionRegistry(regionsJson);
if (!regionValidation.ok) throw new Error("regions.json must be valid for comparison command tests");
const validRegions = regionValidation.data.regions;
const hakoneRegion = validRegions.find((region) => region.slug === "hakone") as Region;

const comparisonTargets = [
  { road_slug: "road-a", terrain_profile_slug: "route-a", region_slug: "hakone" },
  { road_slug: "road-b", terrain_profile_slug: "route-b", region_slug: "hakone" },
  { road_slug: "road-c", terrain_profile_slug: "route-c", region_slug: "hakone" },
  { road_slug: "road-d", terrain_profile_slug: "route-d", region_slug: "hakone" },
  { road_slug: "road-e", terrain_profile_slug: "route-e", region_slug: "hakone" },
  { road_slug: "other-region-road", terrain_profile_slug: "other-route", region_slug: "kamakura" },
];

function commandContext(): MapCommandValidationContext {
  return {
    layerIds: hakoneRegion.layer_ids,
    cameraPresets: hakoneRegion.camera_presets.map((preset) => preset.id),
    regionSlugs: validRegions.map((region) => region.slug),
    regionSlug: "hakone",
    historicalRoadTargets: comparisonTargets,
  };
}

describe("compare_historical_roads command validation", () => {
  it("選択中の地域で route 断面が公開済みの 2〜4 件の道を受理する", () => {
    const result = validateMapCommand(
      { name: "compare_historical_roads", args: { road_slugs: ["road-a", "road-b"] } },
      commandContext(),
    );
    expect(result).toMatchObject({ ok: true });
  });

  it("1件・5件以上・重複・未登録の道を拒否する", () => {
    for (const roadSlugs of [
      ["road-a"],
      ["road-a", "road-b", "road-c", "road-d", "road-e"],
      ["road-a", "road-a"],
      ["road-a", "missing-road"],
      ["road-a", "other-region-road"],
    ]) {
      const result = validateMapCommand(
        { name: "compare_historical_roads", args: { road_slugs: roadSlugs } },
        commandContext(),
      );
      expect(result.ok, JSON.stringify(roadSlugs)).toBe(false);
    }
  });

  it("余分な引数を拒否する", () => {
    const result = validateMapCommand(
      { name: "compare_historical_roads", args: { road_slugs: ["road-a", "road-b"], extra: true } },
      commandContext(),
    );
    expect(result.ok).toBe(false);
  });

  it("MapController が compare_historical_roads をアクションへ渡す", () => {
    const actions = {
      setLayers: vi.fn(),
      flyToPreset: vi.fn(),
      compareHistoricalRoads: vi.fn(),
    };
    const controller = new MapController(actions, commandContext());
    expect(
      controller.execute({ name: "compare_historical_roads", args: { road_slugs: ["road-a", "road-b"] } }),
    ).toMatchObject({ status: "executed" });
    expect(actions.compareHistoricalRoads).toHaveBeenCalledWith(["road-a", "road-b"]);
  });
});

describe("historical road comparison text parsing", () => {
  const routeProfiles = [
    { slug: "route-a", region_slug: "hakone", keywords: ["道A"], mode: "route" as const, road_slug: "road-a" },
    { slug: "route-b", region_slug: "hakone", keywords: ["道B"], mode: "route" as const, road_slug: "road-b" },
    { slug: "route-c", region_slug: "hakone", keywords: ["道C"], mode: "route" as const, road_slug: "road-c" },
    { slug: "route-d", region_slug: "hakone", keywords: ["道D"], mode: "route" as const, road_slug: "road-d" },
    { slug: "route-e", region_slug: "hakone", keywords: ["道E"], mode: "route" as const, road_slug: "road-e" },
    { slug: "hakone-ew", region_slug: "hakone", keywords: ["東西"], mode: "cross_section" as const, road_slug: null },
  ];

  it.each(["街道を比較", "道を比較", "街道を比べて", "昔の街道を比較して", "街道の断面を比較して"]) (
    "%s を compare_historical_roads に変換し、断面やレイヤーの解釈より優先する",
    (text) => {
      const result = parseTextToCommands(text, { region: hakoneRegion, terrainProfiles: routeProfiles.slice(0, 2) });
      expect(result.matched).toBe(true);
      expect(result.commands).toEqual([
        { name: "compare_historical_roads", args: { road_slugs: ["road-a", "road-b"] } },
      ]);
    },
  );

  it("比較対象は最大 4 件までにする", () => {
    const result = parseTextToCommands("街道を比較して", { region: hakoneRegion, terrainProfiles: routeProfiles });
    expect(result.commands).toEqual([
      { name: "compare_historical_roads", args: { road_slugs: ["road-a", "road-b", "road-c", "road-d"] } },
    ]);
  });

  it("route 断面が 2 件未満なら案内メッセージを返す", () => {
    const result = parseTextToCommands("街道を比較して", {
      region: hakoneRegion,
      terrainProfiles: routeProfiles.slice(0, 1),
    });
    expect(result.matched).toBe(false);
    expect(result.commands).toEqual([]);
    expect(result.message).toContain("2 件");
  });

  it("単独の「断面を見せて」は従来どおり最初の断面を開く", () => {
    const crossProfiles = [
      { slug: "hakone-ew", region_slug: "hakone", keywords: ["東西"], mode: "cross_section" as const, road_slug: null },
      ...routeProfiles.slice(0, 2),
    ];
    const result = parseTextToCommands("断面を見せて", { region: hakoneRegion, terrainProfiles: crossProfiles });
    expect(result.commands).toEqual([{ name: "show_elevation_profile", args: { profile_id: "hakone-ew" } }]);
  });
});
