import { describe, expect, it } from "vitest";

import regionsJson from "../../../data/regions.json";
import type { SeedData } from "../../seed/schema";
import { buildPublicRegistry, validatePublicRegistry } from "../publicRegistry";
import { validateRegionRegistry } from "../regions";

const regionValidation = validateRegionRegistry(regionsJson);
if (!regionValidation.ok) throw new Error("regions.json must be valid for public registry tests");

const generatedProfileSummary = {
  slug: "kamakura-ew",
  region_slug: "kamakura",
  mode: "cross_section" as const,
  name: { ja: "鎌倉 東西断面", en: "Kamakura east-west section" },
};


function publicSeed(): SeedData {
  return {
    scenario: {
      slug: "s06-black-ships",
      region_slug: "tokyo-bay",
      title: "ペリーの黒船来航",
      summary: "公開用概要",
      start_year: 1853,
      end_year: 1854,
      default_camera: { center: [139.75, 35.4], zoom: 9 },
    },
    sources: [],
    sites: [
      {
        slug: "published-site",
        name: "公開史跡",
        site_type: "test",
        lon: 139.7,
        lat: 35.2,
        location_basis: "estimated",
        description: "",
        publish_status: "published",
      },
    ],
    events: [
      {
        slug: "published-event",
        title: "公開出来事",
        start_date: "1853",
        end_date: null,
        date_precision: "year",
        japanese_date: null,
        site_slug: "published-site",
        parent_event_slug: null,
        summary: "",
        publish_status: "published",
      },
    ],
    steps: [{ seq: 1, event_slug: "published-event", display_year: 1853, camera: { center: [139.7, 35.2], zoom: 11 } }],
    claims: [],
  };
}

describe("buildPublicRegistry", () => {
  it("地域一覧と公開シナリオの要約だけを含める", () => {
    const registry = buildPublicRegistry(regionValidation.data.regions, [publicSeed()]);
    expect(registry.regions).toEqual(regionValidation.data.regions);
    expect(registry.terrain_profiles).toEqual([]);
    expect(registry.scenarios).toEqual([
      {
        slug: "s06-black-ships",
        title: "ペリーの黒船来航",
        summary: "公開用概要",
        region_slug: "tokyo-bay",
        start_year: 1853,
        end_year: 1854,
      },
    ]);
    expect(JSON.stringify(registry)).not.toContain("published-site");
    expect(JSON.stringify(registry)).not.toContain("published-event");
    expect(JSON.stringify(registry)).not.toContain("draft");
    expect(validatePublicRegistry(registry)).toMatchObject({ ok: true, errors: [] });
  });

  it("地域に存在しない scenario region_slug を拒否する", () => {
    const registry = buildPublicRegistry(regionValidation.data.regions, [publicSeed()]);
    const invalid = {
      ...registry,
      scenarios: [{ ...registry.scenarios[0], region_slug: "missing-region" }],
    };
    const result = validatePublicRegistry(invalid);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((error) => error.path === "scenarios[0].region_slug")).toBe(true);
    }
  });

  it("scenario slug の重複を拒否する", () => {
    const registry = buildPublicRegistry(regionValidation.data.regions, [publicSeed()]);
    const invalid = { ...registry, scenarios: [...registry.scenarios, registry.scenarios[0]] };
    expect(validatePublicRegistry(invalid).ok).toBe(false);
  });
});


describe("terrain profile summaries in public registry", () => {
  it("生成済みの断面の要約を含められる", () => {
    const registry = buildPublicRegistry(regionValidation.data.regions, [publicSeed()], [generatedProfileSummary]);
    expect(registry.terrain_profiles).toEqual([generatedProfileSummary]);
    expect(validatePublicRegistry(registry)).toMatchObject({ ok: true, errors: [] });
  });

  it("断面 slug の重複と未登録地域を拒否する", () => {
    const duplicate = buildPublicRegistry(regionValidation.data.regions, [publicSeed()], [
      generatedProfileSummary,
      generatedProfileSummary,
    ]);
    expect(validatePublicRegistry(duplicate).ok).toBe(false);

    const missingRegion = buildPublicRegistry(regionValidation.data.regions, [publicSeed()], [
      { ...generatedProfileSummary, region_slug: "missing-region" },
    ]);
    const result = validatePublicRegistry(missingRegion);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((error) => error.path === "terrain_profiles[0].region_slug")).toBe(true);
    }
  });
});
