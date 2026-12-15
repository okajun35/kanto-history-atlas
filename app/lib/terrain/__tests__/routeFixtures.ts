import type { RouteSegmentCatalogEntry } from "../routeSegments";

export function routeCatalogEntry(overrides: Partial<RouteSegmentCatalogEntry> = {}): RouteSegmentCatalogEntry {
  return {
    scenario_slug: "test-scenario",
    scenario_region_slug: "hakone",
    scenario_publish_status: "published",
    road_slug: "test-road",
    road_name: "テスト用の街道",
    road_type: "medieval_road",
    period_label: "検証用の時代",
    road_publish_status: "published",
    segment_id: "main-segment",
    segment_certainty: "confirmed",
    origin: { kind: "points_connected", note: "実在の経路を表さない検証用の点列" },
    coordinates: [
      [139.1, 35.2],
      [139.12, 35.2],
      [139.12, 35.22],
    ],
    ...overrides,
  };
}

export function routeProfileInput(overrides: Record<string, unknown> = {}) {
  return {
    slug: "test-route-profile",
    region_slug: "hakone",
    mode: "route",
    road_slug: "test-road",
    scenario_slug: "test-scenario",
    segment_id: "main-segment",
    reverse: false,
    endpoints: {
      start: { ja: "検証用の始点", en: "Test start" },
      end: { ja: "検証用の終点", en: "Test end" },
    },
    name: { ja: "テスト用の街道断面", en: "Test route profile" },
    description: { ja: "実在の街道を表さない検証用の断面です。", en: "A test route profile that does not represent a real road." },
    keywords: ["テスト街道"],
    dataset_id: "gsi-dem10b",
    sampling_interval_m: 20,
    ...overrides,
  };
}

