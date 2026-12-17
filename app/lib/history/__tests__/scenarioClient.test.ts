import { afterEach, describe, expect, it, vi } from "vitest";

import regionsJson from "../../../data/regions.json";
import { validateRegionRegistry } from "../regions";
import type { PublicRegistry } from "../publicRegistry";
import { fetchScenarioData, terrainProfileReferencesForScenarioValidation } from "../scenarioClient";
import type { SeedData } from "../../seed/schema";

const regionValidation = validateRegionRegistry(regionsJson);
if (!regionValidation.ok) throw new Error("regions.json must be valid for scenario client tests");
const validRegions = regionValidation.data.regions;

function registryWithProfile(): PublicRegistry {
  return {
    regions: validRegions,
    scenarios: [],
    terrain_profiles: [
      {
        slug: "tokyo-test-profile",
        region_slug: "tokyo-bay",
        mode: "cross_section",
        name: { ja: "検証用断面", en: "Test profile" },
      },
    ],
    radial_sections: [],
  };
}

function chapterScenario(): SeedData {
  return {
    scenario: {
      slug: "chapter-client-test",
      region_slug: "tokyo-bay",
      title: "章検証用シナリオ",
      summary: "実在の史実を表さない fixture",
      start_year: 1853,
      end_year: 1854,
      default_camera: { center: [139.7, 35.3], zoom: 9 },
    },
    sources: [
      {
        slug: "test-dataset",
        title: "検証用データセット",
        publisher: "検証用",
        url: "https://example.com/dataset",
        published: "2026",
        accessed_at: "2026-12-10",
        license: "検証用",
        kind: "dataset",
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
        description: "説明",
        publish_status: "published",
      },
    ],
    events: [
      {
        slug: "test-event",
        title: "検証用出来事",
        start_date: "1853",
        end_date: null,
        date_precision: "year",
        japanese_date: null,
        site_slug: "test-site",
        parent_event_slug: null,
        summary: "説明",
        publish_status: "published",
      },
    ],
    steps: [
      {
        seq: 1,
        slug: "terrain-chapter",
        event_slug: null,
        display_year: 1853,
        title: "検証用の章",
        profile_slugs: ["tokyo-test-profile"],
        camera: { center: [139.7, 35.25], zoom: 10 },
      },
      { seq: 2, event_slug: "test-event", display_year: 1853, camera: { center: [139.7, 35.2], zoom: 11 } },
    ],
    claims: [
      {
        entity_type: "site",
        entity_slug: "test-site",
        claim_type: "historical_fact",
        source_slug: "test-dataset",
        locator: "location",
        assertion: "検証用位置",
        certainty: "estimated",
        aspect: "location",
      },
      {
        entity_type: "event",
        entity_slug: "test-event",
        claim_type: "historical_fact",
        source_slug: "test-dataset",
        locator: "date",
        assertion: "検証用日付",
        certainty: "estimated",
        aspect: "date",
      },
      {
        entity_type: "step",
        entity_slug: "terrain-chapter",
        claim_type: "geographic_observation",
        source_slug: "test-dataset",
        locator: "profile",
        assertion: "検証用観測",
        certainty: "confirmed",
        aspect: "content",
        profile_slug: "tokyo-test-profile",
      },
    ],
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchScenarioData", () => {

  it("公開レジストリに無い登録済み断面は未生成として区別する", () => {
    const references = terrainProfileReferencesForScenarioValidation(registryWithProfile(), [
      { slug: "tokyo-test-profile", region_slug: "tokyo-bay" },
      { slug: "tokyo-ungenerated-profile", region_slug: "tokyo-bay" },
    ]);
    expect(references.find((profile) => profile.slug === "tokyo-test-profile")).toMatchObject({ generated: true, mode: "cross_section" });
    expect(references.find((profile) => profile.slug === "tokyo-ungenerated-profile")).toMatchObject({ generated: false });
  });

  it("公開レジストリの生成済み断面を使って章付きシナリオを検証する", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify(chapterScenario()), { status: 200 })),
    );
    const data = await fetchScenarioData("chapter-client-test", registryWithProfile());
    expect(data.steps[0].profile_slugs).toEqual(["tokyo-test-profile"]);
    expect(data.claims.some((claim) => claim.entity_type === "step" && claim.profile_slug === "tokyo-test-profile")).toBe(true);
  });
});
