import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const migration = readFileSync(new URL("../../../migrations/20261215120000_add_historical_roads.sql", import.meta.url), "utf8");

describe("20261215120000_add_historical_roads.sql", () => {
  it("historical_roads テーブルを RLS 付きで追加し、公開権限を付けない", () => {
    expect(migration).toContain("create table public.historical_roads");
    expect(migration).toContain("id bigint generated always as identity primary key");
    expect(migration).toContain("slug text not null unique");
    expect(migration).toContain("scenario_id bigint not null references public.scenarios (id) on delete cascade");
    expect(migration).toContain("road_slug text not null");
    expect(migration).toContain("road_type text not null");
    expect(migration).toContain("'edo_highway', 'medieval_road', 'ancient_road', 'other'");
    expect(migration).toContain("segments jsonb not null");
    expect(migration).toContain("jsonb_typeof(segments) = 'array'");
    expect(migration).toContain("unique (scenario_id, road_slug)");
    expect(migration).toContain("alter table public.historical_roads enable row level security");
    expect(migration).toContain("revoke all on table public.historical_roads from anon");
    expect(migration).not.toContain("grant all on table public.historical_roads");
  });

  it("feature_sources を road entity に対応させ、どれか 1 つの entity だけを要求する", () => {
    expect(migration).toContain("add column road_id bigint null references public.historical_roads (id) on delete cascade");
    expect(migration).toContain("drop constraint if exists feature_sources_entity_type_check");
    expect(migration).toContain("drop constraint if exists feature_sources_entity_check");
    expect(migration).toContain("entity_type in ('site', 'event', 'step', 'road')");
    expect(migration).toContain("add constraint feature_sources_entity_check");
    expect(migration).toContain("entity_type = 'road' and road_id is not null and site_id is null and event_id is null and step_id is null");
  });

  it("get_scenario が published の道・segments・road claim を公開静的 JSON と同じ形で返す", () => {
    expect(migration).toContain("create or replace function public.get_scenario");
    expect(migration).toContain("published_roads as");
    expect(migration).toContain("hr.publish_status = 'published'");
    expect(migration).toContain("'roads', coalesce");
    expect(migration).toContain("'segments', road_row.segments");
    expect(migration).toContain("result := result - 'roads'");
    expect(migration).toContain("when fs.entity_type = 'road' then road_row.road_slug");
    expect(migration).toContain("road_row.road_slug");
    expect(migration).toContain("set search_path = ''");
    expect(migration).toContain("security definer");
  });
});
