import { describe, expect, it } from "vitest";

import {
  buildMovementArrowFeatureCollection,
  buildMovementLabelFeatureCollection,
  buildMovementLineFeatureCollection,
  buildSceneMapItemsA11yText,
  formatUnitBadgeText,
  movementEndBearing,
  trimLineCoordinates,
  unitBadgeParts,
} from "../sceneMapItems";
import type { SceneBeatMapItems, SceneMapMovement, SceneMapUnit } from "../seed/schema";

const eastMovement: SceneMapMovement = {
  side: "attacker",
  label: "東へ",
  coordinates: [
    [139.5, 35.3],
    [139.51, 35.3],
  ],
};

const northMovement: SceneMapMovement = {
  side: "defender",
  label: "北へ",
  coordinates: [
    [139.5, 35.3],
    [139.5, 35.31],
  ],
};

describe("sceneMapItems", () => {
  it("進路を side と表示名つきの LineString GeoJSON に変換する", () => {
    const collection = buildMovementLineFeatureCollection([eastMovement, northMovement], 1);

    expect(collection.features).toHaveLength(2);
    expect(collection.features[0]).toMatchObject({
      geometry: { type: "LineString", coordinates: eastMovement.coordinates },
      properties: { side: "attacker", label: "東へ", display_label: "攻め手 東へ" },
    });
    expect(collection.features[1].properties).toMatchObject({ side: "defender", display_label: "守り手 北へ" });
  });

  it("終点の矢じりの向きを東向きと北向きで求める", () => {
    expect(movementEndBearing(eastMovement.coordinates)).toBeCloseTo(90, 5);
    expect(movementEndBearing(northMovement.coordinates)).toBeCloseTo(0, 5);

    const eastArrow = buildMovementArrowFeatureCollection([eastMovement], 1).features[0].geometry.coordinates[0];
    const eastTip = eastMovement.coordinates[1];
    expect(eastArrow[0]).toEqual(eastTip);
    expect(eastArrow.slice(1, 3).every((point) => point[0] < eastTip[0])).toBe(true);

    const northArrow = buildMovementArrowFeatureCollection([northMovement], 1).features[0].geometry.coordinates[0];
    const northTip = northMovement.coordinates[1];
    expect(northArrow[0]).toEqual(northTip);
    expect(northArrow.slice(1, 3).every((point) => point[1] < northTip[1])).toBe(true);
  });

  it("進み具合 0・0.5・1 で線を切り出す", () => {
    const coordinates = eastMovement.coordinates;

    expect(trimLineCoordinates(coordinates, 0)).toEqual([coordinates[0]]);
    expect(trimLineCoordinates(coordinates, 0.5)).toEqual([coordinates[0], [139.505, 35.3]]);
    expect(trimLineCoordinates(coordinates, 1)).toEqual(coordinates);

    expect(buildMovementLineFeatureCollection([eastMovement], 0).features).toEqual([]);
    expect(buildMovementLineFeatureCollection([eastMovement], 0.5).features[0].geometry.coordinates).toEqual([
      coordinates[0],
      [139.505, 35.3],
    ]);
  });

  it("進路ラベルを線のそばに置くための Point GeoJSON を作る", () => {
    const collection = buildMovementLabelFeatureCollection([eastMovement], 1);

    expect(collection.features).toHaveLength(1);
    expect(collection.features[0].geometry.type).toBe("Point");
    expect(collection.features[0].properties).toMatchObject({ side: "attacker", display_label: "攻め手 東へ" });
  });

  it("部隊の札の文言に side・state の表示名と記号を付ける", () => {
    const unit: SceneMapUnit = {
      side: "attacker",
      name: "新田義貞",
      strength: "6万余騎",
      state: "fighting",
      coordinates: [139.54, 35.3075],
    };

    expect(unitBadgeParts(unit)).toEqual({
      sideLabel: "攻め手",
      name: "新田義貞",
      strength: "6万余騎",
      stateLabel: "戦う",
      stateSymbol: "⚔",
    });
    expect(formatUnitBadgeText(unit)).toBe("⚔ 攻め手 新田義貞 6万余騎 戦う");
    expect(formatUnitBadgeText({ ...unit, side: "defender", state: "retreated", strength: undefined })).toBe("↩ 守り手 新田義貞 退く");
    expect(
      (["advancing", "fighting", "holding", "defeated", "retreated"] as const).map((state) => {
        const parts = unitBadgeParts({ ...unit, state });
        return [parts.stateSymbol, parts.stateLabel];
      }),
    ).toEqual([
      ["▶", "進む"],
      ["⚔", "戦う"],
      ["■", "守る"],
      ["×", "敗れる"],
      ["↩", "退く"],
    ]);
  });

  it("読み上げ用一覧に進路・部隊・戦闘をまとめる", () => {
    const items: SceneBeatMapItems = {
      movements: [eastMovement],
      units: [
        {
          side: "attacker",
          name: "大館宗氏・江田行義",
          strength: "10万余騎",
          state: "fighting",
          coordinates: [139.521, 35.3115],
        },
      ],
      battles: [{ coordinates: [139.532282, 35.3092422], label: "極楽寺の切通" }],
    };

    expect(buildSceneMapItemsA11yText(items)).toBe(
      "この図の進路: 攻め手 東へ。この図の部隊: 攻め手 大館宗氏・江田行義 10万余騎 戦う。この図の戦闘: 極楽寺の切通。",
    );
    expect(buildSceneMapItemsA11yText({})).toBeNull();
  });
});
