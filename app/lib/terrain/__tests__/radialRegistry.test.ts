import { describe, expect, it } from "vitest";

import type { RadialSectionDefinition } from "../radialDefinitions";
import type { RadialMarkerScenarioReference } from "../radialMarkers";
import { radialSectionIsPubliclyVisible, selectRadialSectionSummaries } from "../radialRegistry";

function definition(slug: string, markerScenarioSlug?: string): RadialSectionDefinition {
  return {
    slug,
    region_slug: "kamakura",
    name: { ja: slug, en: slug },
    description: { ja: "説明", en: "description" },
    center: [139.555, 35.324],
    center_label: { ja: "中心", en: "center" },
    azimuth_step_deg: 15,
    radius_m: 3000,
    dataset_id: "gsi-dem10b",
    sampling_interval_m: 20,
    ...(markerScenarioSlug ? { marker_scenario_slug: markerScenarioSlug } : {}),
  };
}

const markerScenarios: RadialMarkerScenarioReference[] = [
  {
    scenario_slug: "kamakura-natural-fortress",
    region_slug: "kamakura",
    publish_status: "draft",
    sites: [],
  },
  {
    scenario_slug: "published-scenario",
    region_slug: "kamakura",
    publish_status: "published",
    sites: [],
  },
];

describe("radial registry visibility", () => {
  it("marker に使うシナリオが draft なら公開せず、published なら公開する", () => {
    expect(radialSectionIsPubliclyVisible(definition("draft-radial", "kamakura-natural-fortress"), markerScenarios)).toBe(false);
    expect(radialSectionIsPubliclyVisible(definition("public-radial", "published-scenario"), markerScenarios)).toBe(true);
    expect(radialSectionIsPubliclyVisible(definition("plain-radial"), markerScenarios)).toBe(true);
  });

  it("生成済みのものだけを slug・region_slug・name の概要として registry に出す", () => {
    const definitions = [definition("draft-radial", "kamakura-natural-fortress"), definition("plain-radial")];
    const generated = new Set(["draft-radial", "plain-radial"]);
    expect(selectRadialSectionSummaries(definitions, generated, markerScenarios, { includeDraftDependencies: false })).toEqual([
      { slug: "plain-radial", region_slug: "kamakura", name: { ja: "plain-radial", en: "plain-radial" } },
    ]);
    expect(selectRadialSectionSummaries(definitions, generated, markerScenarios, { includeDraftDependencies: true })).toEqual([
      { slug: "draft-radial", region_slug: "kamakura", name: { ja: "draft-radial", en: "draft-radial" } },
      { slug: "plain-radial", region_slug: "kamakura", name: { ja: "plain-radial", en: "plain-radial" } },
    ]);
    expect(
      selectRadialSectionSummaries(definitions, new Set(["plain-radial"]), markerScenarios, { includeDraftDependencies: true }).map(
        (summary) => summary.slug,
      ),
    ).toEqual(["plain-radial"]);
  });
});
