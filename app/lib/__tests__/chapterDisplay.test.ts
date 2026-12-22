import { describe, expect, it } from "vitest";

import {
  chapterDisplaySettings,
  chapterLayerVisibility,
  isUserInitiatedMapMovement,
  shouldPauseForFreeExploration,
  stepToDisplayOnPlay,
} from "../chapterDisplay";
import { defaultLayerVisibility } from "../map/layerState";
import type { Region } from "../history/regions";
import type { StepSeed } from "../seed/schema";

const region = {
  slug: "tokyo-bay",
  name: { ja: "東京湾", en: "Tokyo Bay" },
  notice: { ja: "注意", en: "Notice" },
  default_camera: { center: [139.7, 35.3], zoom: 9 },
  camera_presets: [],
  layer_ids: ["hillshade", "elevation-tint", "edo-coast", "edo-roads", "sites"],
  default_layer_ids: ["hillshade", "sites"],
  elevation_ramp: null,
} as unknown as Region;

describe("chapterDisplaySettings", () => {
  it("章の camera、layer_ids、terrain_mode、先頭の断面を取り出す", () => {
    const step: StepSeed = {
      seq: 1,
      slug: "terrain-chapter",
      event_slug: null,
      display_year: 1200,
      layer_ids: ["hillshade", "sites"],
      terrain_mode: "3d",
      profile_slugs: ["first-profile", "second-profile"],
      camera: { center: [139.5, 35.3], zoom: 11, pitch: 55, bearing: -20 },
    };
    expect(chapterDisplaySettings(step)).toEqual({
      camera: { center: [139.5, 35.3], zoom: 11, pitch: 55, bearing: -20 },
      layerIds: ["hillshade", "sites"],
      terrainMode: "3d",
      profileSlug: "first-profile",
      profileSlugs: ["first-profile", "second-profile"],
      profileView: "single",
      clearProfile: false,
    });
  });

  it("scene を持つ章では章の camera ではなく第1コマの camera を使う", () => {
    const step: StepSeed = {
      seq: 1,
      event_slug: null,
      display_year: 1333,
      camera: { center: [139.5, 35.3], zoom: 11, pitch: 40 },
      scene: {
        beats: [
          {
            label: "第1コマ",
            claim_type: "interpretation",
            caption: "検証用",
            source_slugs: ["source"],
            camera: { center: [139.6, 35.31], zoom: 13, pitch: 60, bearing: 10 },
          },
          {
            label: "第2コマ",
            claim_type: "interpretation",
            caption: "検証用",
            source_slugs: ["source"],
            camera: { center: [139.7, 35.32], zoom: 14 },
          },
        ],
      },
    };

    expect(chapterDisplaySettings(step).camera).toEqual({ center: [139.6, 35.31], zoom: 13, pitch: 60, bearing: 10 });
  });

  it("指定の無い項目は undefined にし、profile_slugs が無ければ断面を変えない", () => {
    const step: StepSeed = {
      seq: 1,
      event_slug: null,
      display_year: 1200,
      camera: { center: [139.5, 35.3], zoom: 11 },
    };
    expect(chapterDisplaySettings(step)).toEqual({
      camera: { center: [139.5, 35.3], zoom: 11 },
      layerIds: undefined,
      terrainMode: undefined,
      profileSlug: undefined,
      profileSlugs: undefined,
      profileView: "single",
      clearProfile: false,
    });
  });

  it("profile_slugs が空配列なら断面を閉じる指定として扱う", () => {
    const step: StepSeed = {
      seq: 1,
      event_slug: null,
      display_year: 1200,
      profile_slugs: [],
      camera: { center: [139.5, 35.3], zoom: 11 },
    };
    expect(chapterDisplaySettings(step)).toEqual({
      camera: { center: [139.5, 35.3], zoom: 11 },
      layerIds: undefined,
      terrainMode: undefined,
      profileSlug: undefined,
      profileSlugs: [],
      profileView: "single",
      clearProfile: true,
    });
  });

  it("章の layer_ids を表示集合として扱い、現在と同じなら null を返す", () => {
    const current = defaultLayerVisibility(region);
    expect(chapterLayerVisibility(current, ["hillshade", "sites"])).toBeNull();

    const next = chapterLayerVisibility({ ...current, "edo-coast": true }, ["hillshade", "sites"]);
    expect(next).toMatchObject({ hillshade: true, sites: true, "edo-coast": false, "edo-roads": false });
  });


  it("再生再開時は現在の章、末尾からの再生では最初の章を選ぶ", () => {
    const first: StepSeed = { seq: 1, event_slug: null, display_year: 1200, camera: { center: [139, 35], zoom: 9 } };
    const last: StepSeed = { seq: 2, event_slug: null, display_year: 1201, camera: { center: [139.1, 35.1], zoom: 10 } };
    expect(stepToDisplayOnPlay([first, last], last, false)).toBe(first);
    expect(stepToDisplayOnPlay([first, last], first, true)).toBe(first);
    expect(stepToDisplayOnPlay([first], first, false)).toBe(first);
  });

  it("利用者由来の地図操作とプログラムによる移動を originalEvent で区別する", () => {
    expect(isUserInitiatedMapMovement({ originalEvent: {} })).toBe(true);
    expect(isUserInitiatedMapMovement({ originalEvent: undefined })).toBe(false);
    expect(isUserInitiatedMapMovement({})).toBe(false);
  });

  it("再生中の利用者操作だけを中断対象にする", () => {
    expect(shouldPauseForFreeExploration(true, true)).toBe(true);
    expect(shouldPauseForFreeExploration(true, false)).toBe(false);
    expect(shouldPauseForFreeExploration(false, true)).toBe(false);
  });
});
