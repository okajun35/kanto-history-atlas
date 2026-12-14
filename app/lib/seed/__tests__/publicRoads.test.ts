import { describe, expect, it } from "vitest";

import { buildDraftScenario, buildPublicScenario } from "../publicScenario";
import type { SeedData } from "../schema";

function road(overrides: Partial<NonNullable<SeedData["roads"]>[number]> = {}): NonNullable<SeedData["roads"]>[number] {
  return {
    slug: "published-road",
    name: "公開する架空の道",
    road_type: "edo_highway",
    period_label: "江戸時代",
    valid_from_year: 1601,
    valid_to_year: 1868,
    description: "架空の検証用データ",
    publish_status: "published",
    segments: [
      {
        id: "main",
        certainty: "confirmed",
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
    ...overrides,
  };
}

function seedWithRoads(): SeedData {
  return {
    scenario: {
      slug: "road-public-test",
      region_slug: "tokyo-bay",
      title: "公開街道の検証",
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
        citation: "架空道路データ引用",
      },
      {
        slug: "draft-road-source",
        title: "draft だけの架空資料",
        publisher: "検証用",
        url: "https://example.com/draft-road",
        published: "2026",
        accessed_at: "2026-12-15",
        license: "検証用",
        kind: "primary",
        citation: "draft 資料引用",
      },
    ],
    sites: [],
    events: [],
    roads: [
      road(),
      road({
        slug: "draft-road",
        name: "draft の架空の道",
        publish_status: "draft",
      }),
    ],
    steps: [
      {
        seq: 1,
        slug: "road-chapter",
        event_slug: null,
        display_year: 1601,
        road_slugs: ["published-road"],
        camera: { center: [139.7, 35.2], zoom: 11 },
      },
    ],
    claims: [
      {
        entity_type: "road",
        entity_slug: "published-road",
        claim_type: "historical_fact",
        source_slug: "road-source",
        locator: "feature R001",
        assertion: "架空の線形根拠",
        certainty: "confirmed",
        aspect: "location",
      },
      {
        entity_type: "road",
        entity_slug: "draft-road",
        claim_type: "tradition",
        source_slug: "draft-road-source",
        locator: "draft 資料",
        assertion: "draft だけの架空の説",
        certainty: "disputed",
        aspect: "location",
      },
    ],
  };
}

describe("buildPublicScenario の歴史街道", () => {
  it("published の道とその claim・出典だけを含め、draft の道を出さない", () => {
    const publicScenario = buildPublicScenario(seedWithRoads());
    expect(publicScenario.roads?.map((item) => item.slug)).toEqual(["published-road"]);
    expect(publicScenario.steps[0].road_slugs).toEqual(["published-road"]);
    expect(publicScenario.claims.map((claim) => claim.entity_slug)).toEqual(["published-road"]);
    expect(publicScenario.sources.map((source) => source.slug)).toEqual(["road-source"]);
  });

  it("roads を持たない入力には roads キーを追加しない", () => {
    const seed = seedWithRoads() as SeedData & { roads?: NonNullable<SeedData["roads"]> };
    delete seed.roads;
    seed.claims = [];
    const publicScenario = buildPublicScenario(seed);
    expect(Object.prototype.hasOwnProperty.call(publicScenario, "roads")).toBe(false);
  });

  it("道の入力順が変わっても slug 順の公開 JSON を生成する", () => {
    const seed = seedWithRoads();
    seed.roads = [road({ slug: "z-road" }), road({ slug: "a-road" }), road()];
    const reordered = { ...seed, roads: [...seed.roads].reverse() };
    expect(buildPublicScenario(reordered).roads?.map((item) => item.slug)).toEqual(["a-road", "published-road", "z-road"]);
  });
});

describe("buildDraftScenario の歴史街道", () => {
  it("draft 確認用 JSON には draft の道とその出典を残す", () => {
    const draft = buildDraftScenario(seedWithRoads());
    expect(draft.roads?.map((item) => item.slug)).toEqual(["draft-road", "published-road"]);
    expect(draft.claims.some((claim) => claim.entity_type === "road" && claim.entity_slug === "draft-road")).toBe(true);
    expect(draft.sources.some((source) => source.slug === "draft-road-source")).toBe(true);
  });
});
