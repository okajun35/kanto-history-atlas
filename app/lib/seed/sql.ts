import { createHash } from "node:crypto";

import type { ClaimSeed, RoadSeed, SeedData, StepSeed } from "./schema";

export function escapeSqlString(value: string): string {
  return `'${value.replaceAll("'", "''")}'`;
}

function sqlNullableText(value: string | null): string {
  return value === null ? "cast(null as text)" : escapeSqlString(value);
}

function sqlNullableInteger(value: number | null): string {
  return value === null ? "cast(null as integer)" : String(value);
}

function sqlJsonb(value: unknown): string {
  return `${escapeSqlString(JSON.stringify(value))}::jsonb`;
}

function sqlNumber(value: number): string {
  return String(value);
}

function stableGeneratedSlug(prefix: string, parts: readonly unknown[]): string {
  const digest = createHash("sha256").update(JSON.stringify(parts)).digest("hex").slice(0, 32);
  return `${prefix}-${digest}`;
}

function scenarioSiteSlug(scenarioSlug: string, siteSlug: string): string {
  return stableGeneratedSlug("scenario-site", [scenarioSlug, siteSlug]);
}

function scenarioStepSlug(scenarioSlug: string, step: StepSeed): string {
  return stableGeneratedSlug("scenario-step", [scenarioSlug, step.seq]);
}

function scenarioRoadSlug(scenarioSlug: string, road: Pick<RoadSeed, "slug">): string {
  return stableGeneratedSlug("scenario-road", [scenarioSlug, road.slug]);
}

function stepChapterJson(step: StepSeed): Record<string, unknown> {
  const chapter: Record<string, unknown> = {};
  if (step.title !== undefined) chapter.title = step.title;
  if (step.question !== undefined) chapter.question = step.question;
  if (step.narrative !== undefined) chapter.narrative = step.narrative;
  if (step.layer_ids !== undefined) chapter.layer_ids = step.layer_ids;
  if (step.terrain_mode !== undefined) chapter.terrain_mode = step.terrain_mode;
  if (step.profile_slugs !== undefined) chapter.profile_slugs = step.profile_slugs;
  if (step.profile_view !== undefined) chapter.profile_view = step.profile_view;
  if (step.radial_slug !== undefined) chapter.radial_slug = step.radial_slug;
  if (step.road_slugs !== undefined) chapter.road_slugs = step.road_slugs;
  if (step.highlighted_sites !== undefined) chapter.highlighted_sites = step.highlighted_sites;
  if (step.scene !== undefined) chapter.scene = step.scene;
  return chapter;
}

function featureSourceSlug(claim: ClaimSeed, index: number): string {
  return stableGeneratedSlug("feature-source", [
    index,
    claim.entity_type,
    claim.entity_slug,
    claim.source_slug,
    claim.aspect ?? null,
    claim.locator,
    claim.assertion,
    claim.certainty,
  ]);
}

function singleColumnTextValues(values: readonly string[]): string {
  if (values.length === 0) {
    return "select cast(null as text) as slug where false";
  }
  const rows = values.map((value) => `    (${escapeSqlString(value)})`).join(",\n");
  return `select *
  from (values
${rows}
  ) as v(slug)`;
}

function valuesRows(rows: readonly (readonly string[])[]): string {
  return rows.map((row) => `  (${row.join(", ")})`).join(",\n");
}

function compareText(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

export function buildSeedSql(seed: SeedData): string {
  const scenarioSlug = escapeSqlString(seed.scenario.slug);
  const sections: string[] = ["begin;"];
  const sortedSites = [...seed.sites].sort((left, right) => compareText(left.slug, right.slug));
  const sortedSources = [...seed.sources].sort((left, right) => compareText(left.slug, right.slug));
  const sortedEvents = [...seed.events].sort(
    (left, right) => compareText(left.start_date, right.start_date) || compareText(left.slug, right.slug),
  );
  const sortedRoads = [...(seed.roads ?? [])].sort((left, right) => compareText(left.slug, right.slug));
  const sortedClaims = [...seed.claims].sort(
    (left, right) =>
      compareText(left.entity_type, right.entity_type) ||
      compareText(left.entity_slug, right.entity_slug) ||
      compareText(left.source_slug, right.source_slug) ||
      compareText(left.locator, right.locator) ||
      compareText(left.assertion, right.assertion) ||
      compareText(left.certainty, right.certainty) ||
      compareText(left.aspect ?? "", right.aspect ?? "") ||
      compareText(left.claim_type, right.claim_type) ||
      compareText(left.profile_slug ?? "", right.profile_slug ?? ""),
  );

  sections.push(`insert into public.scenarios (slug, region_slug, title, summary, start_year, end_year, default_camera, intro, publish_status)
values (
  ${escapeSqlString(seed.scenario.slug)},
  ${escapeSqlString(seed.scenario.region_slug)},
  ${escapeSqlString(seed.scenario.title)},
  ${escapeSqlString(seed.scenario.summary)},
  ${sqlNumber(seed.scenario.start_year)},
  ${sqlNumber(seed.scenario.end_year)},
  ${sqlJsonb(seed.scenario.default_camera)},
  ${seed.scenario.intro === undefined ? "cast(null as jsonb)" : sqlJsonb(seed.scenario.intro)},
  ${escapeSqlString(seed.scenario.publish_status ?? "published")}
)
on conflict (slug) do update set
  region_slug = excluded.region_slug,
  title = excluded.title,
  summary = excluded.summary,
  start_year = excluded.start_year,
  end_year = excluded.end_year,
  default_camera = excluded.default_camera,
  intro = excluded.intro,
  publish_status = excluded.publish_status;`);

  if (sortedSites.length > 0) {
    const rows = sortedSites.map((site) => [
      escapeSqlString(site.slug),
      escapeSqlString(site.name),
      escapeSqlString(site.site_type),
      `extensions.st_setsrid(extensions.st_makepoint(${sqlNumber(site.lon)}, ${sqlNumber(site.lat)}), 4326)::extensions.geography`,
      escapeSqlString(site.description),
      escapeSqlString(site.location_basis),
      escapeSqlString(site.publish_status),
    ]);
    sections.push(`insert into public.historical_sites (slug, name, site_type, geom, description, location_basis, publish_status)
values
${valuesRows(rows)}
on conflict (slug) do update set
  name = excluded.name,
  site_type = excluded.site_type,
  geom = excluded.geom,
  description = excluded.description,
  location_basis = excluded.location_basis,
  publish_status = excluded.publish_status;`);
  }

  if (sortedSites.length > 0) {
    const rows = sortedSites.map((site) => [
      escapeSqlString(site.slug),
      escapeSqlString(scenarioSiteSlug(seed.scenario.slug, site.slug)),
    ]);
    sections.push(`insert into public.scenario_sites (scenario_id, site_id, slug)
select sc.id, hs.id, input.link_slug
from (values
${valuesRows(rows)}
) as input(site_slug, link_slug)
join public.historical_sites as hs on hs.slug = input.site_slug
join public.scenarios as sc on sc.slug = ${scenarioSlug}
on conflict (slug) do update set
  scenario_id = excluded.scenario_id,
  site_id = excluded.site_id;`);
  }

  if (sortedSources.length > 0) {
    const rows = sortedSources.map((source) => [
      escapeSqlString(source.slug),
      escapeSqlString(source.title),
      escapeSqlString(source.publisher),
      escapeSqlString(source.url),
      escapeSqlString(source.published),
      `${escapeSqlString(source.accessed_at)}::date`,
      escapeSqlString(source.license),
      escapeSqlString(source.kind),
      escapeSqlString(source.citation),
    ]);
    sections.push(`insert into public.historical_sources (slug, title, publisher, url, published, accessed_at, license, kind, citation)
values
${valuesRows(rows)}
on conflict (slug) do update set
  title = excluded.title,
  publisher = excluded.publisher,
  url = excluded.url,
  published = excluded.published,
  accessed_at = excluded.accessed_at,
  license = excluded.license,
  kind = excluded.kind,
  citation = excluded.citation;`);
  }

  if (sortedRoads.length > 0) {
    const rows = sortedRoads.map((road) => [
      escapeSqlString(scenarioRoadSlug(seed.scenario.slug, road)),
      escapeSqlString(road.slug),
      escapeSqlString(road.name),
      escapeSqlString(road.road_type),
      escapeSqlString(road.period_label),
      sqlNullableInteger(road.valid_from_year),
      sqlNullableInteger(road.valid_to_year),
      escapeSqlString(road.description),
      sqlJsonb(road.segments),
      escapeSqlString(road.publish_status),
    ]);
    sections.push(`insert into public.historical_roads (slug, scenario_id, road_slug, name, road_type, period_label, valid_from_year, valid_to_year, description, segments, publish_status)
select
  input.slug,
  sc.id,
  input.road_slug,
  input.name,
  input.road_type,
  input.period_label,
  input.valid_from_year,
  input.valid_to_year,
  input.description,
  input.segments,
  input.publish_status
from (values
${valuesRows(rows)}
) as input(slug, road_slug, name, road_type, period_label, valid_from_year, valid_to_year, description, segments, publish_status)
join public.scenarios as sc on sc.slug = ${scenarioSlug}
on conflict (slug) do update set
  scenario_id = excluded.scenario_id,
  road_slug = excluded.road_slug,
  name = excluded.name,
  road_type = excluded.road_type,
  period_label = excluded.period_label,
  valid_from_year = excluded.valid_from_year,
  valid_to_year = excluded.valid_to_year,
  description = excluded.description,
  segments = excluded.segments,
  publish_status = excluded.publish_status;`);
  }

  sections.push(`with expected_road_slugs(slug) as (
  ${singleColumnTextValues(sortedRoads.map((road) => road.slug))}
)
delete from public.historical_roads as hr
where hr.scenario_id = (select sc.id from public.scenarios as sc where sc.slug = ${scenarioSlug})
  and not exists (
    select 1
    from expected_road_slugs as expected
    where expected.slug = hr.road_slug
  );`);

  if (sortedEvents.length > 0) {
    const hasEventParents = sortedEvents.some((event) => event.parent_event_slug !== null);
    const rows = sortedEvents.map((event) => {
      const row = [
        escapeSqlString(event.slug),
        escapeSqlString(event.title),
        escapeSqlString(event.start_date),
        sqlNullableText(event.end_date),
        escapeSqlString(event.date_precision),
        sqlNullableText(event.japanese_date),
        sqlNullableText(event.site_slug),
        escapeSqlString(event.summary),
        escapeSqlString(event.publish_status),
      ];
      if (hasEventParents) row.push(sqlNullableText(event.parent_event_slug));
      return row;
    });
    const insertColumns = hasEventParents
      ? "slug, scenario_id, title, start_date, end_date, date_precision, japanese_date, site_id, summary, publish_status, parent_event_id"
      : "slug, scenario_id, title, start_date, end_date, date_precision, japanese_date, site_id, summary, publish_status";
    const publishStatusSelect = hasEventParents ? "  input.publish_status,\n  cast(null as bigint)" : "  input.publish_status";
    const inputAliases = hasEventParents
      ? "slug, title, start_date, end_date, date_precision, japanese_date, site_slug, summary, publish_status, parent_event_slug"
      : "slug, title, start_date, end_date, date_precision, japanese_date, site_slug, summary, publish_status";
    const publishStatusUpdate = hasEventParents
      ? "  publish_status = excluded.publish_status,\n  parent_event_id = excluded.parent_event_id"
      : "  publish_status = excluded.publish_status";
    sections.push(`insert into public.historical_events (${insertColumns})
select
  input.slug,
  sc.id,
  input.title,
  input.start_date,
  input.end_date,
  input.date_precision,
  input.japanese_date,
  hs.id,
  input.summary,
${publishStatusSelect}
from (values
${valuesRows(rows)}
) as input(${inputAliases})
join public.scenarios as sc on sc.slug = ${scenarioSlug}
left join public.historical_sites as hs on hs.slug = input.site_slug
on conflict (slug) do update set
  scenario_id = excluded.scenario_id,
  title = excluded.title,
  start_date = excluded.start_date,
  end_date = excluded.end_date,
  date_precision = excluded.date_precision,
  japanese_date = excluded.japanese_date,
  site_id = excluded.site_id,
  summary = excluded.summary,
${publishStatusUpdate};`);

    if (hasEventParents) {
      const parentRows = sortedEvents.map((event) => [escapeSqlString(event.slug), sqlNullableText(event.parent_event_slug)]);
      sections.push(`with input(child_slug, parent_slug) as (values
${valuesRows(parentRows)}
)
update public.historical_events as child
set parent_event_id = parent.id
from input
left join public.historical_events as parent
  on parent.slug = input.parent_slug
where child.slug = input.child_slug
  and child.scenario_id = (select sc.id from public.scenarios as sc where sc.slug = ${scenarioSlug})
  and child.parent_event_id is distinct from parent.id;`);
    }
  }

  sections.push(`with expected_event_slugs(slug) as (
  ${singleColumnTextValues(sortedEvents.map((event) => event.slug))}
)
delete from public.historical_events as he
where he.scenario_id = (select sc.id from public.scenarios as sc where sc.slug = ${scenarioSlug})
  and not exists (
    select 1
    from expected_event_slugs as expected
    where expected.slug = he.slug
  );`);

  sections.push(`with expected_site_slugs(slug) as (
  ${singleColumnTextValues(sortedSites.map((site) => site.slug))}
),
stale_links as (
  delete from public.scenario_sites as ss
  where ss.scenario_id = (select sc.id from public.scenarios as sc where sc.slug = ${scenarioSlug})
    and not exists (
      select 1
      from expected_site_slugs as expected
      join public.historical_sites as hs on hs.slug = expected.slug
      where hs.id = ss.site_id
    )
  returning ss.site_id
)
delete from public.historical_sites as hs
where hs.id in (select stale_links.site_id from stale_links)
  and not exists (
    select 1
    from public.scenario_sites as ss
    where ss.site_id = hs.id
      and ss.scenario_id <> (select sc.id from public.scenarios as sc where sc.slug = ${scenarioSlug})
  )
  and not exists (
    select 1
    from public.historical_events as he
    where he.site_id = hs.id
  );`);

  const sortedSteps = [...seed.steps].sort((a, b) => a.seq - b.seq);
  if (sortedSteps.length > 0) {
    const rows = sortedSteps.map((step) => [
      escapeSqlString(scenarioStepSlug(seed.scenario.slug, step)),
      sqlNumber(step.seq),
      sqlNullableText(step.event_slug),
      sqlNumber(step.display_year),
      sqlJsonb(step.camera),
      sqlNullableText(step.slug ?? null),
      sqlJsonb(stepChapterJson(step)),
    ]);
    sections.push(`insert into public.scenario_steps (slug, scenario_id, seq, event_id, display_year, camera, chapter_slug, chapter)
select input.slug, sc.id, input.seq, he.id, input.display_year, input.camera, input.chapter_slug, input.chapter
from (values
${valuesRows(rows)}
) as input(slug, seq, event_slug, display_year, camera, chapter_slug, chapter)
join public.scenarios as sc on sc.slug = ${scenarioSlug}
left join public.historical_events as he on he.slug = input.event_slug
on conflict (slug) do update set
  scenario_id = excluded.scenario_id,
  seq = excluded.seq,
  event_id = excluded.event_id,
  display_year = excluded.display_year,
  camera = excluded.camera,
  chapter_slug = excluded.chapter_slug,
  chapter = excluded.chapter;`);
  }

  sections.push(`with expected_step_slugs(slug) as (
  ${singleColumnTextValues(sortedSteps.map((step) => scenarioStepSlug(seed.scenario.slug, step)))}
)
delete from public.scenario_steps as st
where st.scenario_id = (select sc.id from public.scenarios as sc where sc.slug = ${scenarioSlug})
  and not exists (
    select 1
    from expected_step_slugs as expected
    where expected.slug = st.slug
  );`);

  if (sortedClaims.length > 0) {
    const rows = sortedClaims.map((claim, index) => [
      escapeSqlString(featureSourceSlug(claim, index)),
      escapeSqlString(claim.entity_type),
      escapeSqlString(claim.entity_slug),
      escapeSqlString(claim.source_slug),
      sqlNullableText(claim.aspect ?? null),
      escapeSqlString(claim.locator),
      escapeSqlString(claim.assertion),
      escapeSqlString(claim.certainty),
      escapeSqlString(claim.claim_type),
      sqlNullableText(claim.profile_slug ?? null),
    ]);
    sections.push(`insert into public.feature_sources (slug, entity_type, site_id, event_id, step_id, road_id, source_id, aspect, locator, assertion, certainty, claim_type, profile_slug)
select
  input.slug,
  input.entity_type,
  site.id,
  event.id,
  step_row.id,
  road.id,
  source.id,
  input.aspect,
  input.locator,
  input.assertion,
  input.certainty,
  input.claim_type,
  input.profile_slug
from (values
${valuesRows(rows)}
) as input(slug, entity_type, entity_slug, source_slug, aspect, locator, assertion, certainty, claim_type, profile_slug)
join public.historical_sources as source on source.slug = input.source_slug
join public.scenarios as scenario on scenario.slug = ${scenarioSlug}
left join public.historical_sites as site
  on site.slug = input.entity_slug and input.entity_type = 'site'
left join public.historical_events as event
  on event.slug = input.entity_slug and input.entity_type = 'event'
left join public.scenario_steps as step_row
  on step_row.chapter_slug = input.entity_slug and input.entity_type = 'step' and step_row.scenario_id = scenario.id
left join public.historical_roads as road
  on road.road_slug = input.entity_slug and input.entity_type = 'road' and road.scenario_id = scenario.id
on conflict (slug) do update set
  entity_type = excluded.entity_type,
  site_id = excluded.site_id,
  event_id = excluded.event_id,
  step_id = excluded.step_id,
  road_id = excluded.road_id,
  source_id = excluded.source_id,
  aspect = excluded.aspect,
  locator = excluded.locator,
  assertion = excluded.assertion,
  certainty = excluded.certainty,
  claim_type = excluded.claim_type,
  profile_slug = excluded.profile_slug;`);
  }

  sections.push(`with expected_claim_slugs(slug) as (
  ${singleColumnTextValues(sortedClaims.map((claim, index) => featureSourceSlug(claim, index)))}
),
scenario_entities as (
  select hs.id as site_id, cast(null as bigint) as event_id, cast(null as bigint) as step_id, cast(null as bigint) as road_id
  from public.scenario_sites as ss
  join public.historical_sites as hs on hs.id = ss.site_id
  where ss.scenario_id = (select sc.id from public.scenarios as sc where sc.slug = ${scenarioSlug})
  union all
  select cast(null as bigint) as site_id, he.id as event_id, cast(null as bigint) as step_id, cast(null as bigint) as road_id
  from public.historical_events as he
  where he.scenario_id = (select sc.id from public.scenarios as sc where sc.slug = ${scenarioSlug})
  union all
  select cast(null as bigint) as site_id, cast(null as bigint) as event_id, st.id as step_id, cast(null as bigint) as road_id
  from public.scenario_steps as st
  where st.scenario_id = (select sc.id from public.scenarios as sc where sc.slug = ${scenarioSlug})
  union all
  select cast(null as bigint) as site_id, cast(null as bigint) as event_id, cast(null as bigint) as step_id, hr.id as road_id
  from public.historical_roads as hr
  where hr.scenario_id = (select sc.id from public.scenarios as sc where sc.slug = ${scenarioSlug})
)
delete from public.feature_sources as fs
where (
  exists (
    select 1
    from scenario_entities as se
    where se.site_id = fs.site_id
  )
  or exists (
    select 1
    from scenario_entities as se
    where se.event_id = fs.event_id
  )
  or exists (
    select 1
    from scenario_entities as se
    where se.step_id = fs.step_id
  )
  or exists (
    select 1
    from scenario_entities as se
    where se.road_id = fs.road_id
  )
)
  and not exists (
    select 1
    from expected_claim_slugs as expected
    where expected.slug = fs.slug
  );`);

  sections.push(`with expected_source_slugs(slug) as (
  ${singleColumnTextValues(sortedSources.map((source) => source.slug))}
)
delete from public.historical_sources as hs
where not exists (
    select 1
    from public.feature_sources as fs
    where fs.source_id = hs.id
  )
  and not exists (
    select 1
    from expected_source_slugs as expected
    where expected.slug = hs.slug
  );`);

  sections.push("commit;");
  return `${sections.join("\n\n")}\n`;
}
