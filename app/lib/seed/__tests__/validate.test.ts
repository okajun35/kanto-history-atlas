import { describe, expect, it } from "vitest";

import type { SeedDataInput } from "../schema";
import { validateSeedData } from "../validate";

function validSeedData(): SeedDataInput {
  return {
    scenario: {
      slug: "test-scenario",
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
        entity_slug: "test-site",
        source_slug: "test-source",
        aspect: "location",
        locator: "p. 1",
        assertion: "架空の位置を裏付ける検証用主張",
        certainty: "estimated",
      },
      {
        entity_type: "event",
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
  const result = validateSeedData(input);
  expect(result.ok).toBe(false);
  return result.errors.map((error) => `${error.path}: ${error.message}`);
}

describe("validateSeedData", () => {
  it("規則を満たす架空データを受理する", () => {
    const result = validateSeedData(validSeedData());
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
    expect(messages.some((message) => message.startsWith("steps[0].camera.center[0]"))).toBe(true);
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
    expect(validateSeedData(seed).ok).toBe(true);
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
    const result = validateSeedData(seed);
    expect(result.ok).toBe(false);
    expect(result.errors.length).toBeGreaterThanOrEqual(2);
  });
});
