import { describe, expect, it } from "vitest";

import { buildSeedSql } from "../sql";
import { validateSeedData, type SeedData } from "../validate";
import type { SeedDataInput } from "../schema";
import { testRegionRegistry } from "./regionFixtures";

function inputWithRoads(): SeedDataInput {
  return {
    scenario: {
      slug: "sql-road-test",
      region_slug: "tokyo-bay",
      title: "街道 SQL 検証",
      summary: "架空データ",
      start_year: 1600,
      end_year: 1900,
      default_camera: { center: [139.75, 35.4], zoom: 9 },
    },
    sources: [
      {
        slug: "road-source",
        title: "架空の道路データ",
        publisher: "検証用",
        url: "https://example.com/road",
        published: "2026",
        accessed_at: "2026-12-15",
        license: "検証用",
        kind: "dataset",
        citation: "O'Neil の架空引用",
      },
    ],
    sites: [],
    events: [],
    roads: [
      {
        slug: "test-road",
        name: "O'Neil の架空の道",
        road_type: "edo_highway",
        period_label: "江戸時代",
        valid_from_year: 1601,
        valid_to_year: null,
        description: "推定区間を含む架空の注意書き 'あり'",
        publish_status: "published",
        segments: [
          {
            id: "main",
            certainty: "estimated",
            coordinates: [
              [139.7, 35.2],
              [139.71, 35.21],
            ],
            origin: {
              kind: "dataset_extract",
              dataset: "rois-edo-road-v4",
              feature: "R001",
              vertex_range: [2, 5],
            },
          },
        ],
      },
    ],
    steps: [
      {
        seq: 1,
        slug: "road-chapter",
        event_slug: null,
        display_year: 1601,
        road_slugs: ["test-road"],
        camera: { center: [139.7, 35.2], zoom: 11 },
      },
    ],
    claims: [
      {
        entity_type: "road",
        entity_slug: "test-road",
        claim_type: "historical_fact",
        source_slug: "road-source",
        locator: "R001",
        assertion: "架空の線形根拠 'test'",
        certainty: "estimated",
        aspect: "location",
      },
    ],
  };
}

function seedWithRoads(): SeedData {
  const result = validateSeedData(inputWithRoads(), testRegionRegistry());
  if (!result.ok) throw new Error(`fixture must be valid: ${JSON.stringify(result.errors)}`);
  return result.data;
}

function emptyRoadSeed(): SeedData {
  const input = inputWithRoads();
  delete input.roads;
  input.steps[0].road_slugs = undefined;
  input.claims = [];
  const result = validateSeedData(input, testRegionRegistry());
  if (!result.ok) throw new Error(`fixture must be valid: ${JSON.stringify(result.errors)}`);
  return result.data;
}

describe("buildSeedSql の歴史街道", () => {
  it("historical_roads への upsert と road_slugs を chapter jsonb に入れる", () => {
    const sql = buildSeedSql(seedWithRoads());
    expect(sql).toContain("insert into public.historical_roads (slug, scenario_id, road_slug, name, road_type, period_label, valid_from_year, valid_to_year, description, segments, publish_status)");
    expect(sql).toContain("O''Neil の架空の道");
    expect(sql).toContain("cast(null as integer)");
    expect(sql).toContain('\"road_slugs\":[\"test-road\"]');
    expect(sql).toContain("delete from public.historical_roads");
  });

  it("road claim を feature_sources.road_id に解決し、引用符をエスケープする", () => {
    const sql = buildSeedSql(seedWithRoads());
    expect(sql).toContain("insert into public.feature_sources (slug, entity_type, site_id, event_id, step_id, road_id, source_id");
    expect(sql).toContain("left join public.historical_roads as road");
    expect(sql).toContain("road.road_slug = input.entity_slug and input.entity_type = 'road'");
    expect(sql).toContain("road_id = excluded.road_id");
    expect(sql).toContain("架空の線形根拠 ''test''");
    expect(sql).toContain("hr.id as road_id");
  });

  it("同じ入力から常に同じ SQL を生成し、入力順に左右されない", () => {
    const seed = seedWithRoads();
    expect(buildSeedSql(seed)).toBe(buildSeedSql(seed));
    const reordered = {
      ...seed,
      roads: seed.roads ? [...seed.roads].reverse() : seed.roads,
      steps: [...seed.steps].reverse(),
      claims: [...seed.claims].reverse(),
    };
    expect(buildSeedSql(reordered)).toBe(buildSeedSql(seed));
  });

  it("roads が空なら道レコードを作らないが、古い道を消す冪等な削除文は出す", () => {
    const sql = buildSeedSql(emptyRoadSeed());
    expect(sql).not.toContain("insert into public.historical_roads");
    expect(sql).toContain("delete from public.historical_roads");
  });
});
