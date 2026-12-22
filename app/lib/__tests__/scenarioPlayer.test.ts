import { afterEach, describe, expect, it, vi } from "vitest";

import { ScenarioPlayer } from "../scenarioPlayer";
import type { SeedData } from "../seed/schema";

function testScenario(): SeedData {
  return {
    scenario: {
      slug: "playback-test",
      region_slug: "tokyo-bay",
      title: "再生テスト用シナリオ",
      summary: "実在の史実を表さない fixture",
      start_year: 1853,
      end_year: 1854,
      default_camera: { center: [139.75, 35.4], zoom: 9 },
    },
    sources: [],
    sites: [
      {
        slug: "alpha-site",
        name: "アルファ史跡",
        site_type: "test",
        lon: 139.7,
        lat: 35.2,
        location_basis: "original_site",
        description: "最初の史跡",
        publish_status: "published",
      },
      {
        slug: "beta-site",
        name: "ベータ史跡",
        site_type: "test",
        lon: 139.8,
        lat: 35.3,
        location_basis: "monument",
        description: "後の史跡",
        publish_status: "published",
      },
    ],
    events: [
      {
        slug: "event-one",
        title: "最初の出来事",
        start_date: "1853-01-01",
        end_date: null,
        date_precision: "day",
        japanese_date: null,
        site_slug: "alpha-site",
        parent_event_slug: null,
        summary: "最初",
        publish_status: "published",
      },
      {
        slug: "event-two",
        title: "史跡のない出来事",
        start_date: "1853-06-01",
        end_date: null,
        date_precision: "day",
        japanese_date: null,
        site_slug: null,
        parent_event_slug: null,
        summary: "中間",
        publish_status: "published",
      },
      {
        slug: "event-three",
        title: "最後の出来事",
        start_date: "1854-01-01",
        end_date: null,
        date_precision: "day",
        japanese_date: null,
        site_slug: "beta-site",
        parent_event_slug: null,
        summary: "最後",
        publish_status: "published",
      },
    ],
    steps: [
      { seq: 1, event_slug: "event-one", display_year: 1853, camera: { center: [139.7, 35.2], zoom: 11 } },
      { seq: 2, event_slug: "event-two", display_year: 1853, camera: { center: [139.75, 35.25], zoom: 10 } },
      { seq: 3, event_slug: "event-three", display_year: 1854, camera: { center: [139.8, 35.3], zoom: 12 } },
    ],
    claims: [],
  };
}

function chapterScenario(): SeedData {
  const scenario = testScenario();
  return {
    ...scenario,
    steps: [
      scenario.steps[0],
      {
        seq: 2,
        slug: "terrain-only",
        event_slug: null,
        display_year: 1853,
        title: "地形だけの架空の章",
        question: "なぜ架空の地形なのか？",
        camera: { center: [139.72, 35.22], zoom: 10, pitch: 50, bearing: -30 },
      },
      { ...scenario.steps[2], seq: 3 },
    ],
  };
}

afterEach(() => {
  vi.useRealTimers();
});

describe("ScenarioPlayer", () => {
  it("最初の step、年、出来事に対応する史跡を初期状態にする", () => {
    const player = new ScenarioPlayer(testScenario());
    const state = player.getState();

    expect(state.currentStep.seq).toBe(1);
    expect(state.currentEvent?.slug).toBe("event-one");
    expect(state.displayYear).toBe(1853);
    expect(state.selectedSiteSlug).toBe("alpha-site");
    expect(state.selectedSite?.slug).toBe("alpha-site");
    expect(state.playing).toBe(false);
    expect(state.currentStepIndex).toBe(0);
    expect(state.stepCount).toBe(3);
    player.dispose();
  });

  it("次へ・前へを両端で止め、step 変更時に史跡選択を出来事へ合わせる", () => {
    const player = new ScenarioPlayer(testScenario());

    expect(player.next()).toBe(true);
    expect(player.getState().currentStep.seq).toBe(2);
    expect(player.getState().selectedSiteSlug).toBeNull();

    expect(player.next()).toBe(true);
    expect(player.getState().currentStep.seq).toBe(3);
    expect(player.getState().selectedSiteSlug).toBe("beta-site");

    expect(player.next()).toBe(false);
    expect(player.getState().currentStep.seq).toBe(3);

    expect(player.prev()).toBe(true);
    expect(player.getState().currentStep.seq).toBe(2);
    expect(player.prev()).toBe(true);
    expect(player.prev()).toBe(false);
    expect(player.getState().currentStep.seq).toBe(1);
    player.dispose();
  });

  it("存在する seq だけへ移動し、display_year を同期する", () => {
    const player = new ScenarioPlayer(testScenario());

    expect(player.goToSeq(3)).toBe(true);
    expect(player.getState().currentStep.seq).toBe(3);
    expect(player.getState().displayYear).toBe(1854);

    expect(player.goToSeq(4)).toBe(false);
    expect(player.goToSeq(0)).toBe(false);
    expect(player.goToSeq(1.5)).toBe(false);
    expect(player.getState().currentStep.seq).toBe(3);
    player.dispose();
  });

  it("史跡を手動選択・解除でき、存在しない slug は選ばない", () => {
    const player = new ScenarioPlayer(testScenario());

    expect(player.selectSite("beta-site")).toBe(true);
    expect(player.getState().selectedSiteSlug).toBe("beta-site");
    expect(player.selectSite("missing-site")).toBe(false);
    expect(player.getState().selectedSiteSlug).toBe("beta-site");

    player.clearSiteSelection();
    expect(player.getState().selectedSiteSlug).toBeNull();

    player.goToSeq(1);
    expect(player.getState().selectedSiteSlug).toBe("alpha-site");
    player.dispose();
  });

  it("6 秒間隔で再生し、最後の step で自動停止する", () => {
    vi.useFakeTimers();
    const player = new ScenarioPlayer(testScenario());

    player.play();
    expect(player.getState().playing).toBe(true);

    vi.advanceTimersByTime(6000);
    expect(player.getState().currentStep.seq).toBe(2);
    expect(player.getState().playing).toBe(true);

    vi.advanceTimersByTime(6000);
    expect(player.getState().currentStep.seq).toBe(3);
    expect(player.getState().playing).toBe(false);

    vi.advanceTimersByTime(12000);
    expect(player.getState().currentStep.seq).toBe(3);
    player.dispose();
  });

  it("一時停止すると時間が進んでも step が変わらない", () => {
    vi.useFakeTimers();
    const player = new ScenarioPlayer(testScenario());

    player.play();
    vi.advanceTimersByTime(3000);
    player.pause();
    expect(player.getState().playing).toBe(false);

    vi.advanceTimersByTime(12000);
    expect(player.getState().currentStep.seq).toBe(1);
    player.dispose();
  });

  it("再生中の手動移動後は次の自動遷移までの間隔を張り直し、最後では停止する", () => {
    vi.useFakeTimers();
    const player = new ScenarioPlayer(testScenario());

    player.play();
    vi.advanceTimersByTime(5999);
    player.next();
    expect(player.getState().currentStep.seq).toBe(2);

    vi.advanceTimersByTime(1);
    expect(player.getState().currentStep.seq).toBe(2);
    vi.advanceTimersByTime(5999);
    expect(player.getState().currentStep.seq).toBe(3);
    expect(player.getState().playing).toBe(false);
    player.dispose();
  });

  it("状態変更を listener へ通知する", () => {
    const onChange = vi.fn();
    const player = new ScenarioPlayer(testScenario(), { onChange });

    player.next();
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0]).toMatchObject({
      currentStep: { seq: 2 },
      selectedSiteSlug: null,
    });
    player.dispose();
  });

  it("出来事を持たない章を受け付け、currentEvent と史跡選択を null にする", () => {
    const player = new ScenarioPlayer(chapterScenario());

    expect(player.goToSeq(2)).toBe(true);
    expect(player.getState().currentStep.slug).toBe("terrain-only");
    expect(player.getState().currentEvent).toBeNull();
    expect(player.getState().selectedSiteSlug).toBeNull();

    expect(player.next()).toBe(true);
    expect(player.getState().currentEvent?.slug).toBe("event-three");
    expect(player.getState().selectedSiteSlug).toBe("beta-site");
    player.dispose();
  });

  it("章の slug だけを選び、存在しない slug は拒否する", () => {
    const player = new ScenarioPlayer(chapterScenario());

    expect(player.selectChapter("terrain-only")).toBe(true);
    expect(player.getState().currentStep.seq).toBe(2);
    expect(player.selectChapter("missing-chapter")).toBe(false);
    expect(player.getState().currentStep.seq).toBe(2);
    player.dispose();
  });

  it("有効な史跡の選択は自由探索として再生を一時停止する", () => {
    vi.useFakeTimers();
    const player = new ScenarioPlayer(testScenario());

    player.play();
    expect(player.getState().playing).toBe(true);
    expect(player.selectSite("beta-site")).toBe(true);
    expect(player.getState().playing).toBe(false);
    vi.advanceTimersByTime(12000);
    expect(player.getState().currentStep.seq).toBe(1);
    player.dispose();
  });

  it("同じ章を選び直したときも表示要求の revision を進める", () => {
    const player = new ScenarioPlayer(testScenario());
    const initialRevision = player.getState().stepDisplayRevision;

    expect(player.goToSeq(1)).toBe(true);
    expect(player.getState().stepDisplayRevision).toBe(initialRevision + 1);
    player.dispose();
  });

  it("steps が空のシナリオは受け付けない", () => {
    const empty = { ...testScenario(), steps: [] };
    expect(() => new ScenarioPlayer(empty)).toThrow(/steps/);
  });
});
