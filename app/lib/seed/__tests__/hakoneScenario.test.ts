import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import regionsJson from "../../../data/regions.json";
import terrainProfilesJson from "../../../data/terrain/profiles.json";
import { validateRegionRegistry } from "../../history/regions";
import { selectPublishedScenarios } from "../publicScenario";
import type { SeedDataInput } from "../schema";
import { validateSeedData, type SeedData } from "../validate";

function loadHakoneInput(): SeedDataInput {
  return JSON.parse(readFileSync(path.resolve(__dirname, "../../../data/seed/hakone.json"), "utf8")) as SeedDataInput;
}

function hakoneTerrainReferences() {
  return [
    { slug: "hakone-ew", region_slug: "hakone", generated: true, mode: "cross_section" as const },
    { slug: "hakone-tokaido-higashizaka-profile", region_slug: "hakone", generated: true, mode: "route" as const },
    { slug: "hakone-tokaido-nishizaka-profile", region_slug: "hakone", generated: true, mode: "route" as const },
  ];
}

function loadValidatedHakone(): SeedData {
  const regionValidation = validateRegionRegistry(regionsJson);
  if (!regionValidation.ok) throw new Error("regions.json must be valid for hakone tests");
  const result = validateSeedData(loadHakoneInput(), regionValidation.data, {
    terrainProfiles: hakoneTerrainReferences(),
  });
  if (!result.ok) throw new Error(`hakone seed must validate: ${JSON.stringify(result.errors)}`);
  return result.data;
}


function loadBriefMarkdown(): string {
  return readFileSync(path.resolve(__dirname, "../../../../tmp/hakone-input/hakone-brief.md"), "utf8");
}

function cleanBriefCell(value: string): string {
  return value.trim().replaceAll("**", "").replaceAll("`", "").trim();
}

function briefTableCells(line: string): string[] {
  return line.trim().replace(/^\|/u, "").replace(/\|$/u, "").split("|").map(cleanBriefCell);
}

function briefMainSiteRows() {
  const lines = loadBriefMarkdown().split(/\r?\n/u);
  const start = lines.findIndex((line) => line.startsWith("## 3."));
  const end = lines.findIndex((line) => line.startsWith("### 3.1"));
  return lines
    .slice(start, end)
    .filter((line) => /^\|\s*`/u.test(line))
    .map(briefTableCells)
    .filter((cells) => cells.length === 9)
    .map((cells) => ({
      slug: cells[0],
      name: cells[1],
      siteType: cells[2],
      lon: Number(cells[3].split(",")[0]),
      lat: Number(cells[3].split(",")[1]),
      locationBasis: cells[5].split("（", 1)[0],
      description: cells[7],
    }));
}

function briefAdditionalSiteRows() {
  const lines = loadBriefMarkdown().split(/\r?\n/u);
  const start = lines.findIndex((line) => line.startsWith("### 3.1"));
  const end = lines.findIndex((line) => line.startsWith("## 4."));
  return lines
    .slice(start, end)
    .filter((line) => /^\|\s*`/u.test(line))
    .map(briefTableCells)
    .filter((cells) => cells.length === 5)
    .map((cells) => ({
      slug: cells[0],
      lon: Number(cells[1].split(",")[0]),
      lat: Number(cells[1].split(",")[1]),
    }));
}

describe("箱根シナリオの seed", () => {
  it("検証を通り、ブリーフから作る件数を持つ", () => {
    const seed = loadValidatedHakone();

    expect(seed.scenario).toMatchObject({
      slug: "hakone-gateway-to-east",
      region_slug: "hakone",
      publish_status: "draft",
      start_year: 802,
      end_year: 1868,
    });
    expect(seed.sources).toHaveLength(34);
    expect(seed.sites).toHaveLength(26);
    expect(seed.events).toHaveLength(11);
    expect(seed.steps).toHaveLength(8);
    expect(seed.roads).toHaveLength(2);
    expect(seed.claims).toHaveLength(78);
  });

  it("シナリオ・史跡・出来事・道がすべて draft で公開シナリオに選ばれない", () => {
    const seed = loadValidatedHakone();

    expect(seed.scenario.publish_status).toBe("draft");
    expect(seed.sites.every((site) => site.publish_status === "draft")).toBe(true);
    expect(seed.events.every((event) => event.publish_status === "draft")).toBe(true);
    expect((seed.roads ?? []).every((road) => road.publish_status === "draft")).toBe(true);
    expect(selectPublishedScenarios([seed])).toEqual([]);
  });

  it("江戸東海道を東坂・西坂の 2 本に分け、ROIS-DS の頂点順の座標を持つ", () => {
    const seed = loadValidatedHakone();
    const roads = new Map((seed.roads ?? []).map((road) => [road.slug, road]));

    expect([...roads.keys()].sort()).toEqual(["hakone-tokaido-higashizaka", "hakone-tokaido-nishizaka"]);
    expect(roads.has("yusaka-michi-points")).toBe(false);
    expect(roads.has("hakone-michi-west-points")).toBe(false);

    const higashizaka = roads.get("hakone-tokaido-higashizaka");
    expect(higashizaka).toMatchObject({
      road_type: "edo_highway",
      period_label: "江戸時代",
      valid_from_year: null,
      valid_to_year: null,
      publish_status: "draft",
    });
    expect(higashizaka?.description).toContain("位置の精度は公表されていません");
    expect(higashizaka?.segments).toHaveLength(1);
    expect(higashizaka?.segments[0]).toMatchObject({
      id: "main",
      certainty: "estimated",
      origin: {
        kind: "dataset_extract",
        dataset: "rois-edo-road-v4",
        feature: "R001",
        vertex_range: [1741, 1831],
      },
    });
    expect(higashizaka?.segments[0].coordinates).toHaveLength(91);
    expect(higashizaka?.segments[0].coordinates[0]).toEqual([139.02637, 35.19313]);
    expect(higashizaka?.segments[0].coordinates.at(-1)).toEqual([139.11012, 35.23367]);

    const nishizaka = roads.get("hakone-tokaido-nishizaka");
    expect(nishizaka?.segments[0]).toMatchObject({
      id: "main",
      certainty: "estimated",
      origin: {
        kind: "dataset_extract",
        dataset: "rois-edo-road-v4",
        feature: "R001",
        vertex_range: [1635, 1725],
      },
    });
    expect(nishizaka?.segments[0].coordinates).toHaveLength(91);
    expect(nishizaka?.segments[0].coordinates[0]).toEqual([138.9148, 35.11945]);
    expect(nishizaka?.segments[0].coordinates.at(-1)).toEqual([139.01454, 35.18282]);
  });

  it("H04 は和暦の年 1335 で持ち、ユリウス暦では 1336 年 1 月にあたることを示す", () => {
    const seed = loadValidatedHakone();
    const event = seed.events.find((candidate) => candidate.slug === "hakone-takenoshita-1335");
    const step = seed.steps.find((candidate) => candidate.slug === "hakone-takenoshita-1335");

    expect(event).toMatchObject({
      start_date: "1335",
      end_date: null,
      date_precision: "year",
      japanese_date: "建武2年12月",
    });
    expect(step?.display_year).toBe(1335);
    expect(`${step?.narrative?.evidence ?? ""}${step?.narrative?.interpretation ?? ""}`).toContain(
      "建武2年12月はユリウス暦では1336年1月にあたる",
    );
  });

  it("H07 が 2 本の route 断面を比較し、2 本の江戸東海道だけを表示する", () => {
    const seed = loadValidatedHakone();
    const step = seed.steps.find((candidate) => candidate.slug === "tokaido-hakone-sekisho");

    expect(step).toMatchObject({
      seq: 7,
      display_year: 1619,
      terrain_mode: "3d",
      profile_view: "compare",
      profile_slugs: ["hakone-tokaido-higashizaka-profile", "hakone-tokaido-nishizaka-profile"],
      road_slugs: ["hakone-tokaido-higashizaka", "hakone-tokaido-nishizaka"],
    });
    expect(step?.layer_ids).toContain("historical-roads");
  });

  it("史跡の座標・種別・location_basis がブリーフの表と一致する", () => {
    const seed = loadValidatedHakone();
    const rows = briefMainSiteRows();
    expect(rows).toHaveLength(23);

    let previousDescription = "";
    for (const row of rows) {
      const expectedDescription = row.description === "同上" ? previousDescription : row.description;
      previousDescription = expectedDescription;
      const site = seed.sites.find((candidate) => candidate.slug === row.slug);
      expect(site, row.slug).toBeDefined();
      expect(site).toMatchObject({
        name: row.name,
        site_type: row.siteType.split("（", 1)[0],
        lon: row.lon,
        lat: row.lat,
        location_basis: row.locationBasis,
      });
      expect(site?.description).toContain(expectedDescription);
    }

    for (const row of briefAdditionalSiteRows()) {
      const site = seed.sites.find((candidate) => candidate.slug === row.slug);
      expect(site, row.slug).toMatchObject({ lon: row.lon, lat: row.lat, location_basis: "estimated" });
    }
    expect(seed.sites.find((site) => site.slug === "gangoji-ishidatami")?.description).toContain("分解能は約30 m");
  });

  it("ブリーフ表の同上や参照書きをシードに残さない", () => {
    const seed = loadValidatedHakone();
    const serialized = JSON.stringify({ sources: seed.sources, sites: seed.sites, claims: seed.claims });

    expect(serialized).not.toContain("同上");
    expect(serialized).not.toContain("HC-07 と同じ");
  });

  it("湯坂道・箱根路の点は代表点であり、道の正確な位置ではないことを説明する", () => {
    const seed = loadValidatedHakone();
    const pointSlugs = [
      "yumoto",
      "asama-yama",
      "takanosu-yama",
      "ashinoyu",
      "shojin-ike",
      "hakone-jinja",
      "motoyamanaka",
      "ozawa-mishima",
      "unotaira",
    ];

    for (const slug of pointSlugs) {
      const site = seed.sites.find((candidate) => candidate.slug === slug);
      expect(site, slug).toBeDefined();
      expect(site?.location_basis).toBe("estimated");
      expect(site?.description).toContain("道の正確な位置ではありません");
    }
    expect(seed.sites.some((site) => site.slug === "yusakayama" || site.slug === "yusaka-yama")).toBe(false);
  });
});

describe("箱根の route 断面定義と生成物", () => {
  it("麓から上る向きの 2 本を定義する", () => {
    const profiles = terrainProfilesJson.profiles as Array<Record<string, unknown>>;
    const higashizaka = profiles.find((profile) => profile.slug === "hakone-tokaido-higashizaka-profile");
    const nishizaka = profiles.find((profile) => profile.slug === "hakone-tokaido-nishizaka-profile");

    expect(higashizaka).toMatchObject({
      region_slug: "hakone",
      mode: "route",
      scenario_slug: "hakone-gateway-to-east",
      road_slug: "hakone-tokaido-higashizaka",
      segment_id: "main",
      reverse: true,
      dataset_id: "gsi-dem10b",
      sampling_interval_m: 20,
    });
    expect(higashizaka?.endpoints).toMatchObject({
      start: { ja: "湯本（三枚橋付近）" },
      end: { ja: "箱根関所跡付近" },
    });
    expect(higashizaka?.keywords).toEqual(expect.arrayContaining(["東坂", "箱根", "街道"]));

    expect(nishizaka).toMatchObject({
      region_slug: "hakone",
      mode: "route",
      scenario_slug: "hakone-gateway-to-east",
      road_slug: "hakone-tokaido-nishizaka",
      segment_id: "main",
      reverse: false,
      dataset_id: "gsi-dem10b",
      sampling_interval_m: 20,
    });
    expect(nishizaka?.endpoints).toMatchObject({
      start: { ja: "三島" },
      end: { ja: "箱根峠付近" },
    });
    expect(nishizaka?.keywords).toEqual(expect.arrayContaining(["西坂", "箱根", "街道"]));
  });

  it("生成済み断面が存在し、ブリーフの概算と大きくずれない", () => {
    const outputDir = path.resolve(__dirname, "../../../public/data/terrain/profiles");
    const higashizakaPath = path.join(outputDir, "hakone-tokaido-higashizaka-profile.json");
    const nishizakaPath = path.join(outputDir, "hakone-tokaido-nishizaka-profile.json");
    expect(existsSync(higashizakaPath)).toBe(true);
    expect(existsSync(nishizakaPath)).toBe(true);

    const higashizaka = JSON.parse(readFileSync(higashizakaPath, "utf8"));
    const nishizaka = JSON.parse(readFileSync(nishizakaPath, "utf8"));

    expect(higashizaka.statistics.total_length_m).toBeGreaterThan(10_000);
    expect(higashizaka.statistics.total_length_m).toBeLessThan(10_800);
    expect(higashizaka.statistics.start_elevation_m).toBeGreaterThan(80);
    expect(higashizaka.statistics.start_elevation_m).toBeLessThan(105);
    expect(higashizaka.statistics.end_elevation_m).toBeGreaterThan(720);
    expect(higashizaka.statistics.end_elevation_m).toBeLessThan(750);
    expect(higashizaka.statistics.missing_sample_count).toBe(0);

    expect(nishizaka.statistics.total_length_m).toBeGreaterThan(12_200);
    expect(nishizaka.statistics.total_length_m).toBeLessThan(13_200);
    expect(nishizaka.statistics.start_elevation_m).toBeGreaterThan(15);
    expect(nishizaka.statistics.start_elevation_m).toBeLessThan(35);
    expect(nishizaka.statistics.end_elevation_m).toBeGreaterThan(835);
    expect(nishizaka.statistics.end_elevation_m).toBeLessThan(865);
    expect(nishizaka.statistics.missing_sample_count).toBe(0);
  });
});
