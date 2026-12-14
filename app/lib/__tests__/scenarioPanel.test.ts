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
        summary: "出来事の説明",
        publish_status: "published",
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
});
