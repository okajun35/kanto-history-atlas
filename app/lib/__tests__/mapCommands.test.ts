import { describe, expect, it, vi } from "vitest";

import regionsJson from "../../data/regions.json";
import { parseTextToCommands } from "../commandParser";
import { validateRegionRegistry, type Region } from "../history/regions";
import { MapController, validateMapCommand, type MapCommandValidationContext } from "../mapCommands";
import type { SeedData } from "../seed/schema";

const regionValidation = validateRegionRegistry(regionsJson);
if (!regionValidation.ok) throw new Error("regions.json must be valid for command tests");
const allRegions = regionValidation.data.regions;
const tokyoBayRegion = allRegions.find((region) => region.slug === "tokyo-bay") as Region;
const kamakuraRegion = allRegions.find((region) => region.slug === "kamakura") as Region;

function commandContext(region: Region = tokyoBayRegion): MapCommandValidationContext {
  return {
    layerIds: region.layer_ids,
    cameraPresets: region.camera_presets.map((preset) => preset.id),
    regionSlugs: allRegions.map((candidate) => candidate.slug),
  };
}

function parserOptions(scenario?: SeedData, region: Region = tokyoBayRegion) {
  return { scenario, region, regions: allRegions };
}

describe("parseTextToCommands", () => {
  it("海岸線の表示を set_layers コマンドに変換する", () => {
    expect(parseTextToCommands("海岸線を表示して", parserOptions())).toMatchObject({
      matched: true,
      commands: [
        {
          name: "set_layers",
          args: { layer_ids: ["edo-coast"], enabled: true },
        },
      ],
    });
  });

  it("海岸線を消す指示を enabled false に変換する", () => {
    const result = parseTextToCommands("海岸線を消して", parserOptions());
    expect(result.matched).toBe(true);
    expect(result.commands).toEqual([
      {
        name: "set_layers",
        args: { layer_ids: ["edo-coast"], enabled: false },
      },
    ]);
  });

  it("複数レイヤーを 1 つの set_layers コマンドにまとめる", () => {
    const result = parseTextToCommands("街道と海岸線を非表示にして", parserOptions());
    expect(result.commands).toEqual([
      {
        name: "set_layers",
        args: { layer_ids: ["edo-coast", "edo-roads"], enabled: false },
      },
    ]);
  });


  it("地域に応じて「街道」を江戸湾の edo-roads と歴史街道レイヤーに使い分ける", () => {
    expect(parseTextToCommands("街道を表示して", parserOptions(undefined, tokyoBayRegion)).commands).toEqual([
      {
        name: "set_layers",
        args: { layer_ids: ["edo-roads"], enabled: true },
      },
    ]);
    expect(parseTextToCommands("歴史街道を表示して", parserOptions(undefined, tokyoBayRegion)).commands).toEqual([
      {
        name: "set_layers",
        args: { layer_ids: ["edo-roads"], enabled: true },
      },
    ]);
    expect(parseTextToCommands("街道を表示して", parserOptions(undefined, kamakuraRegion)).commands).toEqual([
      {
        name: "set_layers",
        args: { layer_ids: ["historical-roads"], enabled: true },
      },
    ]);
    expect(parseTextToCommands("歴史街道を消して", parserOptions(undefined, kamakuraRegion)).commands).toEqual([
      {
        name: "set_layers",
        args: { layer_ids: ["historical-roads"], enabled: false },
      },
    ]);
  });

  it("陰影と地形の語を hillshade レイヤーに対応づける", () => {
    expect(parseTextToCommands("陰影を出して", parserOptions()).commands[0]).toEqual({
      name: "set_layers",
      args: { layer_ids: ["hillshade"], enabled: true },
    });
    expect(parseTextToCommands("地形を消して", parserOptions()).commands[0]).toEqual({
      name: "set_layers",
      args: { layer_ids: ["hillshade"], enabled: false },
    });
  });

  it("東京湾と関東の指示をカメラプリセットに変換する", () => {
    expect(parseTextToCommands("東京湾を見せて", parserOptions()).commands).toEqual([
      { name: "fly_to_preset", args: { preset: "tokyo-bay" } },
    ]);
    expect(parseTextToCommands("関東全体を表示して", parserOptions()).commands).toEqual([
      { name: "fly_to_preset", args: { preset: "kanto" } },
    ]);
  });

  it("レイヤー操作とカメラ操作が混在する文字列を両方のコマンドに変換する", () => {
    const result = parseTextToCommands("海岸線を表示して東京湾へ移動", parserOptions());
    expect(result.commands).toEqual([
      {
        name: "set_layers",
        args: { layer_ids: ["edo-coast"], enabled: true },
      },
      { name: "fly_to_preset", args: { preset: "tokyo-bay" } },
    ]);
  });

  it("対応しない文字列では何も実行せず例を返す", () => {
    const result = parseTextToCommands("鎌倉時代の解説をして", parserOptions());
    expect(result.matched).toBe(false);
    expect(result.commands).toEqual([]);
    expect(result.message).toContain("海岸線を表示して");
    expect(result.message).toContain("東京湾を見せて");
  });
});

describe("validateMapCommand", () => {
  it("正しい set_layers コマンドを受理する", () => {
    const result = validateMapCommand({
      name: "set_layers",
      args: { layer_ids: ["hillshade", "edo-coast", "edo-roads"], enabled: true },
    });
    expect(result).toMatchObject({ ok: true });
  });

  it("正しい fly_to_preset コマンドを受理する", () => {
    expect(
      validateMapCommand({ name: "fly_to_preset", args: { preset: "kanto" } }, commandContext()),
    ).toMatchObject({ ok: true });
  });

  it("許可リストにないコマンド名を拒否する", () => {
    const result = validateMapCommand({ name: "execute_sql", args: {} });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toContain("許可されていないコマンド");
  });

  it("不正なレイヤー ID を拒否する", () => {
    const result = validateMapCommand({
      name: "set_layers",
      args: { layer_ids: ["edo-coast", "secret-layer"], enabled: true },
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toContain("secret-layer");
  });

  it("空または重複した layer_ids を拒否する", () => {
    expect(
      validateMapCommand({ name: "set_layers", args: { layer_ids: [], enabled: true } }).ok,
    ).toBe(false);
    expect(
      validateMapCommand({
        name: "set_layers",
        args: { layer_ids: ["edo-coast", "edo-coast"], enabled: true },
      }).ok,
    ).toBe(false);
  });

  it("historical-roads は地域で許可されているときだけ受理する", () => {
    expect(
      validateMapCommand(
        { name: "set_layers", args: { layer_ids: ["historical-roads"], enabled: true } },
        commandContext(kamakuraRegion),
      ).ok,
    ).toBe(true);
    expect(
      validateMapCommand(
        { name: "set_layers", args: { layer_ids: ["historical-roads"], enabled: true } },
        commandContext(tokyoBayRegion),
      ).ok,
    ).toBe(false);
  });

  it("enabled が boolean でない入力を拒否する", () => {
    expect(
      validateMapCommand({
        name: "set_layers",
        args: { layer_ids: ["edo-coast"], enabled: "true" },
      }).ok,
    ).toBe(false);
  });

  it("不正なカメラプリセットを拒否する", () => {
    const result = validateMapCommand(
      {
        name: "fly_to_preset",
        args: { preset: "edo-castle" },
      },
      commandContext(),
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toContain("edo-castle");
  });

  it("余分なプロパティやオブジェクトでない入力を拒否する", () => {
    expect(
      validateMapCommand({
        name: "fly_to_preset",
        args: { preset: "kanto", zoom: 12 },
      }).ok,
    ).toBe(false);
    expect(validateMapCommand(null).ok).toBe(false);
    expect(validateMapCommand([]).ok).toBe(false);
  });
});

describe("MapController", () => {
  it("検証済みコマンドだけをアクションへ渡す", () => {
    const actions = {
      setLayers: vi.fn(),
      flyToPreset: vi.fn(),
    };
    const controller = new MapController(actions, commandContext());

    expect(
      controller.execute({
        name: "set_layers",
        args: { layer_ids: ["edo-roads"], enabled: false },
      }),
    ).toMatchObject({ status: "executed" });
    expect(actions.setLayers).toHaveBeenCalledWith(["edo-roads"], false);

    expect(controller.execute({ name: "fly_to_preset", args: { preset: "tokyo-bay" } })).toMatchObject({
      status: "executed",
    });
    expect(actions.flyToPreset).toHaveBeenCalledWith("tokyo-bay");
  });

  it("不正なコマンドは実行せず理由を返す", () => {
    const actions = {
      setLayers: vi.fn(),
      flyToPreset: vi.fn(),
    };
    const controller = new MapController(actions);
    const result = controller.execute({ name: "drop_table", args: {} });

    expect(result.status).toBe("rejected");
    expect(actions.setLayers).not.toHaveBeenCalled();
    expect(actions.flyToPreset).not.toHaveBeenCalled();
    if (result.status === "rejected") expect(result.reason).toContain("許可されていないコマンド");
  });
});

function parserScenario(): SeedData {
  return {
    scenario: {
      slug: "command-test",
      region_slug: "tokyo-bay",
      title: "コマンドテスト用シナリオ",
      summary: "実在の史実を表さない fixture",
      start_year: 1853,
      end_year: 1854,
      default_camera: { center: [139.75, 35.4], zoom: 9 },
    },
    sources: [],
    sites: [
      {
        slug: "perry-landing-monument",
        name: "ペリー上陸記念碑（ペリー公園）",
        site_type: "monument",
        lon: 139.712,
        lat: 35.224,
        location_basis: "monument",
        description: "",
        publish_status: "published",
      },
      {
        slug: "uraga-bugyosho-site",
        name: "浦賀奉行所跡",
        site_type: "magistrate_office",
        lon: 139.719,
        lat: 35.236,
        location_basis: "ruins",
        description: "",
        publish_status: "published",
      },
      {
        slug: "uraga-tomyodo",
        name: "燈明堂（浦賀）",
        site_type: "lighthouse",
        lon: 139.729,
        lat: 35.232,
        location_basis: "reconstructed",
        description: "",
        publish_status: "published",
      },
      {
        slug: "shinagawa-daiba-3",
        name: "品川台場（第三台場）",
        site_type: "battery",
        lon: 139.772,
        lat: 35.633,
        location_basis: "original_site",
        description: "",
        publish_status: "published",
      },
      {
        slug: "shinagawa-daiba-6",
        name: "品川台場（第六台場）",
        site_type: "battery",
        lon: 139.766,
        lat: 35.633,
        location_basis: "original_site",
        description: "",
        publish_status: "published",
      },
      {
        slug: "yokohama-treaty-site",
        name: "日米和親条約締結の地（横浜開港資料館）",
        site_type: "treaty_site",
        lon: 139.644,
        lat: 35.447,
        location_basis: "original_site",
        description: "",
        publish_status: "published",
      },
    ],
    events: [
      {
        slug: "kurihama-landing",
        title: "久里浜に上陸し、大統領の国書を渡す",
        start_date: "1853-07-14",
        end_date: null,
        date_precision: "day",
        japanese_date: null,
        site_slug: "perry-landing-monument",
        parent_event_slug: null,
        summary: "",
        publish_status: "published",
      },
      {
        slug: "daiba-construction",
        title: "品川台場の築造が始まる",
        start_date: "1853",
        end_date: null,
        date_precision: "year",
        japanese_date: null,
        site_slug: "shinagawa-daiba-3",
        parent_event_slug: null,
        summary: "",
        publish_status: "published",
      },
      {
        slug: "treaty",
        title: "横浜で日米和親条約を締結",
        start_date: "1854-03-31",
        end_date: null,
        date_precision: "day",
        japanese_date: null,
        site_slug: "yokohama-treaty-site",
        parent_event_slug: null,
        summary: "",
        publish_status: "published",
      },
    ],
    steps: [
      { seq: 1, event_slug: "kurihama-landing", display_year: 1853, camera: { center: [139.712, 35.224], zoom: 13 } },
      { seq: 2, event_slug: "daiba-construction", display_year: 1853, camera: { center: [139.772, 35.633], zoom: 13 } },
      { seq: 3, event_slug: "treaty", display_year: 1854, camera: { center: [139.644, 35.447], zoom: 14 } },
    ],
    claims: [],
  };
}

describe("parseTextToCommands の再生・シナリオ操作", () => {
  it.each([
    ["再生して", "play"],
    ["始めて", "play"],
    ["止めて", "pause"],
    ["一時停止して", "pause"],
    ["次へ", "next"],
    ["次", "next"],
    ["前へ", "prev"],
    ["戻って", "prev"],
  ] as const)("%s を playback %s に変換する", (text, action) => {
    const result = parseTextToCommands(text);
    expect(result.commands).toEqual([{ name: "control_playback", args: { action } }]);
  });

  it("レイヤー名を含む「止めて」は再生停止ではなくレイヤー操作として解釈する", () => {
    const result = parseTextToCommands("海岸線の表示を止めて", parserOptions());
    expect(result.commands).toEqual([
      {
        name: "set_layers",
        args: { layer_ids: ["edo-coast"], enabled: false },
      },
    ]);
  });

  it("史跡レイヤーの表示切替を解釈する", () => {
    expect(parseTextToCommands("史跡を消して", parserOptions()).commands).toEqual([
      {
        name: "set_layers",
        args: { layer_ids: ["sites"], enabled: false },
      },
    ]);
  });

  it.each([
    ["浦賀奉行所", "uraga-bugyosho-site"],
    ["久里浜", "perry-landing-monument"],
    ["ペリー", "perry-landing-monument"],
    ["燈明堂", "uraga-tomyodo"],
    ["第三台場", "shinagawa-daiba-3"],
    ["第六台場", "shinagawa-daiba-6"],
    ["台場", "shinagawa-daiba-3"],
    ["条約", "yokohama-treaty-site"],
    ["横浜", "yokohama-treaty-site"],
  ] as const)("%s を対応する史跡への focus_site に変換する", (keyword, siteSlug) => {
    const result = parseTextToCommands(`${keyword}を見せて`, parserOptions(parserScenario()));
    expect(result.commands).toContainEqual({ name: "focus_site", args: { site_slug: siteSlug } });
  });

  it("史跡に対応する出来事がある場合は先にその step を選ぶ", () => {
    const result = parseTextToCommands("久里浜を見せて", parserOptions(parserScenario()));
    expect(result.commands).toEqual([
      { name: "select_step", args: { seq: 1 } },
      { name: "focus_site", args: { site_slug: "perry-landing-monument" } },
    ]);
  });

  it("条約の語では条約締結の step と史跡の両方を選ぶ", () => {
    const result = parseTextToCommands("条約を見せて", parserOptions(parserScenario()));
    expect(result.commands).toEqual([
      { name: "select_step", args: { seq: 3 } },
      { name: "focus_site", args: { site_slug: "yokohama-treaty-site" } },
    ]);
  });

  it("西暦年から最初に一致する step を選ぶ", () => {
    const result = parseTextToCommands("1854年を表示して", parserOptions(parserScenario()));
    expect(result.commands).toContainEqual({ name: "select_step", args: { seq: 3 } });
  });


  it("出来事を持たない章があっても史跡名と年の解釈を続行する", () => {
    const scenario = parserScenario();
    scenario.steps.push({ seq: 4, slug: "terrain-only", event_slug: null, display_year: 1854, camera: { center: [139.7, 35.3], zoom: 9 } });
    const result = parseTextToCommands("久里浜を見せて", parserOptions(scenario));
    expect(result.commands).toContainEqual({ name: "select_step", args: { seq: 1 } });
    expect(result.commands).toContainEqual({ name: "focus_site", args: { site_slug: "perry-landing-monument" } });
  });

  it("シナリオがなければ史跡名だけでは focus_site を作らない", () => {
    const result = parseTextToCommands("久里浜を見せて", parserOptions());
    expect(result.commands.some((command) => command.name === "focus_site")).toBe(false);
  });
});

describe("validateMapCommand のシナリオ操作", () => {
  const context = {
    stepSeqs: [1, 2, 3],
    chapterSlugs: ["terrain-question", "castle-question"],
    siteSlugs: ["alpha-site", "beta-site"],
  };

  it.each(["play", "pause", "next", "prev"] as const)("正しい control_playback %s を受理する", (action) => {
    expect(
      validateMapCommand({ name: "control_playback", args: { action } }, context),
    ).toMatchObject({ ok: true });
  });

  it("不正な playback action を拒否する", () => {
    expect(
      validateMapCommand({ name: "control_playback", args: { action: "rewind" } }, context).ok,
    ).toBe(false);
    expect(
      validateMapCommand({ name: "control_playback", args: { action: "play", speed: 2 } }, context).ok,
    ).toBe(false);
  });

  it("存在する seq の select_step だけを受理する", () => {
    expect(validateMapCommand({ name: "select_step", args: { seq: 2 } }, context)).toMatchObject({ ok: true });
    expect(validateMapCommand({ name: "select_step", args: { seq: 4 } }, context).ok).toBe(false);
    expect(validateMapCommand({ name: "select_step", args: { seq: 1.5 } }, context).ok).toBe(false);
    expect(validateMapCommand({ name: "select_step", args: { seq: "2" } }, context).ok).toBe(false);
  });

  it("seq の一覧がない select_step は受理しない", () => {
    const result = validateMapCommand({ name: "select_step", args: { seq: 1 } });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toContain("seq");
  });

  it("存在する史跡 slug の focus_site だけを受理する", () => {
    expect(
      validateMapCommand({ name: "focus_site", args: { site_slug: "alpha-site" } }, context),
    ).toMatchObject({ ok: true });
    expect(
      validateMapCommand({ name: "focus_site", args: { site_slug: "missing-site" } }, context).ok,
    ).toBe(false);
    expect(validateMapCommand({ name: "focus_site", args: { site_slug: 1 } }, context).ok).toBe(false);
  });

  it("史跡 slug の一覧がない focus_site は受理しない", () => {
    const result = validateMapCommand({ name: "focus_site", args: { site_slug: "alpha-site" } });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toContain("slug");
  });


  it("存在する章 slug の select_chapter だけを受理する", () => {
    expect(
      validateMapCommand({ name: "select_chapter", args: { chapter_slug: "terrain-question" } }, context),
    ).toMatchObject({ ok: true });
    expect(
      validateMapCommand({ name: "select_chapter", args: { chapter_slug: "missing-chapter" } }, context).ok,
    ).toBe(false);
    expect(validateMapCommand({ name: "select_chapter", args: { chapter_slug: "" } }, context).ok).toBe(false);
    expect(validateMapCommand({ name: "select_chapter", args: { chapter_slug: 1 } }, context).ok).toBe(false);
  });

  it("章 slug の一覧がない select_chapter は受理しない", () => {
    const result = validateMapCommand({ name: "select_chapter", args: { chapter_slug: "terrain-question" } });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toContain("chapter_slug");
  });

  it("set_layers で sites レイヤーを受理する", () => {
    expect(
      validateMapCommand({ name: "set_layers", args: { layer_ids: ["sites"], enabled: true } }),
    ).toMatchObject({ ok: true });
  });
});

describe("MapController のシナリオ操作", () => {
  it("再生・step 選択・史跡フォーカスをアクションへ渡す", () => {
    const actions = {
      setLayers: vi.fn(),
      flyToPreset: vi.fn(),
      controlPlayback: vi.fn(),
      selectStep: vi.fn(),
      focusSite: vi.fn(),
    };
    const context = { stepSeqs: [1, 2], siteSlugs: ["alpha-site"] };
    const controller = new MapController(actions, context);

    expect(controller.execute({ name: "control_playback", args: { action: "play" } })).toMatchObject({
      status: "executed",
    });
    expect(actions.controlPlayback).toHaveBeenCalledWith("play");

    expect(controller.execute({ name: "select_step", args: { seq: 2 } })).toMatchObject({ status: "executed" });
    expect(actions.selectStep).toHaveBeenCalledWith(2);

    expect(controller.execute({ name: "focus_site", args: { site_slug: "alpha-site" } })).toMatchObject({
      status: "executed",
    });
    expect(actions.focusSite).toHaveBeenCalledWith("alpha-site");
  });


  it("select_chapter をアクションへ渡す", () => {
    const actions = {
      setLayers: vi.fn(),
      flyToPreset: vi.fn(),
      selectChapter: vi.fn(),
    };
    const controller = new MapController(actions, { chapterSlugs: ["terrain-question"] });
    expect(
      controller.execute({ name: "select_chapter", args: { chapter_slug: "terrain-question" } }),
    ).toMatchObject({ status: "executed" });
    expect(actions.selectChapter).toHaveBeenCalledWith("terrain-question");
  });

  it("シナリオのコンテキストに合わないコマンドは実行しない", () => {
    const actions = {
      setLayers: vi.fn(),
      flyToPreset: vi.fn(),
      controlPlayback: vi.fn(),
      selectStep: vi.fn(),
      focusSite: vi.fn(),
    };
    const controller = new MapController(actions, { stepSeqs: [1], siteSlugs: ["alpha-site"] });

    expect(controller.execute({ name: "select_step", args: { seq: 99 } }).status).toBe("rejected");
    expect(controller.execute({ name: "focus_site", args: { site_slug: "missing" } }).status).toBe("rejected");
    expect(actions.selectStep).not.toHaveBeenCalled();
    expect(actions.focusSite).not.toHaveBeenCalled();
  });
});

describe("parseTextToCommands の地域・標高操作", () => {
  it("標高と段彩の語を elevation-tint レイヤーに対応づける", () => {
    expect(parseTextToCommands("標高を表示して", parserOptions(undefined, kamakuraRegion)).commands).toEqual([
      {
        name: "set_layers",
        args: { layer_ids: ["elevation-tint"], enabled: true },
      },
    ]);
    expect(parseTextToCommands("段彩を消して", parserOptions(undefined, kamakuraRegion)).commands).toEqual([
      {
        name: "set_layers",
        args: { layer_ids: ["elevation-tint"], enabled: false },
      },
    ]);
  });

  it.each([
    ["鎌倉を見せて", "kamakura"],
    ["京都に切り替えて", "kyoto"],
    ["箱根を表示して", "hakone"],
    ["江戸湾を見せて", "tokyo-bay"],
    ["黒船を見せて", "tokyo-bay"],
  ] as const)("%s を select_region %s に変換する", (text, regionSlug) => {
    expect(parseTextToCommands(text, parserOptions()).commands).toEqual([
      { name: "select_region", args: { region_slug: regionSlug } },
    ]);
  });

  it("現在の地域名はカメラプリセットとして解釈する", () => {
    expect(parseTextToCommands("鎌倉を見せて", parserOptions(undefined, kamakuraRegion)).commands).toEqual([
      { name: "fly_to_preset", args: { preset: "kamakura" } },
    ]);
  });

  it("史跡名に一致する場合は地域名より史跡の解釈を優先する", () => {
    const base = parserScenario();
    const scenario: SeedData = {
      ...base,
      sites: [
        {
          slug: "kamakura-test-site",
          name: "鎌倉",
          site_type: "test",
          lon: 139.7,
          lat: 35.2,
          location_basis: "estimated",
          description: "実在の史実を表さない fixture",
          publish_status: "published",
        },
        ...base.sites,
      ],
    };
    const result = parseTextToCommands("鎌倉を見せて", parserOptions(scenario));
    expect(result.commands).toContainEqual({ name: "focus_site", args: { site_slug: "kamakura-test-site" } });
    expect(result.commands.some((command) => command.name === "select_region")).toBe(false);
    expect(result.commands.some((command) => command.name === "fly_to_preset")).toBe(false);
  });
});

describe("validateMapCommand の地域コンテキスト", () => {
  it("選択中の地域にないレイヤー ID を拒否する", () => {
    const result = validateMapCommand(
      { name: "set_layers", args: { layer_ids: ["edo-coast"], enabled: true } },
      commandContext(kamakuraRegion),
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toContain("edo-coast");
  });

  it("選択中の地域にある elevation-tint を受理する", () => {
    expect(
      validateMapCommand(
        { name: "set_layers", args: { layer_ids: ["elevation-tint"], enabled: true } },
        commandContext(kamakuraRegion),
      ),
    ).toMatchObject({ ok: true });
  });

  it("選択中の地域にないカメラプリセットを拒否する", () => {
    expect(
      validateMapCommand({ name: "fly_to_preset", args: { preset: "kanto" } }, commandContext(kamakuraRegion)).ok,
    ).toBe(false);
    expect(
      validateMapCommand({ name: "fly_to_preset", args: { preset: "kamakura" } }, commandContext(kamakuraRegion)),
    ).toMatchObject({ ok: true });
  });

  it("登録済みの地域だけ select_region を受理する", () => {
    expect(
      validateMapCommand({ name: "select_region", args: { region_slug: "kamakura" } }, commandContext()),
    ).toMatchObject({ ok: true });

    const result = validateMapCommand(
      { name: "select_region", args: { region_slug: "missing-region" } },
      commandContext(),
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toContain("missing-region");
  });
});

describe("MapController の地域操作", () => {
  it("select_region をアクションへ渡す", () => {
    const actions = {
      setLayers: vi.fn(),
      flyToPreset: vi.fn(),
      selectRegion: vi.fn(),
    };
    const controller = new MapController(actions, commandContext());
    expect(controller.execute({ name: "select_region", args: { region_slug: "kamakura" } })).toMatchObject({
      status: "executed",
    });
    expect(actions.selectRegion).toHaveBeenCalledWith("kamakura");
  });
});

describe("terrain commands", () => {
  const kamakuraProfiles = [
    { slug: "kamakura-ew", region_slug: "kamakura", keywords: ["東西", "鎌倉東西"] },
    { slug: "kamakura-ns", region_slug: "kamakura", keywords: ["南北", "由比ヶ浜", "鎌倉南北"] },
    { slug: "kyoto-ew", region_slug: "kyoto", keywords: ["東西", "盆地", "京都東西"] },
  ];

  it("「3D」「立体」を set_terrain_mode 3d に、「2D」「平面」を 2d に解釈する", () => {
    expect(parseTextToCommands("3Dにして", parserOptions(undefined, kamakuraRegion)).commands).toEqual([
      { name: "set_terrain_mode", args: { mode: "3d" } },
    ]);
    expect(parseTextToCommands("立体表示にして", parserOptions(undefined, kamakuraRegion)).commands).toEqual([
      { name: "set_terrain_mode", args: { mode: "3d" } },
    ]);
    expect(parseTextToCommands("2Dに戻して", parserOptions(undefined, kamakuraRegion)).commands).toEqual([
      { name: "set_terrain_mode", args: { mode: "2d" } },
    ]);
    expect(parseTextToCommands("平面で見せて", parserOptions(undefined, kamakuraRegion)).commands).toEqual([
      { name: "set_terrain_mode", args: { mode: "2d" } },
    ]);
  });

  it("「3D地形」では hillshade の地形レイヤー解釈を優先させない", () => {
    const result = parseTextToCommands("3D地形にして", parserOptions(undefined, kamakuraRegion));
    expect(result.commands).toEqual([{ name: "set_terrain_mode", args: { mode: "3d" } }]);
  });

  it("断面だけなら地域の最初の断面、keywords を含めば対応する断面を選ぶ", () => {
    const options = { ...parserOptions(undefined, kamakuraRegion), terrainProfiles: kamakuraProfiles };
    expect(parseTextToCommands("断面を見せて", options).commands).toEqual([
      { name: "show_elevation_profile", args: { profile_id: "kamakura-ew" } },
    ]);
    expect(parseTextToCommands("南北の断面を見せて", options).commands).toEqual([
      { name: "show_elevation_profile", args: { profile_id: "kamakura-ns" } },
    ]);
    expect(parseTextToCommands("東西断面を見せて", options).commands).toEqual([
      { name: "show_elevation_profile", args: { profile_id: "kamakura-ew" } },
    ]);
  });

  it("「標高断面」では elevation-tint の標高レイヤー解釈を優先させない", () => {
    const result = parseTextToCommands("標高断面を見せて", {
      ...parserOptions(undefined, kamakuraRegion),
      terrainProfiles: kamakuraProfiles,
    });
    expect(result.commands).toEqual([{ name: "show_elevation_profile", args: { profile_id: "kamakura-ew" } }]);
  });

  it("別地域の断面は選択中の地域では解釈しない", () => {
    const result = parseTextToCommands("盆地の断面を見せて", {
      ...parserOptions(undefined, kamakuraRegion),
      terrainProfiles: kamakuraProfiles,
    });
    expect(result.commands.some((command) => command.name === "show_elevation_profile")).toBe(false);
  });

  it("set_terrain_mode を検証し、不正な mode や余分な key を拒否する", () => {
    expect(validateMapCommand({ name: "set_terrain_mode", args: { mode: "3d" } })).toMatchObject({ ok: true });
    expect(validateMapCommand({ name: "set_terrain_mode", args: { mode: "4d" } }).ok).toBe(false);
    expect(validateMapCommand({ name: "set_terrain_mode", args: { mode: "3d", extra: true } }).ok).toBe(false);
  });

  it("show_elevation_profile は選択中の地域に登録済みの断面だけ許可する", () => {
    const context = { ...commandContext(kamakuraRegion), terrainProfileSlugs: ["kamakura-ew"] };
    expect(
      validateMapCommand({ name: "show_elevation_profile", args: { profile_id: "kamakura-ew" } }, context),
    ).toMatchObject({ ok: true });
    const rejected = validateMapCommand(
      { name: "show_elevation_profile", args: { profile_id: "kyoto-ew" } },
      context,
    );
    expect(rejected.ok).toBe(false);
    if (!rejected.ok) expect(rejected.reason).toContain("kyoto-ew");
  });

  it("MapController が地形コマンドをアクションへ渡し、未提供アクションを拒否する", () => {
    const actions = {
      setLayers: vi.fn(),
      flyToPreset: vi.fn(),
      setTerrainMode: vi.fn(),
      showElevationProfile: vi.fn(),
    };
    const controller = new MapController(actions, {
      ...commandContext(kamakuraRegion),
      terrainProfileSlugs: ["kamakura-ew"],
    });
    expect(controller.execute({ name: "set_terrain_mode", args: { mode: "3d" } })).toMatchObject({ status: "executed" });
    expect(actions.setTerrainMode).toHaveBeenCalledWith("3d");
    expect(
      controller.execute({ name: "show_elevation_profile", args: { profile_id: "kamakura-ew" } }),
    ).toMatchObject({ status: "executed" });
    expect(actions.showElevationProfile).toHaveBeenCalledWith("kamakura-ew");

    const withoutActions = new MapController({ setLayers: vi.fn(), flyToPreset: vi.fn() }, {
      ...commandContext(kamakuraRegion),
      terrainProfileSlugs: ["kamakura-ew"],
    });
    expect(withoutActions.execute({ name: "set_terrain_mode", args: { mode: "3d" } }).status).toBe("rejected");
  });
});
