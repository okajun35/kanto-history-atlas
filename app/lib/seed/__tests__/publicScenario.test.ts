import { describe, expect, it } from "vitest";

import { buildDraftScenario, buildPublicScenario, isScenarioPublished, selectPublishedScenarios } from "../publicScenario";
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
        claim_type: "historical_fact",
        entity_slug: "published-site",
        source_slug: "source-location",
        aspect: "location",
        locator: "p. 1",
        assertion: "公開史跡の位置",
        certainty: "estimated",
      },
      {
        entity_type: "event",
        claim_type: "historical_fact",
        entity_slug: "published-event",
        source_slug: "source-date",
        aspect: "date",
        locator: "p. 2",
        assertion: "公開出来事の日付",
        certainty: "confirmed",
      },
      {
        entity_type: "event",
        claim_type: "historical_fact",
        entity_slug: "published-event",
        source_slug: "source-location",
        aspect: "content",
        locator: "p. 3",
        assertion: "公開出来事の内容",
        certainty: "disputed",
      },
      {
        entity_type: "site",
        claim_type: "historical_fact",
        entity_slug: "draft-site",
        source_slug: "source-draft-only",
        aspect: "location",
        locator: "p. 4",
        assertion: "下書き史跡の位置",
        certainty: "estimated",
      },
      {
        entity_type: "event",
        claim_type: "historical_fact",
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


  it("出来事を持たない章と章の claim、その出典を公開 JSON に含める", () => {
    const seed = mixedSeedData();
    seed.sources.push({
      slug: "source-step-only",
      title: "章だけが参照する架空資料",
      publisher: "検証用出版者",
      url: "https://example.com/step",
      published: "1904",
      accessed_at: "2026-12-10",
      license: "Public domain",
      kind: "dataset",
      citation: "章資料の引用",
    });
    seed.steps.push({
      seq: 2,
      slug: "terrain-only-chapter",
      event_slug: null,
      display_year: 1854,
      title: "地形だけの架空の章",
      question: "なぜ架空の地形が重要なのか？",
      narrative: { terrain: "架空の地形説明" },
      layer_ids: ["hillshade", "sites"],
      terrain_mode: "3d",
      profile_slugs: ["tokyo-test-profile"],
      camera: { center: [139.75, 35.25], zoom: 10, pitch: 45, bearing: 20 },
    });
    seed.claims.push({
      entity_type: "step",
      entity_slug: "terrain-only-chapter",
      claim_type: "geographic_observation",
      source_slug: "source-step-only",
      locator: "断面統計",
      assertion: "架空の地形観測",
      certainty: "confirmed",
      aspect: "content",
      profile_slug: "tokyo-test-profile",
    });

    const publicScenario = buildPublicScenario(seed);
    expect(publicScenario.steps).toHaveLength(2);
    expect(publicScenario.steps[1]).toMatchObject({
      slug: "terrain-only-chapter",
      event_slug: null,
      title: "地形だけの架空の章",
      terrain_mode: "3d",
      profile_slugs: ["tokyo-test-profile"],
    });
    expect(
      publicScenario.claims.some(
        (claim) => claim.entity_type === "step" && claim.entity_slug === "terrain-only-chapter" && claim.claim_type === "geographic_observation",
      ),
    ).toBe(true);
    expect(publicScenario.sources.some((source) => source.slug === "source-step-only")).toBe(true);

    expect(
      validateSeedData(publicScenario, testRegionRegistry(), {
        terrainProfiles: [{ slug: "tokyo-test-profile", region_slug: "tokyo-bay", generated: true }],
      }).ok,
    ).toBe(true);
  });

  it("配列の入力順が変わっても同じ公開 JSON を生成する", () => {
    const seed = mixedSeedData();
    const publishedSiteClaim = seed.claims.find((claim) => claim.entity_type === "site" && claim.entity_slug === "published-site");
    if (!publishedSiteClaim) throw new Error("fixture must include a published site claim");
    seed.claims.push({ ...publishedSiteClaim, claim_type: "interpretation" });
    const reordered = {
      ...seed,
      sources: [...seed.sources].reverse(),
      sites: [...seed.sites].reverse(),
      events: [...seed.events].reverse(),
      steps: [...seed.steps].reverse(),
      claims: [...seed.claims].reverse(),
    };

    expect(buildPublicScenario(reordered)).toEqual(buildPublicScenario(seed));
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

describe("scenario publish status", () => {
  it("scenario.publish_status の省略時は published、明示値を優先する", () => {
    expect(isScenarioPublished(mixedSeedData())).toBe(true);

    const published = mixedSeedData();
    published.scenario.publish_status = "published";
    expect(isScenarioPublished(published)).toBe(true);

    const draft = mixedSeedData();
    draft.scenario.publish_status = "draft";
    expect(isScenarioPublished(draft)).toBe(false);
  });


  it("公開データ生成の対象から draft のシナリオを外す", () => {
    const published = mixedSeedData();
    const draft = mixedSeedData();
    draft.scenario = { ...draft.scenario, slug: "draft-scenario", publish_status: "draft" };

    expect(selectPublishedScenarios([published, draft]).map((seed) => seed.scenario.slug)).toEqual(["test-scenario"]);
  });
});

describe("buildDraftScenario", () => {
  it("draft の確認用 JSON には draft の史跡・出来事・claim と参照先の出典を残す", () => {
    const seed = mixedSeedData();
    seed.scenario.publish_status = "draft";
    seed.steps.push({
      seq: 2,
      slug: "draft-chapter",
      event_slug: "draft-event",
      display_year: 1854,
      camera: { center: [139.8, 35.3], zoom: 11 },
    });
    const validated = validateSeedData(seed, testRegionRegistry());
    if (!validated.ok) throw new Error(`draft fixture must be valid: ${JSON.stringify(validated.errors)}`);

    const draftScenario = buildDraftScenario(validated.data);
    expect(draftScenario.sites.map((site) => site.slug)).toEqual(["draft-site", "published-site"]);
    expect(draftScenario.events.map((event) => event.slug)).toEqual(["published-event", "draft-event"]);
    expect(draftScenario.steps).toHaveLength(2);
    expect(draftScenario.claims.some((claim) => claim.entity_slug === "draft-site")).toBe(true);
    expect(draftScenario.claims.some((claim) => claim.entity_slug === "draft-event")).toBe(true);
    expect(draftScenario.sources.some((source) => source.slug === "source-draft-only")).toBe(true);
    expect(validateSeedData(draftScenario, testRegionRegistry()).ok).toBe(true);
  });
});
