import { readFileSync } from "node:fs";
import path from "node:path";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import ElevationProfile from "../../../components/ElevationProfile";
import type { TerrainProfileOutput } from "../profileOutputSchema";

describe("ElevationProfile の DEM 情報", () => {
  it("DEM5A の計測方法と高さ精度を計測条件に表示する", () => {
    const profile = JSON.parse(
      readFileSync(path.resolve(__dirname, "../../../public/data/terrain/profiles/kiridoshi-asaina-cross-section.json"), "utf8"),
    ) as TerrainProfileOutput;
    const html = renderToStaticMarkup(
      createElement(ElevationProfile, {
        profile,
        loadState: "ready",
        errorMessage: null,
        highlightedSampleIndex: null,
        onChartHighlight: () => undefined,
        onClose: () => undefined,
      }),
    );

    expect(html).toContain("計測方法");
    expect(html).toContain("航空レーザ測量");
    expect(html).toContain("高さ精度");
    expect(html).toContain("標準偏差0.3 m以内");
  });
});
