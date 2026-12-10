create extension if not exists "postgis" with schema extensions cascade;

create table public.historical_sites (
  id bigint generated always as identity primary key,
  slug text not null unique,
  name text not null,
  site_type text not null,
  geom geography(Point, 4326) not null,
  publish_status text not null check (publish_status in ('draft', 'published')),
  created_at timestamptz not null default now()
);

create index historical_sites_geom_gist_idx
  on public.historical_sites using gist (geom);

alter table public.historical_sites enable row level security;

revoke all on table public.historical_sites from anon;
revoke all on table public.historical_sites from authenticated;

create function public.find_nearby_sites(
  lon double precision,
  lat double precision,
  radius_m double precision,
  max_results integer default 20
)
returns table (
  slug text,
  name text,
  site_type text,
  site_lon double precision,
  site_lat double precision,
  distance_m double precision
)
language plpgsql
stable
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  input_lon double precision := $1;
  input_lat double precision := $2;
  input_radius_m double precision := $3;
  input_max_results integer := $4;
  center geography;
begin
  if input_lon is null or input_lon < 122 or input_lon > 154 then
    raise exception 'lon must be between 122 and 154' using errcode = '22023';
  end if;
  if input_lat is null or input_lat < 20 or input_lat > 46 then
    raise exception 'lat must be between 20 and 46' using errcode = '22023';
  end if;
  if input_radius_m is null or input_radius_m < 1 or input_radius_m > 50000 then
    raise exception 'radius_m must be between 1 and 50000' using errcode = '22023';
  end if;
  if input_max_results is null or input_max_results < 1 or input_max_results > 100 then
    raise exception 'max_results must be between 1 and 100' using errcode = '22023';
  end if;

  center := st_setsrid(st_makepoint(input_lon, input_lat), 4326)::geography;

  return query
    select
      sites.slug,
      sites.name,
      sites.site_type,
      st_x(sites.geom::geometry),
      st_y(sites.geom::geometry),
      st_distance(sites.geom, center)
    from public.historical_sites as sites
    where sites.publish_status = 'published'
      and st_dwithin(sites.geom, center, input_radius_m)
    order by st_distance(sites.geom, center) asc
    limit input_max_results;
end;
$$;

revoke execute on function public.find_nearby_sites(double precision, double precision, double precision, integer) from public;
grant execute on function public.find_nearby_sites(double precision, double precision, double precision, integer) to anon;
grant execute on function public.find_nearby_sites(double precision, double precision, double precision, integer) to authenticated;
