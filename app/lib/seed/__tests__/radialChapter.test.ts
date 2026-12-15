import { describe, expect, it } from "vitest";

import { chapterDisplaySettings } from "../../chapterDisplay";
import { seedDataSchema, type SeedDataInput } from "../schema";
import { buildSeedSql } from "../sql";
import { validateSeedData } from "../validate";
import { testRegionRegistry } from "./regionFixtures";

function inputWithRadialStep(radialSlug: string): SeedDataInput {
  return {
    scenario: {
      slug: "radial-test",
      region_slug: "kamakura",
      title: "全方位章テスト",
      summary: "",
      start_year: 1180,
      end_year: 1333,
      default_camera: { center: [139.555, 35.324], zoom: 13 },
    },
    sources: [],
    sites: [],
    events: [],
    steps: [
      {
        seq: 1,
        slug: "terrain-chapter",
        event_slug: null,
        display_year: 1180,
        title: "地形の章",
        question: "山に囲まれているか。",
        narrative: { terrain: "地形", evidence: "史料", interpretation: "解釈" },
        layer_ids: ["hillshade", "sites"],
        terrain_mode: "3d",
        profile_slugs: ["test-profile"],
        radial_slug: radialSlug,
        camera: { center: [139.555, 35.324], zoom: 13 },
      },
    ],
    claims: [],
  };
}

const radialReferences = [
  { slug: "kamakura-radial-tsurugaoka", region_slug: "kamakura" },
  { slug: "kyoto-radial", region_slug: "kyoto" },
];

describe("chapter radial_slug", () => {
  it("章 schema は任意の radial_slug を受け付ける", () => {
    const parsed = seedDataSchema.safeParse(inputWithRadialStep("kamakura-radial-tsurugaoka"));
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.steps[0].radial_slug).toBe("kamakura-radial-tsurugaoka");
  });

  it("同じ地域に登録された radial_slug は検証を通る", () => {
    const result = validateSeedData(inputWithRadialStep("kamakura-radial-tsurugaoka"), testRegionRegistry(), {
      terrainProfiles: [{ slug: "test-profile", region_slug: "kamakura", generated: true }],
      radialSections: radialReferences,
    });
    expect(result).toMatchObject({ ok: true, errors: [] });
  });

  it("未登録・他地域の radial_slug を日本語で拒否する", () => {
    for (const slug of ["missing-radial", "kyoto-radial"]) {
      const result = validateSeedData(inputWithRadialStep(slug), testRegionRegistry(), {
        terrainProfiles: [{ slug: "test-profile", region_slug: "kamakura", generated: true }],
        radialSections: radialReferences,
      });
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.errors.map((error) => error.message).join("\n")).toContain("放射断面");
    }
  });

  it("chapter JSON と chapterDisplaySettings に radial_slug を引き継ぐ", () => {
    const result = validateSeedData(inputWithRadialStep("kamakura-radial-tsurugaoka"), testRegionRegistry(), {
      terrainProfiles: [{ slug: "test-profile", region_slug: "kamakura", generated: true }],
      radialSections: radialReferences,
    });
    if (!result.ok) throw new Error(`fixture must validate: ${JSON.stringify(result.errors)}`);
    const sql = buildSeedSql(result.data);
    expect(sql).toContain('\"radial_slug\":\"kamakura-radial-tsurugaoka\"');

    const settings = chapterDisplaySettings(result.data.steps[0]);
    expect(settings.radialSlug).toBe("kamakura-radial-tsurugaoka");
    expect(settings.profileSlugs).toEqual(["test-profile"]);
  });
});
