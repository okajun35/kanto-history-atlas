import type { Region, RegionRegistry } from "../../history/regions";

function baseRegion(slug: string): Region {
  return {
    slug,
    name: { ja: slug, en: slug },
    description: { ja: "", en: "" },
    notice: { ja: "", en: "" },
    validation_bounds: [
      [138.9, 34.8],
      [140.9, 36.6],
    ],
    max_bounds: [
      [138.9, 34.8],
      [140.9, 36.6],
    ],
    min_zoom: 7,
    default_camera: { center: [139.75, 35.4], zoom: 9 },
    camera_presets: [
      {
        id: slug,
        name: { ja: slug, en: slug },
        keywords: [slug],
        camera: { center: [139.75, 35.4], zoom: 9 },
      },
    ],
    layer_ids: ["hillshade", "elevation-tint", "edo-coast", "edo-roads", "sites"],
    default_layer_ids: ["hillshade", "sites"],
  };
}

export function testRegionRegistry(): RegionRegistry {
  const tokyoBay = baseRegion("tokyo-bay");
  const kyoto: Region = {
    ...baseRegion("kyoto"),
    validation_bounds: [
      [135.3, 34.2],
      [136.2, 35.3],
    ],
    max_bounds: [
      [135.2, 34.1],
      [136.3, 35.4],
    ],
    default_camera: { center: [135.768, 35.01], zoom: 11.5 },
    camera_presets: [
      {
        id: "kyoto",
        name: { ja: "京都", en: "Kyoto" },
        keywords: ["京都"],
        camera: { center: [135.768, 35.01], zoom: 11.5 },
      },
    ],
  };
  const kamakura = baseRegion("kamakura");
  return { regions: [tokyoBay, kyoto, kamakura] };
}
