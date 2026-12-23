import { describe, expect, it } from "vitest";

import {
  buildSceneProfileA11yText,
  buildSceneProfileChartModel,
  formatSceneProfileDistance,
  interpolateElevationAtDistance,
  layoutSceneProfileBattleLabel,
  layoutSceneProfileUnitLabels,
  sceneBeatShowsAssumptionNote,
  sceneBeatShowsStrengthNote,
  sharedSceneProfileElevationDomain,
  type SceneProfileElevationProfile,
} from "../sceneProfiles";
import type { SceneBeat, SceneBeatProfile } from "../seed/schema";

function definition(overrides: Partial<SceneBeatProfile> = {}): SceneBeatProfile {
  return {
    profile_slug: "test-profile",
    title: "粧坂（横断面）",
    start_label: "西",
    end_label: "東",
    units: [
      {
        side: "defender",
        name: "金沢越後左近太夫将監",
        strength: "3万余騎",
        state: "holding",
        d_m: 195,
      },
      {
        side: "attacker",
        name: "新田義貞・脇屋義助",
        strength: "50万7千余騎",
        state: "fighting",
        d_m: 160,
      },
    ],
    battles: [{ d_m: 150, label: "粧坂" }],
    ...overrides,
  };
}

function profile(samples: Array<{ d_m: number; elev_m: number | null }>, totalLength = 300): SceneProfileElevationProfile {
  return {
    slug: "test-profile",
    samples,
    statistics: { total_length_m: totalLength },
  };
}

describe("interpolateElevationAtDistance", () => {
  it("sample の間を線形補間し、端の外では端の有効値を使う", () => {
    const samples = [
      { d_m: 0, elev_m: 10 },
      { d_m: 100, elev_m: 20 },
      { d_m: 200, elev_m: 40 },
    ];

    expect(interpolateElevationAtDistance(samples, 100)).toBe(20);
    expect(interpolateElevationAtDistance(samples, 150)).toBe(30);
    expect(interpolateElevationAtDistance(samples, -10)).toBe(10);
    expect(interpolateElevationAtDistance(samples, 250)).toBe(40);
  });

  it("null のときは近い有効 sample を使う", () => {
    const samples = [
      { d_m: 0, elev_m: 10 },
      { d_m: 100, elev_m: null },
      { d_m: 200, elev_m: 30 },
    ];

    expect(interpolateElevationAtDistance(samples, 100)).toBe(10);
    expect(interpolateElevationAtDistance(samples, 80)).toBe(10);
    expect(interpolateElevationAtDistance(samples, 120)).toBe(30);
  });

  it("前後が両方 null のときは距離の最も近い有効 sample を使う", () => {
    const samples = [
      { d_m: 0, elev_m: 10 },
      { d_m: 100, elev_m: null },
      { d_m: 200, elev_m: null },
      { d_m: 300, elev_m: 50 },
    ];

    expect(interpolateElevationAtDistance(samples, 140)).toBe(10);
    expect(interpolateElevationAtDistance(samples, 160)).toBe(50);
    expect(interpolateElevationAtDistance([{ d_m: 0, elev_m: null }], 0)).toBeNull();
  });
});

describe("sharedSceneProfileElevationDomain", () => {
  it("同じコマの全グラフで 0 m から最高点の上までの共通範囲を返す", () => {
    const domain = sharedSceneProfileElevationDomain([
      profile([{ d_m: 0, elev_m: 8 }, { d_m: 100, elev_m: 10 }]),
      profile([{ d_m: 0, elev_m: 40 }, { d_m: 100, elev_m: 72.6 }]),
    ]);

    expect(domain[0]).toBe(0);
    expect(domain[1]).toBeGreaterThan(72.6);
    expect(Number.isInteger(domain[1])).toBe(true);
    expect(sharedSceneProfileElevationDomain([profile([{ d_m: 0, elev_m: null }])])).toEqual([0, 10]);
  });
});

describe("formatSceneProfileDistance", () => {
  it("全長を km または m で簡潔に表示する", () => {
    expect(formatSceneProfileDistance(2145)).toBe("約2.1 km");
    expect(formatSceneProfileDistance(1112)).toBe("約1.1 km");
    expect(formatSceneProfileDistance(2000)).toBe("約2 km");
    expect(formatSceneProfileDistance(300)).toBe("約300 m");
  });
});

describe("buildSceneProfileA11yText", () => {
  it("部隊・戦闘の読み上げ文に side・state・補間した標高を入れる", () => {
    const text = buildSceneProfileA11yText(
      definition(),
      profile([
        { d_m: 150, elev_m: 46 },
        { d_m: 160, elev_m: 45 },
        { d_m: 195, elev_m: 72.6 },
      ]),
    );

    expect(text).toBe(
      "粧坂（横断面）: 守り手 金沢越後左近太夫将監 3万余騎 守る 約73 m、攻め手 新田義貞・脇屋義助 50万7千余騎 戦う 約45 m、戦闘 粧坂 約46 m",
    );
  });

  it("範囲も読み上げ、空なら null を返す", () => {
    const withRange = buildSceneProfileA11yText(
      definition({ units: [], battles: [], ranges: [{ start_d_m: 10, end_d_m: 20, label: "低地" }] }),
      profile([{ d_m: 0, elev_m: 10 }]),
    );
    expect(withRange).toBe("粧坂（横断面）: 範囲 低地");
    expect(buildSceneProfileA11yText(definition({ units: [], battles: [] }), profile([{ d_m: 0, elev_m: 10 }]))).toBeNull();
  });
});

describe("layoutSceneProfileUnitLabels", () => {
  it("横に重なる札を別の段に分けて上下にずらし、グラフ内に収める", () => {
    const layout = layoutSceneProfileUnitLabels(
      [
        { key: "a", x: 100, terrainY: 80, width: 80, height: 34 },
        { key: "b", x: 112, terrainY: 82, width: 80, height: 34 },
        { key: "c", x: 240, terrainY: 60, width: 80, height: 34 },
      ],
      { plotLeft: 40, plotRight: 300, plotTop: 10, plotBottom: 110 },
    );
    const byKey = new Map(layout.map((entry) => [entry.key, entry]));

    expect(byKey.get("a")?.lane).not.toBe(byKey.get("b")?.lane);
    expect(Math.abs((byKey.get("a")?.centerY ?? 0) - (byKey.get("b")?.centerY ?? 0))).toBeGreaterThan(30);
    expect(byKey.get("a")?.lane).toBe(byKey.get("c")?.lane);
    for (const entry of layout) {
      expect(entry.centerX - entry.width / 2).toBeGreaterThanOrEqual(40);
      expect(entry.centerX + entry.width / 2).toBeLessThanOrEqual(300);
      expect(entry.centerY - entry.height / 2).toBeGreaterThanOrEqual(10);
      expect(entry.centerY + entry.height / 2).toBeLessThanOrEqual(110);
    }
  });

  it("低地で近接した高さの違う札も、横に重なるとき矩形が重ならない位置までずらす", () => {
    const layout = layoutSceneProfileUnitLabels(
      [
        { key: "short", x: 116, terrainY: 115, width: 64, height: 32 },
        { key: "tall", x: 139, terrainY: 114, width: 64, height: 43 },
      ],
      { plotLeft: 40, plotRight: 300, plotTop: 12, plotBottom: 130 },
    );
    const shortLabel = layout.find((entry) => entry.key === "short");
    const tallLabel = layout.find((entry) => entry.key === "tall");
    expect(shortLabel).toBeDefined();
    expect(tallLabel).toBeDefined();
    expect(Math.abs((shortLabel?.centerX ?? 0) - (tallLabel?.centerX ?? 0))).toBeLessThan(64);
    expect(Math.abs((shortLabel?.centerY ?? 0) - (tallLabel?.centerY ?? 0))).toBeGreaterThanOrEqual((32 + 43) / 2 + 6);
  });
});

describe("layoutSceneProfileBattleLabel", () => {
  const baseInput = {
    x: 150,
    y: 50,
    label: "粧坂",
    plotLeft: 48,
    plotRight: 306,
    plotTop: 12,
    plotBottom: 130,
    chartHeight: 160,
  };

  it("部隊の札と重ならなければ地形に近い位置へ置く", () => {
    const layout = layoutSceneProfileBattleLabel({ ...baseInput, unitLabels: [] });
    expect(layout.y).toBe(74);
    expect(layout.anchor).toBe("middle");
  });

  it("部隊の札と重なるときは重ならない候補へずらす", () => {
    const layout = layoutSceneProfileBattleLabel({
      ...baseInput,
      unitLabels: [{ labelCenterX: 150, labelCenterY: 74, labelWidth: 100, labelHeight: 43 }],
    });
    expect(layout.y).not.toBe(74);
    const textTop = layout.y - 9;
    const textBottom = layout.y + 3;
    expect(textBottom <= 74 - 43 / 2 - 2 || textTop >= 74 + 43 / 2 + 2).toBe(true);
  });
});

describe("buildSceneProfileChartModel", () => {
  it("共通の標高範囲で地形・部隊・戦闘・範囲の座標を作る", () => {
    const model = buildSceneProfileChartModel(
      definition({
        units: [
          { side: "attacker", name: "前の部隊", state: "advancing", d_m: 50 },
          { side: "defender", name: "近い部隊", state: "holding", d_m: 62 },
        ],
        ranges: [{ start_d_m: 40, end_d_m: 130, label: "低地" }],
      }),
      profile([
        { d_m: 0, elev_m: 10 },
        { d_m: 100, elev_m: 20 },
        { d_m: 200, elev_m: 40 },
        { d_m: 300, elev_m: 10 },
      ]),
      [0, 100],
      320,
      132,
    );

    expect(model.chart.yDomain).toEqual([0, 100]);
    expect(model.units).toHaveLength(2);
    expect(model.units[0].elevationM).toBeCloseTo(15, 6);
    expect(model.units[0].x).toBeGreaterThan(model.chart.plotLeft);
    expect(model.units[0].y).toBeGreaterThan(model.chart.plotTop);
    expect(model.units[0].lane).not.toBe(model.units[1].lane);
    expect(model.battles[0].elevationM).toBe(30);
    expect(model.ranges[0].x1).toBeLessThan(model.ranges[0].x2);
  });
});

describe("scene beat note predicates", () => {
  function beat(overrides: Partial<SceneBeat>): SceneBeat {
    return {
      label: "検証",
      claim_type: "interpretation",
      caption: "検証",
      source_slugs: ["source"],
      camera: { center: [139.5, 35.3], zoom: 12 },
      ...overrides,
    };
  }

  it("profiles にだけ部隊があるコマでも想定図の注記を出す", () => {
    expect(sceneBeatShowsAssumptionNote(beat({ profiles: [definition()] }))).toBe(true);
    expect(sceneBeatShowsAssumptionNote(beat({}))).toBe(false);
    expect(sceneBeatShowsAssumptionNote(beat({ profiles: [definition({ units: [] })] }))).toBe(false);
  });

  it("map_items か profiles の部隊に strength があるとき兵数の注記を出す", () => {
    expect(sceneBeatShowsStrengthNote(beat({ profiles: [definition()] }))).toBe(true);
    expect(sceneBeatShowsStrengthNote(beat({ profiles: [definition({ units: [{ side: "attacker", name: "部隊", state: "advancing", d_m: 10 }] })] }))).toBe(false);
    expect(
      sceneBeatShowsStrengthNote(
        beat({
          map_items: {
            units: [{ side: "attacker", name: "部隊", strength: "1万余騎", state: "advancing", coordinates: [139.5, 35.3] }],
          },
        }),
      ),
    ).toBe(true);
  });
});
