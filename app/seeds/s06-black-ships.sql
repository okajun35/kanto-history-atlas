begin;

insert into public.scenarios (slug, title, summary, start_year, end_year, default_camera)
values (
  's06-black-ships',
  'ペリーの黒船来航',
  '',
  1853,
  1854,
  '{"center":[139.75,35.4],"zoom":9}'::jsonb
)
on conflict (slug) do update set
  title = excluded.title,
  summary = excluded.summary,
  start_year = excluded.start_year,
  end_year = excluded.end_year,
  default_camera = excluded.default_camera;

with expected_event_slugs(slug) as (
  select cast(null as text) as slug where false
)
delete from public.historical_events as he
where he.scenario_id = (select sc.id from public.scenarios as sc where sc.slug = 's06-black-ships')
  and not exists (
    select 1
    from expected_event_slugs as expected
    where expected.slug = he.slug
  );

with expected_site_slugs(slug) as (
  select cast(null as text) as slug where false
),
stale_links as (
  delete from public.scenario_sites as ss
  where ss.scenario_id = (select sc.id from public.scenarios as sc where sc.slug = 's06-black-ships')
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
      and ss.scenario_id <> (select sc.id from public.scenarios as sc where sc.slug = 's06-black-ships')
  )
  and not exists (
    select 1
    from public.historical_events as he
    where he.site_id = hs.id
  );

with expected_step_slugs(slug) as (
  select cast(null as text) as slug where false
)
delete from public.scenario_steps as st
where st.scenario_id = (select sc.id from public.scenarios as sc where sc.slug = 's06-black-ships')
  and not exists (
    select 1
    from expected_step_slugs as expected
    where expected.slug = st.slug
  );

with expected_claim_slugs(slug) as (
  select cast(null as text) as slug where false
),
scenario_entities as (
  select hs.id as site_id, cast(null as bigint) as event_id
  from public.scenario_sites as ss
  join public.historical_sites as hs on hs.id = ss.site_id
  where ss.scenario_id = (select sc.id from public.scenarios as sc where sc.slug = 's06-black-ships')
  union all
  select cast(null as bigint) as site_id, he.id as event_id
  from public.historical_events as he
  where he.scenario_id = (select sc.id from public.scenarios as sc where sc.slug = 's06-black-ships')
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
)
  and not exists (
    select 1
    from expected_claim_slugs as expected
    where expected.slug = fs.slug
  );

with expected_source_slugs(slug) as (
  select cast(null as text) as slug where false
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
  );

commit;
