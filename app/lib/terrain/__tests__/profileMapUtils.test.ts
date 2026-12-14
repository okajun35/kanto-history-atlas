import { describe, expect, it } from "vitest";

import {
  buildProfileCursorFeatureCollection,
  buildProfileLineFeatureCollection,
  findNearestProfileSampleIndex,
} from "../profileMapUtils";

const samples = [
  { d_m: 0, lon: 0, lat: 0, elev_m: 10 },
  { d_m: 10, lon: 1, lat: 0, elev_m: 20 },
  { d_m: 20, lon: 2, lat: 0, elev_m: null },
];
const project = (lonLat: [number, number]) => ({ x: lonLat[0] * 100, y: lonLat[1] * 100 });

describe("findNearestProfileSampleIndex", () => {
  it("断面線の近くでは最も近い sample index を返す", () => {
    expect(findNearestProfileSampleIndex(samples, { x: 105, y: 8 }, project, 12)).toBe(1);
    expect(findNearestProfileSampleIndex(samples, { x: 50, y: 5 }, project, 12)).toBe(0);
  });

  it("断面線から離れていれば null を返す", () => {
    expect(findNearestProfileSampleIndex(samples, { x: 100, y: 30 }, project, 12)).toBeNull();
  });

  it("sample 間の直線に近い場合も拾う", () => {
    expect(findNearestProfileSampleIndex(samples, { x: 49, y: 1 }, project, 4)).toBe(0);
  });
});

describe("profile GeoJSON", () => {
  it("断面線と A/B 端点を FeatureCollection として作る", () => {
    const collection = buildProfileLineFeatureCollection({
      geometry: [
        [139.53, 35.322],
        [139.58, 35.322],
      ],
    });
    expect(collection.features).toHaveLength(3);
    expect(collection.features[0].geometry.type).toBe("LineString");
    expect(collection.features[1].properties).toMatchObject({ endpoint: "A", label: "A" });
    expect(collection.features[2].properties).toMatchObject({ endpoint: "B", label: "B" });
  });

  it("地図上の同期カーソルを作り、標高欠損を保持する", () => {
    const collection = buildProfileCursorFeatureCollection(samples[2]);
    expect(collection.features).toHaveLength(1);
    expect(collection.features[0].properties).toMatchObject({ d_m: 20, elev_m: null });
    expect(buildProfileCursorFeatureCollection(null).features).toHaveLength(0);
  });
});
