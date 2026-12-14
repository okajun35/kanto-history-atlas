import { describe, expect, it } from "vitest";

import { buildGsiProtocolTileUrl, parseGsiProtocolTileUrl } from "../gsiDemProtocol";

const template = "https://cyberjapandata.gsi.go.jp/xyz/dem_png/{z}/{x}/{y}.png";

describe("gsi dem custom protocol URL", () => {
  it("terrain/relief プロトコルの z/x/y を読み、元の PNG URL に展開する", () => {
    expect(parseGsiProtocolTileUrl("gsidem-terrain://14/14543/6471")).toEqual({ z: 14, x: 14543, y: 6471 });
    expect(parseGsiProtocolTileUrl("gsidem-relief://3/7/2")).toEqual({ z: 3, x: 7, y: 2 });
    expect(buildGsiProtocolTileUrl(template, { z: 14, x: 14543, y: 6471 })).toBe(
      "https://cyberjapandata.gsi.go.jp/xyz/dem_png/14/14543/6471.png",
    );
  });

  it("別プロトコルや不正な座標を拒否する", () => {
    expect(() => parseGsiProtocolTileUrl("https://14/1/1")).toThrow(/protocol|プロトコル/);
    expect(() => parseGsiProtocolTileUrl("gsidem-terrain://14/a/1")).toThrow(/URL|url|coordinate|座標/);
  });
});
