import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const migration = readFileSync(
  new URL("../../../migrations/20261215103000_add_scenario_publish_status.sql", import.meta.url),
  "utf8",
);

describe("20261215103000_add_scenario_publish_status.sql", () => {
  it("scenarios.publish_status を追加し、値を制約する", () => {
    expect(migration).toContain("alter table public.scenarios");
    expect(migration).toContain("add column publish_status text not null default 'published'");
    expect(migration).toContain("alter column publish_status drop default");
    expect(migration).toContain("publish_status in ('draft', 'published')");
  });

  it("get_scenario が draft のシナリオを返さない", () => {
    expect(migration).toContain("create or replace function public.get_scenario");
    expect(migration).toContain("scenario_row.publish_status <> 'published'");
    expect(migration).toContain("return null");
    expect(migration).toContain("'publish_status', scenario_row.publish_status");
  });
});
