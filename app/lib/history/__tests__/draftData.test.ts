import { describe, expect, it } from "vitest";

import { isDraftDataEnabled, registryDataUrl, scenarioDataUrl } from "../draftData";

describe("draft data mode", () => {
  it("開発サーバーで drafts=1 のときだけ有効にする", () => {
    expect(isDraftDataEnabled("?region=kamakura&drafts=1", "development")).toBe(true);
    expect(isDraftDataEnabled("?region=kamakura", "development")).toBe(false);
    expect(isDraftDataEnabled("?region=kamakura&drafts=true", "development")).toBe(false);
  });

  it("本番では drafts=1 を付けても無効にする", () => {
    expect(isDraftDataEnabled("?region=kamakura&drafts=1", "production")).toBe(false);
    expect(isDraftDataEnabled("?region=kamakura&drafts=1", "test")).toBe(false);
  });

  it("公開用と下書き用のデータ URL を分ける", () => {
    expect(registryDataUrl(false)).toBe("/data/registry.json");
    expect(registryDataUrl(true)).toBe("/data-drafts/registry.json");
    expect(scenarioDataUrl("kamakura-natural-fortress", false)).toBe("/data/scenarios/kamakura-natural-fortress.json");
    expect(scenarioDataUrl("kamakura-natural-fortress", true)).toBe(
      "/data-drafts/scenarios/kamakura-natural-fortress.json",
    );
  });
});
