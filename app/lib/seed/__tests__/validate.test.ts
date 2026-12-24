import { describe, expect, it } from "vitest";

import type { SeedDataInput } from "../schema";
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
        publish_status: "published",
      },
    ],
    events: [
      {
        slug: "test-event",
        title: "架空の検証用出来事",
        start_date: "1853-07-08",
        end_date: null,
        date_precision: "day",
        japanese_date: null,
        site_slug: "test-site",
        summary: "実在しない検証用の出来事",
        publish_status: "published",
      },
    ],
    steps: [
      {
        seq: 1,
        event_slug: "test-event",
        display_year: 1853,
        camera: { center: [139.7, 35.2], zoom: 11 },
      },
    ],
    claims: [
      {
        entity_type: "site",
        claim_type: "historical_fact",
        entity_slug: "test-site",
        source_slug: "test-source",
        aspect: "location",
        locator: "p. 1",
        assertion: "架空の位置を裏付ける検証用主張",
        certainty: "estimated",
      },
      {
        entity_type: "event",
        claim_type: "historical_fact",
        entity_slug: "test-event",
        source_slug: "test-source",
        aspect: "date",
        locator: "p. 2",
        assertion: "架空の日付を裏付ける検証用主張",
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

describe("validateSeedData", () => {
  it("規則を満たす架空データを受理する", () => {
    const result = validateSeedData(validSeedData(), testRegionRegistry());
    expect(result).toMatchObject({ ok: true, errors: [] });
  });

  it("slug 形式の違反を項目付きで返す", () => {
    const seed = validSeedData();
    seed.sites[0].slug = "Invalid_Slug";
    const messages = validationPaths(seed);
    expect(messages.some((message) => message.includes("sites[0].slug"))).toBe(true);
  });

  it("同じ種類内の slug 重複を検出する", () => {
    const seed = validSeedData();
    seed.sites.push({ ...seed.sites[0], name: "重複した架空史跡" });
    const messages = validationPaths(seed);
    expect(messages.some((message) => message.includes("sites[1].slug") && message.includes("重複"))).toBe(true);
  });

  it.each([
    ["events[0].site_slug", (seed: ReturnType<typeof validSeedData>) => {
      seed.events[0].site_slug = "missing-site";
    }],
    ["steps[0].event_slug", (seed: ReturnType<typeof validSeedData>) => {
      seed.steps[0].event_slug = "missing-event";
    }],
    ["claims[0].entity_slug", (seed: ReturnType<typeof validSeedData>) => {
      seed.claims[0].entity_slug = "missing-site";
    }],
    ["claims[0].source_slug", (seed: ReturnType<typeof validSeedData>) => {
      seed.claims[0].source_slug = "missing-source";
    }],
  ])("存在しない参照 %s を検出する", (expectedPath, mutate) => {
    const seed = validSeedData();
    mutate(seed);
    const messages = validationPaths(seed);
    expect(messages.some((message) => message.startsWith(expectedPath))).toBe(true);
  });

  it.each([
    [138.89, 35.2, "sites[0].lon"],
    [140.91, 35.2, "sites[0].lon"],
    [139.7, 34.79, "sites[0].lat"],
    [139.7, 36.61, "sites[0].lat"],
  ])("範囲外の史跡座標 lon=%s lat=%s を拒否する", (lon, lat, expectedPath) => {
    const seed = validSeedData();
    seed.sites[0].lon = lon;
    seed.sites[0].lat = lat;
    const messages = validationPaths(seed);
    expect(messages.some((message) => message.startsWith(expectedPath))).toBe(true);
  });

  it("範囲外のカメラ中心座標を拒否する", () => {
    const seed = validSeedData();
    seed.steps[0].camera.center = [141, 35.2];
    const messages = validationPaths(seed);
    expect(messages.some((message) => message.startsWith("steps[0].camera.center"))).toBe(true);
  });

  it.each([
    ["day", "1853-07", "events[0].start_date"],
    ["month", "1853-07-08", "events[0].start_date"],
    ["year", "1853-07", "events[0].start_date"],
  ] as const)("date_precision=%s に合わない日付 %s を拒否する", (precision, date, expectedPath) => {
    const seed = validSeedData();
    seed.events[0].date_precision = precision;
    seed.events[0].start_date = date;
    const messages = validationPaths(seed);
    expect(messages.some((message) => message.startsWith(expectedPath))).toBe(true);
  });

  it("存在しない日付を拒否する", () => {
    const seed = validSeedData();
    seed.events[0].start_date = "1853-02-30";
    const messages = validationPaths(seed);
    expect(messages.some((message) => message.startsWith("events[0].start_date"))).toBe(true);
  });

  it("end_date に precision と異なる形式を拒否する", () => {
    const seed = validSeedData();
    seed.events[0].end_date = "1853-07";
    const messages = validationPaths(seed);
    expect(messages.some((message) => message.startsWith("events[0].end_date"))).toBe(true);
  });

  it("start_date より前の end_date を拒否する", () => {
    const seed = validSeedData();
    seed.events[0].end_date = "1853-07-07";
    const messages = validationPaths(seed);
    expect(messages.some((message) => message.startsWith("events[0].end_date") && message.includes("以降"))).toBe(true);
  });

  it.each([
    ["month", "1853-07", "1853-07"],
    ["year", "1853", "1853"],
    ["day", "1853-07-08", "1853-07-09"],
  ] as const)("precision=%s の正しい start/end を受理する", (precision, startDate, endDate) => {
    const seed = validSeedData();
    seed.events[0].date_precision = precision;
    seed.events[0].start_date = startDate;
    seed.events[0].end_date = endDate;
    expect(validateSeedData(seed, testRegionRegistry()).ok).toBe(true);
  });

  it("シナリオ期間外の出来事年を拒否する", () => {
    const seed = validSeedData();
    seed.events[0].start_date = "1852-12-31";
    const messages = validationPaths(seed);
    expect(messages.some((message) => message.startsWith("events[0].start_date") && message.includes("範囲"))).toBe(true);
  });

  it("シナリオ期間外の end_date の年を拒否する", () => {
    const seed = validSeedData();
    seed.events[0].end_date = "1855-01-01";
    const messages = validationPaths(seed);
    expect(messages.some((message) => message.startsWith("events[0].end_date") && message.includes("範囲"))).toBe(true);
  });

  it("シナリオ期間外の display_year を拒否する", () => {
    const seed = validSeedData();
    seed.steps[0].display_year = 1855;
    const messages = validationPaths(seed);
    expect(messages.some((message) => message.startsWith("steps[0].display_year"))).toBe(true);
  });

  it("steps の seq の重複を検出する", () => {
    const seed = validSeedData();
    seed.steps.push({ ...seed.steps[0] });
    const messages = validationPaths(seed);
    expect(messages.some((message) => message.startsWith("steps[1].seq") && message.includes("重複"))).toBe(true);
  });

  it("steps の seq が 1 からの連番でないことを検出する", () => {
    const seed = validSeedData();
    seed.steps[0].seq = 2;
    const messages = validationPaths(seed);
    expect(messages.some((message) => message.startsWith("steps") && message.includes("連番"))).toBe(true);
  });

  it("steps が draft の出来事を参照することを拒否する", () => {
    const seed = validSeedData();
    seed.events[0].publish_status = "draft";
    const messages = validationPaths(seed);
    expect(messages.some((message) => message.startsWith("steps[0].event_slug") && message.includes("published"))).toBe(true);
  });

  it("published の史跡に claim がないことを拒否する", () => {
    const seed = validSeedData();
    seed.claims = seed.claims.filter((claim) => claim.entity_type !== "site");
    const messages = validationPaths(seed);
    expect(messages.some((message) => message.startsWith("sites[0]") && message.includes("claim"))).toBe(true);
  });

  it("claim の aspect に location・date・content 以外を入れると拒否する", () => {
    const seed = validSeedData();
    (seed.claims[0] as { aspect: unknown }).aspect = "interpretation（本文内の評価）";

    const result = validateSeedData(seed, testRegionRegistry());
    expect(result.ok).toBe(false);
  });

  it("published の史跡に aspect location の claim がないことを拒否する", () => {
    const seed = validSeedData();
    seed.claims[0].aspect = "content";
    const messages = validationPaths(seed);
    expect(messages.some((message) => message.startsWith("sites[0]") && message.includes("location"))).toBe(true);
  });

  it("published の出来事に aspect date の claim がないことを拒否する", () => {
    const seed = validSeedData();
    seed.claims[1].aspect = "content";
    const messages = validationPaths(seed);
    expect(messages.some((message) => message.startsWith("events[0]") && message.includes("date"))).toBe(true);
  });

  it("published の出来事が draft の史跡を参照することを拒否する", () => {
    const seed = validSeedData();
    seed.sites[0].publish_status = "draft";
    const messages = validationPaths(seed);
    expect(messages.some((message) => message.startsWith("events[0].site_slug") && message.includes("published"))).toBe(true);
  });

  it("accessed_at の形式と存在しない日付を拒否する", () => {
    const seed = validSeedData();
    seed.sources[0].accessed_at = "2026-02-30";
    const messages = validationPaths(seed);
    expect(messages.some((message) => message.startsWith("sources[0].accessed_at"))).toBe(true);
  });

  it("https でない出典 URL と空の license を拒否する", () => {
    const seed = validSeedData();
    seed.sources[0].url = "http://example.com/source";
    seed.sources[0].license = "";
    const messages = validationPaths(seed);
    expect(messages.some((message) => message.startsWith("sources[0].url") && message.includes("https"))).toBe(true);
    expect(messages.some((message) => message.startsWith("sources[0].license"))).toBe(true);
  });

  it("複数の違反を一件目で止まらずに集める", () => {
    const seed = validSeedData();
    seed.events[0].site_slug = "missing-site";
    seed.claims[0].entity_slug = "missing-site";
    seed.steps[0].display_year = 1900;
    const result = validateSeedData(seed, testRegionRegistry());
    expect(result.ok).toBe(false);
    expect(result.errors.length).toBeGreaterThanOrEqual(2);
  });
  it("京都の座標は kyoto のシナリオでは有効で tokyo-bay では無効にする", () => {
    const seed = validSeedData();
    seed.sites[0].lon = 135.768;
    seed.sites[0].lat = 35.01;
    seed.steps[0].camera.center = [135.768, 35.01];
    seed.scenario.default_camera.center = [135.768, 35.01];

    expect(validateSeedData(seed, testRegionRegistry()).ok).toBe(false);

    seed.scenario.region_slug = "kyoto";
    expect(validateSeedData(seed, testRegionRegistry())).toMatchObject({ ok: true, errors: [] });
  });

  it("未登録の region_slug を拒否する", () => {
    const seed = validSeedData();
    seed.scenario.region_slug = "missing-region";
    const messages = validationPaths(seed);
    expect(
      messages.some((message) => message.startsWith("scenario.region_slug") && message.includes("missing-region")),
    ).toBe(true);
  });

  it("scenario.default_camera の中心が地域の max_bounds 外であることを拒否する", () => {
    const seed = validSeedData();
    seed.scenario.default_camera.center = [141, 35.2];
    const messages = validationPaths(seed);
    expect(
      messages.some((message) => message.startsWith("scenario.default_camera.center") && message.includes("地図範囲")),
    ).toBe(true);
  });

  it("経度・緯度は世界座標の基本範囲も検証する", () => {
    const seed = validSeedData();
    seed.scenario.region_slug = "kyoto";
    seed.sites[0].lon = 181;
    seed.sites[0].lat = 35.01;
    const messages = validationPaths(seed);
    expect(messages.some((message) => message.startsWith("sites[0].lon"))).toBe(true);
  });


  it("出来事を持たない章と章の表示設定、章への claim を受理する", () => {
    const seed = validSeedData();
    seed.steps[0] = {
      seq: 1,
      slug: "terrain-question",
      event_slug: null,
      display_year: 1853,
      title: "架空の地形の章",
      question: "なぜ架空の丘が選ばれたのか？",
      narrative: {
        terrain: "架空の丘と海の関係",
        evidence: "架空の史料の記述",
        interpretation: "架空の解釈",
      },
      layer_ids: ["hillshade", "sites"],
      terrain_mode: "3d",
      profile_slugs: ["tokyo-test-profile"],
      camera: { center: [139.7, 35.2], zoom: 11, pitch: 55, bearing: -30 },
    };
    seed.claims.push({
      entity_type: "step",
      entity_slug: "terrain-question",
      claim_type: "geographic_observation",
      source_slug: "test-source",
      locator: "断面 0.0〜1.0km",
      assertion: "架空の丘が海へ迫るという検証用観測",
      certainty: "confirmed",
      aspect: "content",
      profile_slug: "tokyo-test-profile",
    });

    const result = validateSeedData(seed, testRegionRegistry(), {
      terrainProfiles: [{ slug: "tokyo-test-profile", region_slug: "tokyo-bay", generated: true }],
    });
    expect(result).toMatchObject({ ok: true, errors: [] });
  });

  it("章の slug の重複を検出する", () => {
    const seed = validSeedData();
    seed.steps[0].slug = "duplicate-chapter";
    seed.steps.push({ ...seed.steps[0], seq: 2, event_slug: null });
    const messages = validationPaths(seed);
    expect(messages.some((message) => message.startsWith("steps[1].slug") && message.includes("重複"))).toBe(true);
  });

  it("event_slug が null の章でも範囲外の display_year を拒否する", () => {
    const seed = validSeedData();
    seed.steps[0].event_slug = null;
    seed.steps[0].display_year = 1855;
    const messages = validationPaths(seed);
    expect(messages.some((message) => message.startsWith("steps[0].display_year"))).toBe(true);
    expect(messages.some((message) => message.startsWith("steps[0].event_slug"))).toBe(false);
  });

  it("章の layer_ids が地域の layer_ids の外にあることを拒否する", () => {
    const seed = validSeedData();
    seed.steps[0].layer_ids = ["elevation-tint"];
    const registry = testRegionRegistry();
    registry.regions[0].layer_ids = registry.regions[0].layer_ids.filter((layerId) => layerId !== "elevation-tint");
    const result = validateSeedData(seed, registry);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(
        result.errors.some((error) => error.path === "steps[0].layer_ids[0]" && error.message.includes("elevation-tint")),
      ).toBe(true);
    }
  });

  it.each([
    ["missing-profile", "登録されていません"],
    ["kyoto-test-profile", "地域"],
    ["ungenerated-tokyo-profile", "生成済みではありません"],
  ] as const)("章の profile_slugs の不正 %s を拒否する", (profileSlug, expected) => {
    const seed = validSeedData();
    seed.steps[0].profile_slugs = [profileSlug];
    const result = validateSeedData(seed, testRegionRegistry(), {
      terrainProfiles: [
        { slug: "tokyo-test-profile", region_slug: "tokyo-bay", generated: true },
        { slug: "kyoto-test-profile", region_slug: "kyoto", generated: true },
        { slug: "ungenerated-tokyo-profile", region_slug: "tokyo-bay", generated: false },
      ],
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(
        result.errors.some((error) => error.path === "steps[0].profile_slugs[0]" && error.message.includes(expected)),
      ).toBe(true);
    }
  });

  it("entity_type step の claim は章の slug を参照しなければならない", () => {
    const seed = validSeedData();
    seed.steps[0].slug = "existing-chapter";
    seed.claims.push({
      entity_type: "step",
      entity_slug: "missing-chapter",
      claim_type: "interpretation",
      source_slug: "test-source",
      locator: "p. 3",
      assertion: "存在しない章への架空の参照",
      certainty: "disputed",
    });
    const messages = validationPaths(seed);
    expect(messages.some((message) => message.startsWith("claims[2].entity_slug") && message.includes("step"))).toBe(true);
  });

  it("geographic_observation は aspect location 以外では profile_slug または dataset 出典を必要とする", () => {
    const seed = validSeedData();
    seed.claims.push({ ...seed.claims[0], locator: "p. 1 補足", assertion: "架空の位置を裏付ける補足の主張" });
    seed.claims[0].claim_type = "geographic_observation";
    seed.claims[0].aspect = "content";
    const messages = validationPaths(seed);
    expect(messages.some((message) => message.startsWith("claims[0].profile_slug") && message.includes("dataset"))).toBe(true);

    seed.claims[0].profile_slug = "tokyo-test-profile";
    const withProfile = validateSeedData(seed, testRegionRegistry(), {
      terrainProfiles: [{ slug: "tokyo-test-profile", region_slug: "tokyo-bay", generated: true }],
    });
    expect(withProfile).toMatchObject({ ok: true, errors: [] });

    delete (seed.claims[0] as { profile_slug?: string }).profile_slug;
    seed.sources[0].kind = "dataset";
    expect(validateSeedData(seed, testRegionRegistry())).toMatchObject({ ok: true, errors: [] });

    seed.sources[0].kind = "primary";
    seed.claims[0].aspect = "location";
    expect(validateSeedData(seed, testRegionRegistry())).toMatchObject({ ok: true, errors: [] });
  });

  it("claim の profile_slug は登録済みで同じ地域の断面だけを許可する", () => {
    const seed = validSeedData();
    seed.claims[0].claim_type = "geographic_observation";
    seed.claims[0].profile_slug = "kyoto-test-profile";
    const result = validateSeedData(seed, testRegionRegistry(), {
      terrainProfiles: [{ slug: "kyoto-test-profile", region_slug: "kyoto", generated: true }],
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((error) => error.path === "claims[0].profile_slug" && error.message.includes("地域"))).toBe(true);
    }
  });

  it("claim_type が無い claim を拒否する", () => {
    const seed = validSeedData();
    delete (seed.claims[0] as { claim_type?: string }).claim_type;
    const messages = validationPaths(seed);
    expect(messages.some((message) => message.startsWith("claims[0].claim_type"))).toBe(true);
  });

  it("scenario.publish_status は省略時 published として扱い、draft では steps が draft の出来事を参照できる", () => {
    const seed = validSeedData();
    seed.scenario.publish_status = "draft";
    seed.events[0].publish_status = "draft";
    seed.sites[0].publish_status = "draft";

    expect(validateSeedData(seed, testRegionRegistry())).toMatchObject({ ok: true, errors: [] });
  });

  it("published の scenario では steps が draft の出来事を参照できない", () => {
    const seed = validSeedData();
    seed.scenario.publish_status = "published";
    seed.events[0].publish_status = "draft";
    const messages = validationPaths(seed);
    expect(messages.some((message) => message.startsWith("steps[0].event_slug") && message.includes("published"))).toBe(true);
  });

  it("scenario.publish_status の不正な値を拒否する", () => {
    const seed = validSeedData();
    (seed.scenario as { publish_status?: string }).publish_status = "private";
    const messages = validationPaths(seed);
    expect(messages.some((message) => message.startsWith("scenario.publish_status"))).toBe(true);
  });

  it("実データ data/seed/s06.json を実データの地域レジストリで受理する", async () => {
    const { readFileSync } = await import("node:fs");
    const path = await import("node:path");
    const { validateRegionRegistry } = await import("../../history/regions");
    const regionsInput: unknown = JSON.parse(
      readFileSync(path.resolve(__dirname, "../../../data/regions.json"), "utf8"),
    );
    const regions = validateRegionRegistry(regionsInput);
    if (!regions.ok) throw new Error(`regions fixture must be valid: ${JSON.stringify(regions.errors)}`);
    const seedInput: unknown = JSON.parse(readFileSync(path.resolve(__dirname, "../../../data/seed/s06.json"), "utf8"));
    expect(validateSeedData(seedInput, regions.data)).toMatchObject({ ok: true, errors: [] });
  });

});
