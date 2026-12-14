alter table public.scenarios
  add column region_slug text not null default 'tokyo-bay';

alter table public.scenarios
  alter column region_slug drop default;

alter table public.scenarios
  add constraint scenarios_region_slug_format_check
  check (region_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$');

alter table public.scenario_steps
  alter column event_id drop not null,
  add column chapter_slug text null,
  add column chapter jsonb not null default '{}'::jsonb;

alter table public.scenario_steps
  add constraint scenario_steps_chapter_slug_format_check
  check (chapter_slug is null or chapter_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$');

alter table public.scenario_steps
  add constraint scenario_steps_chapter_object_check
  check (pg_catalog.jsonb_typeof(chapter) = 'object');

alter table public.scenario_steps
  add constraint scenario_steps_scenario_chapter_slug_unique
  unique (scenario_id, chapter_slug);

alter table public.feature_sources
  add column claim_type text not null default 'historical_fact',
  add column profile_slug text null,
  add column step_id bigint null references public.scenario_steps (id) on delete cascade;

alter table public.feature_sources
  alter column claim_type drop default;

alter table public.feature_sources
  add constraint feature_sources_claim_type_check
  check (claim_type in ('historical_fact', 'geographic_observation', 'interpretation', 'tradition'));

alter table public.feature_sources
  add constraint feature_sources_profile_slug_format_check
  check (profile_slug is null or profile_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$');

alter table public.feature_sources
  drop constraint if exists feature_sources_entity_type_check;

alter table public.feature_sources
  drop constraint if exists feature_sources_entity_check;

alter table public.feature_sources
  add constraint feature_sources_entity_type_check
  check (entity_type in ('site', 'event', 'step'));

alter table public.feature_sources
  add constraint feature_sources_entity_check check (
    (entity_type = 'site' and site_id is not null and event_id is null and step_id is null)
    or (entity_type = 'event' and event_id is not null and site_id is null and step_id is null)
    or (entity_type = 'step' and step_id is not null and site_id is null and event_id is null)
  );

create index feature_sources_step_id_idx
  on public.feature_sources (step_id);

create or replace function public.get_scenario(scenario_slug pg_catalog.text)
returns pg_catalog.jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  scenario_row public.scenarios%rowtype;
  result pg_catalog.jsonb;
begin
  if scenario_slug is null or scenario_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then
    return null;
  end if;

  select s.* into scenario_row
  from public.scenarios as s
  where s.slug = scenario_slug;

  if not found then
    return null;
  end if;

  with published_sites as (
    select
      hs.id,
      hs.slug,
      hs.name,
      hs.site_type,
      extensions.st_x(cast(hs.geom as extensions.geometry)) as lon,
      extensions.st_y(cast(hs.geom as extensions.geometry)) as lat,
      hs.location_basis,
      hs.description,
      hs.publish_status
    from public.scenario_sites as ss
    join public.historical_sites as hs on hs.id = ss.site_id
    where ss.scenario_id = scenario_row.id
      and hs.publish_status = 'published'
  ),
  published_events as (
    select
      he.id,
      he.slug,
      he.title,
      he.start_date,
      he.end_date,
      he.date_precision,
      he.japanese_date,
      hs.slug as site_slug,
      he.site_id,
      he.summary,
      he.publish_status
    from public.historical_events as he
    left join public.historical_sites as hs on hs.id = he.site_id
    where he.scenario_id = scenario_row.id
      and he.publish_status = 'published'
      and (
        he.site_id is null
        or exists (
          select 1
          from published_sites as ps
          where ps.id = he.site_id
        )
      )
  ),
  published_steps as (
    select
      st.id,
      st.seq,
      st.chapter_slug,
      pe.slug as event_slug,
      st.display_year,
      st.camera,
      st.chapter
    from public.scenario_steps as st
    left join published_events as pe on pe.id = st.event_id
    where st.scenario_id = scenario_row.id
      and (st.event_id is null or pe.id is not null)
  ),
  included_claims as (
    select
      fs.id,
      fs.entity_type,
      case
        when fs.entity_type = 'site' then site_row.slug
        when fs.entity_type = 'event' then event_row.slug
        else step_row.chapter_slug
      end as entity_slug,
      fs.claim_type,
      src.slug as source_slug,
      fs.source_id,
      fs.aspect,
      fs.locator,
      fs.assertion,
      fs.certainty,
      fs.profile_slug
    from public.feature_sources as fs
    join public.historical_sources as src on src.id = fs.source_id
    left join public.historical_sites as site_row on site_row.id = fs.site_id
    left join public.historical_events as event_row on event_row.id = fs.event_id
    left join published_steps as step_row on step_row.id = fs.step_id
    where exists (
        select 1
        from published_sites as ps
        where ps.id = fs.site_id
      )
      or exists (
        select 1
        from published_events as pe
        where pe.id = fs.event_id
      )
      or exists (
        select 1
        from published_steps as ps
        where ps.id = fs.step_id
          and ps.chapter_slug is not null
      )
  ),
  included_sources as (
    select
      src.id,
      src.slug,
      src.title,
      src.publisher,
      src.url,
      src.published,
      src.accessed_at,
      src.license,
      src.kind,
      src.citation
    from public.historical_sources as src
    where exists (
      select 1
      from included_claims as claim_row
      where claim_row.source_id = src.id
    )
  )
  select pg_catalog.jsonb_build_object(
    'scenario', pg_catalog.jsonb_build_object(
      'slug', scenario_row.slug,
      'region_slug', scenario_row.region_slug,
      'title', scenario_row.title,
      'summary', scenario_row.summary,
      'start_year', scenario_row.start_year,
      'end_year', scenario_row.end_year,
      'default_camera', scenario_row.default_camera
    ),
    'sources', coalesce(
      (
        select pg_catalog.jsonb_agg(
          pg_catalog.jsonb_build_object(
            'slug', src.slug,
            'title', src.title,
            'publisher', src.publisher,
            'url', src.url,
            'published', src.published,
            'accessed_at', src.accessed_at,
            'license', src.license,
            'kind', src.kind,
            'citation', src.citation
          )
          order by src.slug
        )
        from included_sources as src
      ),
      cast('[]' as pg_catalog.jsonb)
    ),
    'sites', coalesce(
      (
        select pg_catalog.jsonb_agg(
          pg_catalog.jsonb_build_object(
            'slug', site_row.slug,
            'name', site_row.name,
            'site_type', site_row.site_type,
            'lon', site_row.lon,
            'lat', site_row.lat,
            'location_basis', site_row.location_basis,
            'description', site_row.description,
            'publish_status', site_row.publish_status
          )
          order by site_row.slug
        )
        from published_sites as site_row
      ),
      cast('[]' as pg_catalog.jsonb)
    ),
    'events', coalesce(
      (
        select pg_catalog.jsonb_agg(
          pg_catalog.jsonb_build_object(
            'slug', event_row.slug,
            'title', event_row.title,
            'start_date', event_row.start_date,
            'end_date', event_row.end_date,
            'date_precision', event_row.date_precision,
            'japanese_date', event_row.japanese_date,
            'site_slug', event_row.site_slug,
            'summary', event_row.summary,
            'publish_status', event_row.publish_status
          )
          order by event_row.start_date, event_row.slug
        )
        from published_events as event_row
      ),
      cast('[]' as pg_catalog.jsonb)
    ),
    'steps', coalesce(
      (
        select pg_catalog.jsonb_agg(
          (
            pg_catalog.jsonb_build_object(
              'seq', step_row.seq,
              'event_slug', step_row.event_slug,
              'display_year', step_row.display_year,
              'camera', step_row.camera
            )
            || case
              when step_row.chapter_slug is null then cast('{}' as pg_catalog.jsonb)
              else pg_catalog.jsonb_build_object('slug', step_row.chapter_slug)
            end
            || step_row.chapter
          )
          order by step_row.seq
        )
        from published_steps as step_row
      ),
      cast('[]' as pg_catalog.jsonb)
    ),
    'claims', coalesce(
      (
        select pg_catalog.jsonb_agg(
          (
            pg_catalog.jsonb_build_object(
              'entity_type', claim_row.entity_type,
              'entity_slug', claim_row.entity_slug,
              'claim_type', claim_row.claim_type,
              'source_slug', claim_row.source_slug,
              'locator', claim_row.locator,
              'assertion', claim_row.assertion,
              'certainty', claim_row.certainty,
              'aspect', claim_row.aspect
            )
            || case
              when claim_row.profile_slug is null then cast('{}' as pg_catalog.jsonb)
              else pg_catalog.jsonb_build_object('profile_slug', claim_row.profile_slug)
            end
          )
          order by claim_row.entity_type, claim_row.entity_slug, claim_row.source_slug, claim_row.locator, claim_row.assertion, claim_row.certainty, claim_row.aspect nulls first
        )
        from included_claims as claim_row
      ),
      cast('[]' as pg_catalog.jsonb)
    )
  ) into result;

  return result;
end;
$$;

revoke execute on function public.get_scenario(text) from public;
grant execute on function public.get_scenario(text) to anon;
grant execute on function public.get_scenario(text) to authenticated;
