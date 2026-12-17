import type { StyleSpecification } from "@maplibre/maplibre-gl-style-spec";

export const LAYER_IDS = ["hillshade", "elevation-tint", "edo-coast", "edo-roads", "historical-roads", "profile-lines", "sites"] as const;
export type LayerId = (typeof LAYER_IDS)[number];

export const MAP_LAYER_IDS: Record<LayerId, string[]> = {
  hillshade: ["hillshade"],
  "elevation-tint": ["elevation-tint"],
  "edo-coast": ["edo-coast-line"],
  "edo-roads": ["edo-roads-line", "edo-roads-label"],
  "historical-roads": [
    "historical-roads-hit",
    "historical-roads-line-confirmed",
    "historical-roads-line-estimated",
    "historical-roads-line-disputed",
    "historical-roads-selected",
    "historical-roads-label",
  ],
  "profile-lines": [
    "profile-lines-hit",
    "profile-lines-line",
    "profile-lines-selected",
    "profile-lines-endpoints",
    "profile-lines-endpoint-labels",
    "profile-lines-name-labels",
  ],
  sites: [
    "sites-hit",
    "sites-selected",
    "chapter-site-highlights-ring",
    "sites-shape",
    "sites-label",
    "sites-kiridoshi-label",
    "chapter-site-highlights-label",
  ],
};

export const LAYER_LABELS: Record<LayerId, string> = {
  hillshade: "陰影起伏",
  "elevation-tint": "標高段彩（地域別 DEM）",
  "edo-coast": "江戸末期の海岸線",
  "edo-roads": "江戸の主要街道",
  "historical-roads": "歴史街道",
  "profile-lines": "断面の線",
  sites: "史跡",
};

export const GSI_TILE_ATTRIBUTION =
  '<a href="https://maps.gsi.go.jp/development/ichiran.html">地理院タイル</a>';
export const EDO_COAST_ATTRIBUTION =
  '『江戸末期海岸線／水域データセット』（ROIS-DS人文学オープンデータ共同利用センター作成）<a href="https://doi.org/10.20676/00000453">doi:10.20676/00000453</a>';
export const EDO_ROADS_ATTRIBUTION =
  '『江戸主要街道データセット』（ROIS-DS人文学オープンデータ共同利用センター作成）<a href="https://doi.org/10.20676/00000452">doi:10.20676/00000452</a>';

export const DEM10B_DERIVED_ATTRIBUTION =
  "国土地理院「地理院タイル（標高タイル（基盤地図情報数値標高モデル））」を加工して作成";

export function attributionsForLayers(
  layerIds: readonly LayerId[],
  options: { includeDem?: boolean; includeHistoricalRoadDataset?: boolean } = {},
): string[] {
  const attributions = [GSI_TILE_ATTRIBUTION];
  if (options.includeDem) attributions.push(DEM10B_DERIVED_ATTRIBUTION);
  if (layerIds.includes("edo-coast")) attributions.push(EDO_COAST_ATTRIBUTION);
  if (layerIds.includes("edo-roads") || (layerIds.includes("historical-roads") && options.includeHistoricalRoadDataset)) {
    if (!attributions.includes(EDO_ROADS_ATTRIBUTION)) attributions.push(EDO_ROADS_ATTRIBUTION);
  }
  return attributions;
}

function includesLayer(layerIds: readonly LayerId[], layerId: LayerId): boolean {
  return layerIds.includes(layerId);
}

export function createMapStyle(layerIds: readonly LayerId[]): StyleSpecification {
  const sources: Record<string, unknown> = {
    "gsi-pale": {
      type: "raster",
      tiles: ["https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png"],
      tileSize: 256,
      maxzoom: 18,
    },
  };
  const layers: unknown[] = [
    {
      id: "gsi-pale-layer",
      type: "raster",
      source: "gsi-pale",
    },
  ];

  if (includesLayer(layerIds, "hillshade")) {
    sources["gsi-hillshade"] = {
      type: "raster",
      tiles: ["https://cyberjapandata.gsi.go.jp/xyz/hillshademap/{z}/{x}/{y}.png"],
      tileSize: 256,
      maxzoom: 16,
    };
    layers.push({
      id: "hillshade",
      type: "raster",
      source: "gsi-hillshade",
      paint: { "raster-opacity": 0.32 },
    });
  }

  if (includesLayer(layerIds, "edo-coast")) {
    sources["edo-coast"] = {
      type: "geojson",
      data: "/data/edo-coast.geojson",
    };
    layers.push({
      id: "edo-coast-line",
      type: "line",
      source: "edo-coast",
      paint: {
        "line-color": "#a46b2d",
        "line-width": ["interpolate", ["linear"], ["zoom"], 7, 1.2, 12, 3],
        "line-opacity": 0.9,
      },
    });
  }

  if (includesLayer(layerIds, "edo-roads")) {
    sources["edo-roads"] = {
      type: "geojson",
      data: "/data/edo-roads.geojson",
    };
    layers.push(
      {
        id: "edo-roads-line",
        type: "line",
        source: "edo-roads",
        paint: {
          "line-color": "#245b4e",
          "line-width": ["interpolate", ["linear"], ["zoom"], 7, 1.4, 12, 3.2],
          "line-opacity": 0.9,
        },
      },
      {
        id: "edo-roads-label",
        type: "symbol",
        source: "edo-roads",
        minzoom: 9.5,
        layout: {
          "symbol-placement": "line",
          "text-field": ["get", "name"],
          "text-font": ["NotoSansCJKjp-Regular"],
          "text-size": 12,
          "text-max-angle": 35,
        },
        paint: {
          "text-color": "#173f36",
          "text-halo-color": "#fffefa",
          "text-halo-width": 1.4,
        },
      },
    );
  }

  if (includesLayer(layerIds, "historical-roads")) {
    const roadColor = [
      "match",
      ["get", "road_type"],
      "edo_highway",
      "#8a4b1f",
      "medieval_road",
      "#6b4fa1",
      "ancient_road",
      "#246a73",
      "#67615a",
    ];
    const roadWidth = ["interpolate", ["linear"], ["zoom"], 8, 2.1, 12, 4.2, 15, 6];
    sources["historical-roads"] = {
      type: "geojson",
      data: {
        type: "FeatureCollection",
        features: [],
      },
    };
    layers.push(
      {
        id: "historical-roads-hit",
        type: "line",
        source: "historical-roads",
        paint: {
          "line-color": "#000000",
          "line-width": 18,
          "line-opacity": 0.01,
        },
      },
      {
        id: "historical-roads-line-confirmed",
        type: "line",
        source: "historical-roads",
        filter: ["==", ["get", "certainty"], "confirmed"],
        paint: {
          "line-color": roadColor,
          "line-width": roadWidth,
          "line-opacity": 0.92,
        },
      },
      {
        id: "historical-roads-line-estimated",
        type: "line",
        source: "historical-roads",
        filter: ["==", ["get", "certainty"], "estimated"],
        paint: {
          "line-color": roadColor,
          "line-width": roadWidth,
          "line-opacity": 0.9,
          "line-dasharray": [2.4, 1.5],
        },
      },
      {
        id: "historical-roads-line-disputed",
        type: "line",
        source: "historical-roads",
        filter: ["==", ["get", "certainty"], "disputed"],
        layout: {
          "line-cap": "round",
        },
        paint: {
          "line-color": roadColor,
          "line-width": roadWidth,
          "line-opacity": 0.9,
          "line-dasharray": [0.65, 1.35],
        },
      },
      {
        id: "historical-roads-selected",
        type: "line",
        source: "historical-roads",
        filter: ["==", ["get", "road_slug"], ""],
        paint: {
          "line-color": "#c47f22",
          "line-width": ["interpolate", ["linear"], ["zoom"], 8, 4.2, 12, 7, 15, 9],
          "line-opacity": 0.42,
        },
      },
      {
        id: "historical-roads-label",
        type: "symbol",
        source: "historical-roads",
        minzoom: 10,
        layout: {
          "symbol-placement": "line",
          "text-field": ["get", "road_name"],
          "text-font": ["NotoSansCJKjp-Regular"],
          "text-size": 12,
          "text-max-angle": 35,
        },
        paint: {
          "text-color": "#4c3a2a",
          "text-halo-color": "#fffefa",
          "text-halo-width": 1.5,
        },
      },
    );
  }


  if (includesLayer(layerIds, "profile-lines")) {
    sources["profile-lines"] = {
      type: "geojson",
      data: {
        type: "FeatureCollection",
        features: [],
      },
    };
    layers.push(
      {
        id: "profile-lines-hit",
        type: "line",
        source: "profile-lines",
        filter: ["==", ["get", "kind"], "line"],
        paint: {
          "line-color": "#000000",
          "line-width": 18,
          "line-opacity": 0.01,
        },
      },
      {
        id: "profile-lines-line",
        type: "line",
        source: "profile-lines",
        filter: ["==", ["get", "kind"], "line"],
        paint: {
          "line-color": "#6d3f91",
          "line-width": ["interpolate", ["linear"], ["zoom"], 8, 1.2, 13, 2],
          "line-opacity": 0.5,
        },
      },
      {
        id: "profile-lines-selected",
        type: "line",
        source: "profile-lines",
        filter: ["all", ["==", ["get", "kind"], "line"], ["==", ["get", "selected"], true]],
        paint: {
          "line-color": "#6d3f91",
          "line-width": ["interpolate", ["linear"], ["zoom"], 8, 3, 13, 5],
          "line-opacity": 0.82,
        },
      },
      {
        id: "profile-lines-endpoints",
        type: "circle",
        source: "profile-lines",
        filter: ["==", ["get", "kind"], "endpoint"],
        paint: {
          "circle-radius": 4,
          "circle-color": "#fffefa",
          "circle-stroke-color": "#6d3f91",
          "circle-stroke-width": 1.5,
          "circle-opacity": 0.9,
        },
      },
      {
        id: "profile-lines-endpoint-labels",
        type: "symbol",
        source: "profile-lines",
        filter: ["==", ["get", "kind"], "endpoint"],
        layout: {
          "text-field": ["get", "label"],
          "text-font": ["NotoSansCJKjp-Regular"],
          "text-size": 11,
          "text-offset": [0, -0.9],
          "text-anchor": "bottom",
          "text-allow-overlap": true,
        },
        paint: {
          "text-color": "#3f285c",
          "text-halo-color": "#fffefa",
          "text-halo-width": 1.4,
        },
      },
      {
        id: "profile-lines-name-labels",
        type: "symbol",
        source: "profile-lines",
        filter: ["==", ["get", "kind"], "name"],
        layout: {
          "text-field": ["get", "label"],
          "text-font": ["NotoSansCJKjp-Regular"],
          "text-size": 10,
          "text-offset": [0, 0.9],
          "text-anchor": "top",
          "text-max-width": 10,
        },
        paint: {
          "text-color": "#3f285c",
          "text-halo-color": "#fffefa",
          "text-halo-width": 1.4,
        },
      },
    );
  }

  if (includesLayer(layerIds, "sites")) {
    sources.sites = {
      type: "geojson",
      data: {
        type: "FeatureCollection",
        features: [],
      },
      promoteId: "slug",
    };
    sources["chapter-site-highlights"] = {
      type: "geojson",
      data: {
        type: "FeatureCollection",
        features: [],
      },
    };
    layers.push(
      {
        id: "sites-hit",
        type: "circle",
        source: "sites",
        paint: {
          "circle-radius": 17,
          "circle-color": "#000000",
          "circle-opacity": 0.01,
        },
      },
      {
        id: "sites-selected",
        type: "circle",
        source: "sites",
        filter: ["==", ["get", "slug"], ""],
        paint: {
          "circle-radius": 17,
          "circle-color": "rgba(255, 254, 250, 0.2)",
          "circle-stroke-color": "#c47f22",
          "circle-stroke-width": 3,
          "circle-stroke-opacity": 0.95,
        },
      },
      {
        id: "chapter-site-highlights-ring",
        type: "circle",
        source: "chapter-site-highlights",
        paint: {
          "circle-radius": 19,
          "circle-color": "rgba(255, 254, 250, 0.08)",
          "circle-stroke-color": "#b43b2f",
          "circle-stroke-width": 3.5,
          "circle-stroke-opacity": 0.95,
        },
      },
      {
        id: "sites-shape",
        type: "symbol",
        source: "sites",
        layout: {
          "text-field": ["get", "symbol"],
          "text-font": ["NotoSansCJKjp-Regular"],
          "text-size": 18,
          "text-allow-overlap": true,
          "text-ignore-placement": true,
        },
        paint: {
          "text-color": [
            "match",
            ["get", "location_basis"],
            "original_site",
            "#1d5c50",
            "ruins",
            "#6f4a21",
            "monument",
            "#803f70",
            "reconstructed",
            "#315f8d",
            "estimated",
            "#67615a",
            "#1d5c50",
          ],
          "text-halo-color": "#fffefa",
          "text-halo-width": 1.8,
        },
      },
      {
        id: "sites-label",
        type: "symbol",
        source: "sites",
        minzoom: 9,
        filter: ["all", ["!=", ["get", "symbol"], "∧"], ["!=", ["get", "chapter_highlighted"], true]],
        layout: {
          "text-field": ["get", "name"],
          "text-font": ["NotoSansCJKjp-Regular"],
          "text-size": 11,
          "text-offset": [0, 1.25],
          "text-anchor": "top",
          "text-max-width": 9,
        },
        paint: {
          "text-color": "#24332f",
          "text-halo-color": "#fffefa",
          "text-halo-width": 1.5,
        },
      },
      {
        id: "sites-kiridoshi-label",
        type: "symbol",
        source: "sites",
        filter: ["all", ["==", ["get", "symbol"], "∧"], ["!=", ["get", "chapter_highlighted"], true]],
        layout: {
          "text-field": ["get", "name"],
          "text-font": ["NotoSansCJKjp-Regular"],
          "text-size": 11,
          "text-offset": [0, 1.25],
          "text-anchor": "top",
          "text-max-width": 9,
          "text-allow-overlap": true,
        },
        paint: {
          "text-color": "#24332f",
          "text-halo-color": "#fffefa",
          "text-halo-width": 1.5,
        },
      },
      {
        id: "chapter-site-highlights-label",
        type: "symbol",
        source: "chapter-site-highlights",
        layout: {
          "text-field": ["get", "display_label"],
          "text-font": ["NotoSansCJKjp-Regular"],
          "text-size": 11.5,
          "text-anchor": ["get", "text_anchor"],
          "text-offset": ["get", "text_offset"],
          "text-justify": "auto",
          "text-max-width": 10,
          "text-allow-overlap": false,
          "text-optional": false,
        },
        paint: {
          "text-color": "#78221b",
          "text-halo-color": "#fffefa",
          "text-halo-width": 1.7,
        },
      },
    );
  }

  return {
    version: 8,
    glyphs: "https://maps.gsi.go.jp/xyz/noto-jp/{fontstack}/{range}.pbf",
    sources,
    layers,
  } as StyleSpecification;
}
