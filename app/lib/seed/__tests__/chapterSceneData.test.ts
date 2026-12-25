import { describe, expect, it } from "vitest";

import { buildPublicScenario } from "../publicScenario";
import type { SeedDataInput } from "../schema";
import { buildSeedSql } from "../sql";
import { validateSeedData } from "../validate";
import { testRegionRegistry } from "./regionFixtures";

type SceneInput = NonNullable<SeedDataInput["steps"][number]["scene"]>;

function validScene(): SceneInput {
  return {
    beats: [
      {
        label: "攻め口の予想",
        claim_type: "interpretation",
        caption: "架空の検証用の問い。どこから入ったと思うか。",
        source_slugs: ["source-primary"],
        camera: { center: [139.7, 35.2], zoom: 12, pitch: 50, bearing: 0 },
        guess: { candidate_site_slugs: ["first-site", "second-site"] },
      },
      {
        label: "史料の答え",
        claim_type: "historical_fact",
        caption: "架空の検証用史料は第一の地点を挙げる。",
        source_slugs: ["source-scene-only"],
        camera: { center: [139.71, 35.21], zoom: 13, pitch: 55, bearing: 20 },
        highlighted_sites: [{ site_slug: "first-site", label: "史料の答え" }],
        reveal: { label: "史料が挙げる口" },
        map_items: {
          movements: [
            {
              side: "attacker",
              label: "検証の進路",
              coordinates: [
                [139.69, 35.2],
                [139.7, 35.21],
                [139.71, 35.21],
              ],
            },
          ],
          units: [
            {
              side: "defender",
              name: "検証の部隊",
              strength: "2万→60余騎",
              state: "fighting",
              coordinates: [139.705, 35.205],
            },
          ],
          battles: [{ coordinates: [139.706, 35.206], label: "検証の戦闘" }],
        },
        profiles: [
          {
            profile_slug: "test-cross-section",
            title: "検証の断面",
            start_label: "西",
            end_label: "東",
            units: [
              {
                side: "defender",
                name: "検証の部隊",
                strength: "1万余騎",
                state: "holding",
                d_m: 500,
              },
            ],
            battles: [{ d_m: 600, label: "検証の戦闘" }],
            ranges: [{ start_d_m: 100, end_d_m: 300, label: "検証の低地" }],
          },
        ],
      },
      {
        label: "地形を見る",
        claim_type: "geographic_observation",
        caption: "架空の検証用データで両側の高まりを見る。",
        source_slugs: ["source-dataset"],
        camera: { center: [139.72, 35.22], zoom: 14, pitch: 60, bearing: -20 },
      },
    ],
  };
}

function inputWithScene(): SeedDataInput {
  return {
    scenario: {
      slug: "scene-test",
      region_slug: "tokyo-bay",
      title: "シーン検証用シナリオ",
      summary: "実在の史実を表さない検証用データ",
      start_year: 1333,
      end_year: 1333,
      default_camera: { center: [139.75, 35.4], zoom: 9 },
    },
    sources: [
      {
        slug: "source-primary",
        title: "架空の一次史料",
        publisher: "検証用出版者",
        url: "https://example.com/primary",
        published: "1900",
        accessed_at: "2026-12-10",
        license: "Public domain",
        kind: "primary",
        citation: "一次史料の引用",
      },
      {
        slug: "source-dataset",
        title: "架空の地形データ",
        publisher: "検証用出版者",
        url: "https://example.com/dataset",
        published: "1901",
        accessed_at: "2026-12-10",
        license: "Public domain",
        kind: "dataset",
        citation: "地形データの引用",
      },
      {
        slug: "source-scene-only",
        title: "コマだけが参照する架空資料",
        publisher: "検証用出版者",
        url: "https://example.com/scene-only",
        published: "1902",
        accessed_at: "2026-12-10",
        license: "Public domain",
        kind: "secondary",
        citation: "コマ資料の引用",
      },
    ],
    sites: [
      {
        slug: "first-site",
        name: "第一の架空地点",
        site_type: "test-type",
        lon: 139.7,
        lat: 35.2,
        location_basis: "estimated",
        description: "実在しない検証用の説明",
        publish_status: "published",
      },
      {
        slug: "second-site",
        name: "第二の架空地点",
        site_type: "test-type",
        lon: 139.8,
        lat: 35.3,
        location_basis: "monument",
        description: "実在しない検証用の説明",
        publish_status: "published",
      },
    ],
    events: [
      {
        slug: "scene-event",
        title: "架空の検証用出来事",
        start_date: "1333",
        end_date: null,
        date_precision: "year",
        japanese_date: null,
        site_slug: null,
        summary: "実在しない検証用の出来事",
        publish_status: "published",
      },
    ],
    steps: [
      {
        seq: 1,
        slug: "scene-chapter",
        event_slug: "scene-event",
        display_year: 1333,
        camera: { center: [139.7, 35.2], zoom: 11 },
        scene: validScene(),
      },
    ],
    claims: [
      {
        entity_type: "site",
        entity_slug: "first-site",
        claim_type: "historical_fact",
        source_slug: "source-primary",
        locator: "p. 1",
        assertion: "第一の架空地点の位置",
        certainty: "confirmed",
        aspect: "location",
      },
      {
        entity_type: "site",
        entity_slug: "second-site",
        claim_type: "historical_fact",
        source_slug: "source-primary",
        locator: "p. 2",
        assertion: "第二の架空地点の位置",
        certainty: "confirmed",
        aspect: "location",
      },
      {
        entity_type: "event",
        entity_slug: "scene-event",
        claim_type: "historical_fact",
        source_slug: "source-primary",
        locator: "p. 3",
        assertion: "架空の出来事の日付",
        certainty: "confirmed",
        aspect: "date",
      },
    ],
  };
}

const testProfileGeometry: readonly (readonly [number, number])[] = [
  [139.69, 35.2],
  [139.71, 35.2],
];

function sceneTerrainProfiles(overrides: Partial<{
  slug: string;
  region_slug: string;
  generated: boolean;
  mode: "cross_section" | "route";
  geometry: readonly (readonly [number, number])[];
}> = {}) {
  return [
    {
      slug: "test-cross-section",
      region_slug: "tokyo-bay",
      generated: true,
      mode: "cross_section" as const,
      geometry: testProfileGeometry,
      ...overrides,
    },
  ];
}

function validateSceneInput(input: unknown, terrainProfiles = sceneTerrainProfiles()) {
  return validateSeedData(input, testRegionRegistry(), { terrainProfiles });
}

function validationMessages(input: unknown, terrainProfiles = sceneTerrainProfiles()): string[] {
  const result = validateSceneInput(input, terrainProfiles);
  expect(result.ok).toBe(false);
  if (result.ok) return [];
  return result.errors.map((error) => `${error.path}: ${error.message}`);
}

describe("chapter scene data", () => {
  it("正しい scene を受け付けて保持する", () => {
    const result = validateSceneInput(inputWithScene());
    expect(result).toMatchObject({ ok: true, errors: [] });
    if (!result.ok) return;
    expect(result.data.steps[0].scene).toEqual(validScene());
  });

  it("正しい reading を受け付けて保持する", () => {
    const input = inputWithScene();
    input.steps[0].scene!.beats[0].reading = {
      text: "高い尾根に囲まれた低地を通る道として読む検証用の解釈。",
      source_slugs: ["source-primary", "source-scene-only"],
      claim_ids: ["KH1-04", "KC4-09"],
    };

    const result = validateSceneInput(input);
    expect(result).toMatchObject({ ok: true, errors: [] });
    if (!result.ok) return;
    expect(result.data.steps[0].scene?.beats[0].reading).toEqual({
      text: "高い尾根に囲まれた低地を通る道として読む検証用の解釈。",
      source_slugs: ["source-primary", "source-scene-only"],
      claim_ids: ["KH1-04", "KC4-09"],
    });
  });

  it("正しい narration を受け付けて保持する", () => {
    const input = inputWithScene();
    input.steps[0].scene!.beats[0].narration = {
      audio_src: "/audio/scenes/scene-test/scene-chapter/beat-01.mp3",
      duration_s: 12.5,
    };

    const result = validateSceneInput(input);
    expect(result).toMatchObject({ ok: true, errors: [] });
    if (!result.ok) return;
    expect(result.data.steps[0].scene?.beats[0].narration).toEqual({
      audio_src: "/audio/scenes/scene-test/scene-chapter/beat-01.mp3",
      duration_s: 12.5,
    });
  });

  it.each([
    "audio/scenes/scene-test/beat-01.mp3",
    "https://example.com/beat-01.mp3",
    "/audio/scenes/scene-test/beat-01.wav",
    "/audio/scenes/scene-test/Beat-01.mp3",
    "/audio/other/scene-test/beat-01.mp3",
  ])("narration の不正なパス %s を日本語で拒否する", (audioSrc) => {
    const input = inputWithScene();
    input.steps[0].scene!.beats[0].narration = { audio_src: audioSrc, duration_s: 12.5 };
    const messages = validationMessages(input);
    expect(
      messages.some(
        (message) =>
          message.startsWith("steps[0].scene.beats[0].narration.audio_src") &&
          message.includes("/audio/scenes/") &&
          message.includes(".mp3"),
      ),
    ).toBe(true);
  });

  it("narration の長さ 0 と 121 を日本語で拒否する", () => {
    const zeroInput = inputWithScene();
    zeroInput.steps[0].scene!.beats[0].narration = {
      audio_src: "/audio/scenes/scene-test/beat-01.mp3",
      duration_s: 0,
    };
    const zeroMessages = validationMessages(zeroInput);
    expect(
      zeroMessages.some(
        (message) => message.startsWith("steps[0].scene.beats[0].narration.duration_s") && message.includes("0 より大きく"),
      ),
    ).toBe(true);

    const longInput = inputWithScene();
    longInput.steps[0].scene!.beats[0].narration = {
      audio_src: "/audio/scenes/scene-test/beat-01.mp3",
      duration_s: 121,
    };
    const longMessages = validationMessages(longInput);
    expect(
      longMessages.some(
        (message) => message.startsWith("steps[0].scene.beats[0].narration.duration_s") && message.includes("120 以下"),
      ),
    ).toBe(true);
  });

  it("narration の未定義の項目を拒否する", () => {
    const input = inputWithScene();
    input.steps[0].scene!.beats[0].narration = {
      audio_src: "/audio/scenes/scene-test/beat-01.mp3",
      duration_s: 12.5,
      note: "余計な項目",
    } as never;
    const messages = validationMessages(input);
    expect(messages.some((message) => message.startsWith("steps[0].scene.beats[0].narration"))).toBe(true);
  });

  it("正しい focus と subtitle を受け付けて保持する", () => {
    const input = inputWithScene();
    input.steps[0].scene!.beats[1].focus = "profile";
    input.steps[0].scene!.beats[1].subtitle = "高い切通と低い浜を見比べる。";

    const result = validateSceneInput(input);
    expect(result).toMatchObject({ ok: true, errors: [] });
    if (!result.ok) return;
    expect(result.data.steps[0].scene?.beats[1].focus).toBe("profile");
    expect(result.data.steps[0].scene?.beats[1].subtitle).toBe("高い切通と低い浜を見比べる。");
  });

  it("focus が map のコマは profiles がなくても受け付ける", () => {
    const input = inputWithScene();
    input.steps[0].scene!.beats[0].focus = "map";
    input.steps[0].scene!.beats[0].subtitle = "地図で進路をたどる。";

    expect(validateSceneInput(input)).toMatchObject({ ok: true, errors: [] });
  });

  it("61 字と空文字の subtitle を日本語で拒否する", () => {
    const longInput = inputWithScene();
    longInput.steps[0].scene!.beats[1].focus = "profile";
    longInput.steps[0].scene!.beats[1].subtitle = "あ".repeat(61);
    const longMessages = validationMessages(longInput);
    expect(
      longMessages.some((message) => message.startsWith("steps[0].scene.beats[1].subtitle") && message.includes("60 字以内")),
    ).toBe(true);

    const emptyInput = inputWithScene();
    emptyInput.steps[0].scene!.beats[1].focus = "profile";
    emptyInput.steps[0].scene!.beats[1].subtitle = "";
    const emptyMessages = validationMessages(emptyInput);
    expect(
      emptyMessages.some((message) => message.startsWith("steps[0].scene.beats[1].subtitle") && message.includes("空文字")),
    ).toBe(true);
  });

  it("不正な focus を日本語で拒否する", () => {
    const input = inputWithScene();
    input.steps[0].scene!.beats[1].focus = "text" as never;
    input.steps[0].scene!.beats[1].subtitle = "検証用の字幕";
    const messages = validationMessages(input);
    expect(
      messages.some((message) => message.startsWith("steps[0].scene.beats[1].focus") && message.includes("map・profile")),
    ).toBe(true);
  });

  it("focus があるのに subtitle が無いコマを日本語で拒否する", () => {
    const input = inputWithScene();
    input.steps[0].scene!.beats[1].focus = "profile";

    const messages = validationMessages(input);
    expect(
      messages.some(
        (message) => message.startsWith("steps[0].scene.beats[1].focus") && message.includes("subtitle"),
      ),
    ).toBe(true);
  });

  it("focus が profile なのに profiles が無いコマを日本語で拒否する", () => {
    const input = inputWithScene();
    input.steps[0].scene!.beats[0].focus = "profile";
    input.steps[0].scene!.beats[0].subtitle = "断面を主役にする。";

    const messages = validationMessages(input);
    expect(
      messages.some(
        (message) => message.startsWith("steps[0].scene.beats[0].focus") && message.includes("profiles"),
      ),
    ).toBe(true);
  });

  it("正しい viewshed を受け付けて保持する", () => {
    const input = inputWithScene();
    input.steps[0].scene!.beats[1].viewshed = {
      slug: "kamakura-ryozen",
      label: "霊山の頂から見える範囲（地形の試算）",
    };

    const result = validateSceneInput(input);
    expect(result).toMatchObject({ ok: true, errors: [] });
    if (!result.ok) return;
    expect(result.data.steps[0].scene?.beats[1].viewshed).toEqual({
      slug: "kamakura-ryozen",
      label: "霊山の頂から見える範囲（地形の試算）",
    });
  });

  it("31 字と空文字の viewshed label を日本語で拒否する", () => {
    const longInput = inputWithScene();
    longInput.steps[0].scene!.beats[1].viewshed = { slug: "kamakura-ryozen", label: "あ".repeat(31) };
    const longMessages = validationMessages(longInput);
    expect(
      longMessages.some(
        (message) => message.startsWith("steps[0].scene.beats[1].viewshed.label") && message.includes("30 字以内"),
      ),
    ).toBe(true);

    const emptyInput = inputWithScene();
    emptyInput.steps[0].scene!.beats[1].viewshed = { slug: "kamakura-ryozen", label: "" };
    const emptyMessages = validationMessages(emptyInput);
    expect(
      emptyMessages.some(
        (message) => message.startsWith("steps[0].scene.beats[1].viewshed.label") && message.includes("空文字"),
      ),
    ).toBe(true);
  });

  it("slug 形式ではない viewshed slug と未定義の項目を拒否する", () => {
    const input = inputWithScene();
    input.steps[0].scene!.beats[1].viewshed = { slug: "Kamakura_Ryozen", label: "検証用の凡例" };
    const messages = validationMessages(input);
    expect(messages.some((message) => message.startsWith("steps[0].scene.beats[1].viewshed.slug") && message.includes("slug"))).toBe(true);

    const extraInput = inputWithScene();
    extraInput.steps[0].scene!.beats[1].viewshed = { slug: "kamakura-ryozen", label: "検証用の凡例", note: "余計な項目" } as never;
    const extraMessages = validationMessages(extraInput);
    expect(extraMessages.some((message) => message.startsWith("steps[0].scene.beats[1].viewshed"))).toBe(true);
  });

  it("reading の空の text と 401 字の text を日本語で拒否する", () => {
    const emptyInput = inputWithScene();
    emptyInput.steps[0].scene!.beats[0].reading = {
      text: "",
      source_slugs: ["source-primary"],
      claim_ids: [],
    };
    const emptyMessages = validationMessages(emptyInput);
    expect(emptyMessages.some((message) => message.startsWith("steps[0].scene.beats[0].reading.text") && message.includes("空文字"))).toBe(true);

    const longInput = inputWithScene();
    longInput.steps[0].scene!.beats[0].reading = {
      text: "あ".repeat(401),
      source_slugs: ["source-primary"],
      claim_ids: [],
    };
    const longMessages = validationMessages(longInput);
    expect(longMessages.some((message) => message.startsWith("steps[0].scene.beats[0].reading.text") && message.includes("400 字以内"))).toBe(true);
  });

  it("reading の出典 0 件・13 件・重複・存在しない slug を日本語で拒否する", () => {
    const emptyInput = inputWithScene();
    emptyInput.steps[0].scene!.beats[0].reading = { text: "検証用の読み", source_slugs: [], claim_ids: [] };
    const emptyMessages = validationMessages(emptyInput);
    expect(emptyMessages.some((message) => message.startsWith("steps[0].scene.beats[0].reading.source_slugs") && message.includes("1 件以上"))).toBe(true);

    const tooManyInput = inputWithScene();
    tooManyInput.steps[0].scene!.beats[0].reading = {
      text: "検証用の読み",
      source_slugs: Array.from({ length: 13 }, () => "source-primary"),
      claim_ids: [],
    };
    const tooManyMessages = validationMessages(tooManyInput);
    expect(tooManyMessages.some((message) => message.startsWith("steps[0].scene.beats[0].reading.source_slugs") && message.includes("12 件以内"))).toBe(true);

    const duplicateInput = inputWithScene();
    duplicateInput.steps[0].scene!.beats[0].reading = {
      text: "検証用の読み",
      source_slugs: ["source-primary", "source-primary"],
      claim_ids: [],
    };
    const duplicateMessages = validationMessages(duplicateInput);
    expect(
      duplicateMessages.some((message) => message.startsWith("steps[0].scene.beats[0].reading.source_slugs[1]") && message.includes("重複")),
    ).toBe(true);

    const missingInput = inputWithScene();
    missingInput.steps[0].scene!.beats[0].reading = {
      text: "検証用の読み",
      source_slugs: ["missing-source"],
      claim_ids: [],
    };
    const missingMessages = validationMessages(missingInput);
    expect(
      missingMessages.some((message) => message.startsWith("steps[0].scene.beats[0].reading.source_slugs[0]") && message.includes("存在しません")),
    ).toBe(true);
  });

  it("reading の claim_ids の形式違い・17 件・重複を日本語で拒否する", () => {
    const invalidInput = inputWithScene();
    invalidInput.steps[0].scene!.beats[0].reading = {
      text: "検証用の読み",
      source_slugs: ["source-primary"],
      claim_ids: ["kh1-04"],
    };
    const invalidMessages = validationMessages(invalidInput);
    expect(
      invalidMessages.some((message) => message.startsWith("steps[0].scene.beats[0].reading.claim_ids[0]") && message.includes("形式")),
    ).toBe(true);

    const tooManyInput = inputWithScene();
    tooManyInput.steps[0].scene!.beats[0].reading = {
      text: "検証用の読み",
      source_slugs: ["source-primary"],
      claim_ids: Array.from({ length: 17 }, (_, index) => `KH1-${String(index + 1).padStart(2, "0")}`),
    };
    const tooManyMessages = validationMessages(tooManyInput);
    expect(tooManyMessages.some((message) => message.startsWith("steps[0].scene.beats[0].reading.claim_ids") && message.includes("16 件以内"))).toBe(true);

    const duplicateInput = inputWithScene();
    duplicateInput.steps[0].scene!.beats[0].reading = {
      text: "検証用の読み",
      source_slugs: ["source-primary"],
      claim_ids: ["KH1-04", "KH1-04"],
    };
    const duplicateMessages = validationMessages(duplicateInput);
    expect(
      duplicateMessages.some((message) => message.startsWith("steps[0].scene.beats[0].reading.claim_ids[1]") && message.includes("重複")),
    ).toBe(true);
  });

  it("reading の未定義の項目を拒否する", () => {
    const input = inputWithScene();
    input.steps[0].scene!.beats[0].reading = {
      text: "検証用の読み",
      source_slugs: ["source-primary"],
      claim_ids: [],
      note: "余計な項目",
    } as never;
    const messages = validationMessages(input);
    expect(messages.some((message) => message.startsWith("steps[0].scene.beats[0].reading") && message.includes("Unrecognized key"))).toBe(true);
  });

  it("存在しない出典をコマから参照することを日本語で拒否する", () => {
    const input = inputWithScene();
    input.steps[0].scene!.beats[0].source_slugs = ["missing-source"];
    const messages = validationMessages(input);
    expect(messages.some((message) => message.startsWith("steps[0].scene.beats[0].source_slugs[0]") && message.includes("出典"))).toBe(true);
  });

  it("存在しない史跡をコマで強調することを日本語で拒否する", () => {
    const input = inputWithScene();
    input.steps[0].scene!.beats[1].highlighted_sites = [{ site_slug: "missing-site", label: "missing" }];
    const messages = validationMessages(input);
    expect(
      messages.some((message) => message.startsWith("steps[0].scene.beats[1].highlighted_sites[0].site_slug") && message.includes("存在しません")),
    ).toBe(true);
  });

  it("max_bounds 外のコマのカメラを拒否する", () => {
    const input = inputWithScene();
    input.steps[0].scene!.beats[2].camera.center = [141, 35.2];
    const messages = validationMessages(input);
    expect(messages.some((message) => message.startsWith("steps[0].scene.beats[2].camera.center") && message.includes("地図範囲"))).toBe(true);
  });

  it("guess のコマが 2 件あるシーンを拒否する", () => {
    const input = inputWithScene();
    input.steps[0].scene!.beats[2].guess = { candidate_site_slugs: ["first-site", "second-site"] };
    const messages = validationMessages(input);
    expect(messages.some((message) => message.startsWith("steps[0].scene.beats[2].guess") && message.includes("1 件まで"))).toBe(true);
  });

  it("highlighted_sites を持つ guess のコマを拒否する", () => {
    const input = inputWithScene();
    input.steps[0].scene!.beats[0].highlighted_sites = [{ site_slug: "first-site", label: "予想と重複" }];
    const messages = validationMessages(input);
    expect(messages.some((message) => message.startsWith("steps[0].scene.beats[0].guess") && message.includes("highlighted_sites"))).toBe(true);
  });

  it("前に guess のコマが無い reveal を拒否する", () => {
    const input = inputWithScene();
    delete input.steps[0].scene!.beats[0].guess;
    const messages = validationMessages(input);
    expect(messages.some((message) => message.startsWith("steps[0].scene.beats[1].reveal") && message.includes("guess"))).toBe(true);
  });

  it("highlighted_sites の無い reveal を拒否する", () => {
    const input = inputWithScene();
    delete input.steps[0].scene!.beats[1].highlighted_sites;
    const messages = validationMessages(input);
    expect(messages.some((message) => message.startsWith("steps[0].scene.beats[1].reveal") && message.includes("highlighted_sites"))).toBe(true);
  });

  it("dataset の出典を含まない geographic_observation のコマを拒否する", () => {
    const input = inputWithScene();
    input.steps[0].scene!.beats[2].source_slugs = ["source-primary"];
    const messages = validationMessages(input);
    expect(messages.some((message) => message.startsWith("steps[0].scene.beats[2].source_slugs") && message.includes("dataset"))).toBe(true);
  });

  it("141 字以上の caption を拒否する", () => {
    const input = inputWithScene();
    input.steps[0].scene!.beats[0].caption = "あ".repeat(141);
    const messages = validationMessages(input);
    expect(messages.some((message) => message.startsWith("steps[0].scene.beats[0].caption") && message.includes("140"))).toBe(true);
  });

  it("published のシナリオで draft の史跡をコマで強調することを拒否する", () => {
    const input = inputWithScene();
    input.scenario.publish_status = "published";
    input.sites[0].publish_status = "draft";
    const messages = validationMessages(input);
    expect(
      messages.some((message) => message.startsWith("steps[0].scene.beats[1].highlighted_sites[0].site_slug") && message.includes("published")),
    ).toBe(true);
  });

  it("コマ内で重複する出典と予想候補を拒否する", () => {
    const input = inputWithScene();
    input.steps[0].scene!.beats[0].source_slugs = ["source-primary", "source-primary"];
    input.steps[0].scene!.beats[0].guess = { candidate_site_slugs: ["first-site", "first-site"] };
    const messages = validationMessages(input);
    expect(messages.some((message) => message.startsWith("steps[0].scene.beats[0].source_slugs[1]") && message.includes("重複"))).toBe(true);
    expect(
      messages.some((message) => message.startsWith("steps[0].scene.beats[0].guess.candidate_site_slugs[1]") && message.includes("重複")),
    ).toBe(true);
  });

  it("max_bounds 外の進路・部隊・戦闘の座標をそれぞれ拒否する", () => {
    const movementInput = inputWithScene();
    movementInput.steps[0].scene!.beats[1].map_items!.movements![0].coordinates[1] = [141, 35.2];
    const movementMessages = validationMessages(movementInput);
    expect(
      movementMessages.some(
        (message) => message.startsWith("steps[0].scene.beats[1].map_items.movements[0].coordinates[1]") && message.includes("地図範囲"),
      ),
    ).toBe(true);

    const unitInput = inputWithScene();
    unitInput.steps[0].scene!.beats[1].map_items!.units![0].coordinates = [141, 35.2];
    const unitMessages = validationMessages(unitInput);
    expect(
      unitMessages.some((message) => message.startsWith("steps[0].scene.beats[1].map_items.units[0].coordinates") && message.includes("地図範囲")),
    ).toBe(true);

    const battleInput = inputWithScene();
    battleInput.steps[0].scene!.beats[1].map_items!.battles![0].coordinates = [141, 35.2];
    const battleMessages = validationMessages(battleInput);
    expect(
      battleMessages.some(
        (message) => message.startsWith("steps[0].scene.beats[1].map_items.battles[0].coordinates") && message.includes("地図範囲"),
      ),
    ).toBe(true);
  });

  it("1 点だけの進路と 21 点の進路を拒否する", () => {
    const onePointInput = inputWithScene();
    onePointInput.steps[0].scene!.beats[1].map_items!.movements![0].coordinates = [[139.7, 35.2]];
    const onePointMessages = validationMessages(onePointInput);
    expect(
      onePointMessages.some((message) => message.startsWith("steps[0].scene.beats[1].map_items.movements[0].coordinates") && message.includes("2 点以上")),
    ).toBe(true);

    const tooManyInput = inputWithScene();
    tooManyInput.steps[0].scene!.beats[1].map_items!.movements![0].coordinates = Array.from({ length: 21 }, (_, index) => [
      139.7 + index * 0.001,
      35.2,
    ]);
    const tooManyMessages = validationMessages(tooManyInput);
    expect(
      tooManyMessages.some((message) => message.startsWith("steps[0].scene.beats[1].map_items.movements[0].coordinates") && message.includes("20 点以内")),
    ).toBe(true);
  });

  it("進路の隣り合う同じ点を拒否する", () => {
    const input = inputWithScene();
    input.steps[0].scene!.beats[1].map_items!.movements![0].coordinates = [
      [139.7, 35.2],
      [139.7, 35.2],
      [139.71, 35.21],
    ];
    const messages = validationMessages(input);
    expect(
      messages.some(
        (message) => message.startsWith("steps[0].scene.beats[1].map_items.movements[0].coordinates[1]") && message.includes("隣接する座標"),
      ),
    ).toBe(true);
  });

  it("空の map_items を拒否する", () => {
    const emptyObjectInput = inputWithScene();
    emptyObjectInput.steps[0].scene!.beats[1].map_items = {};
    const emptyObjectMessages = validationMessages(emptyObjectInput);
    expect(
      emptyObjectMessages.some((message) => message.startsWith("steps[0].scene.beats[1].map_items") && message.includes("1 件以上")),
    ).toBe(true);

    const emptyArraysInput = inputWithScene();
    emptyArraysInput.steps[0].scene!.beats[1].map_items = { movements: [], units: [], battles: [] };
    const emptyArraysMessages = validationMessages(emptyArraysInput);
    expect(
      emptyArraysMessages.some((message) => message.startsWith("steps[0].scene.beats[1].map_items") && message.includes("1 件以上")),
    ).toBe(true);
  });

  it("長すぎる進路 label・部隊 name・strength・戦闘 label を拒否する", () => {
    const input = inputWithScene();
    input.steps[0].scene!.beats[1].map_items!.movements![0].label = "あ".repeat(25);
    input.steps[0].scene!.beats[1].map_items!.units![0].name = "い".repeat(21);
    input.steps[0].scene!.beats[1].map_items!.units![0].strength = "う".repeat(17);
    input.steps[0].scene!.beats[1].map_items!.battles![0].label = "え".repeat(17);
    const messages = validationMessages(input);
    expect(messages.some((message) => message.startsWith("steps[0].scene.beats[1].map_items.movements[0].label") && message.includes("24 字以内"))).toBe(true);
    expect(messages.some((message) => message.startsWith("steps[0].scene.beats[1].map_items.units[0].name") && message.includes("20 字以内"))).toBe(true);
    expect(messages.some((message) => message.startsWith("steps[0].scene.beats[1].map_items.units[0].strength") && message.includes("16 字以内"))).toBe(true);
    expect(messages.some((message) => message.startsWith("steps[0].scene.beats[1].map_items.battles[0].label") && message.includes("16 字以内"))).toBe(true);
  });

  it("不正な side と state を日本語で拒否する", () => {
    const input = inputWithScene();
    input.steps[0].scene!.beats[1].map_items!.movements![0].side = "east" as never;
    input.steps[0].scene!.beats[1].map_items!.units![0].state = "waiting" as never;
    const messages = validationMessages(input);
    expect(messages.some((message) => message.startsWith("steps[0].scene.beats[1].map_items.movements[0].side") && message.includes("attacker"))).toBe(true);
    expect(messages.some((message) => message.startsWith("steps[0].scene.beats[1].map_items.units[0].state") && message.includes("advancing"))).toBe(true);
  });

  it("存在しない断面・別地域の断面・route 断面をコマの profiles で拒否する", () => {
    const missingInput = inputWithScene();
    missingInput.steps[0].scene!.beats[1].profiles![0].profile_slug = "missing-profile";
    const missingMessages = validationMessages(missingInput);
    expect(
      missingMessages.some(
        (message) => message.startsWith("steps[0].scene.beats[1].profiles[0].profile_slug") && message.includes("登録されていません"),
      ),
    ).toBe(true);

    const regionMessages = validationMessages(inputWithScene(), sceneTerrainProfiles({ region_slug: "kyoto" }));
    expect(
      regionMessages.some(
        (message) => message.startsWith("steps[0].scene.beats[1].profiles[0].profile_slug") && message.includes("地域"),
      ),
    ).toBe(true);

    const routeMessages = validationMessages(inputWithScene(), sceneTerrainProfiles({ mode: "route" }));
    expect(
      routeMessages.some(
        (message) => message.startsWith("steps[0].scene.beats[1].profiles[0].profile_slug") && message.includes("route 断面"),
      ),
    ).toBe(true);
  });

  it("負の d_m と断面の全長を超える d_m を部隊・戦闘・範囲で拒否する", () => {
    const negativeInput = inputWithScene();
    negativeInput.steps[0].scene!.beats[1].profiles![0].units![0].d_m = -1;
    negativeInput.steps[0].scene!.beats[1].profiles![0].battles![0].d_m = -1;
    negativeInput.steps[0].scene!.beats[1].profiles![0].ranges![0].start_d_m = -1;
    const negativeMessages = validationMessages(negativeInput);
    expect(negativeMessages.some((message) => message.includes("units[0].d_m") && message.includes("0 以上"))).toBe(true);
    expect(negativeMessages.some((message) => message.includes("battles[0].d_m") && message.includes("0 以上"))).toBe(true);
    expect(negativeMessages.some((message) => message.includes("ranges[0].start_d_m") && message.includes("0 以上"))).toBe(true);

    const tooFarInput = inputWithScene();
    tooFarInput.steps[0].scene!.beats[1].profiles![0].units![0].d_m = 5000;
    tooFarInput.steps[0].scene!.beats[1].profiles![0].battles![0].d_m = 5000;
    tooFarInput.steps[0].scene!.beats[1].profiles![0].ranges![0].end_d_m = 5000;
    const tooFarMessages = validationMessages(tooFarInput);
    expect(
      tooFarMessages.some((message) => message.startsWith("steps[0].scene.beats[1].profiles[0].units[0].d_m") && message.includes("全長")),
    ).toBe(true);
    expect(
      tooFarMessages.some((message) => message.startsWith("steps[0].scene.beats[1].profiles[0].battles[0].d_m") && message.includes("全長")),
    ).toBe(true);
    expect(
      tooFarMessages.some((message) => message.startsWith("steps[0].scene.beats[1].profiles[0].ranges[0].end_d_m") && message.includes("全長")),
    ).toBe(true);
  });

  it("範囲の start_d_m が end_d_m 以上の profiles を拒否する", () => {
    const input = inputWithScene();
    input.steps[0].scene!.beats[1].profiles![0].ranges![0].start_d_m = 300;
    input.steps[0].scene!.beats[1].profiles![0].ranges![0].end_d_m = 300;
    const messages = validationMessages(input);
    expect(
      messages.some((message) => message.startsWith("steps[0].scene.beats[1].profiles[0].ranges[0].start_d_m") && message.includes("end_d_m")),
    ).toBe(true);
  });

  it("同じコマで同じ断面の重複と 4 件以上の profiles を拒否する", () => {
    const duplicateInput = inputWithScene();
    const profile = duplicateInput.steps[0].scene!.beats[1].profiles![0];
    duplicateInput.steps[0].scene!.beats[1].profiles!.push({ ...profile, title: "重複した断面" });
    const duplicateMessages = validationMessages(duplicateInput);
    expect(
      duplicateMessages.some((message) => message.startsWith("steps[0].scene.beats[1].profiles[1].profile_slug") && message.includes("重複")),
    ).toBe(true);

    const tooManyInput = inputWithScene();
    const first = tooManyInput.steps[0].scene!.beats[1].profiles![0];
    tooManyInput.steps[0].scene!.beats[1].profiles = [1, 2, 3, 4].map((index) => ({
      ...first,
      title: `断面${index}`,
    }));
    const tooManyMessages = validationMessages(tooManyInput);
    expect(tooManyMessages.some((message) => message.includes("profiles") && message.includes("3 件以内"))).toBe(true);
  });

  it("units・battles・ranges がすべて空の断面を拒否する", () => {
    const input = inputWithScene();
    input.steps[0].scene!.beats[1].profiles![0].units = [];
    input.steps[0].scene!.beats[1].profiles![0].battles = [];
    input.steps[0].scene!.beats[1].profiles![0].ranges = [];
    const messages = validationMessages(input);
    expect(
      messages.some((message) => message.startsWith("steps[0].scene.beats[1].profiles[0]") && message.includes("1 件以上")),
    ).toBe(true);
  });

  it("長すぎる profiles の文字列と不正な side・state を日本語で拒否する", () => {
    const input = inputWithScene();
    const profile = input.steps[0].scene!.beats[1].profiles![0];
    profile.title = "あ".repeat(25);
    profile.start_label = "い".repeat(13);
    profile.end_label = "う".repeat(13);
    profile.units![0].name = "え".repeat(21);
    profile.units![0].strength = "お".repeat(17);
    profile.battles![0].label = "か".repeat(17);
    profile.ranges![0].label = "き".repeat(25);
    const messages = validationMessages(input);
    expect(messages.some((message) => message.includes("profiles[0].title") && message.includes("24 字以内"))).toBe(true);
    expect(messages.some((message) => message.includes("profiles[0].start_label") && message.includes("12 字以内"))).toBe(true);
    expect(messages.some((message) => message.includes("profiles[0].end_label") && message.includes("12 字以内"))).toBe(true);
    expect(messages.some((message) => message.includes("profiles[0].units[0].name") && message.includes("20 字以内"))).toBe(true);
    expect(messages.some((message) => message.includes("profiles[0].units[0].strength") && message.includes("16 字以内"))).toBe(true);
    expect(messages.some((message) => message.includes("profiles[0].battles[0].label") && message.includes("16 字以内"))).toBe(true);
    expect(messages.some((message) => message.includes("profiles[0].ranges[0].label") && message.includes("24 字以内"))).toBe(true);

    const invalidEnumInput = inputWithScene();
    invalidEnumInput.steps[0].scene!.beats[1].profiles![0].units![0].side = "east" as never;
    invalidEnumInput.steps[0].scene!.beats[1].profiles![0].units![0].state = "waiting" as never;
    const invalidEnumMessages = validationMessages(invalidEnumInput);
    expect(invalidEnumMessages.some((message) => message.includes("profiles[0].units[0].side") && message.includes("attacker"))).toBe(true);
    expect(invalidEnumMessages.some((message) => message.includes("profiles[0].units[0].state") && message.includes("advancing"))).toBe(true);
  });

  it("公開 JSON に scene を残し、コマだけが参照する出典を sources に含める", () => {
    const result = validateSceneInput(inputWithScene());
    if (!result.ok) throw new Error(`fixture must validate: ${JSON.stringify(result.errors)}`);
    const publicScenario = buildPublicScenario(result.data);

    expect(publicScenario.steps[0].scene).toEqual(validScene());
    expect(publicScenario.sources.some((source) => source.slug === "source-scene-only")).toBe(true);
    expect(validateSeedData(publicScenario, testRegionRegistry(), { terrainProfiles: sceneTerrainProfiles() }).ok).toBe(true);
  });

  it("SQL の章 JSON に scene を入れる", () => {
    const result = validateSceneInput(inputWithScene());
    if (!result.ok) throw new Error(`fixture must validate: ${JSON.stringify(result.errors)}`);
    const sql = buildSeedSql(result.data);
    expect(sql).toContain('\"scene\":{\"beats\"');
    expect(sql).toContain('\"candidate_site_slugs\"');
    expect(sql).toContain('\"reveal\":{\"label\":\"史料が挙げる口\"}');
    expect(sql).toContain('\"profiles\":[{\"profile_slug\":\"test-cross-section\"');
  });
});
