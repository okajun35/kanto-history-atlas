import { describe, expect, it } from "vitest";

import { seedDataSchema, type SeedDataInput } from "../schema";
import { validateSeedData } from "../validate";
import { testRegionRegistry } from "./regionFixtures";

type RoadInput = NonNullable<SeedDataInput["roads"]>[number];

function datasetRoad(): RoadInput {
  return {
    slug: "test-road",
    name: "テスト用の街道",
    road_type: "edo_highway",
    period_label: "テスト時代",
    valid_from_year: 1601,
    valid_to_year: 1868,
    description: "実在の街道を表さない検証用データ",
    publish_status: "published",
    segments: [
      {
        id: "main",
        certainty: "confirmed",
        coordinates: [
          [139.7, 35.2],
          [139.71, 35.21],
          [139.72, 35.2],
        ],
        origin: {
          kind: "dataset_extract",
          dataset: "rois-edo-road-v4",
          feature: "R001",
          vertex_range: [3, 8],
        },
      },
    ],
  };
}

function validRoadScenario(): SeedDataInput {
  return {
    scenario: {
      slug: "road-test-scenario",
      region_slug: "tokyo-bay",
      title: "街道検証用シナリオ",
      summary: "実在の史実を表さない検証用データ",
      start_year: 1600,
      end_year: 1900,
      default_camera: { center: [139.75, 35.4], zoom: 9 },
    },
    sources: [
      {
        slug: "road-source",
        title: "架空の検証用データセット説明",
        publisher: "検証用出版者",
        url: "https://example.com/road-source",
        published: "2026",
        accessed_at: "2026-12-15",
        license: "検証用",
        kind: "dataset",
        citation: "検証用引用表記",
      },
    ],
    sites: [],
    events: [],
    roads: [datasetRoad()],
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
        aspect: "location",
        locator: "データセット説明",
        assertion: "架空の検証用の線形根拠",
        certainty: "confirmed",
      },
    ],
  };
}

function validationPaths(input: unknown): string[] {
  const result = validateSeedData(input, testRegionRegistry());
  expect(result.ok).toBe(false);
  return result.errors.map((error) => `${error.path}: ${error.message}`);
}

function expectValid(input: SeedDataInput): void {
  const result = validateSeedData(input, testRegionRegistry());
  expect(result.errors).toEqual([]);
  expect(result.ok).toBe(true);
}

describe("validateSeedData の歴史街道", () => {
  it("区間・出どころ・章参照を満たす架空の道を受理する", () => {
    expectValid(validRoadScenario());
  });

  it("valid_from_year / valid_to_year は省略でき、出力では null に揃える", () => {
    const seed = validRoadScenario();
    delete seed.roads?.[0].valid_from_year;
    delete seed.roads?.[0].valid_to_year;
    expectValid(seed);
    const parsed = seedDataSchema.parse(seed);
    expect(parsed.roads?.[0].valid_from_year).toBeNull();
    expect(parsed.roads?.[0].valid_to_year).toBeNull();
  });

  it("roads を省略した従来のシードを受理する", () => {
    const seed = validRoadScenario();
    delete seed.roads;
    seed.steps[0].road_slugs = undefined;
    seed.claims = [];
    expectValid(seed);
  });

  it("道の slug の重複を検出する", () => {
    const seed = validRoadScenario();
    seed.roads?.push({ ...datasetRoad(), name: "重複した架空の道" });
    const messages = validationPaths(seed);
    expect(messages.some((message) => message.startsWith("roads[1].slug") && message.includes("重複"))).toBe(true);
  });

  it("道内で区間 id の重複を検出する", () => {
    const seed = validRoadScenario();
    seed.roads?.[0].segments.push({
      ...datasetRoad().segments[0],
      coordinates: [
        [139.73, 35.21],
        [139.74, 35.22],
      ],
    });
    const messages = validationPaths(seed);
    expect(messages.some((message) => message.startsWith("roads[0].segments[1].id") && message.includes("重複"))).toBe(true);
  });

  it("区間の座標が地域の検証範囲外なら拒否する", () => {
    const seed = validRoadScenario();
    seed.roads![0].segments[0].coordinates[1] = [141.0, 35.21];
    const messages = validationPaths(seed);
    expect(messages.some((message) => message.startsWith("roads[0].segments[0].coordinates[1]"))).toBe(true);
  });

  it("座標列が 2 点未満なら拒否する", () => {
    const seed = validRoadScenario();
    seed.roads![0].segments[0].coordinates = [[139.7, 35.2]];
    const messages = validationPaths(seed);
    expect(messages.some((message) => message.startsWith("roads[0].segments[0].coordinates"))).toBe(true);
  });

  it("隣接する座標が同一なら拒否する", () => {
    const seed = validRoadScenario();
    seed.roads![0].segments[0].coordinates[1] = [...seed.roads![0].segments[0].coordinates[0]];
    const messages = validationPaths(seed);
    expect(messages.some((message) => message.startsWith("roads[0].segments[0].coordinates[1]") && message.includes("隣接"))).toBe(true);
  });

  it("dataset_extract に dataset・feature・vertex_range を要求する", () => {
    const seed = validRoadScenario();
    const origin = seed.roads![0].segments[0].origin as unknown as Record<string, unknown>;
    delete origin.feature;
    const messages = validationPaths(seed);
    expect(messages.some((message) => message.startsWith("roads[0].segments[0].origin"))).toBe(true);
  });

  it("points_connected に note を要求する", () => {
    const seed = validRoadScenario();
    seed.roads![0].segments[0].origin = { kind: "points_connected", note: "" } as RoadInput["segments"][number]["origin"];
    const messages = validationPaths(seed);
    expect(messages.some((message) => message.startsWith("roads[0].segments[0].origin"))).toBe(true);
  });

  it("vertex_range の逆転と非整数を拒否する", () => {
    const seed = validRoadScenario();
    const origin = seed.roads![0].segments[0].origin;
    if (origin.kind !== "dataset_extract") throw new Error("fixture must use dataset_extract");
    origin.vertex_range = [8, 3];
    let messages = validationPaths(seed);
    expect(messages.some((message) => message.startsWith("roads[0].segments[0].origin.vertex_range") && message.includes("i < j"))).toBe(true);

    const seed2 = validRoadScenario();
    const origin2 = seed2.roads![0].segments[0].origin;
    if (origin2.kind !== "dataset_extract") throw new Error("fixture must use dataset_extract");
    origin2.vertex_range = [3.5, 8];
    messages = validationPaths(seed2);
    expect(messages.some((message) => message.startsWith("roads[0].segments[0].origin.vertex_range"))).toBe(true);

    const negative = validRoadScenario();
    const negativeOrigin = negative.roads![0].segments[0].origin;
    if (negativeOrigin.kind !== "dataset_extract") throw new Error("fixture must use dataset_extract");
    negativeOrigin.vertex_range = [-1, 3];
    messages = validationPaths(negative);
    expect(messages.some((message) => message.startsWith("roads[0].segments[0].origin.vertex_range") && message.includes("0 以上"))).toBe(true);
  });

  it("published の道には road claim と aspect location が必要", () => {
    const seed = validRoadScenario();
    seed.claims = [];
    let messages = validationPaths(seed);
    expect(messages.some((message) => message.startsWith("roads[0]") && message.includes("1 件以上の claim"))).toBe(true);

    const withoutLocation = validRoadScenario();
    withoutLocation.claims[0].aspect = "content";
    messages = validationPaths(withoutLocation);
    expect(messages.some((message) => message.startsWith("roads[0]") && message.includes('aspect "location"'))).toBe(true);
  });

  it("推定または諸説ありの区間を含む道には説明が必要", () => {
    const seed = validRoadScenario();
    seed.roads![0].segments[0].certainty = "estimated";
    seed.roads![0].description = "";
    const messages = validationPaths(seed);
    expect(messages.some((message) => message.startsWith("roads[0].description"))).toBe(true);
  });

  it("valid_to_year が valid_from_year より前なら拒否する", () => {
    const seed = validRoadScenario();
    seed.roads![0].valid_from_year = 1868;
    seed.roads![0].valid_to_year = 1601;
    const messages = validationPaths(seed);
    expect(messages.some((message) => message.startsWith("roads[0].valid_to_year"))).toBe(true);
  });

  it("有効年の両方が null なら period_label が必要", () => {
    const seed = validRoadScenario();
    seed.roads![0].valid_from_year = null;
    seed.roads![0].valid_to_year = null;
    seed.roads![0].period_label = "";
    const messages = validationPaths(seed);
    expect(messages.some((message) => message.startsWith("roads[0].period_label"))).toBe(true);

    const labeled = validRoadScenario();
    labeled.roads![0].valid_from_year = null;
    labeled.roads![0].valid_to_year = null;
    expectValid(labeled);
  });

  it("存在しない道への claim と章参照を拒否する", () => {
    const seed = validRoadScenario();
    seed.claims[0].entity_slug = "missing-road";
    let messages = validationPaths(seed);
    expect(messages.some((message) => message.startsWith("claims[0].entity_slug") && message.includes("road"))).toBe(true);

    const stepSeed = validRoadScenario();
    stepSeed.steps[0].road_slugs = ["missing-road"];
    messages = validationPaths(stepSeed);
    expect(messages.some((message) => message.startsWith("steps[0].road_slugs[0]") && message.includes("存在しません"))).toBe(true);
  });

  it("章の road_slugs の重複を拒否する", () => {
    const seed = validRoadScenario();
    seed.steps[0].road_slugs = ["test-road", "test-road"];
    const messages = validationPaths(seed);
    expect(messages.some((message) => message.startsWith("steps[0].road_slugs[1]") && message.includes("重複"))).toBe(true);
  });

  it("published のシナリオの章は published の道だけを参照し、draft では draft の道を参照できる", () => {
    const seed = validRoadScenario();
    seed.roads![0].publish_status = "draft";
    seed.claims = [];
    const messages = validationPaths(seed);
    expect(messages.some((message) => message.startsWith("steps[0].road_slugs[0]") && message.includes("published"))).toBe(true);

    seed.scenario.publish_status = "draft";
    const result = validateSeedData(seed, testRegionRegistry());
    expect(result.errors).toEqual([]);
    expect(result.ok).toBe(true);
  });

  it("隣り合う区間の端点が離れていても結ばない設計なのでエラーにしない", () => {
    const seed = validRoadScenario();
    seed.roads![0].segments.push({
      id: "separate",
      certainty: "confirmed",
      coordinates: [
        [139.8, 35.3],
        [139.81, 35.31],
      ],
      origin: {
        kind: "points_connected",
        note: "検証用の 2 点を結んだ架空の区間",
      },
    });
    expectValid(seed);
  });
});
