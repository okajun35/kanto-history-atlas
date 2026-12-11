import { describe, expect, it } from "vitest";

import { CERTAINTY_LABELS, formatEventStartDate, LOCATION_BASIS_LABELS } from "../scenarioFormat";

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
