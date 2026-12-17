import { describe, expect, it } from "vitest";

import { eventAndDescendantSlugs } from "../eventHierarchy";
import type { EventSeed } from "../schema";

function event(slug: string, parent_event_slug: string | null = null): EventSeed {
  return {
    slug,
    title: slug,
    start_date: "1333",
    end_date: null,
    date_precision: "year",
    japanese_date: null,
    site_slug: null,
    parent_event_slug,
    summary: "",
    publish_status: "draft",
  };
}

describe("eventAndDescendantSlugs", () => {
  it("親イベント自身と再帰的な子イベントの slug を返す", () => {
    const events = [
      event("root"),
      event("child-a", "root"),
      event("child-b", "root"),
      event("grandchild", "child-a"),
      event("other"),
    ];
    expect([...eventAndDescendantSlugs(events, "root")].sort()).toEqual(["child-a", "child-b", "grandchild", "root"]);
    expect([...eventAndDescendantSlugs(events, "child-a")].sort()).toEqual(["child-a", "grandchild"]);
  });

  it("存在しない親では空集合を返し、循環があっても無限に辿らない", () => {
    expect(eventAndDescendantSlugs([event("root")], "missing").size).toBe(0);
    const cyclic = [event("first", "second"), event("second", "first")];
    expect([...eventAndDescendantSlugs(cyclic, "first")].sort()).toEqual(["first", "second"]);
  });
});
