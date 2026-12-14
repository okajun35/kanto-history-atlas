import { describe, expect, it } from "vitest";

import { buildPublicScenario } from "../publicScenario";
import { validateSeedData, type SeedData } from "../validate";
import { testRegionRegistry } from "./regionFixtures";

function mixedSeedData(): SeedData {
  const input = {
    scenario: {
      slug: "test-scenario",
      region_slug: "tokyo-bay",
      title: "生成用シナリオ",
      summary: "実在の史実を表さない生成テスト",
      start_year: 1853,
      end_year: 1854,
      default_camera: { center: [139.75, 35.4], zoom: 9 },
    },
    sources: [
      {
        slug: "source-location",
        title: "架空の位置資料",
        publisher: "検証用出版者",
        url: "https://example.com/location",
        published: "1900",
        accessed_at: "2026-12-10",
        license: "Public domain",
        kind: "primary",
        citation: "位置資料の引用",
      },
      {
        slug: "source-date",
        title: "架空の日付資料",
        publisher: "検証用出版者",
        url: "https://example.com/date",
        published: "1901",
        accessed_at: "2026-12-10",
        license: "Public domain",
        kind: "secondary",
        citation: "日付資料の引用",
      },
      {
        slug: "source-draft-only",
        title: "下書きだけが参照する架空資料",
        publisher: "検証用出版者",
        url: "https://example.com/draft",
        published: "1902",
        accessed_at: "2026-12-10",
        license: "Public domain",
        kind: "dataset",
        citation: "下書き資料の引用",
      },
      {
        slug: "source-unused",
        title: "参照されない架空資料",
        publisher: "検証用出版者",
        url: "https://example.com/unused",
        published: "1903",
        accessed_at: "2026-12-10",
        license: "Public domain",
        kind: "secondary",
        citation: "未使用資料の引用",
      },
    ],
    sites: [
      {
        slug: "published-site",
        name: "公開用の架空史跡",
        site_type: "test-type",
        lon: 139.7,
        lat: 35.2,
        location_basis: "estimated",
        description: "公開される架空の説明",
        publish_status: "published",
      },
      {
        slug: "draft-site",
        name: "下書きの架空史跡",
        site_type: "test-type",
        lon: 139.8,
        lat: 35.3,
        location_basis: "monument",
        description: "公開されない架空の説明",
        publish_status: "draft",
      },
    ],
    events: [
      {
        slug: "published-event",
        title: "公開用の架空出来事",
        start_date: "1853-07",
        end_date: null,
        date_precision: "month",
        japanese_date: "検証用和暦",
        site_slug: "published-site",
        summary: "公開される架空の出来事",
        publish_status: "published",
      },
      {
        slug: "draft-event",
        title: "下書きの架空出来事",
        start_date: "1854-01",
        end_date: null,
        date_precision: "month",
        japanese_date: null,
        site_slug: null,
        summary: "公開されない架空の出来事",
        publish_status: "draft",
      },
    ],
    steps: [
      {
        seq: 1,
        event_slug: "published-event",
        display_year: 1853,
        camera: { center: [139.7, 35.2], zoom: 11 },
      },
    ],
    claims: [
      {
        entity_type: "site",
        entity_slug: "published-site",
        source_slug: "source-location",
        aspect: "location",
        locator: "p. 1",
        assertion: "公開史跡の位置",
        certainty: "estimated",
      },
      {
        entity_type: "event",
        entity_slug: "published-event",
        source_slug: "source-date",
        aspect: "date",
        locator: "p. 2",
        assertion: "公開出来事の日付",
        certainty: "confirmed",
      },
      {
        entity_type: "event",
        entity_slug: "published-event",
        source_slug: "source-location",
        aspect: "content",
        locator: "p. 3",
        assertion: "公開出来事の内容",
        certainty: "disputed",
      },
      {
        entity_type: "site",
        entity_slug: "draft-site",
        source_slug: "source-draft-only",
        aspect: "location",
        locator: "p. 4",
        assertion: "下書き史跡の位置",
        certainty: "estimated",
      },
      {
        entity_type: "event",
        entity_slug: "draft-event",
        source_slug: "source-draft-only",
        aspect: "date",
        locator: "p. 5",
        assertion: "下書き出来事の日付",
        certainty: "estimated",
      },
    ],
  };
  const result = validateSeedData(input, testRegionRegistry());
  if (!result.ok) throw new Error(`fixture must be valid: ${JSON.stringify(result.errors)}`);
  return result.data;
}

describe("buildPublicScenario", () => {
  it("published の史跡・出来事・step とその claim、必要な出典だけを残す", () => {
    const publicScenario = buildPublicScenario(mixedSeedData());

    expect(publicScenario.scenario.slug).toBe("test-scenario");
    expect(publicScenario.sites.map((site) => site.slug)).toEqual(["published-site"]);
    expect(publicScenario.events.map((event) => event.slug)).toEqual(["published-event"]);
    expect(publicScenario.steps).toHaveLength(1);
    expect(publicScenario.claims.map((claim) => claim.entity_slug)).toEqual([
      "published-event",
      "published-event",
      "published-site",
    ]);
    expect(publicScenario.sources.map((source) => source.slug).sort()).toEqual([
      "source-date",
      "source-location",
    ]);
    expect(JSON.stringify(publicScenario)).not.toContain("draft-site");
    expect(JSON.stringify(publicScenario)).not.toContain("draft-event");
    expect(JSON.stringify(publicScenario)).not.toContain("source-unused");
    expect(validateSeedData(publicScenario, testRegionRegistry()).ok).toBe(true);
  });

  it("空のシナリオから空の配列を生成する", () => {
    const empty = {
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
    };
    const result = validateSeedData(empty, testRegionRegistry());
    if (!result.ok) throw new Error("empty fixture must be valid");
    expect(buildPublicScenario(result.data)).toEqual({
      ...empty,
      claims: [],
    });
  });
});
