import { describe, expect, it } from "vitest";

import { CERTAINTY_LABELS, formatEventStartDate, LOCATION_BASIS_LABELS, timelineStepTitle } from "../scenarioFormat";
import type { EventSeed, StepSeed } from "../seed/schema";

describe("formatEventStartDate", () => {
  it("日精度を日本語の年月日にする", () => {
    expect(formatEventStartDate({ start_date: "1853-07-08", date_precision: "day" })).toBe("1853年7月8日");
  });

  it("月精度を年月にする", () => {
    expect(formatEventStartDate({ start_date: "1853-07", date_precision: "month" })).toBe("1853年7月");
  });

  it("年精度は年だけにする", () => {
    expect(formatEventStartDate({ start_date: "1853", date_precision: "year" })).toBe("1853年");
  });
});

describe("表示ラベル", () => {
  it("位置の扱いを色に頼らず日本語で示せる", () => {
    expect(LOCATION_BASIS_LABELS).toEqual({
      original_site: "現存・当時の場所",
      ruins: "跡地",
      monument: "記念碑",
      reconstructed: "復元",
      estimated: "推定位置",
    });
  });

  it("確実性を日本語で示せる", () => {
    expect(CERTAINTY_LABELS).toEqual({
      confirmed: "確認済み",
      estimated: "推定",
      disputed: "諸説あり",
    });
  });
});


describe("timelineStepTitle", () => {
  const event = {
    slug: "event-one",
    title: "出来事の題",
    start_date: "1200",
    end_date: null,
    date_precision: "year",
    japanese_date: null,
    site_slug: null,
    parent_event_slug: null,
    summary: "",
    publish_status: "published",
  } as const satisfies EventSeed;
  const step = {
    seq: 1,
    event_slug: "event-one",
    display_year: 1200,
    camera: { center: [139, 35], zoom: 9 },
  } as const satisfies StepSeed;

  it("章の title を最優先し、無ければ出来事の題を使う", () => {
    expect(timelineStepTitle({ ...step, title: "章の題" }, event)).toBe("章の題");
    expect(timelineStepTitle(step, event)).toBe("出来事の題");
  });

  it("出来事の無い章でも slug または連番で表示できる", () => {
    const eventless = { ...step, event_slug: null } as const satisfies StepSeed;
    expect(timelineStepTitle({ ...eventless, slug: "terrain-chapter" }, undefined)).toBe("terrain-chapter");
    expect(timelineStepTitle(eventless, undefined)).toBe("章 1");
  });
});
