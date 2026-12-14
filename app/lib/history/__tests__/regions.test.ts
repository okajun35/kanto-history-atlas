import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { validateRegionRegistry, type RegionInput } from "../regions";

function regionInput(overrides: Partial<RegionInput> = {}): RegionInput {
  return {
    slug: "kamakura",
    name: { ja: "鎌倉", en: "Kamakura" },
    description: { ja: "検証用の説明", en: "Test description" },
    notice: { ja: "検証用の注意書き", en: "Test notice" },
    validation_bounds: [
      [139.45, 35.25],
      [139.65, 35.4],
    ],
    max_bounds: [
      [139.4, 35.2],
      [139.7, 35.42],
    ],
    min_zoom: 10,
    default_camera: { center: [139.553, 35.318], zoom: 13.5 },
    camera_presets: [
      {
        id: "kamakura",
        name: { ja: "鎌倉", en: "Kamakura" },
        keywords: ["鎌倉"],
        camera: { center: [139.553, 35.318], zoom: 13.5 },
      },
    ],
    layer_ids: ["hillshade", "elevation-tint", "sites"],
    default_layer_ids: ["hillshade", "sites"],
    elevation_ramp: {
      stops_m: [0, 15, 30, 50, 75, 110, 150],
      colors: ["#ffffcc", "#d9f0a3", "#addd8e", "#78c679", "#41ab5d", "#238443", "#005a32"],
    },
    ...overrides,
  };
}

function validationMessages(input: unknown): string[] {
  const result = validateRegionRegistry(input);
  expect(result.ok).toBe(false);
  return result.errors.map((error) => `${error.path}: ${error.message}`);
}

describe("validateRegionRegistry", () => {
  it("規則を満たす地域レジストリを受理する", () => {
    const second = regionInput({
      slug: "tokyo-bay",
      validation_bounds: [
        [138.9, 34.8],
        [140.9, 36.6],
      ],
      max_bounds: [
        [138.9, 34.8],
        [140.9, 36.6],
      ],
      default_camera: { center: [139.75, 35.4], zoom: 9, pitch: 0, bearing: 0 },
      camera_presets: [
        {
          id: "tokyo-bay",
          name: { ja: "東京湾", en: "Tokyo Bay" },
          keywords: ["東京湾"],
          camera: { center: [139.75, 35.4], zoom: 9 },
        },
      ],
      layer_ids: ["hillshade", "edo-coast", "edo-roads", "sites"],
      default_layer_ids: ["hillshade", "edo-coast", "edo-roads", "sites"],
    });
    expect(validateRegionRegistry({ regions: [regionInput(), second] })).toMatchObject({ ok: true, errors: [] });
  });

  it("地域 slug の重複を拒否する", () => {
    const messages = validationMessages({ regions: [regionInput(), regionInput()] });
    expect(messages.some((message) => message.includes("regions[1].slug") && message.includes("重複"))).toBe(true);
  });

  it("bounds の min/max 逆転を拒否する", () => {
    const messages = validationMessages({
      regions: [
        regionInput({
          validation_bounds: [
            [139.65, 35.4],
            [139.45, 35.25],
          ],
        }),
      ],
    });
    expect(messages.some((message) => message.includes("validation_bounds") && message.includes("min"))).toBe(true);
  });

  it("validation_bounds が max_bounds の外にあることを拒否する", () => {
    const messages = validationMessages({
      regions: [
        regionInput({
          validation_bounds: [
            [139.39, 35.25],
            [139.65, 35.4],
          ],
        }),
      ],
    });
    expect(messages.some((message) => message.includes("validation_bounds") && message.includes("max_bounds"))).toBe(true);
  });

  it("default_camera とプリセットの中心が max_bounds の外にあることを拒否する", () => {
    const invalidDefault = validationMessages({
      regions: [regionInput({ default_camera: { center: [139.71, 35.318], zoom: 13.5 } })],
    });
    expect(invalidDefault.some((message) => message.includes("default_camera") && message.includes("max_bounds"))).toBe(true);

    const invalidPreset = validationMessages({
      regions: [
        regionInput({
          camera_presets: [
            {
              id: "outside",
              name: { ja: "外", en: "Outside" },
              keywords: ["外"],
              camera: { center: [139.71, 35.318], zoom: 13.5 },
            },
          ],
        }),
      ],
    });
    expect(invalidPreset.some((message) => message.includes("camera_presets[0]") && message.includes("max_bounds"))).toBe(true);
  });

  it("レイヤーカタログにない layer id を拒否する", () => {
    const messages = validationMessages({
      regions: [regionInput({ layer_ids: ["hillshade", "secret-layer" as never] })],
    });
    expect(messages.some((message) => message.includes("secret-layer"))).toBe(true);
  });

  it("default_layer_ids が layer_ids の部分集合でないことを拒否する", () => {
    const messages = validationMessages({
      regions: [regionInput({ default_layer_ids: ["hillshade", "edo-coast" as never] })],
    });
    expect(messages.some((message) => message.includes("default_layer_ids") && message.includes("layer_ids"))).toBe(true);
  });

  it("同一地域内のプリセット id 重複を拒否し、別地域では再利用できる", () => {
    const duplicate = regionInput({
      camera_presets: [
        regionInput().camera_presets[0],
        { ...regionInput().camera_presets[0], keywords: ["重複"] },
      ],
    });
    const messages = validationMessages({ regions: [duplicate] });
    expect(messages.some((message) => message.includes("camera_presets[1].id") && message.includes("重複"))).toBe(true);

    const otherRegion = regionInput({ slug: "kyoto" });
    expect(validateRegionRegistry({ regions: [regionInput(), otherRegion] }).ok).toBe(true);
  });

  it("camera の pitch と bearing の範囲を検証する", () => {
    expect(
      validateRegionRegistry({
        regions: [regionInput({ default_camera: { center: [139.553, 35.318], zoom: 13.5, pitch: 86 } })],
      }).ok,
    ).toBe(false);
    expect(
      validateRegionRegistry({
        regions: [regionInput({ default_camera: { center: [139.553, 35.318], zoom: 13.5, bearing: -181 } })],
      }).ok,
    ).toBe(false);
  });

  it("実データ data/regions.json を受理する", () => {
    const filePath = path.resolve(__dirname, "../../../data/regions.json");
    const input: unknown = JSON.parse(readFileSync(filePath, "utf8"));
    expect(validateRegionRegistry(input)).toMatchObject({ ok: true, errors: [] });
  });
});
