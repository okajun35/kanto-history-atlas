alter table public.historical_sites
  add column description text not null default '',
  add column location_basis text not null default 'estimated';

alter table public.historical_sites
  add constraint historical_sites_location_basis_check
  check (location_basis in ('original_site', 'ruins', 'monument', 'reconstructed', 'estimated'));

create index historical_sites_publish_status_idx
  on public.historical_sites (publish_status);

create table public.scenarios (
  id bigint generated always as identity primary key,
  slug text not null unique,
  title text not null,
  summary text not null default '',
  start_year integer not null,
  end_year integer not null,
  default_camera jsonb not null,
  created_at timestamptz not null default now(),
  constraint scenarios_year_range_check check (start_year <= end_year)
);

create table public.scenario_sites (
  scenario_id bigint not null references public.scenarios (id) on delete cascade,
  site_id bigint not null references public.historical_sites (id) on delete cascade,
  slug text not null unique,
  created_at timestamptz not null default now(),
  primary key (scenario_id, site_id)
);

create table public.historical_sources (
  id bigint generated always as identity primary key,
  slug text not null unique,
  title text not null,
  publisher text not null default '',
  url text not null check (url like 'https://%'),
  published text not null default '',
  accessed_at date not null,
  license text not null check (length(btrim(license)) > 0),
  kind text not null check (kind in ('primary', 'secondary', 'dataset')),
  citation text not null default '',
  created_at timestamptz not null default now()
);

create table public.historical_events (
  id bigint generated always as identity primary key,
  slug text not null unique,
  scenario_id bigint not null references public.scenarios (id) on delete cascade,
  title text not null,
  start_date text not null,
  end_date text null,
  date_precision text not null check (date_precision in ('day', 'month', 'year')),
  japanese_date text null,
  site_id bigint null references public.historical_sites (id) on delete restrict,
  summary text not null default '',
  publish_status text not null check (publish_status in ('draft', 'published')),
  created_at timestamptz not null default now()
);

create table public.scenario_steps (
  id bigint generated always as identity primary key,
  slug text not null unique,
  scenario_id bigint not null references public.scenarios (id) on delete cascade,
  seq integer not null check (seq > 0),
  event_id bigint not null references public.historical_events (id) on delete cascade,
  display_year integer not null,
  camera jsonb not null,
  created_at timestamptz not null default now(),
  unique (scenario_id, seq)
);

create table public.feature_sources (
  id bigint generated always as identity primary key,
  slug text not null unique,
  entity_type text not null check (entity_type in ('site', 'event')),
  site_id bigint null references public.historical_sites (id) on delete cascade,
  event_id bigint null references public.historical_events (id) on delete cascade,
  source_id bigint not null references public.historical_sources (id) on delete restrict,
  aspect text null check (aspect in ('location', 'date', 'content')),
  locator text not null default '',
  assertion text not null,
  certainty text not null check (certainty in ('confirmed', 'estimated', 'disputed')),
  created_at timestamptz not null default now(),
  constraint feature_sources_entity_check check (
    (entity_type = 'site' and site_id is not null and event_id is null)
    or (entity_type = 'event' and event_id is not null and site_id is null)
  )
);

create index scenario_sites_site_id_idx
  on public.scenario_sites (site_id);

create index historical_events_scenario_id_idx
  on public.historical_events (scenario_id);

create index historical_events_site_id_idx
  on public.historical_events (site_id);

create index historical_events_publish_status_idx
  on public.historical_events (publish_status);

create index scenario_steps_event_id_idx
  on public.scenario_steps (event_id);

create index feature_sources_site_id_idx
  on public.feature_sources (site_id);

create index feature_sources_event_id_idx
  on public.feature_sources (event_id);

create index feature_sources_source_id_idx
  on public.feature_sources (source_id);

alter table public.scenarios enable row level security;
alter table public.scenario_sites enable row level security;
alter table public.historical_sources enable row level security;
alter table public.historical_events enable row level security;
alter table public.scenario_steps enable row level security;
alter table public.feature_sources enable row level security;

revoke all on table public.scenarios from anon;
revoke all on table public.scenarios from authenticated;
revoke all on table public.scenario_sites from anon;
revoke all on table public.scenario_sites from authenticated;
revoke all on table public.historical_sources from anon;
revoke all on table public.historical_sources from authenticated;
revoke all on table public.historical_events from anon;
revoke all on table public.historical_events from authenticated;
revoke all on table public.scenario_steps from anon;
revoke all on table public.scenario_steps from authenticated;
revoke all on table public.feature_sources from anon;
revoke all on table public.feature_sources from authenticated;

create function public.get_scenario(scenario_slug pg_catalog.text)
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
      pe.slug as event_slug,
      st.display_year,
      st.camera
    from public.scenario_steps as st
    join published_events as pe on pe.id = st.event_id
    where st.scenario_id = scenario_row.id
  ),
  included_claims as (
    select
      fs.id,
      fs.entity_type,
      case
        when fs.entity_type = 'site' then site_row.slug
        else event_row.slug
      end as entity_slug,
      src.slug as source_slug,
      fs.source_id,
      fs.aspect,
      fs.locator,
      fs.assertion,
      fs.certainty
    from public.feature_sources as fs
    join public.historical_sources as src on src.id = fs.source_id
    left join public.historical_sites as site_row on site_row.id = fs.site_id
    left join public.historical_events as event_row on event_row.id = fs.event_id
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
          pg_catalog.jsonb_build_object(
            'seq', step_row.seq,
            'event_slug', step_row.event_slug,
            'display_year', step_row.display_year,
            'camera', step_row.camera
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
          pg_catalog.jsonb_build_object(
            'entity_type', claim_row.entity_type,
            'entity_slug', claim_row.entity_slug,
            'source_slug', claim_row.source_slug,
            'locator', claim_row.locator,
            'assertion', claim_row.assertion,
            'certainty', claim_row.certainty,
            'aspect', claim_row.aspect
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
