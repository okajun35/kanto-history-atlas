import { describe, expect, it } from "vitest";

import { buildSitesFeatureCollection } from "../../scenarioGeojson";
import { hasKiridoshiSites, isKiridoshiSiteType, siteSymbolText } from "../siteSymbols";

describe("切通記号", () => {
  it("site_type の kiridoshi / 切通 を山形の記号にする", () => {
    expect(isKiridoshiSiteType("kiridoshi")).toBe(true);
    expect(isKiridoshiSiteType("切通")).toBe(true);
    expect(isKiridoshiSiteType("shrine")).toBe(false);
    expect(siteSymbolText("kiridoshi", "estimated")).toBe("∧");
    expect(siteSymbolText("切通", "monument")).toBe("∧");
  });

  it("切通でない史跡は従来の location_basis 記号を使う", () => {
    expect(siteSymbolText("shrine", "original_site")).toBe("●");
    expect(siteSymbolText("shrine", "monument")).toBe("▲");
    expect(siteSymbolText("shrine", "estimated")).toBe("◎");
    expect(siteSymbolText("shrine", "reconstructed")).toBe("■");
    expect(siteSymbolText("shrine", "ruins")).toBe("◆");
  });

  it("シナリオ内に切通があるときだけ凡例を出す判定にする", () => {
    expect(hasKiridoshiSites([{ site_type: "shrine" }, { site_type: "kiridoshi" }])).toBe(true);
    expect(hasKiridoshiSites([{ site_type: "shrine" }])).toBe(false);
    expect(hasKiridoshiSites([])).toBe(false);
  });

  it("地図用の史跡 Feature に site_type と表示記号を載せる", () => {
    const collection = buildSitesFeatureCollection([
      {
        slug: "kiridoshi-test",
        name: "試験切通",
        site_type: "切通",
        lon: 139.5,
        lat: 35.3,
        location_basis: "monument",
        description: "説明",
        publish_status: "published",
      },
    ]);
    expect(collection.features[0].properties.site_type).toBe("切通");
    expect(collection.features[0].properties.symbol).toBe("∧");
  });

});
