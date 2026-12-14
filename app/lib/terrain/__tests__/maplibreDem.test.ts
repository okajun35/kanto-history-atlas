import { describe, expect, it } from "vitest";

import regionsJson from "../../../data/regions.json";
import { validateRegionRegistry, type Region } from "../../history/regions";
import { createGsiRasterDemSource, createElevationTintLayer, TERRAIN_DEM_SOURCE_ID, TINT_DEM_SOURCE_ID } from "../maplibreDem";

const regionValidation = validateRegionRegistry(regionsJson);
if (!regionValidation.ok) throw new Error("regions.json must be valid");
const kamakura = regionValidation.data.regions.find((region) => region.slug === "kamakura") as Region;

describe("createGsiRasterDemSource", () => {
  it("3D 用と段彩用で source ID と独自プロトコルを分け、GSI の 256px/z14 上限を設定する", () => {
    expect(createGsiRasterDemSource("terrain")).toMatchObject({
      type: "raster-dem",
      tiles: ["gsidem-terrain://{z}/{x}/{y}"],
      tileSize: 256,
      minzoom: 1,
      maxzoom: 14,
      encoding: "terrarium",
    });
    expect(createGsiRasterDemSource("relief")).toMatchObject({
      type: "raster-dem",
      tiles: ["gsidem-relief://{z}/{x}/{y}"],
      tileSize: 256,
      minzoom: 1,
      maxzoom: 14,
      encoding: "terrarium",
    });
    expect(TERRAIN_DEM_SOURCE_ID).not.toBe(TINT_DEM_SOURCE_ID);
  });
});

describe("createElevationTintLayer", () => {
  it("地域の標高区切りを color-relief 式にし、陰影の下へ置くレイヤーを作る", () => {
    const layer = createElevationTintLayer(kamakura);
    expect(layer).toMatchObject({
      id: "elevation-tint",
      type: "color-relief",
      source: TINT_DEM_SOURCE_ID,
    });
    expect(layer.paint?.["color-relief-opacity"]).toBeGreaterThanOrEqual(0.4);
    expect(layer.paint?.["color-relief-color"]).toContain(0);
    expect(layer.paint?.["color-relief-color"]).toContain(150);
    expect(JSON.stringify(layer.paint?.["color-relief-color"])).toContain("rgba(0,0,0,0)");
  });

  it("elevation_ramp がない地域では作らない", () => {
    const withoutRamp = { ...kamakura, elevation_ramp: undefined };
    expect(() => createElevationTintLayer(withoutRamp)).toThrow(/elevation_ramp/);
  });
});
