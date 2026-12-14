import type { StyleSpecification } from "@maplibre/maplibre-gl-style-spec";

export const LAYER_IDS = ["hillshade", "elevation-tint", "edo-coast", "edo-roads", "sites"] as const;
export type LayerId = (typeof LAYER_IDS)[number];

export const MAP_LAYER_IDS: Record<LayerId, string[]> = {
  hillshade: ["hillshade"],
  "elevation-tint": ["elevation-tint"],
  "edo-coast": ["edo-coast-line"],
  "edo-roads": ["edo-roads-line", "edo-roads-label"],
  sites: ["sites-hit", "sites-selected", "sites-shape", "sites-label"],
};

export const LAYER_LABELS: Record<LayerId, string> = {
  hillshade: "陰影起伏",
  "elevation-tint": "標高段彩（色別標高図）",
  "edo-coast": "江戸末期の海岸線",
  "edo-roads": "江戸の主要街道",
  sites: "史跡",
};

export const GSI_TILE_ATTRIBUTION =
  '<a href="https://maps.gsi.go.jp/development/ichiran.html">地理院タイル</a>';
export const EDO_COAST_ATTRIBUTION =
  '『江戸末期海岸線／水域データセット』（ROIS-DS人文学オープンデータ共同利用センター作成）<a href="https://doi.org/10.20676/00000453">doi:10.20676/00000453</a>';
export const EDO_ROADS_ATTRIBUTION =
  '『江戸主要街道データセット』（ROIS-DS人文学オープンデータ共同利用センター作成）<a href="https://doi.org/10.20676/00000452">doi:10.20676/00000452</a>';

export function attributionsForLayers(layerIds: readonly LayerId[]): string[] {
  const attributions = [GSI_TILE_ATTRIBUTION];
  if (layerIds.includes("edo-coast")) attributions.push(EDO_COAST_ATTRIBUTION);
  if (layerIds.includes("edo-roads")) attributions.push(EDO_ROADS_ATTRIBUTION);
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

  if (includesLayer(layerIds, "elevation-tint")) {
    sources["gsi-relief"] = {
      type: "raster",
      tiles: ["https://cyberjapandata.gsi.go.jp/xyz/relief/{z}/{x}/{y}.png"],
      tileSize: 256,
      minzoom: 5,
      maxzoom: 15,
    };
    layers.push({
      id: "elevation-tint",
      type: "raster",
      source: "gsi-relief",
      paint: { "raster-opacity": 0.45 },
    });
  }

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

  if (includesLayer(layerIds, "sites")) {
    sources.sites = {
      type: "geojson",
      data: {
        type: "FeatureCollection",
        features: [],
      },
      promoteId: "slug",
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
        id: "sites-shape",
        type: "symbol",
        source: "sites",
        layout: {
          "text-field": [
            "match",
            ["get", "location_basis"],
            "original_site",
            "●",
            "ruins",
            "◆",
            "monument",
            "▲",
            "reconstructed",
            "■",
            "estimated",
            "◎",
            "●",
          ],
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
    );
  }

  return {
    version: 8,
    glyphs: "https://maps.gsi.go.jp/xyz/noto-jp/{fontstack}/{range}.pbf",
    sources,
    layers,
  } as StyleSpecification;
}
