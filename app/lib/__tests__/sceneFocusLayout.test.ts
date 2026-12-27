import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import SceneCaption from "../../components/atlas/SceneCaption";
import SceneFocusBackdrop from "../../components/atlas/SceneFocusBackdrop";
import SceneMapProfileReveal, { sceneMapProfileRevealOpen } from "../../components/atlas/SceneMapProfileReveal";
import SceneProfilesPanel from "../../components/atlas/SceneProfilesPanel";
import type { ChapterSceneState } from "../chapterScene";
import type { SceneBeatProfile, SiteSeed, SourceSeed, StepSeed } from "../seed/schema";
import { layoutFocusedSceneProfiles } from "../sceneFocusLayout";
import type { SceneProfileElevationProfile } from "../sceneProfiles";

const sites: SiteSeed[] = [
  {
    slug: "candidate-a",
    name: "第一の候補",
    site_type: "test",
    lon: 139.5,
    lat: 35.3,
    location_basis: "estimated",
    description: "",
    publish_status: "published",
  },
];

const sources: SourceSeed[] = [
  {
    slug: "source-a",
    title: "第一の出典",
    publisher: "検証用",
    url: "https://example.com/a",
    published: "1900",
    accessed_at: "2026-12-01",
    license: "検証用",
    kind: "primary",
    citation: "第一の引用",
  },
];

function focusProfileDefinition(index = 1): SceneBeatProfile {
  return {
    profile_slug: `test-profile-${index}`,
    title: `検証の断面${index}`,
    start_label: "西",
    end_label: "東",
    units: [
      {
        side: "attacker",
        name: "検証の攻め手",
        strength: "1万余騎",
        state: "fighting",
        d_m: 100,
      },
    ],
  };
}

function focusedStep(focus: "map" | "profile"): StepSeed {
  return {
    seq: 5,
    slug: "scene-step",
    event_slug: null,
    display_year: 1333,
    title: "1333年 鎌倉攻め",
    camera: { center: [139.55, 35.3], zoom: 12 },
    scene: {
      beats: [
        {
          label: "高さを見比べる",
          claim_type: "interpretation",
          caption: "検証用の詳しい説明文",
          subtitle: "切通の高さと浜の低さを見比べる。",
          focus,
          source_slugs: ["source-a"],
          camera: { center: [139.55, 35.3], zoom: 13 },
          profiles: [focusProfileDefinition(1), focusProfileDefinition(2), focusProfileDefinition(3)],
          map_items: {
            units: [
              {
                side: "attacker",
                name: "検証の部隊",
                strength: "1万余騎",
                state: "advancing",
                coordinates: [139.55, 35.3],
              },
            ],
          },
          reading: {
            text: "検証用の高さの読み",
            source_slugs: ["source-a"],
            claim_ids: [],
          },
        },
        {
          label: "次のコマ",
          claim_type: "geographic_observation",
          caption: "検証用の次の本文",
          source_slugs: ["source-a"],
          camera: { center: [139.55, 35.3], zoom: 13 },
        },
      ],
    },
  };
}

function renderFocusedCaption(step: StepSeed, props: Record<string, unknown> = {}, state: ChapterSceneState = { stepSeq: 5, beatIndex: 0, guessedSiteSlug: null }): string {
  return renderToStaticMarkup(
    createElement(SceneCaption, {
      step,
      sites,
      sources,
      state,
      onPrev: () => undefined,
      onNext: () => undefined,
      onClose: () => undefined,
      onFinish: () => undefined,
      onSelectGuess: () => undefined,
      sceneProfiles: step.scene?.beats[0].profiles,
      sceneProfileOutputs: [],
      sceneProfilesLoadState: "loading" as const,
      sceneProfilesErrorMessage: null,
      ...props,
    }),
  );
}

function profileOutput(slug: string): SceneProfileElevationProfile {
  return {
    slug,
    samples: [
      { d_m: 0, elev_m: 5 },
      { d_m: 100, elev_m: 20 },
      { d_m: 200, elev_m: 8 },
    ],
    statistics: { total_length_m: 200 },
  };
}

describe("focus のあるコマの字幕バー", () => {
  it("focus profile では進行と見出し・subtitle・短い注記・くわしくを出し、閉じた状態では全文を出さない", () => {
    const html = renderFocusedCaption(focusedStep("profile"));

    expect(html).toContain("scene-caption--focused");
    expect(html).toContain("scene-caption--focus-profile");
    expect(html).toContain("1333年 鎌倉攻め");
    expect(html).toContain("1 / 2");
    expect(html).toContain("高さを見比べる");
    expect(html).toContain("scene-focused-subtitle");
    expect(html).toContain("切通の高さと浜の低さを見比べる。");
    expect(html).toContain("想定図：進路と部隊の位置は史料をもとにした想定です。");
    expect(html).toContain("兵の数は軍記物語の記述です。");
    expect(html).toContain("くわしく");
    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toContain("検証用の詳しい説明文");
  });

  it("くわしくを開くと claim type 札・想定図の全文・caption・出典・高さの読みをバーの中に出す", () => {
    const html = renderFocusedCaption(focusedStep("profile"), { initialSceneDetailsOpen: true });

    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain("歴史的解釈");
    expect(html).toContain("進路と部隊の位置は、史料の記述をもとにした想定図です。実際の進路や位置ではありません。");
    expect(html).toContain("検証用の詳しい説明文");
    expect(html).toContain("出典: 第一の出典");
    expect(html).toContain("高さの読み（解釈）");
  });

  it("狭い画面向けには focus profile のコマで高さタブを選び、利用者が説明を選んだ状態は尊重する", () => {
    const step = focusedStep("profile");
    const profileFirst = renderFocusedCaption(step);
    const profileTab = profileFirst.match(/<button[^>]*>高さ（想定図）<\/button>/)?.[0] ?? "";
    expect(profileTab).toContain('aria-selected="true"');

    const descriptionChosen = renderFocusedCaption(step, { initialSceneCaptionTab: "description" });
    const descriptionTab = descriptionChosen.match(/<button[^>]*>説明<\/button>/)?.[0] ?? "";
    expect(descriptionTab).toContain('aria-selected="true"');
  });

  it("focus map では 35dvh 用のクラスを付け、くわしくを開いたときは広げられるクラスにする", () => {
    const closed = renderFocusedCaption(focusedStep("map"));
    expect(closed).toContain("scene-caption--focus-map");
    expect(closed).not.toContain("scene-caption--focus-details-open");

    const open = renderFocusedCaption(focusedStep("map"), { initialSceneDetailsOpen: true });
    expect(open).toContain("scene-caption--focus-details-open");
  });

  it("viewshed のある focus map のコマでは、字幕バーと狭い画面の説明に凡例と注記を出す", () => {
    const step = focusedStep("map");
    step.scene!.beats[0].viewshed = {
      slug: "kamakura-ryozen",
      label: "霊山の頂から見える範囲（地形の試算）",
    };

    const html = renderFocusedCaption(step, { initialSceneDetailsOpen: true });

    expect((html.match(/scene-viewshed-legend-line/g) ?? [])).toHaveLength(2);
    expect((html.match(/霊山の頂から見える範囲（地形の試算）/g) ?? [])).toHaveLength(2);
    expect((html.match(/現代の地形で試算。木・建物・当時の地形・夜の暗さは含みません。/g) ?? [])).toHaveLength(2);
    expect(html).toContain("scene-viewshed-legend-swatch");
  });

  it("focus の無いコマは従来どおり caption を出し、字幕バーの部品を出さない", () => {
    const step = focusedStep("profile");
    delete step.scene?.beats[0].focus;
    delete step.scene?.beats[0].subtitle;

    const html = renderFocusedCaption(step);

    expect(html).not.toContain("scene-caption--focused");
    expect(html).not.toContain("くわしく");
    expect(html).toContain("検証用の詳しい説明文");
  });

  it("focus map に断面が無くても、狭い画面向けの説明は字幕バーと同じ構成にする", () => {
    const step = focusedStep("map");
    delete step.scene?.beats[0].profiles;

    const html = renderFocusedCaption(step, { sceneProfiles: [] });

    expect((html.match(/scene-focused-summary/g) ?? [])).toHaveLength(2);
    expect(html).not.toContain('role="tablist"');
  });
});

describe("focus profile の断面パネルと幕", () => {
  it("中央の大きいパネルで断面を横並びにし、拡大ボタンと注記を残す", () => {
    const definitions = [focusProfileDefinition(1), focusProfileDefinition(2), focusProfileDefinition(3)];
    const html = renderToStaticMarkup(
      createElement(SceneProfilesPanel, {
        definitions,
        profiles: definitions.map((definition) => profileOutput(definition.profile_slug)),
        loadState: "ready",
        errorMessage: null,
        presentation: "focused",
      }),
    );

    expect(html).toContain("scene-profiles-panel--focused");
    expect((html.match(/scene-profile-chart-block/g) ?? [])).toHaveLength(3);
    expect((html.match(/viewBox="0 0 368 240"/g) ?? [])).toHaveLength(3);
    expect(html).toContain("scene-profile-chart--focus");
    expect(html).toContain("を拡大");
    expect(html).toContain("部隊の位置と高さは想定です。");
  });

  it("1枚では幅を中身に合わせ、SVG を viewBox と同じ px サイズで出す", () => {
    const html = renderToStaticMarkup(
      createElement(SceneProfilesPanel, {
        definitions: [focusProfileDefinition(1)],
        profiles: [profileOutput("test-profile-1")],
        loadState: "ready",
        errorMessage: null,
        presentation: "focused",
      }),
    );

    expect(html).toContain("scene-profiles-panel--focused-count-1");
    expect(html).toMatch(/width:662px/);
    expect(html).toContain('viewBox="0 0 640 240"');
    expect(html).toContain('width="640"');
    expect(html).toContain('height="240"');
  });

  it("focus profile では幕を出し、focus map と focus 無しでは出さない", () => {
    expect(renderToStaticMarkup(createElement(SceneFocusBackdrop, { focus: "profile" }))).toContain("scene-focus-backdrop");
    expect(renderToStaticMarkup(createElement(SceneFocusBackdrop, { focus: "map" }))).toBe("");
    expect(renderToStaticMarkup(createElement(SceneFocusBackdrop, { focus: undefined }))).toBe("");
  });
});

describe("layoutFocusedSceneProfiles", () => {
  const captionHeight = 210;

  it.each([
    { count: 1, chartWidth: 640, panelWidth: 662 },
    { count: 2, chartWidth: 640, panelWidth: 1314 },
  ])("1・2枚ではグラフを 640px までに収め、パネルを内容幅に合わせる", ({ count, chartWidth, panelWidth }) => {
    const layout = layoutFocusedSceneProfiles({ chartCount: count, viewportWidth: 1920, viewportHeight: 1080, captionHeight });

    expect(layout.chartWidth).toBe(chartWidth);
    expect(layout.chartWidth).toBeLessThanOrEqual(640);
    expect(layout.panelWidth).toBe(panelWidth);
  });

  it("3枚では従来の 1200px 幅のパネルに 380px までのグラフを並べる", () => {
    const layout = layoutFocusedSceneProfiles({ chartCount: 3, viewportWidth: 1920, viewportHeight: 1080, captionHeight });

    expect(layout.panelWidth).toBe(1200);
    expect(layout.chartWidth).toBe(380);
    expect(layout.chartWidth).toBeLessThanOrEqual(640);
  });

  it("幅 900px では 2枚を画面内に並べられる幅に縮める", () => {
    const layout = layoutFocusedSceneProfiles({ chartCount: 2, viewportWidth: 900, viewportHeight: 700, captionHeight });

    expect(layout.chartWidth).toBe(417);
    expect(layout.panelWidth).toBe(868);
    expect(layout.panelWidth).toBeLessThanOrEqual(900 - 32);
  });

  it("1・2・3枚で文字の表示倍率をそろえ、12〜16px に収める", () => {
    const layouts = [1, 2, 3].map((chartCount) =>
      layoutFocusedSceneProfiles({ chartCount, viewportWidth: 1920, viewportHeight: 1080, captionHeight }),
    );

    for (const layout of layouts) {
      const fontSizes = Object.values(layout.fontSizesPx);
      expect(layout.textScale).toBe(1);
      expect(Math.min(...fontSizes)).toBeGreaterThanOrEqual(12);
      expect(Math.max(...fontSizes)).toBeLessThanOrEqual(16);
    }
    expect(layouts[0].fontSizesPx).toEqual(layouts[1].fontSizesPx);
    expect(layouts[1].fontSizesPx).toEqual(layouts[2].fontSizesPx);
  });

  it("パネルの下端と字幕バーの上端の間を 16px 以上空ける", () => {
    const viewportHeight = 1080;
    const layout = layoutFocusedSceneProfiles({ chartCount: 1, viewportWidth: 1920, viewportHeight, captionHeight });
    const panelBottom = 16 + layout.panelMaxHeight;
    const captionTop = viewportHeight - 24 - captionHeight;

    expect(captionTop - panelBottom).toBeGreaterThanOrEqual(16);
  });

  it("低い画面ではグラフの高さを縮め、160px でも収まらなければスクロールにする", () => {
    const shrunk = layoutFocusedSceneProfiles({ chartCount: 1, viewportWidth: 1280, viewportHeight: 560, captionHeight: 180 });
    expect(shrunk.chartHeight).toBe(186);
    expect(shrunk.scrollable).toBe(false);

    const scrolling = layoutFocusedSceneProfiles({ chartCount: 1, viewportWidth: 1280, viewportHeight: 520, captionHeight: 180 });
    expect(scrolling.chartHeight).toBe(160);
    expect(scrolling.scrollable).toBe(true);
  });

  it("実測したグラフ以外の高さを使って、必要なときだけスクロールにする", () => {
    const input = { chartCount: 2, viewportWidth: 1280, viewportHeight: 800, captionHeight: 444 } as const;
    expect(layoutFocusedSceneProfiles(input).chartHeight).toBe(162);
    const measured = layoutFocusedSceneProfiles({ ...input, nonChartHeight: 124 });
    expect(measured.chartHeight).toBe(176);
    expect(measured.scrollable).toBe(false);
  });
});

describe("focus map の断面の出し入れ", () => {
  const panelProps = {
    definitions: [focusProfileDefinition(1)],
    profiles: [profileOutput("test-profile-1")],
    loadState: "ready" as const,
    errorMessage: null,
  };

  it("最初は断面パネルを出さず、断面を見るボタンを出す", () => {
    const html = renderToStaticMarkup(createElement(SceneMapProfileReveal, { beatKey: "5:0", ...panelProps }));

    expect(html).toContain("断面を見る");
    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toContain("scene-profiles-panel--desktop");
  });

  it("開いた状態では通常の大きさの断面パネルを出す", () => {
    const html = renderToStaticMarkup(createElement(SceneMapProfileReveal, { beatKey: "5:0", initialOpen: true, ...panelProps }));

    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain("scene-profiles-panel--desktop");
    expect(html).toContain("高さで見る（想定図）");
  });

  it("コマが変わると開いた状態を残さない", () => {
    expect(sceneMapProfileRevealOpen({ beatKey: "5:0", open: true }, "5:0")).toBe(true);
    expect(sceneMapProfileRevealOpen({ beatKey: "5:0", open: true }, "5:1")).toBe(false);
  });
});
