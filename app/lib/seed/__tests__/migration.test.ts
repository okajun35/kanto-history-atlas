import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const migration = readFileSync(new URL("../../../migrations/20261215090000_add_chapters_and_claim_types.sql", import.meta.url), "utf8");

describe("20261215090000_add_chapters_and_claim_types.sql", () => {
  it("章・claim_type・地形分析参照の列と制約を追加する", () => {
    expect(migration).toContain("add column region_slug text not null");
    expect(migration).toContain("alter column event_id drop not null");
    expect(migration).toContain("add column chapter_slug text null");
    expect(migration).toContain("add column chapter jsonb not null");
    expect(migration).toContain("add column claim_type text not null");
    expect(migration).toContain("add column profile_slug text null");
    expect(migration).toContain("add column step_id bigint null references public.scenario_steps");
    expect(migration).toContain("'historical_fact', 'geographic_observation', 'interpretation', 'tradition'");
    expect(migration).toContain("entity_type in ('site', 'event', 'step')");
  });

  it("get_scenario が章と新しい claim 項目を返す", () => {
    expect(migration).toContain("create or replace function public.get_scenario");
    expect(migration).toContain("chapter_slug");
    expect(migration).toContain("claim_type");
    expect(migration).toContain("profile_slug");
    expect(migration).toContain("set search_path = ''");
    expect(migration).toContain("security definer");
  });
});
