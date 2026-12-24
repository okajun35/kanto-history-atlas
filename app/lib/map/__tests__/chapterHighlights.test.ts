import { validateStyleMin } from "@maplibre/maplibre-gl-style-spec";
import { describe, expect, it } from "vitest";

import { buildChapterHighlightedSitesFeatureCollection, buildHighlightedSitesFeatureCollection, buildSitesFeatureCollection } from "../../scenarioGeojson";
import type { SiteSeed, StepSeed } from "../../seed/schema";
import { createMapStyle, MAP_LAYER_IDS } from "../layerCatalog";

const sites: SiteSeed[] = [
  {
    slug: "first-site",
    name: "第一の地点",
    site_type: "kiridoshi",
    lon: 139.5,
    lat: 35.3,
    location_basis: "estimated",
    description: "",
    publish_status: "draft",
  },
  {
    slug: "second-site",
    name: "第二の地点",
    site_type: "monument",
    lon: 139.6,
    lat: 35.31,
    location_basis: "monument",
    description: "",
    publish_status: "draft",
  },
];

function step(highlightedSites?: StepSeed["highlighted_sites"]): StepSeed {
  return {
    seq: 1,
    slug: "chapter",
    event_slug: null,
    display_year: 1333,
    highlighted_sites: highlightedSites,
    camera: { center: [139.55, 35.3], zoom: 12 },
  };
}

describe("buildChapterHighlightedSitesFeatureCollection", () => {
  it("任意の強調一覧を座標つきの GeoJSON にし、シーンのラベルを保持する", () => {
    const collection = buildHighlightedSitesFeatureCollection(sites, [
      { site_slug: "first-site", label: "？" },
      { site_slug: "second-site", label: "あなたの予想" },
    ]);

    expect(collection.features).toHaveLength(2);
    expect(collection.features[0].properties.display_label).toBe("第一の地点\n？");
    expect(collection.features[1].properties.display_label).toBe("第二の地点\nあなたの予想");
  });

  it("章の highlighted_sites を座標つきの GeoJSON にし、ラベルを保持する", () => {
    const collection = buildChapterHighlightedSitesFeatureCollection(
      sites,
      step([
        { site_slug: "first-site", label: "5月18日 第一の軍" },
        { site_slug: "second-site", label: "5月21日夜 伝承" },
      ]),
    );

    expect(collection.features).toHaveLength(2);
    expect(collection.features[0]).toMatchObject({
      geometry: { type: "Point", coordinates: [139.5, 35.3] },
      properties: {
        slug: "first-site",
        name: "第一の地点",
        label: "5月18日 第一の軍",
        display_label: "第一の地点\n5月18日 第一の軍",
      },
    });
    expect(collection.features[1].properties.label).toBe("5月21日夜 伝承");
  });



  it("近接する強調地点は西側を左へ、東側を右へ伸ばすラベル配置にする", () => {
    const closeSites: SiteSeed[] = [
      { ...sites[0], lon: 139.545, lat: 35.326 },
      { ...sites[1], lon: 139.5545, lat: 35.3275 },
    ];
    const collection = buildChapterHighlightedSitesFeatureCollection(
      closeSites,
      step([
        { site_slug: "first-site", label: "西" },
        { site_slug: "second-site", label: "東" },
      ]),
    );
    expect(collection.features[0].properties.text_anchor).toBe("right");
    expect(collection.features[0].properties.text_offset[0]).toBeLessThan(0);
    expect(collection.features[1].properties.text_anchor).toBe("left");
    expect(collection.features[1].properties.text_offset[0]).toBeGreaterThan(0);
  });

  it("通常の史跡 GeoJSON に章強調フラグを付けられる", () => {
    const collection = buildSitesFeatureCollection(sites, new Set(["first-site"]));
    expect(collection.features[0].properties.chapter_highlighted).toBe(true);
    expect(collection.features[1].properties.chapter_highlighted).toBeUndefined();
  });

  it("章や指定が無いときは空の FeatureCollection を返し、未知の地点は出さない", () => {
    expect(buildChapterHighlightedSitesFeatureCollection(sites, null).features).toEqual([]);
    expect(buildChapterHighlightedSitesFeatureCollection(sites, step(undefined)).features).toEqual([]);
    expect(
      buildChapterHighlightedSitesFeatureCollection(sites, step([{ site_slug: "missing", label: "missing" }])).features,
    ).toEqual([]);
  });
});

describe("chapter site highlight layers", () => {
  it("sites レイヤーに章強調用の source・リング・ラベルを含める", () => {
    const style = createMapStyle(["sites"]);
    expect(style.sources["chapter-site-highlights"]).toMatchObject({ type: "geojson" });
    expect(style.layers.some((layer) => layer.id === "chapter-site-highlights-ring")).toBe(true);
    expect(style.layers.some((layer) => layer.id === "chapter-site-highlights-label")).toBe(true);
    expect(style.layers.some((layer) => layer.id.includes("chapter-site-highlights") && layer.type === "line")).toBe(false);
    expect(MAP_LAYER_IDS.sites).toEqual(
      expect.arrayContaining(["chapter-site-highlights-ring", "chapter-site-highlights-label"]),
    );
    const labelLayer = style.layers.find((layer) => layer.id === "chapter-site-highlights-label");
    if (labelLayer?.type !== "symbol") throw new Error("chapter-site-highlights-label must be a symbol layer");
    expect(labelLayer.layout?.["text-field"]).toEqual(["get", "display_label"]);
    expect(labelLayer.layout?.["text-anchor"]).toEqual(["get", "text_anchor"]);
    expect(labelLayer.layout?.["text-offset"]).toEqual(["get", "text_offset"]);
    expect(labelLayer.layout?.["text-allow-overlap"]).toBe(false);
    for (const layerId of ["sites-label", "sites-kiridoshi-label"]) {
      const layer = style.layers.find((candidate) => candidate.id === layerId);
      if (!layer || !("filter" in layer)) throw new Error(`${layerId} must have a filter`);
      expect(JSON.stringify(layer.filter)).toContain("chapter_highlighted");
    }
    const layerIds = style.layers.map((layer) => layer.id);
    expect(layerIds.indexOf("chapter-site-highlights-ring")).toBeLessThan(layerIds.indexOf("sites-shape"));
    expect(layerIds.indexOf("chapter-site-highlights-label")).toBeGreaterThan(layerIds.indexOf("sites-kiridoshi-label"));
    expect(validateStyleMin(style)).toEqual([]);
  });
});
