import { describe, expect, it } from "vitest";

import { roadOriginLabel, routeCertaintyNote } from "../roadProfileDisplay";

describe("roadProfileDisplay", () => {
  it("dataset_extract の出どころを人が読める文にする", () => {
    expect(
      roadOriginLabel({ kind: "dataset_extract", dataset: "rois-edo-road-v4", feature: "東海道(R001)", vertex_range: [10, 25] }),
    ).toBe("ROIS-DS 江戸主要街道データセット 東海道(R001) の頂点 10〜25");
  });

  it("points_connected の出どころは note を表示する", () => {
    expect(roadOriginLabel({ kind: "points_connected", note: "検証用の点列" })).toBe("検証用の点列");
  });

  it("区間の確実性ごとの注意文を返す", () => {
    expect(routeCertaintyNote("confirmed")).toBe("位置は出典（出どころ）に基づきます");
    expect(routeCertaintyNote("estimated")).toBe("推定を含む区間です。位置・経路は確定していません");
    expect(routeCertaintyNote("disputed")).toBe("諸説ある区間です");
  });
});
