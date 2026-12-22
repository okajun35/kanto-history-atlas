import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import ScenarioPanel from "../../components/ScenarioPanel";
import { ScenarioPlayer } from "../scenarioPlayer";
import type { SeedData } from "../seed/schema";

function scenarioWithChapter(): SeedData {
  return {
    scenario: {
      slug: "chapter-panel-test",
      region_slug: "tokyo-bay",
      title: "章パネル検証",
      summary: "実在の史実を表さない fixture",
      start_year: 1200,
      end_year: 1201,
      default_camera: { center: [139.7, 35.3], zoom: 9 },
    },
    sources: [
      {
        slug: "test-source",
        title: "検証用史料",
        publisher: "検証用",
        url: "https://example.com/source",
        published: "2026",
        accessed_at: "2026-12-01",
        license: "検証用",
        kind: "primary",
        citation: "検証用引用",
      },
      {
        slug: "test-dataset",
        title: "検証用データ",
        publisher: "検証用",
        url: "https://example.com/dataset",
        published: "2026",
        accessed_at: "2026-12-01",
        license: "検証用",
        kind: "dataset",
        citation: "検証用データ引用",
      },
    ],
    sites: [
      {
        slug: "test-site",
        name: "検証用史跡",
        site_type: "test",
        lon: 139.7,
        lat: 35.2,
        location_basis: "estimated",
        description: "史跡の説明",
        publish_status: "published",
      },
    ],
    events: [
      {
        slug: "test-event",
        title: "検証用出来事",
        start_date: "1200",
        end_date: null,
        date_precision: "year",
        japanese_date: null,
        site_slug: "test-site",
        parent_event_slug: null,
        summary: "出来事の説明",
        publish_status: "published",
      },
    ],
    roads: [
      {
        slug: "test-road",
        name: "テスト用の街道",
        road_type: "edo_highway",
        period_label: "テスト時代",
        valid_from_year: 1601,
        valid_to_year: 1868,
        description: "実在の街道を表さない。推定区間があるため注意文を置く。",
        publish_status: "published",
        segments: [
          {
            id: "main",
            certainty: "confirmed",
            coordinates: [
              [139.7, 35.2],
              [139.71, 35.21],
            ],
            origin: {
              kind: "dataset_extract",
              dataset: "rois-edo-road-v4",
              feature: "R001",
              vertex_range: [3, 8],
            },
          },
          {
            id: "uncertain",
            certainty: "estimated",
            coordinates: [
              [139.72, 35.22],
              [139.73, 35.23],
            ],
            origin: {
              kind: "points_connected",
              note: "検証用の 2 点を結んだ架空の区間",
            },
          },
        ],
      },
    ],
    steps: [
      {
        seq: 1,
        slug: "terrain-chapter",
        event_slug: null,
        display_year: 1200,
        title: "地形の章",
        question: "なぜこの場所なのか？",
        narrative: {
          terrain: "山と海に囲まれている。",
          evidence: "史料には移転の記述がある。",
          interpretation: "防衛と交通の両立を考えたと解釈できる。",
        },
        camera: { center: [139.7, 35.25], zoom: 10 },
      },
      { seq: 2, slug: "event-chapter", event_slug: "test-event", display_year: 1200, camera: { center: [139.7, 35.2], zoom: 11 } },
    ],
    claims: [
      {
        entity_type: "step",
        entity_slug: "terrain-chapter",
        claim_type: "geographic_observation",
        source_slug: "test-dataset",
        locator: "断面",
        assertion: "高低差がある。",
        certainty: "confirmed",
        aspect: "content",
        profile_slug: "test-profile",
      },
      {
        entity_type: "step",
        entity_slug: "terrain-chapter",
        claim_type: "tradition",
        source_slug: "test-source",
        locator: "巻一",
        assertion: "伝承では別の場所ともされる。",
        certainty: "disputed",
        aspect: "content",
      },
      {
        entity_type: "step",
        entity_slug: "event-chapter",
        claim_type: "geographic_observation",
        source_slug: "test-dataset",
        locator: "断面",
        assertion: "高低差がある。",
        certainty: "confirmed",
        aspect: "content",
        profile_slug: "test-profile",
      },
      {
        entity_type: "step",
        entity_slug: "event-chapter",
        claim_type: "tradition",
        source_slug: "test-source",
        locator: "巻一",
        assertion: "伝承では別の場所ともされる。",
        certainty: "disputed",
        aspect: "content",
      },
      {
        entity_type: "event",
        entity_slug: "test-event",
        claim_type: "historical_fact",
        source_slug: "test-source",
        locator: "年月の記事",
        assertion: "1200年とされる。",
        certainty: "confirmed",
        aspect: "date",
      },
      {
        entity_type: "site",
        entity_slug: "test-site",
        claim_type: "interpretation",
        source_slug: "test-source",
        locator: "地誌",
        assertion: "交通上の要所だったと解釈される。",
        certainty: "estimated",
        aspect: "content",
      },
      {
        entity_type: "road",
        entity_slug: "test-road",
        claim_type: "historical_fact",
        source_slug: "test-dataset",
        locator: "線形データ説明",
        assertion: "架空の検証用の道の線形根拠。",
        certainty: "confirmed",
        aspect: "location",
      },
    ],
  };
}

function renderPanel(scenario: SeedData): string {
  const playback = new ScenarioPlayer(scenario).getState();
  return renderToStaticMarkup(
    createElement(ScenarioPanel, {
      scenario,
      playback,
      onClearSiteSelection: () => undefined,
      onShowProfile: () => undefined,
    }),
  );
}

describe("ScenarioPanel の章と根拠分類", () => {
  it("章の問いと narrative の節を表示し、event の無い章で出来事欄を出さない", () => {
    const html = renderPanel(scenarioWithChapter());
    expect(html).toContain("なぜこの場所なのか？");
    expect(html).toContain("地形から分かること");
    expect(html).toContain("山と海に囲まれている。");
    expect(html).toContain("史料から分かること");
    expect(html).toContain("歴史的な解釈");
    expect(html).not.toContain("検証用出来事</h2>");
  });

  it("表示中の章・出来事・史跡の claim を分類の見出しごとに出し、断面ボタンを付ける", () => {
    const scenario = scenarioWithChapter();
    const player = new ScenarioPlayer(scenario);
    player.next();
    const html = renderToStaticMarkup(
      createElement(ScenarioPanel, {
        scenario,
        playback: player.getState(),
        onClearSiteSelection: () => undefined,
        onShowProfile: () => undefined,
      }),
    );
    for (const label of ["史実", "地理的観測", "歴史的解釈", "伝承・不確実性"]) {
      expect(html).toContain(label);
    }
    expect(html).toContain("確認済み");
    expect(html).toContain("断面を開く");
    expect(html).toContain("地形分析参照");
  });

  it("question も narrative も無い章では章の解説欄を追加しない", () => {
    const scenario = scenarioWithChapter();
    scenario.steps = [{ ...scenario.steps[1], seq: 1 }];
    const html = renderPanel(scenario);
    expect(html).toContain("検証用出来事");
    expect(html).not.toContain("地形から分かること");
    expect(html).not.toContain("この章で考えること");
  });

  it("選択した歴史街道の時代・説明・区間の確実性と出どころ・道の claim を表示する", () => {
    const scenario = scenarioWithChapter();
    const html = renderToStaticMarkup(
      createElement(ScenarioPanel, {
        scenario,
        playback: new ScenarioPlayer(scenario).getState(),
        onClearSiteSelection: () => undefined,
        onShowProfile: () => undefined,
        selectedRoadSlug: "test-road",
        onClearRoadSelection: () => undefined,
      }),
    );
    expect(html).toContain("選択中の歴史街道");
    expect(html).toContain("テスト用の街道");
    expect(html).toContain("テスト時代（1601〜1868年）");
    expect(html).toContain("江戸時代の主要街道");
    expect(html).toContain("確認済み");
    expect(html).toContain("推定");
    expect(html).toContain("rois-edo-road-v4");
    expect(html).toContain("元の線の頂点 3〜8");
    expect(html).toContain("検証用の 2 点を結んだ架空の区間");
    expect(html).toContain("架空の検証用の道の線形根拠。");
    expect(html).toContain("歴史街道</span>");
    expect(html).toContain("根拠のない部分は区間どうしを結ばずに表示しています。");
  });

  it("scene を持つ章にだけ「シーンで見る」を出す", () => {
    const scenario = scenarioWithChapter();
    const terrainChapter = scenario.steps.find((step) => step.slug === "terrain-chapter");
    if (!terrainChapter) throw new Error("fixture terrain chapter is missing");
    scenario.sites.push({ ...scenario.sites[0], slug: "test-site-2", name: "第二検証用史跡" });
    terrainChapter.scene = {
      beats: [
        {
          label: "予想",
          claim_type: "interpretation",
          caption: "検証用の予想コマ",
          source_slugs: ["test-source"],
          camera: { center: [139.7, 35.2], zoom: 12 },
          guess: { candidate_site_slugs: ["test-site", "test-site-2"] },
        },
        {
          label: "地形",
          claim_type: "geographic_observation",
          caption: "検証用の地形コマ",
          source_slugs: ["test-dataset"],
          camera: { center: [139.7, 35.2], zoom: 13 },
        },
      ],
    };

    const sceneHtml = renderToStaticMarkup(
      createElement(ScenarioPanel, {
        scenario,
        playback: new ScenarioPlayer(scenario).getState(),
        onClearSiteSelection: () => undefined,
        onShowProfile: () => undefined,
        onStartScene: () => undefined,
      }),
    );
    expect(sceneHtml).toContain("シーンで見る");

    const player = new ScenarioPlayer(scenario);
    player.next();
    const noSceneHtml = renderToStaticMarkup(
      createElement(ScenarioPanel, {
        scenario,
        playback: player.getState(),
        onClearSiteSelection: () => undefined,
        onShowProfile: () => undefined,
        onStartScene: () => undefined,
      }),
    );
    expect(noSceneHtml).not.toContain("シーンで見る");
  });

  it("道を選択していない従来のシナリオでは道の欄を出さない", () => {
    const html = renderPanel(scenarioWithChapter());
    expect(html).not.toContain("選択中の歴史街道");
  });

  it("下位の出来事とその claim を表示し、章で強調された史跡にはラベルを表示する", () => {
    const scenario = scenarioWithChapter();
    scenario.events.push({
      slug: "child-event",
      title: "下位の攻防",
      start_date: "1200",
      end_date: null,
      date_precision: "year",
      japanese_date: "例元年1月",
      site_slug: "test-site",
      parent_event_slug: "test-event",
      summary: "下位の出来事の説明",
      publish_status: "published",
    });
    scenario.claims.push({
      entity_type: "event",
      entity_slug: "child-event",
      claim_type: "tradition",
      source_slug: "test-source",
      locator: "軍記",
      assertion: "下位の出来事は軍記の記述である。",
      certainty: "estimated",
      aspect: "content",
    });
    const eventChapter = scenario.steps.find((step) => step.slug === "event-chapter");
    if (!eventChapter) throw new Error("fixture event chapter is missing");
    eventChapter.highlighted_sites = [{ site_slug: "test-site", label: "1月\n検証用の攻め手" }];

    const player = new ScenarioPlayer(scenario);
    player.next();
    player.selectSite("test-site");
    const html = renderToStaticMarkup(
      createElement(ScenarioPanel, {
        scenario,
        playback: player.getState(),
        onClearSiteSelection: () => undefined,
        onShowProfile: () => undefined,
      }),
    );
    expect(html).toContain("下位の攻防");
    expect(html).toContain("下位の出来事の説明");
    expect(html).toContain("下位の出来事は軍記の記述である。");
    expect(html).toContain("検証用の攻め手");
  });

});
