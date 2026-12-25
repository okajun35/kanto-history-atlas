import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import SceneCaption from "../../components/atlas/SceneCaption";
import { sceneReadingScrollBehavior } from "../../components/atlas/SceneReading";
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



function readingToggleTags(html: string): string[] {
  return [...html.matchAll(/<button[^>]*scene-reading-toggle[^>]*>/g)].map((match) => match[0]);
}

function readingBodyTags(html: string): string[] {
  return [...html.matchAll(/<div[^>]*data-scene-reading-body="true"[^>]*>/g)].map((match) => match[0]);
}

function stepWithReading(beatIndexes: readonly number[] = [1]): StepSeed {
  const step = testStep();
  for (const beatIndex of beatIndexes) {
    step.scene!.beats[beatIndex].reading = {
      text: `検証用の高さの読み ${beatIndex + 1}`,
      source_slugs: ["source-b"],
      claim_ids: ["KH1-04"],
    };
  }
  return step;
}

function stepWithProfilesAndReading(): StepSeed {
  const step = stepWithReading([1]);
  step.scene!.beats[1].profiles = [
    {
      profile_slug: "test-profile",
      title: "検証の断面",
      start_label: "西",
      end_label: "東",
      units: [{ side: "attacker", name: "断面の部隊", state: "fighting", d_m: 100 }],
    },
  ];
  return step;
}

function profilePropsFor(step: StepSeed) {
  return {
    sceneProfiles: step.scene!.beats[1].profiles,
    sceneProfileOutputs: [],
    sceneProfilesLoadState: "loading" as const,
    sceneProfilesErrorMessage: null,
  };
}

function stepWithNarration(beatIndexes: readonly number[] = [0, 1, 2]): StepSeed {
  const step = testStep();
  for (const beatIndex of beatIndexes) {
    step.scene!.beats[beatIndex].narration = {
      audio_src: `/audio/scenes/test/scene/beat-${String(beatIndex + 1).padStart(2, "0")}.mp3`,
      duration_s: 10 + beatIndex,
    };
  }
  return step;
}

function narrationControlProps(overrides: Partial<{
  enabled: boolean;
  autoAdvance: boolean;
  playbackState: "idle" | "playing" | "ended" | "error";
  errorMessage: string | null;
  playbackStateBeatIndex: number | null;
}> = {}) {
  return {
    narrationControls: {
      enabled: false,
      autoAdvance: false,
      playbackState: "idle" as const,
      errorMessage: null,
      onToggleNarration: () => undefined,
      onToggleAutoAdvance: () => undefined,
      ...overrides,
    },
  };
}

function exactButtonTag(html: string, label: string): string {
  return html.match(new RegExp(`<button[^>]*>${label}</button>`))?.[0] ?? "";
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

  it("viewshed のある focus の無いコマでは、字幕カードと狭い画面の説明に凡例と注記を出す", () => {
    const step = testStep();
    step.scene!.beats[1].viewshed = {
      slug: "kamakura-ryozen",
      label: "霊山の頂から見える範囲（地形の試算）",
    };

    const html = renderCaption({ stepSeq: 5, beatIndex: 1, guessedSiteSlug: null }, step);

    expect((html.match(/scene-viewshed-legend-line/g) ?? [])).toHaveLength(2);
    expect((html.match(/霊山の頂から見える範囲（地形の試算）/g) ?? [])).toHaveLength(2);
    expect((html.match(/現代の地形で試算。木・建物・当時の地形・夜の暗さは含みません。/g) ?? [])).toHaveLength(2);
    expect(html).toContain("scene-viewshed-legend-swatch");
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
  it("reading のあるコマでは「高さの読み（解釈）」を出典の下に閉じた状態で出し、無いコマでは出さない", () => {
    const step = stepWithReading([1]);
    const html = renderCaption({ stepSeq: 5, beatIndex: 1, guessedSiteSlug: null }, step);
    const toggles = readingToggleTags(html);
    const bodies = readingBodyTags(html);

    expect(toggles.length).toBeGreaterThan(0);
    expect(bodies).toHaveLength(toggles.length);
    expect(html).toContain("高さの読み（解釈）");
    expect(html.indexOf("出典: 第一の出典、第二の出典")).toBeLessThan(html.indexOf("高さの読み（解釈）"));
    for (const toggle of toggles) {
      expect(toggle).toContain('aria-expanded="false"');
      expect(toggle).toContain("aria-controls");
    }
    for (const body of bodies) expect(body).toContain("hidden");

    const withoutReading = renderCaption({ stepSeq: 5, beatIndex: 2, guessedSiteSlug: null }, testStep());
    expect(withoutReading).not.toContain("scene-reading-toggle");
    expect(withoutReading).not.toContain("高さの読み（解釈）");
  });

  it("開くと「解釈」札・本文・出典が出て claim_ids は出さない", () => {
    const step = stepWithReading([1]);
    const html = renderCaption({ stepSeq: 5, beatIndex: 1, guessedSiteSlug: null }, step, {
      initialSceneReadingOpen: true,
    });
    const toggles = readingToggleTags(html);
    const bodies = readingBodyTags(html);

    expect(toggles.length).toBeGreaterThan(0);
    for (const toggle of toggles) expect(toggle).toContain('aria-expanded="true"');
    expect(bodies).toHaveLength(toggles.length);
    for (const body of bodies) expect(body).not.toContain("hidden");
    expect(html).toContain("解釈");
    expect(html).toContain("検証用の高さの読み 2");
    expect(html).toContain("出典: 第二の出典");
    expect(html).not.toContain("KH1-04");
  });

  it("開いた状態はコマをまたいで使え、reading の無いコマでは欄を出さない", () => {
    const step = stepWithReading([1, 2]);
    const second = renderCaption({ stepSeq: 5, beatIndex: 1, guessedSiteSlug: null }, step, {
      initialSceneReadingOpen: true,
    });
    const third = renderCaption({ stepSeq: 5, beatIndex: 2, guessedSiteSlug: null }, step, {
      initialSceneReadingOpen: true,
    });
    const withoutReading = renderCaption({ stepSeq: 5, beatIndex: 0, guessedSiteSlug: null }, step, {
      initialSceneReadingOpen: true,
    });

    for (const html of [second, third]) {
      for (const toggle of readingToggleTags(html)) expect(toggle).toContain('aria-expanded="true"');
      for (const body of readingBodyTags(html)) expect(body).not.toContain("hidden");
    }
    expect(second).toContain("検証用の高さの読み 2");
    expect(third).toContain("検証用の高さの読み 3");
    expect(withoutReading).not.toContain("scene-reading-toggle");
  });

  it("開き直した字幕カードでは reading を閉じた状態に戻す", () => {
    const step = stepWithReading([1]);
    const beforeClose = renderCaption({ stepSeq: 5, beatIndex: 1, guessedSiteSlug: null }, step, {
      initialSceneReadingOpen: true,
    });
    const reopened = renderCaption({ stepSeq: 5, beatIndex: 1, guessedSiteSlug: null }, step);

    for (const toggle of readingToggleTags(beforeClose)) expect(toggle).toContain('aria-expanded="true"');
    expect(readingToggleTags(reopened).length).toBeGreaterThan(0);
    for (const toggle of readingToggleTags(reopened)) expect(toggle).toContain('aria-expanded="false"');
    for (const body of readingBodyTags(reopened)) expect(body).toContain("hidden");
  });

  it("狭い画面の説明タブと高さタブで開閉状態を共有し、reading の id を重複させない", () => {
    const step = stepWithProfilesAndReading();
    for (const initialSceneCaptionTab of ["description", "profiles"] as const) {
      const html = renderCaption({ stepSeq: 5, beatIndex: 1, guessedSiteSlug: null }, step, {
        ...profilePropsFor(step),
        initialSceneCaptionTab,
        initialSceneReadingOpen: true,
      });
      const toggles = readingToggleTags(html);
      const bodies = readingBodyTags(html);
      const controlledIds = toggles.map((toggle) => toggle.match(/aria-controls="([^"]+)"/)?.[1]);
      const bodyIds = bodies.map((body) => body.match(/id="([^"]+)"/)?.[1]);

      expect(toggles.length).toBeGreaterThan(0);
      expect(bodies).toHaveLength(toggles.length);
      expect(new Set(controlledIds).size).toBe(controlledIds.length);
      expect(new Set(bodyIds).size).toBe(bodyIds.length);
      for (const id of controlledIds) expect(bodyIds).toContain(id);
      for (const toggle of toggles) expect(toggle).toContain('aria-expanded="true"');
      for (const body of bodies) expect(body).not.toContain("hidden");
    }
  });

  it("高さ（想定図）タブでは断面パネルの下に同じ欄を出す", () => {
    const step = stepWithProfilesAndReading();
    const html = renderCaption({ stepSeq: 5, beatIndex: 1, guessedSiteSlug: null }, step, {
      ...profilePropsFor(step),
      initialSceneCaptionTab: "profiles",
    });
    const mobileContent = html.slice(html.indexOf('class="scene-caption-mobile-content"'));

    expect(mobileContent).toContain("scene-profiles-panel--embedded");
    expect(mobileContent).toContain("高さの読み（解釈）");
    expect(mobileContent.indexOf("scene-profiles-panel--embedded")).toBeLessThan(mobileContent.indexOf("高さの読み（解釈）"));
  });

  it("narration のあるシーンでは操作行のすぐ上に「読み上げ」「自動で進む」を出す", () => {
    const step = stepWithNarration();
    const html = renderCaption({ stepSeq: 5, beatIndex: 0, guessedSiteSlug: null }, step, narrationControlProps());

    expect(html).toContain("scene-narration-controls");
    expect(html).toContain("読み上げ");
    expect(html).toContain("自動で進む");
    expect(exactButtonTag(html, "読み上げ")).toContain('aria-pressed="false"');
    expect(exactButtonTag(html, "自動で進む")).toContain('aria-pressed="false"');
    expect(html.indexOf("scene-narration-controls")).toBeLessThan(html.indexOf("scene-caption-controls"));
  });

  it("narration の無いシーンでは読み上げの操作を出さず、録画用の data 属性は idle にする", () => {
    const html = renderCaption({ stepSeq: 5, beatIndex: 1, guessedSiteSlug: null }, testStep(), narrationControlProps());

    expect(html).not.toContain("scene-narration-controls");
    expect(html).not.toContain("自動で進む");
    expect(html).toContain('data-scene-beat-index="1"');
    expect(html).toContain('data-narration-state="idle"');
  });

  it("読み上げ中は「読み上げ」ボタンの中に動く印と「読み上げ中」を出し、下の小さな文字は出さない", () => {
    const step = stepWithNarration();
    const html = renderCaption({ stepSeq: 5, beatIndex: 0, guessedSiteSlug: null }, step, narrationControlProps({
      enabled: true,
      autoAdvance: true,
      playbackState: "playing",
      playbackStateBeatIndex: 0,
    }));
    const toggleTags = [...html.matchAll(/<button[^>]*class="scene-narration-toggle"[^>]*>.*?<\/button>/g)].map((match) => match[0]);
    const narrationTag = toggleTags.find((tag) => tag.includes("読み上げ")) ?? "";

    expect(narrationTag).toContain('aria-pressed="true"');
    expect(narrationTag).toContain("scene-narration-playing-indicator");
    expect(narrationTag).toContain("読み上げ中");
    expect(exactButtonTag(html, "自動で進む")).toContain('aria-pressed="true"');
    expect(html).toContain('data-narration-state="playing"');
    expect(html).not.toContain('class="scene-narration-status"');
  });

  it("前のコマの再生状態は新しいコマでは idle とみなす", () => {
    const step = stepWithNarration();
    const html = renderCaption({ stepSeq: 5, beatIndex: 1, guessedSiteSlug: null }, step, narrationControlProps({
      enabled: true,
      autoAdvance: true,
      playbackState: "ended",
      playbackStateBeatIndex: 0,
    }));

    expect(html).toContain('data-scene-beat-index="1"');
    expect(html).toContain('data-narration-state="idle"');
  });

  it("予想のコマで自動進行の待ち中は、予想の欄に決められた文言を出す", () => {
    const step = stepWithNarration();
    const html = renderCaption({ stepSeq: 5, beatIndex: 0, guessedSiteSlug: null }, step, narrationControlProps({
      enabled: true,
      autoAdvance: true,
      playbackState: "ended",
      playbackStateBeatIndex: 0,
    }));

    expect(html).toContain("6秒後に次へ進みます（選んでも進みます）");
    expect(html).toContain("scene-guess-auto-advance-notice");
  });

  it("再生できなかったときは指定の文言と data-narration-state=error を出す", () => {
    const step = stepWithNarration();
    const html = renderCaption({ stepSeq: 5, beatIndex: 2, guessedSiteSlug: null }, step, narrationControlProps({
      playbackState: "error",
      errorMessage: "音声を再生できませんでした",
    }));

    expect(html).toContain("音声を再生できませんでした");
    expect(html).toContain('data-scene-beat-index="2"');
    expect(html).toContain('data-narration-state="error"');
    expect(html).not.toContain("読み上げ中");
  });

  it("狭い画面のタブの外側に読み上げ操作を置き、どちらのタブでも操作行の上に見えるようにする", () => {
    const step = stepWithProfilesAndReading();
    step.scene!.beats[1].narration = { audio_src: "/audio/scenes/test/scene/beat-02.mp3", duration_s: 11 };

    for (const initialSceneCaptionTab of ["description", "profiles"] as const) {
      const html = renderCaption({ stepSeq: 5, beatIndex: 1, guessedSiteSlug: null }, step, {
        ...profilePropsFor(step),
        ...narrationControlProps(),
        initialSceneCaptionTab,
      });

      expect(html).toContain("scene-caption-mobile-content");
      expect(html.indexOf("scene-caption-mobile-content")).toBeLessThan(html.indexOf("scene-narration-controls"));
      expect(html.indexOf("scene-narration-controls")).toBeLessThan(html.indexOf("scene-caption-controls"));
    }
  });

});

describe("sceneReadingScrollBehavior", () => {
  it("prefers-reduced-motion では smooth にしない", () => {
    expect(sceneReadingScrollBehavior(true)).toBe("auto");
    expect(sceneReadingScrollBehavior(false)).toBe("smooth");
  });
});
