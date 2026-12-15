import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import regionsJson from "../../../data/regions.json";
import { validateRegionRegistry } from "../../history/regions";
import type { SeedDataInput } from "../schema";
import { validateSeedData } from "../validate";

const regionValidation = validateRegionRegistry(regionsJson);
if (!regionValidation.ok) throw new Error("regions.json must be valid for kamakura seed tests");

const kamakuraProfiles = [
  { slug: "kamakura-ew", region_slug: "kamakura", generated: true },
  { slug: "kamakura-ns", region_slug: "kamakura", generated: true },
];
const kamakuraRadials = [
  { slug: "kamakura-radial-tsurugaoka", region_slug: "kamakura" },
  { slug: "kamakura-radial-okura", region_slug: "kamakura" },
];

function loadKamakuraSeed(): SeedDataInput {
  return JSON.parse(readFileSync(path.resolve(__dirname, "../../../data/seed/kamakura.json"), "utf8")) as SeedDataInput;
}

function loadGeoJsonFeature(fileName: string, featureIndex: number) {
  const inputDir = path.resolve(__dirname, "../../../../tmp/kamakura-input");
  const geojson = JSON.parse(readFileSync(path.join(inputDir, fileName), "utf8")) as {
    features: Array<{ geometry: { coordinates: [number, number] }; properties: Record<string, unknown> }>;
  };
  return geojson.features[featureIndex];
}

const coordinateExpectations: Array<[string, string, number]> = [
  ["tsurugaoka-hachimangu", "kamakura-_93_Shrine.geojson", 0],
  ["okura-bakufu-monument", "kamakura-_95_monument.geojson", 17],
  ["wakamiya-oji-dankazura-monument", "kamakura-_95_monument.geojson", 44],
  ["yuigahama", "kamakura-_100_Landscape.geojson", 66],
  ["inamuragasaki-monument", "kamakura-_95_monument.geojson", 8],
  ["kiridoshi-kobukurozaka", "kamakura-91-NamePlace.geojson", 5],
  ["kiridoshi-asaina", "kamakura-91-NamePlace.geojson", 6],
  ["kiridoshi-nagoe", "kamakura-91-NamePlace.geojson", 7],
  ["kiridoshi-kamegayatsu", "kamakura-91-NamePlace.geojson", 8],
  ["kiridoshi-kewaizaka", "kamakura-91-NamePlace.geojson", 9],
  ["kiridoshi-daibutsu", "kamakura-91-NamePlace.geojson", 10],
  ["kiridoshi-gokurakuji", "kamakura-91-NamePlace.geojson", 11],
  ["yui-wakamiya", "kamakura-_93_Shrine.geojson", 12],
  ["jufukuji", "kamakura-91-NamePlace.geojson", 35],
  ["wakaejima-monument", "kamakura-_95_monument.geojson", 81],
  ["toshoji-ato", "kamakura-94-Remains.geojson", 0],
];

describe("data/seed/kamakura.json", () => {
  it("鎌倉地域の検証を通る draft シナリオである", () => {
    const result = validateSeedData(loadKamakuraSeed(), regionValidation.data, { terrainProfiles: kamakuraProfiles, radialSections: kamakuraRadials });
    expect(result).toMatchObject({ ok: true, errors: [] });
    if (!result.ok) throw new Error("kamakura seed must validate");

    expect(result.data.scenario).toMatchObject({
      slug: "kamakura-natural-fortress",
      region_slug: "kamakura",
      publish_status: "draft",
      start_year: 1063,
      end_year: 1333,
    });
    expect(result.data.steps).toHaveLength(6);
    expect(result.data.sites.every((site) => site.publish_status === "draft")).toBe(true);
    expect(result.data.events.every((event) => event.publish_status === "draft")).toBe(true);
  });

  it("章 K01〜K06、決定済みの display_year と event_slug を持つ", () => {
    const result = validateSeedData(loadKamakuraSeed(), regionValidation.data, { terrainProfiles: kamakuraProfiles, radialSections: kamakuraRadials });
    if (!result.ok) throw new Error(`kamakura seed must validate: ${JSON.stringify(result.errors)}`);

    expect(result.data.steps.map((step) => [step.slug, step.display_year, step.event_slug])).toEqual([
      ["kamakura-before-yoritomo", 1063, "yoriyoshi-yui-gou-1063"],
      ["kamakura-1180", 1180, "okura-gosho-1180"],
      ["natural-fortress", 1180, null],
      ["city-development", 1241, "rokuura-road-1241"],
      ["fall-1333", 1333, "nitta-attack-1333"],
      ["limits-of-terrain", 1333, "kamakura-bakufu-falls-1333"],
    ]);
  });

  it("史跡座標が鎌倉なびマップ GeoJSON の対応する地物と一致する", () => {
    const result = validateSeedData(loadKamakuraSeed(), regionValidation.data, { terrainProfiles: kamakuraProfiles, radialSections: kamakuraRadials });
    if (!result.ok) throw new Error(`kamakura seed must validate: ${JSON.stringify(result.errors)}`);
    const sitesBySlug = new Map(result.data.sites.map((site) => [site.slug, site]));

    for (const [siteSlug, fileName, featureIndex] of coordinateExpectations) {
      const site = sitesBySlug.get(siteSlug);
      expect(site, `${siteSlug} must exist`).toBeDefined();
      const feature = loadGeoJsonFeature(fileName, featureIndex);
      expect(feature, `${fileName} features[${featureIndex}]`).toBeDefined();
      expect([site?.lon, site?.lat]).toEqual(feature.geometry.coordinates);
    }
  });

  it("碑の点は monument、代表点は estimated とし、範囲を示さない説明にする", () => {
    const result = validateSeedData(loadKamakuraSeed(), regionValidation.data, { terrainProfiles: kamakuraProfiles, radialSections: kamakuraRadials });
    if (!result.ok) throw new Error(`kamakura seed must validate: ${JSON.stringify(result.errors)}`);
    const sitesBySlug = new Map(result.data.sites.map((site) => [site.slug, site]));

    for (const slug of [
      "okura-bakufu-monument",
      "wakamiya-oji-dankazura-monument",
      "inamuragasaki-monument",
      "wakaejima-monument",
    ]) {
      expect(sitesBySlug.get(slug)?.location_basis).toBe("monument");
      expect(sitesBySlug.get(slug)?.description).toContain("碑");
    }
    for (const slug of ["yuigahama", "yui-wakamiya", "jufukuji", "kiridoshi-gokurakuji"]) {
      expect(sitesBySlug.get(slug)?.location_basis).toBe("estimated");
    }
    expect(sitesBySlug.get("kiridoshi-gokurakuji")?.description).toContain("国史跡ではなく");
  });

  it("日付は year 精度で、和暦の月日は japanese_date に入れ、換算は claim に留める", () => {
    const result = validateSeedData(loadKamakuraSeed(), regionValidation.data, { terrainProfiles: kamakuraProfiles, radialSections: kamakuraRadials });
    if (!result.ok) throw new Error(`kamakura seed must validate: ${JSON.stringify(result.errors)}`);

    expect(result.data.events.every((event) => event.date_precision === "year")).toBe(true);
    expect(result.data.events.every((event) => /^\d{4}$/.test(event.start_date))).toBe(true);
    const rokuura = result.data.events.find((event) => event.slug === "rokuura-road-1241");
    expect(rokuura).toMatchObject({ start_date: "1241", japanese_date: expect.stringContaining("仁治元年11月30日") });
    expect(
      result.data.claims.some(
        (claim) =>
          claim.entity_type === "event" &&
          claim.entity_slug === "rokuura-road-1241" &&
          claim.source_slug === "naoj-koyomi-caldb" &&
          claim.aspect === "date" &&
          claim.assertion.includes("1241年1月13日"),
      ),
    ).toBe(true);
  });

  it("照合用の吾妻鏡 Wikisource を出典に入れない", () => {
    const seed = loadKamakuraSeed();
    expect(seed.sources.some((source) => source.slug === "azuma-wikisource")).toBe(false);
    expect(seed.claims.some((claim) => claim.source_slug === "azuma-wikisource")).toBe(false);
  });
});
