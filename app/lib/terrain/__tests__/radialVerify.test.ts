import { describe, expect, it } from "vitest";

import { verifyGeneratedRadialGeometry } from "../terrainVerify";
import type { RadialSectionDefinition } from "../radialDefinitions";

const definition: RadialSectionDefinition = {
  slug: "test-radial",
  region_slug: "kamakura",
  name: { ja: "試験用全方位", en: "Test radial" },
  description: { ja: "説明", en: "description" },
  center: [139.555, 35.324],
  center_label: { ja: "中心", en: "center" },
  azimuth_step_deg: 15,
  radius_m: 3000,
  dataset_id: "gsi-dem10b",
  sampling_interval_m: 20,
  marker_scenario_slug: "kamakura-natural-fortress",
  marker_site_slugs: ["marker-a"],
};

const markerScenarios = [
  {
    scenario_slug: "kamakura-natural-fortress",
    region_slug: "kamakura",
    publish_status: "draft" as const,
    sites: [{ site_slug: "marker-a", lon: 139.56, lat: 35.33, publish_status: "draft" as const }],
  },
];

describe("verifyGeneratedRadialGeometry", () => {
  it("生成 JSON の geometry_hash が現在の定義と marker 座標に一致するか確認する", async () => {
    const { radialGeometryHash } = await import("../radialGeometryHash");
    const expectedHash = radialGeometryHash(definition, markerScenarios[0].sites);
    const result = await verifyGeneratedRadialGeometry({
      definitions: [definition],
      markerScenarios,
      readOutput: async () => ({ geometry_hash: expectedHash }),
    });
    expect(result).toMatchObject({ ok: true, checked: ["test-radial"], skipped: [], issues: [] });
  });

  it("hash が違えば issue、生成 JSON が無ければ skipped にする", async () => {
    const mismatch = await verifyGeneratedRadialGeometry({
      definitions: [definition],
      markerScenarios,
      readOutput: async () => ({ geometry_hash: "bad" }),
    });
    expect(mismatch.ok).toBe(false);
    expect(mismatch.issues[0].message).toContain("geometry_hash");

    const missing = await verifyGeneratedRadialGeometry({
      definitions: [definition],
      markerScenarios,
      readOutput: async () => null,
    });
    expect(missing.ok).toBe(true);
    expect(missing.skipped).toEqual(["test-radial"]);
  });
});
