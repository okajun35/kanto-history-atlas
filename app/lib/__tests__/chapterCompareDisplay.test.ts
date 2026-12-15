import { describe, expect, it } from "vitest";

import { chapterDisplaySettings } from "../chapterDisplay";
import type { StepSeed } from "../seed/schema";

describe("chapterDisplaySettings profile_view", () => {
  it("compare の章では profile_slugs を比較用の集合として返す", () => {
    const step: StepSeed = {
      seq: 1,
      event_slug: null,
      display_year: 1600,
      profile_slugs: ["route-a", "route-b"],
      profile_view: "compare",
      camera: { center: [139.1, 35.2], zoom: 11 },
    };
    expect(chapterDisplaySettings(step)).toMatchObject({
      profileView: "compare",
      profileSlugs: ["route-a", "route-b"],
      profileSlug: "route-a",
      clearProfile: false,
    });
  });

  it("省略時は single で、単一断面の従来の指定として返す", () => {
    const step: StepSeed = {
      seq: 1,
      event_slug: null,
      display_year: 1600,
      profile_slugs: ["route-a"],
      camera: { center: [139.1, 35.2], zoom: 11 },
    };
    expect(chapterDisplaySettings(step)).toMatchObject({
      profileView: "single",
      profileSlugs: ["route-a"],
      profileSlug: "route-a",
      clearProfile: false,
    });
  });
});
