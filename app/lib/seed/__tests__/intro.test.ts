import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { buildPublicScenario } from "../publicScenario";
import { seedDataSchema, type SeedDataInput } from "../schema";
import { buildSeedSql } from "../sql";
import { validateSeedData, type SeedData } from "../validate";
import { testRegionRegistry } from "./regionFixtures";

function inputWithIntro(intro: unknown): SeedDataInput {
  return {
    scenario: {
      slug: "intro-test",
      region_slug: "tokyo-bay",
      title: "導入テスト",
      summary: "",
      start_year: 1600,
      end_year: 1700,
      default_camera: { center: [139.75, 35.4], zoom: 9 },
      intro: intro as SeedDataInput["scenario"]["intro"],
    },
    sources: [],
    sites: [],
    events: [],
    steps: [],
    claims: [],
  };
}

const validIntro = {
  question: "なぜこの場所が選ばれたのか。",
  overview: "地形と出来事の関係をたどります。",
  highlights: ["山と海の位置関係を見る。"],
  how_to: ["年表の章を順に開く。", "断面図と地図を見比べる。"],
};

function validSeedWithIntro(): SeedData {
  const result = validateSeedData(inputWithIntro(validIntro), testRegionRegistry());
  if (!result.ok) throw new Error(`fixture must validate: ${JSON.stringify(result.errors)}`);
  return result.data;
}

describe("scenario intro schema", () => {
  it("問い・概説・見どころ・使い方を持つ intro を受け付ける", () => {
    const parsed = seedDataSchema.safeParse(inputWithIntro(validIntro));
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.scenario.intro).toEqual(validIntro);
  });

  it("intro は省略できる", () => {
    const input = inputWithIntro(undefined);
    delete input.scenario.intro;
    expect(seedDataSchema.safeParse(input).success).toBe(true);
  });

  it.each([
    ["question", { ...validIntro, question: "" }],
    ["overview", { ...validIntro, overview: "" }],
    ["highlights", { ...validIntro, highlights: [""] }],
    ["how_to", { ...validIntro, how_to: [""] }],
  ])("%s の空文字列を拒否する", (_field, intro) => {
    expect(seedDataSchema.safeParse(inputWithIntro(intro)).success).toBe(false);
  });

  it("highlights は 1〜8 件、how_to は 0〜6 件に制限する", () => {
    expect(seedDataSchema.safeParse(inputWithIntro({ ...validIntro, highlights: [] })).success).toBe(false);
    expect(
      seedDataSchema.safeParse(inputWithIntro({ ...validIntro, highlights: Array.from({ length: 9 }, (_, i) => `見どころ${i}`) })).success,
    ).toBe(false);
    expect(seedDataSchema.safeParse(inputWithIntro({ ...validIntro, how_to: [] })).success).toBe(true);
    expect(
      seedDataSchema.safeParse(inputWithIntro({ ...validIntro, how_to: Array.from({ length: 7 }, (_, i) => `使い方${i}`) })).success,
    ).toBe(false);
  });

  it("公開シナリオ JSON と SQL に intro を引き継ぐ", () => {
    const seed = validSeedWithIntro();
    const publicScenario = buildPublicScenario(seed);
    expect(publicScenario?.scenario.intro).toEqual(validIntro);

    const sql = buildSeedSql(seed);
    expect(sql).toContain("insert into public.scenarios (slug, region_slug, title, summary, start_year, end_year, default_camera, intro, publish_status)");
    expect(sql).toContain('\"question\":\"なぜこの場所が選ばれたのか。\"');
    expect(sql).toContain("intro = excluded.intro");
  });

  it("intro の無いシナリオでは SQL には null を入れ、公開 JSON には出さない", () => {
    const input = inputWithIntro(undefined);
    delete input.scenario.intro;
    const result = validateSeedData(input, testRegionRegistry());
    if (!result.ok) throw new Error("fixture must validate");
    expect(buildPublicScenario(result.data)?.scenario).not.toHaveProperty("intro");
    expect(buildSeedSql(result.data)).toContain("cast(null as jsonb)");
  });
});

describe("20261215140000_add_scenario_intro.sql", () => {
  const migration = readFileSync(new URL("../../../migrations/20261215140000_add_scenario_intro.sql", import.meta.url), "utf8");

  it("scenarios.intro jsonb を追加し、get_scenario が返す", () => {
    expect(migration).toContain("alter table public.scenarios");
    expect(migration).toContain("add column intro jsonb null");
    expect(migration).toContain("create or replace function public.get_scenario");
    expect(migration).toContain("scenario_row.intro");
    expect(migration).toContain("security definer");
    expect(migration).toContain("set search_path = ''");
  });
});
