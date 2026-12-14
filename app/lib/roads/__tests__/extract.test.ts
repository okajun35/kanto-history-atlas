import { describe, expect, it } from "vitest";

import { extractVertexRange, findNearestVertexIndex, pathLengthMeters } from "../extract";

const vertices: [number, number][] = [
  [139.0, 35.0],
  [139.01, 35.0],
  [139.02, 35.0],
  [139.03, 35.0],
];

describe("roads extraction", () => {
  it("始点・終点に最も近い頂点を測地距離で選ぶ", () => {
    expect(findNearestVertexIndex(vertices, [139.011, 35.0001])).toBe(1);
    expect(findNearestVertexIndex(vertices, [139.028, 35.0])).toBe(3);
  });

  it("頂点範囲・座標列・スナップ距離・延長を返す", () => {
    const result = extractVertexRange(vertices, [139.0101, 35.0], [139.0299, 35.0]);
    expect(result.vertexRange).toEqual([1, 3]);
    expect(result.coordinates).toEqual(vertices.slice(1, 4));
    expect(result.endpointsSwapped).toBe(false);
    expect(result.startSnapDistanceM).toBeLessThan(12);
    expect(result.endSnapDistanceM).toBeLessThan(12);
    expect(result.lengthM).toBeGreaterThan(1800);
    expect(result.lengthM).toBeLessThan(1900);
  });

  it("始点側の頂点が後ろなら端点を入れ替え、元の頂点順の座標列を返す", () => {
    const result = extractVertexRange(vertices, [139.0299, 35.0], [139.0101, 35.0]);
    expect(result.vertexRange).toEqual([1, 3]);
    expect(result.endpointsSwapped).toBe(true);
    expect(result.coordinates).toEqual(vertices.slice(1, 4));
  });

  it("最近点までの距離が上限を超えたらエラーにする", () => {
    expect(() => extractVertexRange(vertices, [139.0101, 35.01], [139.0299, 35.0], 200)).toThrow(/200/);
    expect(() => extractVertexRange(vertices, [139.0101, 35.01], [139.0299, 35.0], 1200)).not.toThrow();
  });

  it("同じ頂点にスナップした場合は i<j の区間にできないのでエラーにする", () => {
    expect(() => extractVertexRange(vertices, [139.0101, 35.0], [139.0102, 35.0])).toThrow(/同じ頂点/);
  });

  it("折れ線の延長を Vincenty 距離の合計で求める", () => {
    const oneStep = pathLengthMeters([
      [139.0, 35.0],
      [139.01, 35.0],
    ]);
    const twoSteps = pathLengthMeters(vertices.slice(0, 3));
    expect(twoSteps).toBeCloseTo(oneStep * 2, 5);
  });
});
