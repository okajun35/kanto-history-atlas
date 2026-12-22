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

function validationMessages(input: unknown): string[] {
  const result = validateSeedData(input, testRegionRegistry());
  expect(result.ok).toBe(false);
  if (result.ok) return [];
  return result.errors.map((error) => `${error.path}: ${error.message}`);
}

describe("chapter scene data", () => {
  it("正しい scene を受け付けて保持する", () => {
    const result = validateSeedData(inputWithScene(), testRegionRegistry());
    expect(result).toMatchObject({ ok: true, errors: [] });
    if (!result.ok) return;
    expect(result.data.steps[0].scene).toEqual(validScene());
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

  it("公開 JSON に scene を残し、コマだけが参照する出典を sources に含める", () => {
    const result = validateSeedData(inputWithScene(), testRegionRegistry());
    if (!result.ok) throw new Error(`fixture must validate: ${JSON.stringify(result.errors)}`);
    const publicScenario = buildPublicScenario(result.data);

    expect(publicScenario.steps[0].scene).toEqual(validScene());
    expect(publicScenario.sources.some((source) => source.slug === "source-scene-only")).toBe(true);
    expect(validateSeedData(publicScenario, testRegionRegistry()).ok).toBe(true);
  });

  it("SQL の章 JSON に scene を入れる", () => {
    const result = validateSeedData(inputWithScene(), testRegionRegistry());
    if (!result.ok) throw new Error(`fixture must validate: ${JSON.stringify(result.errors)}`);
    const sql = buildSeedSql(result.data);
    expect(sql).toContain('\"scene\":{\"beats\"');
    expect(sql).toContain('\"candidate_site_slugs\"');
    expect(sql).toContain('\"reveal\":{\"label\":\"史料が挙げる口\"}');
  });
});
