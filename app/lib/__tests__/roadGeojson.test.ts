import { describe, expect, it } from "vitest";

import { buildRoadsFeatureCollection, roadsForDisplay } from "../roadGeojson";
import type { RoadSeed, StepSeed } from "../seed/schema";

function road(slug: string, publishStatus: "draft" | "published" = "published"): RoadSeed {
  return {
    slug,
    name: `${slug} の表示名`,
    road_type: "edo_highway",
    period_label: "江戸時代",
    valid_from_year: 1601,
    valid_to_year: 1868,
    description: "架空の検証用データ",
    publish_status: publishStatus,
    segments: [
      {
        id: "confirmed-part",
        certainty: "confirmed",
        coordinates: [
          [139.0, 35.2],
          [139.01, 35.21],
        ],
        origin: { kind: "points_connected", note: "架空の確認区間" },
      },
      {
        id: "estimated-part",
        certainty: "estimated",
        coordinates: [
          [139.03, 35.23],
          [139.04, 35.24],
        ],
        origin: { kind: "points_connected", note: "架空の推定区間" },
      },
    ],
  };
}

describe("buildRoadsFeatureCollection", () => {
  it("区間ごとに 1 本の LineString を作り、確実性・種別・道の情報を入れる", () => {
    const collection = buildRoadsFeatureCollection([road("test-road")]);
    expect(collection.features).toHaveLength(2);
    expect(collection.features[0].geometry.type).toBe("LineString");
    expect(collection.features[0].geometry.coordinates).toEqual([
      [139.0, 35.2],
      [139.01, 35.21],
    ]);
    expect(collection.features[0].properties).toEqual({
      road_slug: "test-road",
      road_name: "test-road の表示名",
      road_type: "edo_highway",
      segment_id: "confirmed-part",
      certainty: "confirmed",
    });
    expect(collection.features[1].properties?.certainty).toBe("estimated");
  });
});

describe("roadsForDisplay", () => {
  const published = road("published-road");
  const draft = road("draft-road", "draft");
  const stepWithoutRoads: StepSeed = {
    seq: 1,
    event_slug: null,
    display_year: 1601,
    camera: { center: [139, 35.2], zoom: 10 },
  };

  it("章の指定がなければ published の道だけを返す", () => {
    expect(roadsForDisplay([published, draft], stepWithoutRoads).map((item) => item.slug)).toEqual(["published-road"]);
    expect(roadsForDisplay([published, draft], null).map((item) => item.slug)).toEqual(["published-road"]);
  });

  it("章の road_slugs があればその道だけを指定順で返し、draft の確認対象も含める", () => {
    const step: StepSeed = {
      ...stepWithoutRoads,
      road_slugs: ["draft-road", "published-road"],
    };
    expect(roadsForDisplay([published, draft], step).map((item) => item.slug)).toEqual(["draft-road", "published-road"]);
  });

  it("章の road_slugs が空配列なら道を表示しない", () => {
    const step: StepSeed = { ...stepWithoutRoads, road_slugs: [] };
    expect(roadsForDisplay([published, draft], step)).toEqual([]);
  });
});
