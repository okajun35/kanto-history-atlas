import { describe, expect, it } from "vitest";

import { parseAtlasUrlSelection, serializeAtlasUrlSelection, type PublicRegistry } from "../urlSelection";

import regionsJson from "../../../data/regions.json";
import { validateRegionRegistry } from "../regions";

const regionValidation = validateRegionRegistry(regionsJson);
if (!regionValidation.ok) throw new Error("regions.json must be valid for URL selection tests");

const registry: PublicRegistry = {
  regions: regionValidation.data.regions,
  scenarios: [
    {
      slug: "s06-black-ships",
      title: "ペリーの黒船来航",
      summary: "",
      region_slug: "tokyo-bay",
      start_year: 1853,
      end_year: 1854,
    },
  ],
  terrain_profiles: [],
  radial_sections: [],
};

describe("parseAtlasUrlSelection", () => {
  it("URL 指定がなければ既定の地域とその最初のシナリオを選ぶ", () => {
    expect(parseAtlasUrlSelection("", registry)).toEqual({
      regionSlug: "tokyo-bay",
      scenarioSlug: "s06-black-ships",
      messages: [],
    });
  });

  it("region だけがあればその地域を選び、シナリオがなければ null にする", () => {
    expect(parseAtlasUrlSelection("?region=kyoto", registry)).toEqual({
      regionSlug: "kyoto",
      scenarioSlug: null,
      messages: [],
    });
  });

  it("正しい region と scenario の組を選ぶ", () => {
    expect(parseAtlasUrlSelection("?region=tokyo-bay&scenario=s06-black-ships", registry)).toEqual({
      regionSlug: "tokyo-bay",
      scenarioSlug: "s06-black-ships",
      messages: [],
    });
  });

  it("不正な region は既定へ戻し、フィードバック用の説明を返す", () => {
    const result = parseAtlasUrlSelection("?region=missing", registry);
    expect(result.regionSlug).toBe("tokyo-bay");
    expect(result.scenarioSlug).toBe("s06-black-ships");
    expect(result.messages.join(" ")).toContain("missing");
  });

  it("不正な scenario は選択した地域の既定へ戻し、説明を返す", () => {
    const result = parseAtlasUrlSelection("?region=tokyo-bay&scenario=missing", registry);
    expect(result.regionSlug).toBe("tokyo-bay");
    expect(result.scenarioSlug).toBe("s06-black-ships");
    expect(result.messages.join(" ")).toContain("missing");
  });

  it("region と食い違う scenario は region を優先して既定へ戻す", () => {
    const result = parseAtlasUrlSelection("?region=kyoto&scenario=s06-black-ships", registry);
    expect(result.regionSlug).toBe("kyoto");
    expect(result.scenarioSlug).toBeNull();
    expect(result.messages.length).toBeGreaterThan(0);
  });

  it("共有用の query string を作る", () => {
    expect(serializeAtlasUrlSelection("kyoto", null)).toBe("?region=kyoto");
    expect(serializeAtlasUrlSelection("tokyo-bay", "s06-black-ships")).toBe(
      "?region=tokyo-bay&scenario=s06-black-ships",
    );
    expect(serializeAtlasUrlSelection("kamakura", "kamakura-natural-fortress", { draftData: true })).toBe(
      "?region=kamakura&scenario=kamakura-natural-fortress&drafts=1",
    );
    expect(serializeAtlasUrlSelection("kamakura", "kamakura-natural-fortress", { draftData: false, draftOptOut: true })).toBe(
      "?region=kamakura&scenario=kamakura-natural-fortress&drafts=0",
    );
  });
});
