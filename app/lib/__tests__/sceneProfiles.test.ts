import { describe, expect, it } from "vitest";

import {
  buildSceneProfileA11yText,
  collectSceneProfileSlugs,
  buildSceneProfileChartModel,
  effectiveSceneCaptionTab,
  formatSceneProfileDistance,
  interpolateElevationAtDistance,
  layoutSceneProfileBattleLabel,
  layoutSceneProfileUnitLabels,
  moveSceneProfileZoomIndex,
  sceneBeatShowsAssumptionNote,
  sceneBeatShowsStrengthNote,
  sceneMapProfileLineSlugs,
  sceneSingleProfileMapEnabled,
  sceneCaptionTabAfterArrowKey,
  sceneProfileDistanceTicks,
  sharedSceneProfileElevationDomain,
  shouldCloseSceneOnEscape,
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

describe("collectSceneProfileSlugs", () => {
  it("シーンの全コマから重複しない断面 slug をコマ順に集める", () => {
    const scene = {
      beats: [
        { profiles: [{ profile_slug: "first" }, { profile_slug: "shared" }] },
        {},
        { profiles: [{ profile_slug: "shared" }, { profile_slug: "last" }] },
      ],
    } as Parameters<typeof collectSceneProfileSlugs>[0];

    expect(collectSceneProfileSlugs(scene)).toEqual(["first", "shared", "last"]);
  });
});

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


describe("scene caption tab helpers", () => {
  it("profiles の無いコマでは表示だけ説明に戻し、profiles 選択をコマをまたいで保てる", () => {
    expect(effectiveSceneCaptionTab("profiles", true)).toBe("profiles");
    expect(effectiveSceneCaptionTab("profiles", false)).toBe("description");
    expect(effectiveSceneCaptionTab("profiles", true)).toBe("profiles");
    expect(effectiveSceneCaptionTab("description", true)).toBe("description");
  });

  it("左右キーで2つのタブを移動し、Home と End でも選べる", () => {
    expect(sceneCaptionTabAfterArrowKey("description", "ArrowRight")).toBe("profiles");
    expect(sceneCaptionTabAfterArrowKey("profiles", "ArrowRight")).toBe("description");
    expect(sceneCaptionTabAfterArrowKey("profiles", "ArrowLeft")).toBe("description");
    expect(sceneCaptionTabAfterArrowKey("description", "ArrowLeft")).toBe("profiles");
    expect(sceneCaptionTabAfterArrowKey("profiles", "Home")).toBe("description");
    expect(sceneCaptionTabAfterArrowKey("description", "End")).toBe("profiles");
    expect(sceneCaptionTabAfterArrowKey("profiles", "Enter")).toBe("profiles");
  });
});

describe("sceneProfileDistanceTicks", () => {
  it("300 m・1.1 km・2.1 km・4.5 kmで4〜8本の読みやすい距離目盛りを作る", () => {
    const cases: Array<[number, string[]]> = [
      [300, ["0", "100 m", "200 m", "300 m"]],
      [1112, ["0", "250 m", "500 m", "750 m", "1 km", "1.1 km"]],
      [2145, ["0", "500 m", "1 km", "1.5 km", "2 km", "2.1 km"]],
      [4546, ["0", "1 km", "2 km", "3 km", "4 km", "4.5 km"]],
    ];

    for (const [totalLengthM, expectedLabels] of cases) {
      const ticks = sceneProfileDistanceTicks(totalLengthM);
      expect(ticks.length).toBeGreaterThanOrEqual(4);
      expect(ticks.length).toBeLessThanOrEqual(8);
      expect(ticks.map((tick) => tick.label)).toEqual(expectedLabels);
      expect(ticks[0].distanceM).toBe(0);
      expect(ticks.at(-1)?.distanceM).toBe(totalLengthM);
    }
  });
});

describe("scene profile zoom state helpers", () => {
  it("前後の断面への移動を端で止める", () => {
    expect(moveSceneProfileZoomIndex(0, -1, 3)).toBe(0);
    expect(moveSceneProfileZoomIndex(0, 1, 3)).toBe(1);
    expect(moveSceneProfileZoomIndex(1, 1, 3)).toBe(2);
    expect(moveSceneProfileZoomIndex(2, 1, 3)).toBe(2);
  });

  it("拡大ダイアログが開いている Escape はシーンを閉じない", () => {
    expect(shouldCloseSceneOnEscape({ key: "Escape", defaultPrevented: false, zoomDialogOpen: false })).toBe(true);
    expect(shouldCloseSceneOnEscape({ key: "Escape", defaultPrevented: false, zoomDialogOpen: true })).toBe(false);
    expect(shouldCloseSceneOnEscape({ key: "Escape", defaultPrevented: true, zoomDialogOpen: false })).toBe(false);
    expect(shouldCloseSceneOnEscape({ key: "Enter", defaultPrevented: false, zoomDialogOpen: false })).toBe(false);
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


describe("buildSceneProfileChartModel zoom size", () => {
  it("大きい幅と高さで作り直しても座標をプロット内に保ち、近接した部隊札を重ねない", () => {
    const model = buildSceneProfileChartModel(
      definition({
        units: [
          { side: "attacker", name: "前の部隊", strength: "1万余騎", state: "advancing", d_m: 145 },
          { side: "defender", name: "近い部隊", strength: "2万余騎", state: "holding", d_m: 150 },
          { side: "defender", name: "後ろの部隊", state: "holding", d_m: 155 },
        ],
      }),
      profile([
        { d_m: 0, elev_m: 10 },
        { d_m: 150, elev_m: 45 },
        { d_m: 300, elev_m: 10 },
      ]),
      [0, 80],
      1000,
      400,
      { fontScale: 1.45 },
    );

    expect(model.chart.width).toBe(1000);
    expect(model.chart.height).toBe(400);
    expect(model.fontScale).toBe(1.45);
    for (const unit of model.units) {
      expect(unit.x).toBeGreaterThanOrEqual(model.chart.plotLeft);
      expect(unit.x).toBeLessThanOrEqual(model.chart.plotRight);
      expect(unit.y).toBeGreaterThanOrEqual(model.chart.plotTop);
      expect(unit.y).toBeLessThanOrEqual(model.chart.plotBottom);
      expect(unit.labelCenterX - unit.labelWidth / 2).toBeGreaterThanOrEqual(model.chart.plotLeft);
      expect(unit.labelCenterX + unit.labelWidth / 2).toBeLessThanOrEqual(model.chart.plotRight);
      expect(unit.labelCenterY - unit.labelHeight / 2).toBeGreaterThanOrEqual(model.chart.plotTop);
      expect(unit.labelCenterY + unit.labelHeight / 2).toBeLessThanOrEqual(model.chart.plotBottom);
    }

    const overlaps = (left: (typeof model.units)[number], right: (typeof model.units)[number]) =>
      Math.abs(left.labelCenterX - right.labelCenterX) < (left.labelWidth + right.labelWidth) / 2 &&
      Math.abs(left.labelCenterY - right.labelCenterY) < (left.labelHeight + right.labelHeight) / 2;
    for (let leftIndex = 0; leftIndex < model.units.length; leftIndex += 1) {
      for (let rightIndex = leftIndex + 1; rightIndex < model.units.length; rightIndex += 1) {
        expect(overlaps(model.units[leftIndex], model.units[rightIndex])).toBe(false);
      }
    }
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

describe("sceneSingleProfileMapEnabled", () => {
  it("focus map のコマでは単独断面の地図表示を止め、それ以外では今までどおりにする", () => {
    expect(sceneSingleProfileMapEnabled({ sceneActive: true, focus: "map" })).toBe(false);
    expect(sceneSingleProfileMapEnabled({ sceneActive: true, focus: "profile" })).toBe(true);
    expect(sceneSingleProfileMapEnabled({ sceneActive: true, focus: undefined })).toBe(true);
    expect(sceneSingleProfileMapEnabled({ sceneActive: false, focus: "map" })).toBe(true);
  });
});

describe("sceneMapProfileLineSlugs", () => {
  const input = {
    sceneActive: true,
    focus: undefined,
    beatProfileSlugs: ["beat-profile"],
    stepProfileSlugs: ["step-profile"],
    profileRevealOpen: false,
  } as const;

  it("focus map のコマでは閉じているとき断面の線を空にし、開いているときそのコマの断面を返す", () => {
    expect(sceneMapProfileLineSlugs({ ...input, focus: "map" })).toEqual([]);
    expect(sceneMapProfileLineSlugs({ ...input, focus: "map", profileRevealOpen: true })).toEqual(["beat-profile"]);
  });

  it("focus map で断面の無いコマでは、開けなくても章の断面を出さない", () => {
    expect(sceneMapProfileLineSlugs({ ...input, focus: "map", beatProfileSlugs: [] })).toEqual([]);
    expect(sceneMapProfileLineSlugs({ ...input, focus: "map", beatProfileSlugs: [], profileRevealOpen: true })).toEqual([]);
  });

  it("focus 無しと focus profile では従来どおりコマまたは章の断面を返す", () => {
    expect(sceneMapProfileLineSlugs(input)).toEqual(["beat-profile"]);
    expect(sceneMapProfileLineSlugs({ ...input, beatProfileSlugs: [] })).toEqual(["step-profile"]);
    expect(sceneMapProfileLineSlugs({ ...input, focus: "profile" })).toEqual(["beat-profile"]);
  });

  it("シーンの外では全件表示に戻すため null を返す", () => {
    expect(sceneMapProfileLineSlugs({ ...input, sceneActive: false })).toBeNull();
  });
});
