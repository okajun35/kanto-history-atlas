import { describe, expect, it } from "vitest";

import { buildSeedSql, escapeSqlString } from "../sql";
import { validateSeedData, type SeedData } from "../validate";
import { testRegionRegistry } from "./regionFixtures";

function seedWithQuotes(): SeedData {
  const input = {
    scenario: {
      slug: "test-scenario",
      region_slug: "tokyo-bay",
      title: "O'Neil の検証用シナリオ",
      summary: "引用符 ' を含む架空データ",
      start_year: 1853,
      end_year: 1854,
      default_camera: { center: [139.75, 35.4], zoom: 9 },
    },
    sources: [
      {
        slug: "test-source",
        title: "架空の検証用史料",
        publisher: "検証用出版者",
        url: "https://example.com/source",
        published: "1900",
        accessed_at: "2026-12-10",
        license: "Public domain",
        kind: "primary",
        citation: "検証用引用表記",
      },
    ],
    sites: [
      {
        slug: "test-site",
        name: "架空の検証用史跡",
        site_type: "test-type",
        lon: 139.7,
        lat: 35.2,
        location_basis: "estimated",
        description: "実在しない検証用の説明",
        publish_status: "draft",
      },
    ],
    events: [
      {
        slug: "test-event",
        title: "架空の検証用出来事",
        start_date: "1853-07-08",
        end_date: null,
        date_precision: "day",
        japanese_date: "検証用 '和暦'",
        site_slug: "test-site",
        summary: "実在しない検証用の出来事",
        publish_status: "draft",
      },
    ],
    steps: [],
    claims: [
      {
        entity_type: "site",
        claim_type: "historical_fact",
        entity_slug: "test-site",
        source_slug: "test-source",
        aspect: "location",
        locator: "p. 1",
        assertion: "O'Neil の位置という架空の主張",
        certainty: "estimated",
      },
    ],
  };
  const result = validateSeedData(input, testRegionRegistry());
  if (!result.ok) throw new Error(`fixture must be valid: ${JSON.stringify(result.errors)}`);
  return result.data;
}

function emptySeed(): SeedData {
  const result = validateSeedData({
    scenario: {
      slug: "empty-scenario",
      region_slug: "tokyo-bay",
      title: "空の検証用シナリオ",
      summary: "",
      start_year: 1853,
      end_year: 1854,
      default_camera: { center: [139.75, 35.4], zoom: 9 },
    },
    sources: [],
    sites: [],
    events: [],
    steps: [],
    claims: [],
  }, testRegionRegistry());
  if (!result.ok) throw new Error("empty fixture must be valid");
  return result.data;
}

describe("escapeSqlString", () => {
  it("シングルクォートを二重化して文字列を引用する", () => {
    expect(escapeSqlString("O'Neil 'test'")).toBe("'O''Neil ''test'''");
  });
});

describe("buildSeedSql", () => {
  it("シングルクォートを含む値を正しくエスケープする", () => {
    const sql = buildSeedSql(seedWithQuotes());
    expect(sql).toContain("'O''Neil の検証用シナリオ'");
    expect(sql).toContain("'O''Neil の位置という架空の主張'");
    expect(sql).toContain("'検証用 ''和暦'''");
    expect(sql).not.toContain("'O'Neil");
  });

  it("トランザクションと slug キーの upsert を含む", () => {
    const sql = buildSeedSql(seedWithQuotes());
    expect(sql).toMatch(/^begin;\n/);
    expect(sql).toMatch(/\ncommit;\n?$/);
    expect(sql).toContain("insert into public.scenarios");
    expect(sql).toContain("insert into public.historical_sites");
    expect(sql).toContain("insert into public.historical_sources");
    expect(sql).toContain("insert into public.historical_events");
    expect(sql).toContain("on conflict (slug) do update");
    expect(sql).toContain("extensions.st_makepoint");
    expect(sql).toContain("'draft'");
  });

  it("scenario.publish_status を SQL に含め、省略時は published にする", () => {
    const sql = buildSeedSql(seedWithQuotes());
    expect(sql).toContain("insert into public.scenarios (slug, region_slug, title, summary, start_year, end_year, default_camera, intro, publish_status)");
    expect(sql).toContain("publish_status = excluded.publish_status");
    expect(sql).toContain("'published'");

    const draftSeed = seedWithQuotes();
    draftSeed.scenario.publish_status = "draft";
    const draftSql = buildSeedSql(draftSeed);
    expect(draftSql).toContain("'draft'");
  });

  it("seed に無くなったレコードを消す削除文を含む", () => {
    const sql = buildSeedSql(seedWithQuotes());
    expect(sql).toContain("delete from public.scenario_sites");
    expect(sql).toContain("delete from public.historical_events");
    expect(sql).toContain("delete from public.scenario_steps");
    expect(sql).toContain("delete from public.feature_sources");
    expect(sql).toContain("delete from public.historical_sources");
    expect(sql).toContain("ss.scenario_id <>");
  });


  it("章と章への claim を新しい列を使って生成する", () => {
    const seed = seedWithQuotes();
    seed.steps.push({
      seq: 1,
      slug: "terrain-chapter",
      event_slug: null,
      display_year: 1853,
      title: "O'Neil の架空の章",
      question: "なぜ架空の地形なのか？",
      narrative: {
        terrain: "架空の地形の説明",
        evidence: "架空の史料の説明",
        interpretation: "架空の解釈",
      },
      layer_ids: ["hillshade", "sites"],
      terrain_mode: "3d",
      profile_slugs: ["tokyo-test-profile"],
      camera: { center: [139.7, 35.2], zoom: 11, pitch: 50, bearing: -20 },
    });
    seed.claims.push({
      entity_type: "step",
      entity_slug: "terrain-chapter",
      claim_type: "geographic_observation",
      source_slug: "test-source",
      locator: "断面 0.0km",
      assertion: "架空の地形観測",
      certainty: "confirmed",
      aspect: "content",
      profile_slug: "tokyo-test-profile",
    });

    const sql = buildSeedSql(seed);
    expect(sql).toContain("insert into public.scenarios (slug, region_slug, title");
    expect(sql).toContain("insert into public.scenario_steps (slug, scenario_id, seq, event_id, display_year, camera, chapter_slug, chapter)");
    expect(sql).toContain("left join public.historical_events as he on he.slug = input.event_slug");
    expect(sql).toContain("'terrain-chapter'");
    expect(sql).toContain("O''Neil の架空の章");
    expect(sql).toContain('\"question\":\"なぜ架空の地形なのか？\"');
    expect(sql).toContain('\"terrain_mode\":\"3d\"');
    expect(sql).toContain("insert into public.feature_sources (slug, entity_type, site_id, event_id, step_id, road_id, source_id");
    expect(sql).toContain("step_row.chapter_slug = input.entity_slug");
    expect(sql).toContain("'geographic_observation'");
    expect(sql).toContain("'tokyo-test-profile'");
    expect(sql).toContain("st.id as step_id");
  });

  it("配列の入力順が変わっても同じ SQL を生成する", () => {
    const seed = seedWithQuotes();
    seed.claims.push({ ...seed.claims[0], claim_type: "interpretation" });
    const reordered = {
      ...seed,
      sources: [...seed.sources].reverse(),
      sites: [...seed.sites].reverse(),
      events: [...seed.events].reverse(),
      steps: [...seed.steps].reverse(),
      claims: [...seed.claims].reverse(),
    };

    expect(buildSeedSql(reordered)).toBe(buildSeedSql(seed));
  });

  it("同じ入力からは常に同じ SQL を生成する", () => {
    const seed = seedWithQuotes();
    expect(buildSeedSql(seed)).toBe(buildSeedSql(seed));
  });

  it("空のシナリオでも scenario upsert と削除文を生成する", () => {
    const sql = buildSeedSql(emptySeed());
    expect(sql).toContain("insert into public.scenarios");
    expect(sql).toContain("expected_site_slugs");
    expect(sql).toContain("select cast(null as text) as slug where false");
    expect(sql).not.toContain("insert into public.historical_sites");
  });
});
