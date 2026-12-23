import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import SceneCaption from "../../components/atlas/SceneCaption";
import type { ChapterSceneState } from "../chapterScene";
import type { SiteSeed, SourceSeed, StepScene, StepSeed } from "../seed/schema";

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
  {
    slug: "candidate-b",
    name: "第二の候補",
    site_type: "test",
    lon: 139.6,
    lat: 35.31,
    location_basis: "monument",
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
  {
    slug: "source-b",
    title: "第二の出典",
    publisher: "検証用",
    url: "https://example.com/b",
    published: "1901",
    accessed_at: "2026-12-01",
    license: "検証用",
    kind: "secondary",
    citation: "第二の引用",
  },
];

function testScene(): StepScene {
  return {
    beats: [
      {
        label: "攻め口の予想",
        claim_type: "interpretation",
        caption: "検証用の予想の本文",
        source_slugs: ["source-a"],
        camera: { center: [139.55, 35.3], zoom: 13 },
        guess: { candidate_site_slugs: ["candidate-a", "candidate-b"] },
      },
      {
        label: "史料の答え",
        claim_type: "tradition",
        caption: "検証用の答えの本文",
        source_slugs: ["source-a", "source-b"],
        camera: { center: [139.55, 35.3], zoom: 14 },
        highlighted_sites: [{ site_slug: "candidate-a", label: "史料の答え" }],
        reveal: { label: "史料が挙げる口" },
      },
      {
        label: "地形を見る",
        claim_type: "geographic_observation",
        caption: "検証用の地形の本文",
        source_slugs: ["source-b"],
        camera: { center: [139.55, 35.3], zoom: 15 },
      },
    ],
  };
}

function testStep(): StepSeed {
  return {
    seq: 5,
    slug: "scene-step",
    event_slug: null,
    display_year: 1333,
    title: "検証用の章",
    camera: { center: [139.55, 35.3], zoom: 12 },
    scene: testScene(),
  };
}

function renderCaption(state: ChapterSceneState, step: StepSeed = testStep(), profileProps = {}): string {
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
      ...profileProps,
    }),
  );
}

describe("SceneCaption", () => {
  it("章名・進み具合・label・claim_type の日本語名・caption・出典を表示する", () => {
    const html = renderCaption({ stepSeq: 5, beatIndex: 1, guessedSiteSlug: null });

    expect(html).toContain("検証用の章");
    expect(html).toContain("2 / 3");
    expect(html).toContain("史料の答え");
    expect(html).toContain("伝承・不確実性");
    expect(html).toContain("検証用の答えの本文");
    expect(html).toContain("出典: 第一の出典、第二の出典");
    expect(html).toContain('aria-live="polite"');
  });

  it("予想のコマでは説明と候補ボタンを出し、選択を aria-pressed と予想表示に反映する", () => {
    const initial = renderCaption({ stepSeq: 5, beatIndex: 0, guessedSiteSlug: null });
    expect(initial).toContain("地図上の印をクリックするか、下のボタンから1つ選んでください。選ばずに「次へ」でも進めます。");
    expect(initial).toContain("第一の候補");
    expect(initial).toContain("第二の候補");
    expect(initial).toContain('aria-pressed="false"');
    expect(initial).not.toContain("あなたの予想:");

    const selected = renderCaption({ stepSeq: 5, beatIndex: 0, guessedSiteSlug: "candidate-b" });
    expect(selected).toContain("あなたの予想: 第二の候補");
    expect(selected).toContain('aria-pressed="true"');
  });

  it("reveal のコマでは予想と答え合わせの文を出し、予想が無ければ出さない", () => {
    const noGuess = renderCaption({ stepSeq: 5, beatIndex: 1, guessedSiteSlug: null });
    expect(noGuess).not.toContain("入っています");
    expect(noGuess).not.toContain("入っていません");

    const match = renderCaption({ stepSeq: 5, beatIndex: 1, guessedSiteSlug: "candidate-a" });
    expect(match).toContain("あなたの予想（第一の候補）は、史料が挙げる口に入っています。");

    const noMatch = renderCaption({ stepSeq: 5, beatIndex: 1, guessedSiteSlug: "candidate-b" });
    expect(noMatch).toContain("あなたの予想（第二の候補）は、史料が挙げる口に入っていません。");
  });

  it("map_items のあるコマでは想定図の札と注記、兵数の注記、読み上げ用一覧を出す", () => {
    const step = testStep();
    step.scene!.beats[1].map_items = {
      movements: [
        {
          side: "attacker",
          label: "検証の進路",
          coordinates: [
            [139.5, 35.3],
            [139.55, 35.3],
          ],
        },
      ],
      units: [
        {
          side: "attacker",
          name: "大館宗氏・江田行義",
          strength: "10万余騎",
          state: "fighting",
          coordinates: [139.521, 35.3115],
        },
      ],
      battles: [{ coordinates: [139.532, 35.309], label: "検証の戦闘" }],
    };
    const html = renderCaption({ stepSeq: 5, beatIndex: 1, guessedSiteSlug: null }, step);

    expect(html).toContain("想定図");
    expect(html).toContain("進路と部隊の位置は、史料の記述をもとにした想定図です。実際の進路や位置ではありません。");
    expect(html).toContain("兵の数は軍記物語の記述で、実数とは限りません。");
    expect(html).toContain("この図の部隊: 攻め手 大館宗氏・江田行義 10万余騎 戦う");
    expect(html).toContain("sr-only");
  });


  it("profiles にだけ部隊があるコマでも想定図と兵数の注記を出す", () => {
    const step = testStep();
    step.scene!.beats[1].profiles = [
      {
        profile_slug: "test-profile",
        title: "検証の断面",
        start_label: "西",
        end_label: "東",
        units: [
          {
            side: "attacker",
            name: "断面の部隊",
            strength: "1万余騎",
            state: "fighting",
            d_m: 100,
          },
        ],
      },
    ];
    const html = renderCaption({ stepSeq: 5, beatIndex: 1, guessedSiteSlug: null }, step);

    expect(html).toContain("想定図");
    expect(html).toContain("進路と部隊の位置は、史料の記述をもとにした想定図です。実際の進路や位置ではありません。");
    expect(html).toContain("兵の数は軍記物語の記述で、実数とは限りません。");
  });

  it("profiles のあるコマでは狭い画面向けに「説明」「高さ（想定図）」のタブを出し、既定は説明にする", () => {
    const step = testStep();
    step.scene!.beats[1].profiles = [
      {
        profile_slug: "test-profile",
        title: "検証の断面",
        start_label: "西",
        end_label: "東",
        units: [{ side: "attacker", name: "断面の部隊", state: "fighting", d_m: 100 }],
      },
    ];
    const html = renderCaption({ stepSeq: 5, beatIndex: 1, guessedSiteSlug: null }, step, {
      sceneProfiles: step.scene!.beats[1].profiles,
      sceneProfileOutputs: [],
      sceneProfilesLoadState: "loading",
      sceneProfilesErrorMessage: null,
    });

    expect(html).toContain('role="tablist"');
    expect(html).toContain(">説明</button>");
    expect(html).toContain(">高さ（想定図）</button>");
    expect(html).toContain('role="tab"');
    expect(html).toContain('aria-selected="true"');
    expect(html).toContain("scene-caption-controls");
    for (const label of ["説明", "高さ（想定図）"]) {
      const tab = html.match(new RegExp(`<button[^>]*>${label}</button>`))?.[0] ?? "";
      const controlledPanelId = tab.match(/aria-controls="([^"]+)"/)?.[1];
      expect(controlledPanelId).toBeTruthy();
      expect(html).toContain(`id="${controlledPanelId}"`);
    }
    expect(html).not.toContain("高さを見る");
    expect(html).not.toContain("scene-profiles-panel--embedded");
  });

  it("profiles の無いコマではタブを出さず説明を出す", () => {
    const html = renderCaption({ stepSeq: 5, beatIndex: 2, guessedSiteSlug: null });

    expect(html).not.toContain('role="tablist"');
    expect(html).toContain("検証用の地形の本文");
  });

  it("高さ（想定図）タブでは本文と出典を出さず、断面パネルと注記を出す", () => {
    const step = testStep();
    step.scene!.beats[1].profiles = [
      {
        profile_slug: "test-profile",
        title: "検証の断面",
        start_label: "西",
        end_label: "東",
        units: [{ side: "attacker", name: "断面の部隊", state: "fighting", d_m: 100 }],
      },
    ];
    const html = renderCaption({ stepSeq: 5, beatIndex: 1, guessedSiteSlug: null }, step, {
      initialSceneCaptionTab: "profiles",
      sceneProfiles: step.scene!.beats[1].profiles,
      sceneProfileOutputs: [],
      sceneProfilesLoadState: "loading",
      sceneProfilesErrorMessage: null,
    });
    const mobileContent = html.slice(html.indexOf('class="scene-caption-mobile-content"'));
    const profilesTab = html.match(/<button[^>]*>高さ（想定図）<\/button>/)?.[0] ?? "";

    expect(profilesTab).toContain('aria-selected="true"');
    expect(mobileContent).toContain("scene-profiles-panel--embedded");
    expect(mobileContent).toContain("高さで見る（想定図）");
    expect(mobileContent).toContain("部隊の位置と高さは想定です。地形は現代の数値標高モデル（国土地理院）で、高さを強調して描いています。");
    expect(mobileContent).not.toContain("検証用の答えの本文");
    expect(mobileContent).not.toContain("出典:");
  });

  it("profiles 選択中でも profiles の無いコマではタブを出さず説明を出す", () => {
    const html = renderCaption({ stepSeq: 5, beatIndex: 2, guessedSiteSlug: null }, testStep(), {
      initialSceneCaptionTab: "profiles",
    });

    expect(html).not.toContain('role="tablist"');
    expect(html).toContain("検証用の地形の本文");
  });

  it("strength の無い部隊だけのコマでは兵数の注記を出さず、map_items の無いコマでは想定図の注記を出さない", () => {
    const step = testStep();
    step.scene!.beats[1].map_items = {
      units: [
        {
          side: "defender",
          name: "検証の部隊",
          state: "holding",
          coordinates: [139.521, 35.3115],
        },
      ],
    };
    const withMapItems = renderCaption({ stepSeq: 5, beatIndex: 1, guessedSiteSlug: null }, step);
    expect(withMapItems).toContain("想定図");
    expect(withMapItems).not.toContain("兵の数は軍記物語の記述で、実数とは限りません。");

    const withoutMapItems = renderCaption({ stepSeq: 5, beatIndex: 2, guessedSiteSlug: null });
    expect(withoutMapItems).not.toContain("進路と部隊の位置は、史料の記述をもとにした想定図です。実際の進路や位置ではありません。");
    expect(withoutMapItems).not.toContain("この図の部隊:");
  });

  it("第1コマでは前へを無効にし、最後のコマでは次への代わりに解説を読むを出す", () => {
    const first = renderCaption({ stepSeq: 5, beatIndex: 0, guessedSiteSlug: null });
    expect(first).toContain("← 前へ");
    expect(first).toContain("disabled");
    expect(first).toContain("次へ →");
    expect(first).toContain("シーンを閉じる");

    const last = renderCaption({ stepSeq: 5, beatIndex: 2, guessedSiteSlug: null });
    expect(last).toContain("解説を読む");
    expect(last).not.toContain("次へ →");
  });
});
