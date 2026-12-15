begin;

insert into public.scenarios (slug, region_slug, title, summary, start_year, end_year, default_camera, intro, publish_status)
values (
  's06-black-ships',
  'tokyo-bay',
  'ペリーの黒船来航',
  '1853年と1854年、ペリーが率いるアメリカ艦隊が江戸湾に来航し、1854年に横浜で日米和親条約が結ばれた。浦賀・久里浜・横浜と、来航を受けて築かれた品川台場を、江戸末期の海岸線とあわせて見る。',
  1853,
  1854,
  '{"center":[139.75,35.4],"zoom":9}'::jsonb,
  cast(null as jsonb),
  'published'
)
on conflict (slug) do update set
  region_slug = excluded.region_slug,
  title = excluded.title,
  summary = excluded.summary,
  start_year = excluded.start_year,
  end_year = excluded.end_year,
  default_camera = excluded.default_camera,
  intro = excluded.intro,
  publish_status = excluded.publish_status;

insert into public.historical_sites (slug, name, site_type, geom, description, location_basis, publish_status)
values
  ('perry-landing-monument', 'ペリー上陸記念碑（ペリー公園）', 'monument', extensions.st_setsrid(extensions.st_makepoint(139.712031, 35.224175), 4326)::extensions.geography, '1853年7月14日（嘉永6年6月9日）にペリーが上陸し、浦賀奉行がアメリカ大統領の国書を受け取った場所に建つ記念碑。碑は明治34年（1901年）7月に建てられた。地図上の点は記念碑の位置で、上陸地点はこの付近。', 'monument', 'published'),
  ('shinagawa-daiba-3', '品川台場（第三台場）', 'battery', extensions.st_setsrid(extensions.st_makepoint(139.772222222, 35.633333333), 4326)::extensions.geography, 'ペリー来航を受け、幕府が江戸湾防備のために品川沖に築いた台場（砲台）の一つ。第三台場と第六台場が現存し、大正15年（1926年）に国の史跡に指定された。', 'original_site', 'published'),
  ('shinagawa-daiba-6', '品川台場（第六台場）', 'battery', extensions.st_setsrid(extensions.st_makepoint(139.766666666, 35.633611111), 4326)::extensions.geography, 'ペリー来航を受け、幕府が江戸湾防備のために品川沖に築いた台場（砲台）の一つ。第三台場と第六台場が現存し、大正15年（1926年）に国の史跡に指定された。', 'original_site', 'published'),
  ('uraga-bugyosho-site', '浦賀奉行所跡', 'magistrate_office', extensions.st_setsrid(extensions.st_makepoint(139.719208, 35.236488), 4326)::extensions.geography, '享保5年（1720年）に開設された浦賀奉行所の跡地（浦賀奉行所跡地公園）。江戸を往来する船の検査などを担い、1853年のペリー来航では奉行所の役人が交渉にあたり、久里浜で国書を受け取ることになった。', 'ruins', 'published'),
  ('uraga-tomyodo', '燈明堂（浦賀）', 'lighthouse', extensions.st_setsrid(extensions.st_makepoint(139.72902778, 35.23283333), 4326)::extensions.geography, '江戸時代に浦賀港の入口・燈明崎にあった和式灯台の跡地（横須賀市指定史跡）。現在の建物は石垣の上に復元されたもの。', 'reconstructed', 'published'),
  ('yokohama-treaty-site', '日米和親条約締結の地（横浜開港資料館）', 'treaty_site', extensions.st_setsrid(extensions.st_makepoint(139.644, 35.4475), 4326)::extensions.geography, '1854年に日米和親条約が結ばれた場所。条約の交渉と調印が行われた応接所はすでになく、現在は横浜開港資料館が建つ。地図上の点は資料館の位置。', 'original_site', 'published')
on conflict (slug) do update set
  name = excluded.name,
  site_type = excluded.site_type,
  geom = excluded.geom,
  description = excluded.description,
  location_basis = excluded.location_basis,
  publish_status = excluded.publish_status;

insert into public.scenario_sites (scenario_id, site_id, slug)
select sc.id, hs.id, input.link_slug
from (values
  ('perry-landing-monument', 'scenario-site-5a61027cd335b9bd306dfa4c343765d6'),
  ('shinagawa-daiba-3', 'scenario-site-2dcfe7b7f4935c67dd81547ab08471af'),
  ('shinagawa-daiba-6', 'scenario-site-3a24429fda299ed84606142283bcb220'),
  ('uraga-bugyosho-site', 'scenario-site-eaee768737dd133f357437aeb3e915c2'),
  ('uraga-tomyodo', 'scenario-site-516b3e8fe7aa3d4f385c791637acf55c'),
  ('yokohama-treaty-site', 'scenario-site-649a4e9b97d65f1b8bd2380715f2e0a3')
) as input(site_slug, link_slug)
join public.historical_sites as hs on hs.slug = input.site_slug
join public.scenarios as sc on sc.slug = 's06-black-ships'
on conflict (slug) do update set
  scenario_id = excluded.scenario_id,
  site_id = excluded.site_id;

insert into public.historical_sources (slug, title, publisher, url, published, accessed_at, license, kind, citation)
values
  ('bunka-shinagawa-daiba', '国指定文化財等データベース「品川台場」', '文化庁', 'https://kunishitei.bunka.go.jp/heritage/detail/401/687', '公開日不明（ウェブページ）', '2026-12-11'::date, '参照のみ（本文は転載しない）', 'secondary', '文化庁 国指定文化財等データベース「品川台場」'),
  ('gsi-address-search', '地理院地図 住所検索', '国土地理院', 'https://maps.gsi.go.jp/', '公開日不明（ウェブページ）', '2026-12-11'::date, '国土地理院コンテンツ利用規約', 'dataset', '国土地理院 地理院地図の住所検索'),
  ('minato-shinagawa-daiba-docs', '品川台場関連資料（港区文化財総合目録）', '港区立郷土歴史館', 'https://www.minato-rekishi.com/museum/2021/09/R03-03.html', '公開日不明（ウェブページ）', '2026-12-11'::date, '参照のみ（本文の著作権は港区。本文は転載しない）', 'secondary', '港区立郷土歴史館「品川台場関連資料」港区文化財総合目録'),
  ('perry-narrative-vol1', 'Narrative of the Expedition of an American Squadron to the China Seas and Japan, Vol. 1', 'Washington: Beverley Tucker, printer', 'https://archive.org/details/narrativeofexped0156perr', '1856', '2026-12-11'::date, 'Public domain', 'primary', 'Francis L. Hawks (comp.), Narrative of the Expedition of an American Squadron to the China Seas and Japan, Vol. 1, Washington: Beverley Tucker, 1856（Internet Archive: narrativeofexped0156perr）'),
  ('wikidata', 'Wikidata', 'Wikimedia Foundation', 'https://www.wikidata.org/', '公開日不明（ウェブページ）', '2026-12-11'::date, 'CC0 1.0', 'dataset', 'Wikidata（各項目の座標 P625）'),
  ('yokohama-kaikou-archives', '横浜開港資料館', '公益財団法人 横浜市ふるさと歴史財団', 'https://www.yokohama-history.org/facilities/kaikou/', '公開日不明（ウェブページ）', '2026-12-11'::date, '参照のみ（本文は転載しない）', 'secondary', '横浜市ふるさと歴史財団「横浜開港資料館」'),
  ('yokosuka-jokisen-hi', 'じょうきせんの碑', '横須賀市', 'https://www.city.yokosuka.kanagawa.jp/2120/g_info/l100004007.html', '公開日不明（ウェブページ）', '2026-12-11'::date, '参照のみ（本文の著作権は横須賀市。本文は転載しない）', 'secondary', '横須賀市「じょうきせんの碑」'),
  ('yokosuka-perry-park', '11.ペリー公園', '横須賀市', 'https://www.city.yokosuka.kanagawa.jp/2752/uraga_walk/yosii11.html', '公開日不明（ウェブページ）', '2026-12-11'::date, '参照のみ（本文の著作権は横須賀市。本文は転載しない）', 'secondary', '横須賀市「11.ペリー公園」'),
  ('yokosuka-tomyodo', '燈明堂', '横須賀市', 'https://www.city.yokosuka.kanagawa.jp/8120/sisetu/fc00000754.html', '公開日不明（ウェブページ）', '2026-12-11'::date, '参照のみ（本文の著作権は横須賀市。本文は転載しない）', 'secondary', '横須賀市「燈明堂」'),
  ('yokosuka-tomyodo-ato', '燈明堂跡及び周辺地域', '横須賀市', 'https://www.city.yokosuka.kanagawa.jp/8120/bunkazai/shi48.html', '公開日不明（ウェブページ）', '2026-12-11'::date, '参照のみ（本文の著作権は横須賀市。本文は転載しない）', 'secondary', '横須賀市「燈明堂跡及び周辺地域」'),
  ('yokosuka-uraga-bugyosho', '浦賀奉行所跡', '横須賀市', 'https://www.city.yokosuka.kanagawa.jp/2120/g_info/uragabugyosyo.html', '公開日不明（ウェブページ）', '2026-12-11'::date, '参照のみ（本文の著作権は横須賀市。本文は転載しない）', 'secondary', '横須賀市「浦賀奉行所跡」'),
  ('yokosuka-uraga-bugyosho-excavation', '浦賀奉行所跡発掘調査の現地見学会を開催します', '横須賀市', 'https://www.city.yokosuka.kanagawa.jp/8120/bunkazai/event/r6bugyosyo.html', '公開日不明（ウェブページ）', '2026-12-11'::date, '参照のみ（本文の著作権は横須賀市。本文は転載しない）', 'secondary', '横須賀市「浦賀奉行所跡発掘調査の現地見学会を開催します」')
on conflict (slug) do update set
  title = excluded.title,
  publisher = excluded.publisher,
  url = excluded.url,
  published = excluded.published,
  accessed_at = excluded.accessed_at,
  license = excluded.license,
  kind = excluded.kind,
  citation = excluded.citation;

with expected_road_slugs(slug) as (
  select cast(null as text) as slug where false
)
delete from public.historical_roads as hr
where hr.scenario_id = (select sc.id from public.scenarios as sc where sc.slug = 's06-black-ships')
  and not exists (
    select 1
    from expected_road_slugs as expected
    where expected.slug = hr.road_slug
  );

insert into public.historical_events (slug, scenario_id, title, start_date, end_date, date_precision, japanese_date, site_id, summary, publish_status)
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
  input.publish_status
from (values
  ('shinagawa-daiba-construction', '品川台場の築造が始まる', '1853', cast(null as text), 'year', '嘉永6年', 'shinagawa-daiba-3', 'ペリー来航を受け、幕府は江戸湾防備のため品川沖に台場（砲台）の築造を始めた。工事は翌年にかけて続いた。', 'published'),
  ('arrival-1853', 'ペリー艦隊が浦賀沖に来航', '1853-07-08', cast(null as text), 'day', '嘉永6年6月3日', cast(null as text), 'ペリーが率いるアメリカ艦隊4隻が浦賀沖に現れ、夕方に投錨した。', 'published'),
  ('kurihama-landing-1853', '久里浜に上陸し、大統領の国書を渡す', '1853-07-14', cast(null as text), 'day', '嘉永6年6月9日', 'perry-landing-monument', 'ペリーが久里浜（記録では Gori-hama）に上陸し、浦賀奉行がアメリカ大統領の国書を受け取った。', 'published'),
  ('departure-1853', '艦隊が江戸湾を去る', '1853-07-17', cast(null as text), 'day', cast(null as text), cast(null as text), '国書への返答を翌年に受け取ることにして、艦隊は江戸湾を離れた。', 'published'),
  ('return-1854', 'ペリー艦隊が再び来航', '1854-02-13', cast(null as text), 'day', cast(null as text), cast(null as text), '国書への返答を受け取るため、ペリーの艦隊が再び江戸湾に入り、前回の来航時に「American Anchorage」と名付けた地点に停泊した。', 'published'),
  ('treaty-of-kanagawa-1854', '横浜で日米和親条約を締結', '1854-03-31', cast(null as text), 'day', cast(null as text), 'yokohama-treaty-site', '横浜村に設けられた応接所（記録では treaty house）で、ペリーと日本側の全権が条約に調印した。', 'published')
) as input(slug, title, start_date, end_date, date_precision, japanese_date, site_slug, summary, publish_status)
join public.scenarios as sc on sc.slug = 's06-black-ships'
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
  publish_status = excluded.publish_status;

with expected_event_slugs(slug) as (
  select *
  from (values
    ('shinagawa-daiba-construction'),
    ('arrival-1853'),
    ('kurihama-landing-1853'),
    ('departure-1853'),
    ('return-1854'),
    ('treaty-of-kanagawa-1854')
  ) as v(slug)
)
delete from public.historical_events as he
where he.scenario_id = (select sc.id from public.scenarios as sc where sc.slug = 's06-black-ships')
  and not exists (
    select 1
    from expected_event_slugs as expected
    where expected.slug = he.slug
  );

with expected_site_slugs(slug) as (
  select *
  from (values
    ('perry-landing-monument'),
    ('shinagawa-daiba-3'),
    ('shinagawa-daiba-6'),
    ('uraga-bugyosho-site'),
    ('uraga-tomyodo'),
    ('yokohama-treaty-site')
  ) as v(slug)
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

insert into public.scenario_steps (slug, scenario_id, seq, event_id, display_year, camera, chapter_slug, chapter)
select input.slug, sc.id, input.seq, he.id, input.display_year, input.camera, input.chapter_slug, input.chapter
from (values
  ('scenario-step-1367accdee589b8aa4478ddaf325544d', 1, 'arrival-1853', 1853, '{"center":[139.72,35.24],"zoom":11}'::jsonb, cast(null as text), '{}'::jsonb),
  ('scenario-step-c0ed90132296d3291f21ab0167e41f04', 2, 'kurihama-landing-1853', 1853, '{"center":[139.712,35.224],"zoom":13}'::jsonb, cast(null as text), '{}'::jsonb),
  ('scenario-step-c0ca473d5ba19d7a68bbf835d423751f', 3, 'departure-1853', 1853, '{"center":[139.75,35.3],"zoom":9.5}'::jsonb, cast(null as text), '{}'::jsonb),
  ('scenario-step-d76879615d08e89b24e892cd8a4915d2', 4, 'shinagawa-daiba-construction', 1853, '{"center":[139.77,35.633],"zoom":13}'::jsonb, cast(null as text), '{}'::jsonb),
  ('scenario-step-e8e421327b287858bd5b371d1d65ad97', 5, 'return-1854', 1854, '{"center":[139.7,35.35],"zoom":10}'::jsonb, cast(null as text), '{}'::jsonb),
  ('scenario-step-ed33468928af115a72d4051de7a6ebeb', 6, 'treaty-of-kanagawa-1854', 1854, '{"center":[139.644,35.4475],"zoom":14}'::jsonb, cast(null as text), '{}'::jsonb)
) as input(slug, seq, event_slug, display_year, camera, chapter_slug, chapter)
join public.scenarios as sc on sc.slug = 's06-black-ships'
left join public.historical_events as he on he.slug = input.event_slug
on conflict (slug) do update set
  scenario_id = excluded.scenario_id,
  seq = excluded.seq,
  event_id = excluded.event_id,
  display_year = excluded.display_year,
  camera = excluded.camera,
  chapter_slug = excluded.chapter_slug,
  chapter = excluded.chapter;

with expected_step_slugs(slug) as (
  select *
  from (values
    ('scenario-step-1367accdee589b8aa4478ddaf325544d'),
    ('scenario-step-c0ed90132296d3291f21ab0167e41f04'),
    ('scenario-step-c0ca473d5ba19d7a68bbf835d423751f'),
    ('scenario-step-d76879615d08e89b24e892cd8a4915d2'),
    ('scenario-step-e8e421327b287858bd5b371d1d65ad97'),
    ('scenario-step-ed33468928af115a72d4051de7a6ebeb')
  ) as v(slug)
)
delete from public.scenario_steps as st
where st.scenario_id = (select sc.id from public.scenarios as sc where sc.slug = 's06-black-ships')
  and not exists (
    select 1
    from expected_step_slugs as expected
    where expected.slug = st.slug
  );

insert into public.feature_sources (slug, entity_type, site_id, event_id, step_id, road_id, source_id, aspect, locator, assertion, certainty, claim_type, profile_slug)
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
  ('feature-source-d67cac75aab39dc311135bb87cc99862', 'event', 'arrival-1853', 'perry-narrative-vol1', 'date', 'pp. 230–232', '7月7日（木）の翌朝に伊豆沖から江戸湾に入り、午後5時ごろ浦賀沖に投錨した', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-feac9f68df36a8d1b79cb733783c1e08', 'event', 'arrival-1853', 'yokosuka-jokisen-hi', 'date', '本文', '1853年7月8日（嘉永6年6月3日）に4隻の艦隊が浦賀・鴨居沖に現れた', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-9b6a7d3576203710b1417e61051b8fcd', 'event', 'departure-1853', 'perry-narrative-vol1', 'date', 'p. 270', '7月17日（日）の朝に艦隊が停泊地を離れた', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-59cdf37aa53c5bfe3bc9183db3472c0c', 'event', 'kurihama-landing-1853', 'perry-narrative-vol1', 'date', 'p. 252 以降', '7月14日（木）、Gori-hama での応接', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-f6f9c5e7d296ba6c952a8216ed93b900', 'event', 'kurihama-landing-1853', 'yokosuka-perry-park', 'date', '本文', '嘉永6年6月9日（1853年7月14日）に上陸し、浦賀奉行が国書を受け取った', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-1e2b575334aa8201264356e757cfb517', 'event', 'return-1854', 'perry-narrative-vol1', 'date', 'p. 326', '2月13日の午後3時ごろ、American anchorage に到着した', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-b6c93e51dcce637bd75d524f83b3d507', 'event', 'shinagawa-daiba-construction', 'bunka-shinagawa-daiba', 'content', '解説文', '嘉永6年の米艦渡来を受け、海防のため幕府が築造した', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-1f099d6792ea620b456dc320da268fa4', 'event', 'shinagawa-daiba-construction', 'minato-shinagawa-daiba-docs', 'date', '本文', '品川台場は嘉永6年（1853年）から翌年12月にかけて築造された', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-605b5049804fbc374931cb96e5cd793f', 'event', 'treaty-of-kanagawa-1854', 'perry-narrative-vol1', 'date', 'p. 376', '1854年3月31日（金）、treaty house で条約に調印した', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-8a4900a8227446fbd7563410e51dc449', 'event', 'treaty-of-kanagawa-1854', 'yokohama-kaikou-archives', 'content', '施設紹介の本文', '締結の地が現在の横浜開港資料館の地であること', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-cfd7f7a60136777e11e1a3bc98f103b3', 'site', 'perry-landing-monument', 'wikidata', 'location', 'Q17216571（P625）', 'ペリー上陸記念碑の座標', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-7d62adbe324d6a84e79011813bc679be', 'site', 'perry-landing-monument', 'yokosuka-perry-park', 'content', '本文', '上陸と国書の受け取りの場所であること、明治34年7月の記念碑建立', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-b7b12475db783a8eb49919219763fd64', 'site', 'shinagawa-daiba-3', 'bunka-shinagawa-daiba', 'content', '指定年月日・解説文', '嘉永6年の米艦渡来を受けて幕府が築造したこと、第三・第六台場が残ること、1926年10月20日の史跡指定', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-df020845c76285b202e8f75840e56244', 'site', 'shinagawa-daiba-3', 'wikidata', 'location', 'Q49333121（P625）', '第三台場の座標', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-b3690169964e4c78ddbf7c31bc3b5487', 'site', 'shinagawa-daiba-6', 'bunka-shinagawa-daiba', 'content', '指定年月日・解説文', '嘉永6年の米艦渡来を受けて幕府が築造したこと、第三・第六台場が残ること、1926年10月20日の史跡指定', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-1d4e1ac251d59517036307876377078e', 'site', 'shinagawa-daiba-6', 'wikidata', 'location', 'Q49173570（P625）', '第六台場の座標', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-24cd561d88ce2b9e97e894a39b2bd0dc', 'site', 'uraga-bugyosho-site', 'gsi-address-search', 'location', '「神奈川県横須賀市西浦賀五丁目17番」の検索結果', '所在地の番地から求めた座標（番地の代表点で、跡地内の特定の地点ではない）', 'estimated', 'historical_fact', cast(null as text)),
  ('feature-source-092d3b5f0dfc23ac6a3687b37a65041c', 'site', 'uraga-bugyosho-site', 'yokosuka-uraga-bugyosho', 'content', '本文', '享保5年の開設、船の検査などの役割、ペリー来航時の対応', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-66b56ef71d2352285a93cef67811387e', 'site', 'uraga-bugyosho-site', 'yokosuka-uraga-bugyosho-excavation', 'location', '「場所」の項（横須賀市西浦賀5丁目17、浦賀奉行所跡地公園）', '浦賀奉行所跡の所在地', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-b00332e01bfbbef7bfeaf1cb0fe34b39', 'site', 'uraga-tomyodo', 'wikidata', 'location', 'Q11569242（P625）', '燈明堂の座標', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-5d342c65507fe384b5ff9783b4b7153b', 'site', 'uraga-tomyodo', 'yokosuka-tomyodo', 'content', '本文', '石垣の上に当時の姿が復元されていること', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-ae371830bcbbcd296628845b012ddf15', 'site', 'uraga-tomyodo', 'yokosuka-tomyodo-ato', 'content', '本文', '浦賀港の入口・燈明崎にあった燈明堂の跡地で、市指定史跡であること', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-6291ab134d9a75050ec10d36714202dd', 'site', 'yokohama-treaty-site', 'wikidata', 'location', 'Q942479（P625）', '横浜開港資料館の座標（応接所の正確な位置ではない）', 'estimated', 'historical_fact', cast(null as text)),
  ('feature-source-af530cb46ece1cff3515a9da531c93c9', 'site', 'yokohama-treaty-site', 'yokohama-kaikou-archives', 'content', '施設紹介の本文', '資料館の地が1854年の日米和親条約締結の地であること', 'confirmed', 'historical_fact', cast(null as text))
) as input(slug, entity_type, entity_slug, source_slug, aspect, locator, assertion, certainty, claim_type, profile_slug)
join public.historical_sources as source on source.slug = input.source_slug
join public.scenarios as scenario on scenario.slug = 's06-black-ships'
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
  profile_slug = excluded.profile_slug;

with expected_claim_slugs(slug) as (
  select *
  from (values
    ('feature-source-d67cac75aab39dc311135bb87cc99862'),
    ('feature-source-feac9f68df36a8d1b79cb733783c1e08'),
    ('feature-source-9b6a7d3576203710b1417e61051b8fcd'),
    ('feature-source-59cdf37aa53c5bfe3bc9183db3472c0c'),
    ('feature-source-f6f9c5e7d296ba6c952a8216ed93b900'),
    ('feature-source-1e2b575334aa8201264356e757cfb517'),
    ('feature-source-b6c93e51dcce637bd75d524f83b3d507'),
    ('feature-source-1f099d6792ea620b456dc320da268fa4'),
    ('feature-source-605b5049804fbc374931cb96e5cd793f'),
    ('feature-source-8a4900a8227446fbd7563410e51dc449'),
    ('feature-source-cfd7f7a60136777e11e1a3bc98f103b3'),
    ('feature-source-7d62adbe324d6a84e79011813bc679be'),
    ('feature-source-b7b12475db783a8eb49919219763fd64'),
    ('feature-source-df020845c76285b202e8f75840e56244'),
    ('feature-source-b3690169964e4c78ddbf7c31bc3b5487'),
    ('feature-source-1d4e1ac251d59517036307876377078e'),
    ('feature-source-24cd561d88ce2b9e97e894a39b2bd0dc'),
    ('feature-source-092d3b5f0dfc23ac6a3687b37a65041c'),
    ('feature-source-66b56ef71d2352285a93cef67811387e'),
    ('feature-source-b00332e01bfbbef7bfeaf1cb0fe34b39'),
    ('feature-source-5d342c65507fe384b5ff9783b4b7153b'),
    ('feature-source-ae371830bcbbcd296628845b012ddf15'),
    ('feature-source-6291ab134d9a75050ec10d36714202dd'),
    ('feature-source-af530cb46ece1cff3515a9da531c93c9')
  ) as v(slug)
),
scenario_entities as (
  select hs.id as site_id, cast(null as bigint) as event_id, cast(null as bigint) as step_id, cast(null as bigint) as road_id
  from public.scenario_sites as ss
  join public.historical_sites as hs on hs.id = ss.site_id
  where ss.scenario_id = (select sc.id from public.scenarios as sc where sc.slug = 's06-black-ships')
  union all
  select cast(null as bigint) as site_id, he.id as event_id, cast(null as bigint) as step_id, cast(null as bigint) as road_id
  from public.historical_events as he
  where he.scenario_id = (select sc.id from public.scenarios as sc where sc.slug = 's06-black-ships')
  union all
  select cast(null as bigint) as site_id, cast(null as bigint) as event_id, st.id as step_id, cast(null as bigint) as road_id
  from public.scenario_steps as st
  where st.scenario_id = (select sc.id from public.scenarios as sc where sc.slug = 's06-black-ships')
  union all
  select cast(null as bigint) as site_id, cast(null as bigint) as event_id, cast(null as bigint) as step_id, hr.id as road_id
  from public.historical_roads as hr
  where hr.scenario_id = (select sc.id from public.scenarios as sc where sc.slug = 's06-black-ships')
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
  );

with expected_source_slugs(slug) as (
  select *
  from (values
    ('bunka-shinagawa-daiba'),
    ('gsi-address-search'),
    ('minato-shinagawa-daiba-docs'),
    ('perry-narrative-vol1'),
    ('wikidata'),
    ('yokohama-kaikou-archives'),
    ('yokosuka-jokisen-hi'),
    ('yokosuka-perry-park'),
    ('yokosuka-tomyodo'),
    ('yokosuka-tomyodo-ato'),
    ('yokosuka-uraga-bugyosho'),
    ('yokosuka-uraga-bugyosho-excavation')
  ) as v(slug)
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
