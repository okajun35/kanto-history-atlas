import { describe, expect, it } from "vitest";

import type { SeedDataInput } from "../schema";
import { buildPublicScenario } from "../publicScenario";
import { buildSeedSql } from "../sql";
import { validateSeedData } from "../validate";
import { testRegionRegistry } from "./regionFixtures";

function validSeedData(): SeedDataInput {
  return {
    scenario: {
      slug: "test-scenario",
      region_slug: "tokyo-bay",
      title: "検証用シナリオ",
      summary: "実在の史実を表さない検証用データ",
      start_year: 1853,
      end_year: 1854,
      default_camera: { center: [139.75, 35.4], zoom: 9 },
    },
    sources: [],
    sites: [],
    events: [],
    steps: [
      {
        seq: 1,
        slug: "profile-chapter",
        event_slug: null,
        display_year: 1853,
        profile_slugs: ["route-a", "route-b"],
        profile_view: "compare",
        camera: { center: [139.7, 35.2], zoom: 11 },
      },
    ],
    claims: [],
  };
}

const terrainProfiles = [
  { slug: "route-a", region_slug: "tokyo-bay", generated: true, mode: "route" as const },
  { slug: "route-b", region_slug: "tokyo-bay", generated: true, mode: "route" as const },
  { slug: "route-c", region_slug: "tokyo-bay", generated: true, mode: "route" as const },
  { slug: "route-d", region_slug: "tokyo-bay", generated: true, mode: "route" as const },
  { slug: "route-e", region_slug: "tokyo-bay", generated: true, mode: "route" as const },
  { slug: "cross-section", region_slug: "tokyo-bay", generated: true, mode: "cross_section" as const },
];

function validate(seed: SeedDataInput) {
  return validateSeedData(seed, testRegionRegistry(), { terrainProfiles });
}

describe("profile_view validation", () => {
  it("profile_view compare と 2 本以上の生成済み route 断面を受理する", () => {
    const result = validate(validSeedData());
    expect(result).toMatchObject({ ok: true, errors: [] });
    if (result.ok) {
      expect(result.data.steps[0].profile_view).toBe("compare");
    }
  });

  it("compare で profile_slugs が無い、または 2 本未満なら拒否する", () => {
    const missing = validSeedData();
    delete missing.steps[0].profile_slugs;
    const missingResult = validate(missing);
    expect(missingResult.ok).toBe(false);
    if (!missingResult.ok) {
      expect(missingResult.errors.some((error) => error.path === "steps[0].profile_slugs" && error.message.includes("2 本以上"))).toBe(true);
    }

    const single = validSeedData();
    single.steps[0].profile_slugs = ["route-a"];
    const singleResult = validate(single);
    expect(singleResult.ok).toBe(false);
  });

  it("compare の profile_slugs に cross_section を含められない", () => {
    const seed = validSeedData();
    seed.steps[0].profile_slugs = ["route-a", "cross-section"];
    const result = validate(seed);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((error) => error.path === "steps[0].profile_slugs[1]" && error.message.includes("route"))).toBe(true);
    }
  });
  it("compare の profile_slugs に mode 不明の断面を含められない", () => {
    const seed = validSeedData();
    seed.steps[0].profile_slugs = ["route-a", "unknown-mode"];
    const result = validateSeedData(seed, testRegionRegistry(), {
      terrainProfiles: [...terrainProfiles, { slug: "unknown-mode", region_slug: "tokyo-bay", generated: true }],
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((error) => error.path === "steps[0].profile_slugs[1]" && error.message.includes("route"))).toBe(true);
    }
  });


  it("compare は比較画面の上限 4 本までにする", () => {
    const seed = validSeedData();
    seed.steps[0].profile_slugs = ["route-a", "route-b", "route-c", "route-d", "route-e"];
    const result = validate(seed);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((error) => error.path === "steps[0].profile_slugs" && error.message.includes("4 本"))).toBe(true);
    }
  });

  it("profile_view を省略した章は single として従来どおり検証する", () => {
    const seed = validSeedData();
    delete seed.steps[0].profile_view;
    seed.steps[0].profile_slugs = ["cross-section"];
    expect(validate(seed)).toMatchObject({ ok: true, errors: [] });
  });

  it("公開 JSON と SQL の chapter jsonb に profile_view を保持する", () => {
    const validated = validate(validSeedData());
    if (!validated.ok) throw new Error("fixture must validate");
    const publicScenario = buildPublicScenario(validated.data);
    expect(publicScenario.steps[0].profile_view).toBe("compare");
    const sql = buildSeedSql(validated.data);
    expect(sql).toContain('\"profile_view\":\"compare\"');
  });
});
