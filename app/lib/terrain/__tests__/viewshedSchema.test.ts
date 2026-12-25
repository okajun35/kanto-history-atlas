import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { viewshedDataSchema } from "../viewshedSchema";

const appRoot = path.resolve(__dirname, "../../..");
const viewshedDir = path.join(appRoot, "public", "data", "viewshed");

const validViewshed = {
  slug: "kamakura-ryozen",
  title: "霊山の頂",
  observer: [139.5312381, 35.3079636],
  observer_ground_m: 83.5,
  eye_height_m: 1.5,
  target_height_m: 1.5,
  dataset_id: "gsi-dem5a",
  zoom: 15,
  pixel_size_m: 3.9,
  coordinates: [
    [139.4824219, 35.3479657],
    [139.5922852, 35.3479657],
    [139.5922852, 35.2815007],
    [139.4824219, 35.2815007],
  ],
  note: "検証用の注記",
  generated_at: "2026-12-25",
};

describe("viewshed data schema", () => {
  it("決定済みの形の可視領域 JSON を受け付ける", () => {
    const result = viewshedDataSchema.safeParse(validViewshed);

    expect(result.success).toBe(true);
    if (result.success) expect(result.data.coordinates).toHaveLength(4);
  });

  it.each([
    ["coordinates が 3 点", { coordinates: validViewshed.coordinates.slice(0, 3) }],
    ["coordinates が 5 点", { coordinates: [...validViewshed.coordinates, validViewshed.coordinates[0]] }],
    ["経度が範囲外", { coordinates: [[181, 35.3], ...validViewshed.coordinates.slice(1)] }],
    ["緯度が範囲外", { observer: [139.5, 91] }],
    ["eye_height_m が 0", { eye_height_m: 0 }],
    ["target_height_m が負", { target_height_m: -0.1 }],
    ["pixel_size_m が 0", { pixel_size_m: 0 }],
    ["未定義の項目", { extra: true }],
  ])("%s の JSON を拒否する", (_name, override) => {
    expect(viewshedDataSchema.safeParse({ ...validViewshed, ...override }).success).toBe(false);
  });
});

describe("public/data/viewshed のデータ", () => {
  it("fall-1333 の 6 コマ目の viewshed の JSON と PNG が実在し、slug が一致する", () => {
    const seed = JSON.parse(readFileSync(path.join(appRoot, "data", "seed", "kamakura.json"), "utf8")) as {
      steps: Array<{ slug?: string; scene?: { beats: Array<{ viewshed?: { slug: string; label: string } }> } }>;
    };
    const fall = seed.steps.find((step) => step.slug === "fall-1333");
    const viewshed = fall?.scene?.beats[5].viewshed;
    if (!viewshed) throw new Error("fall-1333 beat 5 viewshed missing");

    expect(viewshed).toEqual({
      slug: "kamakura-ryozen",
      label: "霊山の頂から見える範囲（地形の試算）",
    });
    const jsonPath = path.join(viewshedDir, `${viewshed.slug}.json`);
    const pngPath = path.join(viewshedDir, `${viewshed.slug}.png`);
    expect(existsSync(jsonPath)).toBe(true);
    expect(existsSync(pngPath)).toBe(true);
    const parsed = viewshedDataSchema.safeParse(JSON.parse(readFileSync(jsonPath, "utf8")));
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.slug).toBe(viewshed.slug);
  });

  it("public/data/viewshed/*.json はすべてスキーマに合い、ファイル名と slug が一致する", () => {
    const fileNames = readdirSync(viewshedDir).filter((fileName) => fileName.endsWith(".json")).sort();
    expect(fileNames.length).toBeGreaterThanOrEqual(2);

    for (const fileName of fileNames) {
      const parsed = viewshedDataSchema.safeParse(JSON.parse(readFileSync(path.join(viewshedDir, fileName), "utf8")));
      expect(parsed.success, fileName).toBe(true);
      if (parsed.success) expect(parsed.data.slug, fileName).toBe(fileName.replace(/\.json$/u, ""));
      expect(existsSync(path.join(viewshedDir, fileName.replace(/\.json$/u, ".png"))), fileName).toBe(true);
    }
  });
});
