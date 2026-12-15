import { describe, expect, it } from "vitest";

import regionsJson from "../../../data/regions.json";
import { validateRegionRegistry, type Region } from "../../history/regions";
import { defaultLayerVisibility, type LayerVisibility } from "../layerState";

const validation = validateRegionRegistry(regionsJson);
if (!validation.ok) throw new Error("regions.json must be valid for layer state tests");
const testRegions = validation.data.regions;

function region(slug: string): Region {
  const found = testRegions.find((candidate) => candidate.slug === slug);
  if (!found) throw new Error(`missing test region ${slug}`);
  return found;
}

describe("defaultLayerVisibility", () => {
  it("江戸湾では従来どおり全レイヤーを有効にする", () => {
    expect(defaultLayerVisibility(region("tokyo-bay"))).toEqual({
      hillshade: true,
      "elevation-tint": false,
      "edo-coast": true,
      "edo-roads": true,
      "historical-roads": false,
      "profile-lines": false,
      sites: true,
    } satisfies LayerVisibility);
  });

  it("鎌倉では陰影起伏と史跡だけを有効にし、地域外レイヤーは無効にする", () => {
    expect(defaultLayerVisibility(region("kamakura"))).toEqual({
      hillshade: true,
      "elevation-tint": false,
      "edo-coast": false,
      "edo-roads": false,
      "historical-roads": false,
      "profile-lines": true,
      sites: true,
    } satisfies LayerVisibility);
  });

  it("箱根では歴史街道を初期表示にする", () => {
    expect(defaultLayerVisibility(region("hakone"))).toEqual({
      hillshade: true,
      "elevation-tint": false,
      "edo-coast": false,
      "edo-roads": false,
      "historical-roads": true,
      "profile-lines": true,
      sites: true,
    } satisfies LayerVisibility);
  });
});
