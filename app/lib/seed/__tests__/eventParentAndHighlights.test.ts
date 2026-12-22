import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { buildPublicScenario } from "../publicScenario";
import { seedDataSchema, type SeedDataInput } from "../schema";
import { buildSeedSql } from "../sql";
import { validateSeedData, type SeedData } from "../validate";
import { testRegionRegistry } from "./regionFixtures";

function inputWithEvents(events: SeedDataInput["events"], steps: SeedDataInput["steps"] = []): SeedDataInput {
  return {
    scenario: {
      slug: "parent-test",
      region_slug: "tokyo-bay",
      title: "親子テスト",
      summary: "",
      start_year: 1333,
      end_year: 1333,
      default_camera: { center: [139.75, 35.4], zoom: 9 },
    },
    sources: [
      {
        slug: "test-source",
        title: "検証用出典",
        publisher: "検証用出版者",
        url: "https://example.com/source",
        published: "1900",
        accessed_at: "2026-12-10",
        license: "Public domain",
        kind: "primary",
        citation: "検証用引用",
      },
    ],
    sites: [
      {
        slug: "test-site",
        name: "検証用史跡",
        site_type: "test",
        lon: 139.7,
        lat: 35.2,
        location_basis: "estimated",
        description: "",
        publish_status: "published",
      },
    ],
    events,
    steps,
    claims: [
      {
        entity_type: "site" as const,
        entity_slug: "test-site",
        claim_type: "historical_fact" as const,
        source_slug: "test-source",
        locator: "p. 1",
        assertion: "検証用の位置",
        certainty: "confirmed" as const,
        aspect: "location" as const,
      },
      ...events.map((item) => ({
        entity_type: "event" as const,
        entity_slug: item.slug,
        claim_type: "historical_fact" as const,
        source_slug: "test-source",
        locator: "p. 2",
        assertion: `${item.slug} の検証用の日付`,
        certainty: "confirmed" as const,
        aspect: "date" as const,
      })),
    ],
  };
}

function event(slug: string, parent_event_slug: string | null = null, publish_status: "draft" | "published" = "published") {
  return {
    slug,
    title: slug,
    start_date: "1333",
    end_date: null,
    date_precision: "year" as const,
    japanese_date: null,
    site_slug: null,
    summary: "",
    publish_status,
    parent_event_slug,
  };
}

function validated(input: SeedDataInput): SeedData {
  const result = validateSeedData(input, testRegionRegistry());
  if (!result.ok) throw new Error(`fixture must validate: ${JSON.stringify(result.errors)}`);
  return result.data;
}

describe("event parent_event_slug", () => {
  it("nullable の parent_event_slug を受け付け、省略時は null にする", () => {
    const input = inputWithEvents([event("parent"), { ...event("child"), parent_event_slug: "parent" }]);
    const parsed = seedDataSchema.safeParse(input);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.events[0].parent_event_slug).toBeNull();
      expect(parsed.data.events[1].parent_event_slug).toBe("parent");
    }
  });

  it("存在しない親・自分自身・循環する親参照を拒否する", () => {
    for (const events of [
      [event("child", "missing")],
      [event("child", "child")],
      [event("first", "second"), event("second", "first")],
    ]) {
      const result = validateSeedData(inputWithEvents(events), testRegionRegistry());
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.errors.some((error) => error.path.includes("parent_event_slug"))).toBe(true);
    }
  });

  it("published の出来事は published の親だけを参照できる", () => {
    const result = validateSeedData(
      inputWithEvents([event("parent", null, "draft"), event("child", "parent", "published")]),
      testRegionRegistry(),
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.some((error) => error.path === "events[1].parent_event_slug")).toBe(true);
  });

  it("公開 JSON と SQL に親子関係を保持する", () => {
    const seed = validated(inputWithEvents([event("parent"), event("child", "parent")]));
    const publicScenario = buildPublicScenario(seed);
    expect(publicScenario.events.find((item) => item.slug === "child")?.parent_event_slug).toBe("parent");

    const sql = buildSeedSql(seed);
    expect(sql).toContain("parent_event_id");
    expect(sql).toContain("parent_event_slug");
    expect(sql).toContain("update public.historical_events as child");
  });

  it("親子関係のない seed では parent_event_id の列・更新 SQL を出さず既存の SQL 形を保つ", () => {
    const seed = validated(inputWithEvents([event("parent"), event("child")]));
    const sql = buildSeedSql(seed);
    expect(sql).toContain("insert into public.historical_events");
    expect(sql).not.toContain("parent_event_id");
    expect(sql).not.toContain("parent_event_slug");
    expect(sql).not.toContain("update public.historical_events as child");
  });
});

describe("step highlighted_sites", () => {
  function inputWithHighlight(highlightedSites: unknown): SeedDataInput {
    return inputWithEvents(
      [event("parent")],
      [
        {
          seq: 1,
          slug: "highlight-chapter",
          event_slug: "parent",
          display_year: 1333,
          highlighted_sites: highlightedSites as SeedDataInput["steps"][number]["highlighted_sites"],
          camera: { center: [139.7, 35.2], zoom: 11 },
        },
      ],
    );
  }

  it("地点 slug と短いラベルの一覧を受け付け、公開 JSON と章 JSON に保持する", () => {
    const seed = validated(inputWithHighlight([{ site_slug: "test-site", label: "5月18日 検証用の軍" }]));
    expect(seed.steps[0].highlighted_sites).toEqual([{ site_slug: "test-site", label: "5月18日 検証用の軍" }]);
    expect(buildPublicScenario(seed).steps[0].highlighted_sites).toEqual([{ site_slug: "test-site", label: "5月18日 検証用の軍" }]);
    const sql = buildSeedSql(seed);
    expect(sql).toContain('\"highlighted_sites\"');
    expect(sql).toContain("5月18日 検証用の軍");
  });

  it("存在しない地点と重複する地点を拒否する", () => {
    for (const highlights of [
      [{ site_slug: "missing-site", label: "missing" }],
      [
        { site_slug: "test-site", label: "one" },
        { site_slug: "test-site", label: "two" },
      ],
    ]) {
      const result = validateSeedData(inputWithHighlight(highlights), testRegionRegistry());
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.errors.some((error) => error.path.includes("highlighted_sites"))).toBe(true);
    }
  });

  it("published のシナリオでは draft の地点を強調できない", () => {
    const input = inputWithHighlight([{ site_slug: "test-site", label: "draft" }]);
    if (input.sites[0]) input.sites[0].publish_status = "draft";
    input.scenario.publish_status = "published";
    const result = validateSeedData(input, testRegionRegistry());
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.some((error) => error.path.includes("highlighted_sites"))).toBe(true);
  });
});

describe("20261217120000_add_event_parent_slug.sql", () => {
  const migration = readFileSync(new URL("../../../migrations/20261217120000_add_event_parent_slug.sql", import.meta.url), "utf8");

  it("historical_events.parent_event_id を追加し、get_scenario が parent_event_slug を返す", () => {
    expect(migration).toContain("alter table public.historical_events");
    expect(migration).toContain("add column parent_event_id bigint null references public.historical_events (id) on delete set null");
    expect(migration).toContain("create or replace function public.get_scenario");
    expect(migration).toContain("parent_event_slug");
    expect(migration).toContain("set search_path = ''");
    expect(migration).toContain("security definer");
  });
});
