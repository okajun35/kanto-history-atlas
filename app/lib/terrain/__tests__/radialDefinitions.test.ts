import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import regionsJson from "../../../data/regions.json";
import datasetsJson from "../../../data/terrain/datasets.json";
import radialsJson from "../../../data/terrain/radials.json";
import { validateRegionRegistry } from "../../history/regions";
import { validateTerrainDatasets, type TerrainDataset } from "../terrainDatasets";
import { validateRadialDefinitions, type RadialMarkerScenarioReference } from "../radialDefinitions";

const regionValidation = validateRegionRegistry(regionsJson);
if (!regionValidation.ok) throw new Error("regions.json must be valid");
const datasetValidation = validateTerrainDatasets(datasetsJson);
if (!datasetValidation.ok) throw new Error("datasets.json must be valid");

const regions = regionValidation.data.regions;
const datasets = datasetValidation.data.datasets;

const markerScenarios: RadialMarkerScenarioReference[] = [
  {
    scenario_slug: "kamakura-natural-fortress",
    region_slug: "kamakura",
    publish_status: "draft",
    sites: [
      { site_slug: "kiridoshi-kobukurozaka", lon: 139.535, lat: 35.34, publish_status: "draft" },
      { site_slug: "kiridoshi-asaina", lon: 139.55, lat: 35.35, publish_status: "draft" },
    ],
  },
];

function validDefinition() {
  return {
    slug: "test-radial",
    region_slug: "kamakura",
    name: { ja: "試験用全方位", en: "Test radial" },
    description: { ja: "試験用の説明", en: "Test description" },
    center: [139.555045, 35.323846],
    center_label: { ja: "中心", en: "Center" },
    azimuth_step_deg: 90,
    radius_m: 1000,
    dataset_id: "gsi-dem10b",
    sampling_interval_m: 100,
    marker_scenario_slug: "kamakura-natural-fortress",
    marker_site_slugs: ["kiridoshi-kobukurozaka", "kiridoshi-asaina"],
  };
}

function validate(radials: unknown[], contextDatasets: readonly TerrainDataset[] = datasets) {
  return validateRadialDefinitions({ radials }, { regions, datasets: contextDatasets, markerScenarios });
}

describe("radial section definitions", () => {
  it("正しい定義を受け付ける", () => {
    const result = validate([validDefinition()]);
    expect(result).toMatchObject({ ok: true, errors: [] });
  });

  it("slug の重複、未登録の地域・データセットを日本語で拒否する", () => {
    const definition = validDefinition();
    const result = validate([
      definition,
      { ...definition, slug: "test-radial" },
      { ...definition, slug: "other-radial", region_slug: "missing-region" },
      { ...definition, slug: "third-radial", dataset_id: "missing-dem" },
    ]);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.map((error) => error.message).join("\n")).toContain("重複");
    expect(result.errors.map((error) => error.message).join("\n")).toContain("地域レジストリに登録されていません");
    expect(result.errors.map((error) => error.message).join("\n")).toContain("terrain datasets に登録されていません");
  });

  it("azimuth_step_deg は 360 の約数でなければならない", () => {
    const result = validate([{ ...validDefinition(), azimuth_step_deg: 25 }]);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.map((error) => error.message).join("\n")).toContain("360 の約数");
  });

  it("中心と全方位の端点が地域の max_bounds 内になければならない", () => {
    const outsideCenter = validate([{ ...validDefinition(), center: [139.1, 35.3] }]);
    expect(outsideCenter.ok).toBe(false);
    if (!outsideCenter.ok) expect(outsideCenter.errors.map((error) => error.message).join("\n")).toContain("中心は地域");

    const outsideRayEnd = validate([{ ...validDefinition(), radius_m: 20000 }]);
    expect(outsideRayEnd.ok).toBe(false);
    if (!outsideRayEnd.ok) expect(outsideRayEnd.errors.map((error) => error.message).join("\n")).toContain("端点");
  });

  it("radius_m と sampling_interval_m の関係と DEM 解像度を検査する", () => {
    const tooCoarse = validate([{ ...validDefinition(), sampling_interval_m: 5 }]);
    expect(tooCoarse.ok).toBe(false);
    if (!tooCoarse.ok) expect(tooCoarse.errors.map((error) => error.message).join("\n")).toContain("データセット解像度");

    const tooFineRadius = validate([{ ...validDefinition(), radius_m: 50, sampling_interval_m: 100 }]);
    expect(tooFineRadius.ok).toBe(false);
    if (!tooFineRadius.ok) expect(tooFineRadius.errors.map((error) => error.message).join("\n")).toContain("sampling_interval_m は radius_m 以下");
  });

  it("marker のシナリオと史跡が存在しなければならない", () => {
    const missingScenario = validate([{ ...validDefinition(), marker_scenario_slug: "missing-scenario" }]);
    expect(missingScenario.ok).toBe(false);
    if (!missingScenario.ok) expect(missingScenario.errors.map((error) => error.message).join("\n")).toContain("シナリオが存在しません");

    const missingSite = validate([{ ...validDefinition(), marker_site_slugs: ["missing-site"] }]);
    expect(missingSite.ok).toBe(false);
    if (!missingSite.ok) expect(missingSite.errors.map((error) => error.message).join("\n")).toContain("史跡が存在しません");
  });

  it("鎌倉の 2 件の中心座標はシードの史跡座標と一致する", () => {
    const seed = JSON.parse(readFileSync(path.resolve(__dirname, "../../../data/seed/kamakura.json"), "utf8")) as {
      scenario: { slug: string; region_slug: string; publish_status: "draft" | "published" };
      sites: Array<{ slug: string; lon: number; lat: number; publish_status: "draft" | "published" }>;
    };
    const seedMarkerScenarios: RadialMarkerScenarioReference[] = [
      {
        scenario_slug: seed.scenario.slug,
        region_slug: seed.scenario.region_slug,
        publish_status: seed.scenario.publish_status,
        sites: seed.sites.map((site) => ({
          site_slug: site.slug,
          lon: site.lon,
          lat: site.lat,
          publish_status: site.publish_status,
        })),
      },
    ];
    const result = validateRadialDefinitions(radialsJson, { regions, datasets, markerScenarios: seedMarkerScenarios });
    expect(result).toMatchObject({ ok: true, errors: [] });
    if (!result.ok) return;
    expect(result.data.radials.map((radial) => radial.slug)).toEqual([
      "kamakura-radial-tsurugaoka",
      "kamakura-radial-okura",
    ]);

    const sites = new Map(seed.sites.map((site) => [site.slug, site]));
    const bySlug = new Map(result.data.radials.map((radial) => [radial.slug, radial]));
    expect(bySlug.get("kamakura-radial-tsurugaoka")?.center).toEqual([
      sites.get("tsurugaoka-hachimangu")?.lon,
      sites.get("tsurugaoka-hachimangu")?.lat,
    ]);
    expect(bySlug.get("kamakura-radial-okura")?.center).toEqual([
      sites.get("okura-bakufu-monument")?.lon,
      sites.get("okura-bakufu-monument")?.lat,
    ]);
  });
});
