begin;

insert into public.scenarios (slug, region_slug, title, summary, start_year, end_year, default_camera, intro, publish_status)
values (
  'kamakura-natural-fortress',
  'kamakura',
  '鎌倉 ― 天然の要害の興亡',
  'なぜ頼朝は鎌倉を政治拠点に選び、なぜその政権は滅亡したのか。源氏ゆかりの地、三方の山と南の海、切通と港、1333年の鎌倉攻めを、地形と史料の根拠を分けてたどる。',
  1063,
  1333,
  '{"center":[139.553,35.318],"zoom":13.5}'::jsonb,
  '{"question":"なぜ頼朝は鎌倉を政治拠点に選び、なぜその政権は滅亡したのか。","overview":"鎌倉は、源氏ゆかりの地であると同時に、三方を丘陵に囲まれ南に海が開ける地形の中にあった。頼朝はこの地に拠点を置き、御家人の宿所が集まる政治都市が育ち、丘陵を越える切通や海につながる港が整えられた。一方、1333年には多数の武士を集めた攻め手が峰や口を押さえ、幕府は滅びた。地形の有利さと限界を、章ごとの問い、東西・南北の断面、全方位断面でたどる。","highlights":["頼朝以前の鎌倉について、「辺鄙」とする『吾妻鏡』の記述と、郡衙の遺構や源氏とのつながりを見比べる。","1180年に頼朝が鎌倉へ移った理由として、史料が挙げる要害の地と源氏ゆかりの地の両方を確認する。","東西・南北の断面と全方位断面で、狭い低地、三方の丘陵、南の海、山の切れ目の配置を見る。","切通や港、道の普請と修理から、山と海に囲まれた都市が外とどうつながったかをたどる。","1333年の鎌倉攻めでは、『太平記』と『梅松論』の違い、伝承と発掘の手がかりを分けて見る。","「天然の要害」が幕府を守りきれなかった理由を、地形だけでなく武士たちの政治の動きと合わせて考える。"],"how_to":["年表の章を順に開き、各章の問いと narrative を読む。","地図に出ている断面の線をクリックするか、断面の選択欄から東西・南北の断面を開く。","全方位断面では、スカイライン図の方位を動かし、七口の印と山の切れ目の関係を見る。","3D 表示で起伏を確かめ、気になった記述は出典と claim の確実性までたどる。"]}'::jsonb,
  'draft'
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
  ('inamuragasaki-monument', '稲村ヶ崎（稲村崎碑）', 'monument', extensions.st_setsrid(extensions.st_makepoint(139.5250559, 35.30271866), 4326)::extensions.geography, '鎌倉の西の海に突き出た岬。1934年に「稲村ヶ崎（新田義貞徒渉伝説地）」として国史跡に指定。新田義貞が干潟を渡った話は伝承として扱う。点は大正期に建てられた碑の位置で、遺構や範囲ではない。', 'monument', 'draft'),
  ('jufukuji', '寿福寺（源義朝の館跡とされる地）', 'temple', extensions.st_setsrid(extensions.st_makepoint(139.549941, 35.324337), 4326)::extensions.geography, '県の解説は、頼朝の父義朝の館跡とされる地に1200年に建てられた寺とする。『吾妻鏡』治承4年10月7日条の「亀谷御旧跡」と同じ場所かは、確かめた資料に明記が無い。', 'estimated', 'draft'),
  ('kiridoshi-asaina', '朝夷奈切通', 'kiridoshi', extensions.st_setsrid(extensions.st_makepoint(139.5888138, 35.32664139), 4326)::extensions.geography, '鎌倉と六浦を結ぶ切通。市の解説は『吾妻鏡』の六浦路にあたる道筋と考え、仁治2年（1241）から北条泰時の監督で工事が行われたとする。', 'estimated', 'draft'),
  ('kiridoshi-daibutsu', '大仏切通', 'kiridoshi', extensions.st_setsrid(extensions.st_makepoint(139.531601, 35.31859818), 4326)::extensions.geography, '長谷・常盤から西へ抜ける切通。', 'estimated', 'draft'),
  ('kiridoshi-gokurakuji', '極楽寺切通', 'kiridoshi', extensions.st_setsrid(extensions.st_makepoint(139.532282, 35.3092422), 4326)::extensions.geography, '鎌倉の西の出入口。1333年の攻防で『太平記』『梅松論』の両方に出る。国史跡ではなく、歴史の道百選の選定箇所にも含まれない。', 'estimated', 'draft'),
  ('kiridoshi-kamegayatsu', '亀ヶ谷坂', 'kiridoshi', extensions.st_setsrid(extensions.st_makepoint(139.5500062, 35.33009674), 4326)::extensions.geography, '扇ガ谷から山ノ内へ抜ける坂。', 'estimated', 'draft'),
  ('kiridoshi-kewaizaka', '仮粧坂', 'kiridoshi', extensions.st_setsrid(extensions.st_makepoint(139.5450347, 35.32607895), 4326)::extensions.geography, '鎌倉の北西の出入口。『太平記』は新田義貞の本隊がここから攻めたと記す（軍記）。', 'estimated', 'draft'),
  ('kiridoshi-kobukurozaka', '巨福呂坂', 'kiridoshi', extensions.st_setsrid(extensions.st_makepoint(139.5545528, 35.32752241), 4326)::extensions.geography, '鶴岡八幡宮の北から山内方面へ抜ける坂。『梅松論』の「袋坂」、『太平記』の「巨福呂坂」は1333年の攻め口として出る。', 'estimated', 'draft'),
  ('kiridoshi-nagoe', '名越切通', 'kiridoshi', extensions.st_setsrid(extensions.st_makepoint(139.5639525, 35.3083677), 4326)::extensions.geography, '鎌倉の南東、三浦半島方面へ抜ける切通。', 'estimated', 'draft'),
  ('okura-bakufu-monument', '大倉幕府跡（大蔵幕府旧蹟碑）', 'monument', extensions.st_setsrid(extensions.st_makepoint(139.5611807, 35.32447924), 4326)::extensions.geography, '頼朝が治承4年12月に移り住んだ大倉郷の御所（大倉御所）を記念する碑。碑は大正期に建てられたもので、御所の範囲や建物の位置を示すものではない。', 'monument', 'draft'),
  ('toshoji-ato', '東勝寺跡', 'ruins', extensions.st_setsrid(extensions.st_makepoint(139.559152, 35.320463), 4326)::extensions.geography, '北条得宗家の氏寺の跡。1333年5月22日に北条高時らが自害した場所とされ、国史跡。発掘で元弘3年に存在したと推定される遺構が確認されている。', 'ruins', 'draft'),
  ('tsurugaoka-hachimangu', '鶴岡八幡宮', 'shrine', extensions.st_setsrid(extensions.st_makepoint(139.555045, 35.323846), 4326)::extensions.geography, '治承4年（1180）、頼朝が由比郷にあった八幡宮を小林郷の北山に移したと『吾妻鏡』が記す社。県の解説は、1180年に現在地に造営され、参道の若宮大路とともに鎌倉の中心軸になったとする。点は現在の境内の代表点。', 'original_site', 'draft'),
  ('wakaejima-monument', '和賀江嶋（碑）', 'monument', extensions.st_setsrid(extensions.st_makepoint(139.5525624, 35.30080954), 4326)::extensions.geography, '貞永元年（1232）に船の着岸の便のため築かれた港の跡。国史跡。点は碑の位置で、築港遺構の範囲ではない。', 'monument', 'draft'),
  ('wakamiya-oji-dankazura-monument', '若宮大路（段葛碑）', 'monument', extensions.st_setsrid(extensions.st_makepoint(139.5525142, 35.31975441), 4326)::extensions.geography, '鶴岡八幡宮から由比ヶ浜へ向かう若宮大路の段葛に建つ碑。若宮大路は国史跡、段葛は県指定史跡。道は線だが、このデータには線が無いため碑の点で示す。点は碑の位置で、道の遺構や範囲ではない。', 'monument', 'draft'),
  ('yui-wakamiya', '由比若宮（元八幡）', 'shrine', extensions.st_setsrid(extensions.st_makepoint(139.552411, 35.312576), 4326)::extensions.geography, '『吾妻鏡』は、鶴岡の社がもと康平6年（1063）に源頼義によって由比郷に勧請されたと伝える。この地をその場所とするのは昭和2年の碑の比定で、確かめた発掘資料は無い。', 'estimated', 'draft'),
  ('yuigahama', '由比ヶ浜', 'coast', extensions.st_setsrid(extensions.st_makepoint(139.5389166, 35.31002589), 4326)::extensions.geography, '鎌倉の南に開く現在の海岸。『吾妻鏡』には「由比浦」として出る。点は景観百選の代表点で、中世の海岸線の位置は確かめていない。', 'estimated', 'draft')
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
  ('inamuragasaki-monument', 'scenario-site-f2b191aa2461b8d807f699e441472cda'),
  ('jufukuji', 'scenario-site-f46145899cc720f9cdf8c50a5c441213'),
  ('kiridoshi-asaina', 'scenario-site-5b44e306cb6bca6a134c64447f1e88ff'),
  ('kiridoshi-daibutsu', 'scenario-site-8bcaad32a909980439458b6cf5218de8'),
  ('kiridoshi-gokurakuji', 'scenario-site-2c95fe3233dba4096ca3f1688c42227f'),
  ('kiridoshi-kamegayatsu', 'scenario-site-8739348befb7235259e1781c2fce965e'),
  ('kiridoshi-kewaizaka', 'scenario-site-75661f172d8182613c2a3e5e33234433'),
  ('kiridoshi-kobukurozaka', 'scenario-site-231f09e69bb15e1ad6137bfbbfd61ac5'),
  ('kiridoshi-nagoe', 'scenario-site-d19c6bc37dd61a9dc9aa7aa04f994146'),
  ('okura-bakufu-monument', 'scenario-site-f4dcca08f9d429ce03b7066c6c82cd83'),
  ('toshoji-ato', 'scenario-site-e1758c5e736aec2411c9e34b1944f773'),
  ('tsurugaoka-hachimangu', 'scenario-site-19ffb19a6ffaa9453049348ab2e58bd1'),
  ('wakaejima-monument', 'scenario-site-00f8ac87b68715cc641d4cbb36fc871e'),
  ('wakamiya-oji-dankazura-monument', 'scenario-site-223f5b14cec3c1c495bf7eb92823f241'),
  ('yui-wakamiya', 'scenario-site-f109199b30c7170d2107916bd2dc81ff'),
  ('yuigahama', 'scenario-site-3850fed52ec037d885798b6cc096a275')
) as input(site_slug, link_slug)
join public.historical_sites as hs on hs.slug = input.site_slug
join public.scenarios as sc on sc.slug = 'kamakura-natural-fortress'
on conflict (slug) do update set
  scenario_id = excluded.scenario_id,
  site_id = excluded.site_id;

insert into public.historical_sources (slug, title, publisher, url, published, accessed_at, license, kind, citation)
values
  ('azuma-kokushitaikei-4', '国史大系 第4巻 吾妻鏡', '経済雑誌社 編・刊', 'https://dl.ndl.go.jp/pid/991111', '1903（明治36）。NDLのタイトル表示は「明治35」を含む', '2026-12-15'::date, 'NDL のアクセス制限表示「PDM」（IIIF マニフェスト、2026-12-15）。保護期間満了のインターネット公開資料は申請不要で自由利用（https://www.ndl.go.jp/use/reproduction 、前回 2026-12-14）', 'primary', '『吾妻鏡』（経済雑誌社編『国史大系』第4巻、1903年）〇年〇月〇日条、〇頁（国立国会図書館デジタルコレクション、doi:10.11501/991111）'),
  ('azuma-kokushitaikei-5', '国史大系 第5巻 吾妻鏡', '経済雑誌社 編・刊', 'https://dl.ndl.go.jp/pid/991112', 'NDL表示「明治36」', '2026-12-15'::date, 'NDL のアクセス制限表示「PDM」（IIIF マニフェスト、2026-12-15）。保護期間満了のインターネット公開資料は申請不要で自由利用（https://www.ndl.go.jp/use/reproduction 、前回 2026-12-14）', 'primary', '『吾妻鏡』（『国史大系』第5巻）〇年〇月〇日条（doi:10.11501/991112）'),
  ('baishoron-gunsho-13', '群書類従 第拾參輯（巻第三百七十一 合戦部三『梅松論』）', '塙保己一 編、経済雑誌社', 'https://dl.ndl.go.jp/pid/1879780', '1894（明治27）刊', '2026-12-15'::date, 'PDM（IIIF マニフェスト、2026-12-15）', 'primary', '『梅松論』（塙保己一編『群書類従』第13輯、経済雑誌社、1894年）152頁（doi:10.11501/1879780）'),
  ('bunka-online-inamuragasaki', '稲村ヶ崎（新田義貞徒渉伝説地）', '文化庁 文化遺産オンライン', 'https://online.bunka.go.jp/heritages/detail/162461', '指定 1934-03-13', '2026-12-14'::date, '無断の転用・引用・改変を禁止、リンクは自由（https://online.bunka.go.jp/about 、前回 2026-12-14）→ リンクのみ', 'secondary', '文化遺産オンライン「稲村ヶ崎（新田義貞徒渉伝説地）」'),
  ('bunka-online-toshojiato', '東勝寺跡', '文化遺産オンライン', 'https://online.bunka.go.jp/heritages/detail/207063', '指定 1998-07-31', '2026-12-14'::date, '無断の転用・引用・改変を禁止、リンクは自由（https://online.bunka.go.jp/about 、前回 2026-12-14）→ リンクのみ', 'secondary', '文化遺産オンライン「東勝寺跡」'),
  ('bunka-online-wakamiyaoji', '若宮大路', '文化遺産オンライン', 'https://online.bunka.go.jp/heritages/detail/138074', '指定 1935-06-07', '2026-12-14'::date, '無断の転用・引用・改変を禁止、リンクは自由（https://online.bunka.go.jp/about 、前回 2026-12-14）→ リンクのみ', 'secondary', '文化遺産オンライン「若宮大路」'),
  ('bunka-rekishinomichi-29', '歴史の道百選 29. 鎌倉街道―七口切通', '文化庁', 'https://www.bunka.go.jp/seisaku/bunkazai/shokai/kinenbutsu/rekishinomichi/pdf/92088301_g029.pdf', 'PDF更新 2020-03-12', '2026-12-15'::date, '文化庁ホームページについて（https://www.bunka.go.jp/bunkacho_homepage/ ）: コンテンツ利用は「文部科学省ウェブサイト利用規約」に従う（2026-12-15）。規約本文は未確認（www.mext.go.jp が名前解決できなかった）', 'secondary', '文化庁「歴史の道百選 29. 鎌倉街道―七口切通」'),
  ('gsi-dem10b', '地理院タイル 標高タイル（基盤地図情報数値標高モデル）DEM10B', '国土地理院', 'https://maps.gsi.go.jp/development/ichiran.html', '提供開始 平成25年10月30日（タイル一覧）', '2026-12-15'::date, '国土地理院コンテンツ利用規約（令和7年11月20日改正、https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html 、2026-12-15）: 公共データ利用規約第1.0版（PDL1.0）を適用。出典を記載し、加工した場合はその旨を記載（記載例に「地理院タイル（標高タイル（基盤地図情報数値標高モデル））を加工して作成」）。タイル一覧では標高タイルは「基本測量成果以外で出典の記載のみで利用可能なもの」に分類（前回保存の一覧 HTML で確認）', 'dataset', '国土地理院「地理院タイル（標高タイル（基盤地図情報数値標高モデル））」を加工して作成（https://maps.gsi.go.jp/development/ichiran.html ）'),
  ('gsi-dem10b-spec', 'experimental_dem README（数値標高モデルの仕様の説明）', '国土地理院（gsi-cyberjapan）', 'https://github.com/gsi-cyberjapan/experimental_dem/blob/gh-pages/README.md', '提供実験 2014-08-01〜', '2026-12-15'::date, '国土地理院コンテンツ利用規約に従う、と README に記載', 'dataset', '国土地理院 experimental_dem README（DEM10B の作成元と高さ精度の記載）'),
  ('gyokuyo-kokusho-2', '玉葉 第二', '藤原兼実 著、国書刊行会', 'https://dl.ndl.go.jp/pid/1920201', '1906（明治39）', '2026-12-15'::date, 'PDM（IIIF マニフェスト、2026-12-15）', 'primary', '九条兼実『玉葉』（国書刊行会、1906年）第二、治承4年9月3日条、432頁（doi:10.11501/1920201）'),
  ('kamakura-city-asaina', '史跡朝夷奈切通', '鎌倉市', 'https://www.city.kamakura.kanagawa.jp/treasury/asainakiritooshi.html', '更新 2025-03-25（ページ番号 33349）', '2026-12-15'::date, '鎌倉市「著作権・免責事項」（https://www.city.kamakura.kanagawa.jp/kouhou/copyright.html ）: 私的使用・引用など著作権法で認められる行為を除き無断転載不可、引用時は出所を明示、無断改変不可（2026-12-15）→ リンクと要約', 'secondary', '鎌倉市「史跡朝夷奈切通」'),
  ('kamakura-city-before-yoritomo', '企画展「頼朝以前―源頼朝はなぜ鎌倉を選んだか―」開催のご案内', '鎌倉市（鎌倉歴史文化交流館）', 'https://www.city.kamakura.kanagawa.jp/rekibun/before_yoritomo.html', '2021年会期、ページ更新 2025-03-27（ページ番号 31417）', '2026-12-15'::date, '鎌倉市「著作権・免責事項」（https://www.city.kamakura.kanagawa.jp/kouhou/copyright.html ）: 私的使用・引用など著作権法で認められる行為を除き無断転載不可、引用時は出所を明示、無断改変不可（2026-12-15）→ リンクと要約', 'secondary', '鎌倉市「企画展『頼朝以前―源頼朝はなぜ鎌倉を選んだか―』開催のご案内」（ページ番号31417）'),
  ('kamakura-city-metsubou-2024', '鎌倉歴史文化交流館 企画展「北条氏150年 栄華の果てー鎌倉幕府滅亡ー」開催のご案内', '鎌倉市', 'https://www.city.kamakura.kanagawa.jp/rekibun/2024_9_metubou.html', '2024年会期、更新 2025-03-27（ページ番号 37659）', '2026-12-15'::date, '鎌倉市「著作権・免責事項」（https://www.city.kamakura.kanagawa.jp/kouhou/copyright.html ）: 私的使用・引用など著作権法で認められる行為を除き無断転載不可、引用時は出所を明示、無断改変不可（2026-12-15）→ リンクと要約', 'secondary', '鎌倉市「企画展『北条氏150年 栄華の果て―鎌倉幕府滅亡―』開催のご案内」（ページ番号37659）'),
  ('kamakura-city-shiseki-list', '鎌倉市内の国・県・市指定史跡一覧（PDF）', '鎌倉市', 'https://www.city.kamakura.kanagawa.jp/treasury/documents/shiseki20240215.pdf', 'PDF作成 2024-02-15', '2026-12-15'::date, '鎌倉市「著作権・免責事項」（https://www.city.kamakura.kanagawa.jp/kouhou/copyright.html ）: 私的使用・引用など著作権法で認められる行為を除き無断転載不可、引用時は出所を明示、無断改変不可（2026-12-15）→ リンクと要約', 'secondary', '鎌倉市「史跡」一覧（shiseki20240215.pdf）43〜45頁'),
  ('kamakura-city-toshojiato', '史跡東勝寺跡', '鎌倉市（教育文化財部文化財課）', 'https://www.city.kamakura.kanagawa.jp/treasury/toshojiato.html', '更新 2025-09-25（ページ番号 33311）', '2026-12-15'::date, '鎌倉市「著作権・免責事項」（https://www.city.kamakura.kanagawa.jp/kouhou/copyright.html ）: 私的使用・引用など著作権法で認められる行為を除き無断転載不可、引用時は出所を明示、無断改変不可（2026-12-15）→ リンクと要約', 'secondary', '鎌倉市「史跡東勝寺跡」'),
  ('kamakura-navimap-landscape', '鎌倉なびマップ「かまくら景観百選」（GeoJSON）', 'NPO法人鎌倉シチズンネット（鎌倉市等のオープンデータに独自調査を加味）', 'https://navimap.kcn-net.org/data/GeoJSON/_100_Landscape.geojson', '公開日不明。2026-12-15 再取得、2026-12-14 取得分とバイト一致', '2026-12-15'::date, '「鎌倉市オープンデータ利用規約」に準じ CC BY 4.0（データ一覧・データ利用ページ、2026-12-15）。改変時の表示書式は規約PDFに例あり（前回確認）。正確性は保証しない旨の免責あり', 'dataset', '「この〔アプリ〕は以下の著作物を改変して利用しています。鎌倉なびマップ『かまくら景観百選』、NPO法人鎌倉シチズンネット・鎌倉市、クリエイティブ・コモンズ・ライセンス 表示 4.0 国際（https://creativecommons.org/licenses/by/4.0/deed.ja ）」'),
  ('kamakura-navimap-monument', '鎌倉なびマップ「史跡碑」（GeoJSON）', 'NPO法人鎌倉シチズンネット（鎌倉市等のオープンデータに独自調査を加味）', 'https://navimap.kcn-net.org/data/GeoJSON/_95_monument.geojson', '公開日不明。2026-12-15 再取得、2026-12-14 取得分とバイト一致', '2026-12-15'::date, '「鎌倉市オープンデータ利用規約」に準じ CC BY 4.0（データ一覧・データ利用ページ、2026-12-15）。改変時の表示書式は規約PDFに例あり（前回確認）。正確性は保証しない旨の免責あり', 'dataset', '「この〔アプリ〕は以下の著作物を改変して利用しています。鎌倉なびマップ『史跡碑』、NPO法人鎌倉シチズンネット・鎌倉市、クリエイティブ・コモンズ・ライセンス 表示 4.0 国際（https://creativecommons.org/licenses/by/4.0/deed.ja ）」'),
  ('kamakura-navimap-nameplace', '鎌倉なびマップ「名数（名所旧跡）」（GeoJSON）', 'NPO法人鎌倉シチズンネット（鎌倉市等のオープンデータに独自調査を加味）', 'https://navimap.kcn-net.org/data/GeoJSON/_91_NamePlace.geojson', '公開日不明。2026-12-15 再取得、2026-12-14 取得分とバイト一致', '2026-12-15'::date, '「鎌倉市オープンデータ利用規約」に準じ CC BY 4.0（データ一覧・データ利用ページ、2026-12-15）。改変時の表示書式は規約PDFに例あり（前回確認）。正確性は保証しない旨の免責あり', 'dataset', '「この〔アプリ〕は以下の著作物を改変して利用しています。鎌倉なびマップ『名数（名所旧跡）』、NPO法人鎌倉シチズンネット・鎌倉市、クリエイティブ・コモンズ・ライセンス 表示 4.0 国際（https://creativecommons.org/licenses/by/4.0/deed.ja ）」'),
  ('kamakura-navimap-remains', '鎌倉なびマップ「遺跡」（GeoJSON）', 'NPO法人鎌倉シチズンネット（鎌倉市等のオープンデータに独自調査を加味）', 'https://navimap.kcn-net.org/data/GeoJSON/_94_Remains.geojson', '公開日不明。2026-12-15 再取得、2026-12-14 取得分とバイト一致', '2026-12-15'::date, '「鎌倉市オープンデータ利用規約」に準じ CC BY 4.0（データ一覧・データ利用ページ、2026-12-15）。改変時の表示書式は規約PDFに例あり（前回確認）。正確性は保証しない旨の免責あり', 'dataset', '「この〔アプリ〕は以下の著作物を改変して利用しています。鎌倉なびマップ『遺跡』、NPO法人鎌倉シチズンネット・鎌倉市、クリエイティブ・コモンズ・ライセンス 表示 4.0 国際（https://creativecommons.org/licenses/by/4.0/deed.ja ）」'),
  ('kamakura-navimap-shrine', '鎌倉なびマップ「神社」（GeoJSON）', 'NPO法人鎌倉シチズンネット（鎌倉市等のオープンデータに独自調査を加味）', 'https://navimap.kcn-net.org/data/GeoJSON/_93_Shrine.geojson', '公開日不明。2026-12-15 再取得、2026-12-14 取得分とバイト一致', '2026-12-15'::date, '「鎌倉市オープンデータ利用規約」に準じ CC BY 4.0（データ一覧・データ利用ページ、2026-12-15）。改変時の表示書式は規約PDFに例あり（前回確認）。正確性は保証しない旨の免責あり', 'dataset', '「この〔アプリ〕は以下の著作物を改変して利用しています。鎌倉なびマップ『神社』、NPO法人鎌倉シチズンネット・鎌倉市、クリエイティブ・コモンズ・ライセンス 表示 4.0 国際（https://creativecommons.org/licenses/by/4.0/deed.ja ）」'),
  ('kanagawa-buke-no-koto', '「武家の古都・鎌倉」を構成した文化財', '神奈川県', 'https://www.pref.kanagawa.jp/docs/ar3/cnt/f417245/p442593.html', '更新 2026-06-15', '2026-12-15'::date, '神奈川県サイトポリシー（https://www.pref.kanagawa.jp/master/sitepolicy.html ）: 引用など著作権法で認められる範囲で自由に利用可、出典を記載、書籍への転載等の二次的利用は所管に事前問い合わせ（2026-12-15）', 'secondary', '神奈川県「『武家の古都・鎌倉』を構成した文化財」'),
  ('kcn-sisekihi', '鎌倉史跡碑事典（大蔵幕府旧蹟・若宮大路幕府旧蹟・段葛・稲村崎・東勝寺旧蹟・元八幡）', '片岡・服部／鎌倉シチズンネット', 'https://www.kcn-net.org/sisekihi/', '2001', '2026-12-15'::date, '各ページ「All rights reserved」（2026-12-15） → リンクのみ。碑の建立年と「位置」欄の事実だけを自分の言葉で使う', 'secondary', '鎌倉史跡碑事典「大蔵幕府旧蹟」ほか'),
  ('naa-azuma-kaisetsu', '8. 吾妻鏡（デジタル展示「歴史と物語」）', '国立公文書館', 'https://www.archives.go.jp/exhibition/digital/rekishitomonogatari/contents/08.html', '不明', '2026-12-15'::date, '展示ページ本文の利用条件は未確認 → リンクと要約', 'secondary', '国立公文書館デジタル展示「歴史と物語」8. 吾妻鏡'),
  ('naa-taiheiki-kaisetsu', '22. 太平記（同）', '国立公文書館', 'https://www.archives.go.jp/exhibition/digital/rekishitomonogatari/contents/22.html', '不明', '2026-12-15'::date, '展示ページ本文の利用条件は未確認 → リンクと要約', 'secondary', '国立公文書館デジタル展示「歴史と物語」22. 太平記'),
  ('naoj-koyomi-caldb', '日本の暦日データベース', '国立天文台 暦計算室', 'https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/caldb.cgi', 'ver.1.0a。参考文献に内田正男『日本暦日原典』（1975）ほか', '2026-12-15'::date, 'サイト利用規定（https://eco.mtk.nao.ac.jp/koyomi/site/ 、最終更新 2026-12-09）: 各ページの内容は自由に利用可、届出不要。「(C) 国立天文台」等の表記やリンクを推奨（2026-12-15）', 'dataset', '国立天文台暦計算室「日本の暦日データベース」（和暦から西暦へ変換、西暦はユリウス暦）'),
  ('taiheiki-10-wikisource', '太平記 巻第十', 'Wikisource（国民文庫本、日本文学電子図書館からのインポート）', 'https://ja.wikisource.org/wiki/%E5%A4%AA%E5%B9%B3%E8%A8%98/%E5%B7%BB%E7%AC%AC%E5%8D%81', '14世紀後半成立と推定される軍記物語（国立公文書館の解説）', '2026-12-15'::date, '親ページ「太平記」に PD-old（前回 2026-12-14）。巻第十のページの header に底本の注記は無い（2026-12-15）', 'primary', '『太平記』巻第十「稲村崎成干潟事」（国民文庫本、Wikisource）'),
  ('teikokushoin-faq-941', '鎌倉幕府の成立は1192年ではないという説が有力になっていますが…（よくある質問）', '株式会社帝国書院', 'https://www.teikokushoin.co.jp/junior/faq/detail/941/', '不明（参考文献に『国史大辞典3』1983）', '2026-12-15'::date, '利用条件未確認 → リンクと要約', 'secondary', '帝国書院「よくある質問 941」'),
  ('tondabayashi-shishi-2-ht000052', '富田林市史 第二巻（梅松論の性格に触れる節）', '富田林市', 'https://adeac.jp/tondabayashi-city/texthtml/d000020/cp000002/ht000052', '1998', '2026-12-14'::date, '権利は富田林市、印刷・ダウンロード制限（前回 2026-12-14）→ リンクのみ', 'secondary', '『富田林市史』第二巻（1998年）')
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
where hr.scenario_id = (select sc.id from public.scenarios as sc where sc.slug = 'kamakura-natural-fortress')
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
  ('yoriyoshi-yui-gou-1063', '源頼義が由比郷に八幡宮を勧請したと伝わる', '1063', cast(null as text), 'year', '康平6年8月', 'yui-wakamiya', '『吾妻鏡』は、前九年合戦の際に源頼義が石清水八幡を由比郷に勧請し、永保元年（1081）に義家が修復したと、1180年の記事の中で伝える。', 'draft'),
  ('okura-gosho-1180', '大倉郷の新しい御所に移る', '1180', cast(null as text), 'year', '治承4年12月12日', 'okura-bakufu-monument', '10月に工事を始めた大倉郷の新しい御所に頼朝が移り、311人が出仕した。御家人も宿所を構え、東国の人々が頼朝を「鎌倉主」として推したと『吾妻鏡』は記す。', 'draft'),
  ('tsurugaoka-relocated-1180', '鶴岡八幡宮を小林郷の北山に移す', '1180', cast(null as text), 'year', '治承4年10月12日', 'tsurugaoka-hachimangu', '頼朝は祖先をまつるため、由比郷の八幡宮を小林郷の北山に移した。まず茅葺きの仮の社殿とした。', 'draft'),
  ('yoritomo-enters-kamakura-1180', '源頼朝が鎌倉に入る', '1180', cast(null as text), 'year', '治承4年10月6日', cast(null as text), '『吾妻鏡』は10月6日に頼朝が相模国に着き民家を宿所としたと記し、翌7日には鶴岡を遥拝し、父義朝の亀谷の旧跡を訪れたと記す。', 'draft'),
  ('wakamiya-oji-road-1182', '鶴岡から由比浦への道をつくる（若宮大路・段葛）', '1182', cast(null as text), 'year', '養和2年（寿永元年）3月15日', 'wakamiya-oji-dankazura-monument', '政子の懐妊の祈りとして、鶴岡の社頭から由比浦まで道をつくった。頼朝が自ら指図し、北条時政らが土石を運んだと『吾妻鏡』は記す。この道を若宮大路・段葛とするのは後の解説・碑による。', 'draft'),
  ('wakaejima-1232', '和賀江嶋を築く', '1232', cast(null as text), 'year', '貞永元年7月12日〜8月9日', 'wakaejima-monument', '勧進聖の往阿弥陀仏の申請で、船の着岸の不便をなくすため和賀江島を築くことになり、北条泰時が協力した。7月15日に着工し、8月9日に完成したと『吾妻鏡』は記す。', 'draft'),
  ('rokuura-road-1241', '鎌倉と六浦津を結ぶ道（六浦道）の工事', '1241', cast(null as text), 'year', '仁治元年11月30日（議定）、仁治2年4月5日（着工）', 'kiridoshi-asaina', '鎌倉と六浦津の間に道を通すことを決め、御家人に工区を割り当てた。翌年4月に着工し、北条泰時が現場に臨んだ。工事が遅れたとき泰時は自分の馬で土石を運ばせたと『吾妻鏡』は記す。', 'draft'),
  ('inamuragasaki-tide-1333', '稲村ヶ崎の干潟（伝承）', '1333', cast(null as text), 'year', '『太平記』元弘3年5月21日夜／『梅松論』5月18日', 'inamuragasaki-monument', '稲村崎の海岸が急に干潟になり、新田勢が渡って鎌倉に入ったという話。『太平記』は義貞が太刀を海に投じて祈ったと書き、『梅松論』は太刀の話を書かず「仏神の加護」と人が言ったとする。伝承として扱う。', 'draft'),
  ('kamakura-bakufu-falls-1333', '北条高時らが自害し、鎌倉幕府が滅亡する', '1333', cast(null as text), 'year', '元弘3年5月22日', 'toshoji-ato', '北条高時と一門は東勝寺（葛西ヶ谷）で自害し、幕府は滅亡した。鎌倉市の解説は、後醍醐天皇の挙兵、楠木正成らの挙兵、足利尊氏の離反、関東での新田義貞らの挙兵を経て滅亡に至ったとする。', 'draft'),
  ('nitta-attack-1333', '新田義貞らの軍勢が鎌倉を攻める', '1333', cast(null as text), 'year', '元弘3年5月18日', cast(null as text), '『太平記』『梅松論』とも、5月18日に新田義貞らの軍勢が鎌倉へ攻め寄せ、22日まで切通などの出入口で戦いが続いたと記す（どちらも軍記・史論）。', 'draft')
) as input(slug, title, start_date, end_date, date_precision, japanese_date, site_slug, summary, publish_status)
join public.scenarios as sc on sc.slug = 'kamakura-natural-fortress'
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
    ('yoriyoshi-yui-gou-1063'),
    ('okura-gosho-1180'),
    ('tsurugaoka-relocated-1180'),
    ('yoritomo-enters-kamakura-1180'),
    ('wakamiya-oji-road-1182'),
    ('wakaejima-1232'),
    ('rokuura-road-1241'),
    ('inamuragasaki-tide-1333'),
    ('kamakura-bakufu-falls-1333'),
    ('nitta-attack-1333')
  ) as v(slug)
)
delete from public.historical_events as he
where he.scenario_id = (select sc.id from public.scenarios as sc where sc.slug = 'kamakura-natural-fortress')
  and not exists (
    select 1
    from expected_event_slugs as expected
    where expected.slug = he.slug
  );

with expected_site_slugs(slug) as (
  select *
  from (values
    ('inamuragasaki-monument'),
    ('jufukuji'),
    ('kiridoshi-asaina'),
    ('kiridoshi-daibutsu'),
    ('kiridoshi-gokurakuji'),
    ('kiridoshi-kamegayatsu'),
    ('kiridoshi-kewaizaka'),
    ('kiridoshi-kobukurozaka'),
    ('kiridoshi-nagoe'),
    ('okura-bakufu-monument'),
    ('toshoji-ato'),
    ('tsurugaoka-hachimangu'),
    ('wakaejima-monument'),
    ('wakamiya-oji-dankazura-monument'),
    ('yui-wakamiya'),
    ('yuigahama')
  ) as v(slug)
),
stale_links as (
  delete from public.scenario_sites as ss
  where ss.scenario_id = (select sc.id from public.scenarios as sc where sc.slug = 'kamakura-natural-fortress')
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
      and ss.scenario_id <> (select sc.id from public.scenarios as sc where sc.slug = 'kamakura-natural-fortress')
  )
  and not exists (
    select 1
    from public.historical_events as he
    where he.site_id = hs.id
  );

insert into public.scenario_steps (slug, scenario_id, seq, event_id, display_year, camera, chapter_slug, chapter)
select input.slug, sc.id, input.seq, he.id, input.display_year, input.camera, input.chapter_slug, input.chapter
from (values
  ('scenario-step-aa7763f39e4e731f74448873242be185', 1, 'yoriyoshi-yui-gou-1063', 1063, '{"center":[139.552,35.318],"zoom":14,"pitch":0,"bearing":0}'::jsonb, 'kamakura-before-yoritomo', '{"title":"頼朝以前の鎌倉","question":"頼朝が来る前、鎌倉はどんな場所だったのか。","narrative":{"terrain":"南北断面で見ると、海側の起点から内陸へ約2.3 kmのあいだは標高15 m以下の低地が続き、その北で丘陵が約130 mまで上がる（起点から最初の120 mは海上で標高データが無い）。国土地理院の現代の標高データ（DEM10B、高さ精度5 m）による計測で、中世の地形や海岸線ではない。","evidence":"『吾妻鏡』治承4年12月12日条は、頼朝が来る前の鎌倉を、辺鄙で漁民や農民のほかに住む者が少ない土地だったと書く。同じ書の10月12日条は、鶴岡の社がもと康平6年（1063）に源頼義によって由比郷に勧請され、義家が修復したと伝え、10月7日条は頼朝が父義朝の亀谷の旧跡を訪れたと記す。鎌倉市の解説によれば、伊勢神宮の文書を集めた『天養記』にも義朝が館を構えたことが記されている。","interpretation":"鎌倉市は、市内の発掘で奈良時代の郡衙（郡の役所）の遺構や「天平五年」銘の木簡が見つかったことから、鎌倉には『吾妻鏡』の描写とは違う、地域の要衝としての一面があったと解説する。『吾妻鏡』は約120年後に幕府側で編まれた書で、頼朝以前を「辺鄙」とする記述は、そのまま当時の姿とは受け取れない。源氏とのつながり（頼義の勧請、義朝の館）が、次の章で頼朝の選択を考える手がかりになる。"},"layer_ids":["hillshade","elevation-tint","sites"],"terrain_mode":"2d","profile_slugs":["kamakura-ns"]}'::jsonb),
  ('scenario-step-54b101725553c8d78a1306f7e5babaf7', 2, 'okura-gosho-1180', 1180, '{"center":[139.557,35.322],"zoom":14.5,"pitch":0,"bearing":0}'::jsonb, 'kamakura-1180', '{"title":"1180年 頼朝、鎌倉に入る","question":"なぜ頼朝は鎌倉を政治拠点に選んだのか。","narrative":{"terrain":"東西断面は、鶴岡八幡宮の南約200 mを東西に横切る。標高15 m以下の低地は幅約0.8 kmで、西は約20〜64 m、東は約50 mの高まりを越えて約89 mまでの起伏が続く。大蔵幕府旧蹟碑の点はこの線の北約280 mにある。いずれも現代の DEM（DEM10B、高さ精度5 m）による計測で、1180年当時の地形ではない。","evidence":"『吾妻鏡』治承4年9月9日条で、千葉常胤は頼朝に、いまの居所は要害の地でも源氏ゆかりの地でもないとして、相模国鎌倉へ移るよう勧めている。10月6日条は頼朝が相模国に着いたと記し、翌7日には鶴岡を遥拝し、亀谷の父の旧跡を訪れている。12日に八幡宮を小林郷の北山へ移し、12月12日には大倉郷の新しい御所に移って、御家人も鎌倉に宿所を構えた。京都の九条兼実の日記『玉葉』は、9月3日条で伊豆の義朝の子の挙兵を伝聞として記すが、鎌倉の名は出てこない。","interpretation":"『吾妻鏡』が挙げる理由は、守りやすさ（要害）と源氏ゆかりの地（御曩跡）の二つで、地形だけではない。鎌倉市の解説も、源氏ゆかりの地であることや地域の要衝だったことを示す資料を紹介している。ここで成立したのは武家政権の政治拠点である。鎌倉幕府の成立年には、1180年の拠点形成から1192年の征夷大将軍任官まで段階を踏んだとする見方が有力で（帝国書院の解説）、1180年を「幕府成立の年」と言い切らない。"},"layer_ids":["hillshade","sites"],"terrain_mode":"2d","profile_slugs":["kamakura-ew"]}'::jsonb),
  ('scenario-step-51691e444bbfb4d2bb552cd5552e2816', 3, cast(null as text), 1180, '{"center":[139.553,35.312],"zoom":13.2,"pitch":60,"bearing":0}'::jsonb, 'natural-fortress', '{"title":"天然の要害 ― 三方の山と南の海","question":"鎌倉を囲む山と海は、どのような地形なのか。","narrative":{"terrain":"二本の断面を並べると、海から北へ約2.3 kmは標高15 m以下の低地で、北の丘陵は約130 mまで上がる。東西方向の低地の幅は約0.8 kmで、両側に数十 mの丘陵が続く。100 m区間で見た最も急な坂は、東西断面で約37%、南北断面で約42%。国土地理院の現代の DEM（DEM10B、高さ精度5 m）による計測で、海岸線の変化や中世以降の造成は反映されていない。","evidence":"『吾妻鏡』元仁元年12月26日条（ユリウス暦では1225年2月5日）は、疫病払いの四角四境鬼気祭の「四境」として、東の六浦、南の小壺、西の稲村、北の山内を挙げる。文化庁「歴史の道百選」の解説は、鎌倉を三方を丘陵に囲まれ一方に遠浅の海が開ける地とし、陸の出入口には丘陵を越える切通が造られ、のちに七つが「鎌倉七口」と呼ばれたとする。","interpretation":"同じ解説は、切通が外との往来口であり、守りのうえでも要所だったとする。四境は祭祀のための境で、防御線を示す記事ではない。山と海は鎌倉を外から区切ったが、町が使える低地は狭く、外へ出るには丘陵を越える必要があった。この地形が守りと交通の両方にどう働いたかを、次の章で見る。"},"layer_ids":["hillshade","elevation-tint","sites"],"terrain_mode":"3d","profile_slugs":["kamakura-ew","kamakura-ns"],"radial_slug":"kamakura-radial-tsurugaoka"}'::jsonb),
  ('scenario-step-65fd4bc40764d17e2b566d034d0a7474', 4, 'rokuura-road-1241', 1241, '{"center":[139.565,35.315],"zoom":12.8,"pitch":50,"bearing":-20}'::jsonb, 'city-development', '{"title":"切通と港 ― 都市の発展","question":"山と海に囲まれた鎌倉は、外の世界とどうつながったのか。","narrative":{"terrain":"南北断面は段葛碑の点の約50 m、鶴岡八幡宮の点の約50 mを通り、海側から約2.3 kmは標高15 m以下の低地にある。北端の丘陵は約130 mで、低地から外へ出る道は丘陵を越えなければならない。現代の DEM（DEM10B）による計測。切通に沿った断面は今回作っていない（P1の任意断面か、根拠のある線ができてから）。","evidence":"『吾妻鏡』は、寿永元年（養和2年）3月に鶴岡の社頭から由比浦まで道を造ったこと、貞永元年（1232）7〜8月に和賀江島を築いたこと、仁治元年10月に険しい山内道を造ったこと、同年11月に鎌倉と六浦津を結ぶ道を決めて翌年4月に着工し、北条泰時が現場に臨んだことを記す。建長2年（1250）6月には、山内や六浦の道が再び土石で埋まっているので元のように直せと命じている。","interpretation":"神奈川県の解説は、切通を外との円滑な連絡と防御の拠点を兼ねた道とし、和賀江嶋を船の着岸の安全のための築港とする。鎌倉市は朝夷奈切通を、東京湾側の外港だった六浦と鎌倉を結ぶ道とし、塩などが運ばれたと説明する。山と海は守りに役立つ一方、人と物を通すために道や港を造り、直し続ける必要があった。"},"layer_ids":["hillshade","elevation-tint","sites"],"terrain_mode":"3d","profile_slugs":["kamakura-ns"]}'::jsonb),
  ('scenario-step-7da75f6cb19b7bb1ec514790967463fa', 5, 'nitta-attack-1333', 1333, '{"center":[139.54,35.314],"zoom":13.4,"pitch":50,"bearing":20}'::jsonb, 'fall-1333', '{"title":"1333年 鎌倉攻め","question":"1333年、鎌倉はどのように攻められたのか。史料と伝承はどう違うのか。","narrative":{"terrain":"稲村崎碑の点は極楽寺切通の点の南西約1 km、鶴岡八幡宮の点の西南西約3.6 kmにある。この章では断面を使わず、3D 表示で、切通の点と海に突き出た岬の位置関係を見る。点はどれも碑や代表点で、1333年の陣や進路を示すものではない。地形は現代のものである。","evidence":"『太平記』巻10は、5月18日に軍勢が極楽寺切通・巨福呂坂・粧坂の三方から攻め寄せ、21日夜に新田義貞が稲村崎で太刀を海に投じて祈ると潮が引き、干潟を渡って鎌倉に入ったと書く。『梅松論』は、18日に義貞の軍勢が稲村崎を経て前浜の家々を焼き、22日まで山内・袋坂・極楽寺切通などの口で戦いが続いたと書く。稲村崎の波打ち際が急に干潟になった話は「仏神の加護」と人々が言ったこととして出るが、太刀の話は無い。両書とも、5月22日に北条高時らが自害したと記す（場所は『太平記』が東勝寺、『梅松論』が葛西谷）。","interpretation":"『太平記』は14世紀後半成立とされる軍記物語、『梅松論』は足利方の立場から書かれた歴史書で、場面や日付は確定した事実として扱わない。稲村ヶ崎の徒渉は、史跡の名称（新田義貞徒渉伝説地）と指定時の解説でも伝承として扱われている。東勝寺跡では、発掘で元弘3年に存在したと推定される遺構と火災の痕跡が確認されている（文化遺産オンライン、鎌倉市）。詳しい進軍経路は描かない（仕様書02章）。"},"layer_ids":["hillshade","sites"],"terrain_mode":"3d","profile_slugs":[]}'::jsonb),
  ('scenario-step-f801de117f28e830b28a5872c6f0ffd2', 6, 'kamakura-bakufu-falls-1333', 1333, '{"center":[139.553,35.318],"zoom":12.6,"pitch":55,"bearing":180}'::jsonb, 'limits-of-terrain', '{"title":"地形の限界","question":"「天然の要害」は、なぜ幕府を守れなかったのか。","narrative":{"terrain":"二本の断面で見た鎌倉を囲む丘陵は、高いところでも約130 m（南北断面）、約89 m（東西断面）で、町の低地との差は数十 mから百数十 mほどである。丘陵は越えられない山ではなく、だからこそ切通が造られた。いずれも現代の DEM（DEM10B、高さ精度5 m）による計測で、当時の地形ではない。","evidence":"『梅松論』は、鎌倉は南が海で三方が山だが、寄せ手の大軍が峰続きに陣を取って麓に下り、家々に火を放つと風がみな鎌倉に吹き込み、残らず焼けたと記す。同じ書は、上野の武士が残らず義貞に従い、武蔵の軍勢も加わり、千葉介貞胤も義貞に同心したと書く。『吾妻鏡』建長2年（1250）6月3日条は、山内や六浦の道が土石で埋まり、直す必要があったと記す。","interpretation":"鎌倉市の解説は、幕府の滅亡を、後醍醐天皇の挙兵、楠木正成ら倒幕派の挙兵、幕府軍だった足利尊氏の離反、関東での新田義貞らの挙兵の結果として説明する。攻め手が多くの武士を集め、峰や切通の外側を押さえたとき、鎌倉の地形は町を守りきれなかった。地形の有利さだけでは政権の存続は説明できず、武士たちがどちらに付いたかという政治の動きと合わせて考える必要がある。防衛力の点数化や勝敗の予測は行わない（仕様書04章）。"},"layer_ids":["hillshade","elevation-tint","sites"],"terrain_mode":"3d","profile_slugs":["kamakura-ew","kamakura-ns"],"radial_slug":"kamakura-radial-okura"}'::jsonb)
) as input(slug, seq, event_slug, display_year, camera, chapter_slug, chapter)
join public.scenarios as sc on sc.slug = 'kamakura-natural-fortress'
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
    ('scenario-step-aa7763f39e4e731f74448873242be185'),
    ('scenario-step-54b101725553c8d78a1306f7e5babaf7'),
    ('scenario-step-51691e444bbfb4d2bb552cd5552e2816'),
    ('scenario-step-65fd4bc40764d17e2b566d034d0a7474'),
    ('scenario-step-7da75f6cb19b7bb1ec514790967463fa'),
    ('scenario-step-f801de117f28e830b28a5872c6f0ffd2')
  ) as v(slug)
)
delete from public.scenario_steps as st
where st.scenario_id = (select sc.id from public.scenarios as sc where sc.slug = 'kamakura-natural-fortress')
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
  ('feature-source-a2f7880296ddb7881ec9b62e5a4276ca', 'event', 'inamuragasaki-tide-1333', 'baishoron-gunsho-13', 'content', '『梅松論』152頁（コマ81）', '稲村崎の波打際は石が高く道が細かったが、にわかに潮が干て合戦の間干潟になった。仏神の加護と人は言った（太刀の話は無く、通過は18日とする）', 'disputed', 'tradition', cast(null as text)),
  ('feature-source-1acc748ed41ede9833a2843e6663bc6c', 'event', 'inamuragasaki-tide-1333', 'bunka-online-inamuragasaki', 'date', '解説', '指定時の解説は、18日に極楽寺口から攻撃し、21日に義貞がこの海岸を徒渉したと伝える', 'disputed', 'tradition', cast(null as text)),
  ('feature-source-635c32b9e702583d9767b5256adc8837', 'event', 'inamuragasaki-tide-1333', 'taiheiki-10-wikisource', 'content', '巻第十「73 稲村崎成干潟事」', '21日夜半、義貞は極楽寺坂に向かい、太刀を海に投じて竜神に祈ると、稲村崎が二十余町にわたり干上がり、軍勢が干潟を駆け抜けて鎌倉に入った', 'disputed', 'tradition', cast(null as text)),
  ('feature-source-e36c4daf02debc93fc13b176d1e1618b', 'event', 'kamakura-bakufu-falls-1333', 'baishoron-gunsho-13', 'date', '『梅松論』152頁（コマ81）', '元弘3年5月22日、高時は葛西谷で自害し、一類数百人も自害した', 'estimated', 'tradition', cast(null as text)),
  ('feature-source-1e447b40f8c0cfdb52d1106721b85ae8', 'event', 'kamakura-bakufu-falls-1333', 'kamakura-city-metsubou-2024', 'date', '本文第1段落', '元弘3年5月22日、北条高時ら北条一門は東勝寺で自害し、幕府は滅亡した', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-215959183bac93aaf33bc8793008a136', 'event', 'kamakura-bakufu-falls-1333', 'naoj-koyomi-caldb', 'date', '元弘3年5月22日', 'ユリウス暦1333年7月4日', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-5afe36fb2019249809a491c29bf0e13d', 'event', 'kamakura-bakufu-falls-1333', 'taiheiki-10-wikisource', 'content', '巻第十「82 高時並一門以下於東勝寺自害事」', '元弘3年5月22日、高時以下が東勝寺で自害し、この所の死者は870余人', 'estimated', 'tradition', cast(null as text)),
  ('feature-source-5d3916ce6b8239b8d5fa398107bc3cc6', 'event', 'nitta-attack-1333', 'baishoron-gunsho-13', 'content', '『梅松論』152頁（コマ81）', '5月18日未刻ごろ義貞の勢が稲村崎を経て前浜の在家を焼き、18日から22日まで山内・袋坂・極楽寺の切通など鎌倉の口々で合戦が続いた', 'estimated', 'tradition', cast(null as text)),
  ('feature-source-cde26e10188846d139f4f0b07fe38bf8', 'event', 'nitta-attack-1333', 'naoj-koyomi-caldb', 'date', '元弘3年5月18日', 'ユリウス暦1333年6月30日（史料に干支が無いため照合はしていない）', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-3288f52017ac75dba7b1182b120c8ed2', 'event', 'nitta-attack-1333', 'taiheiki-10-wikisource', 'date', '巻第十「71 鎌倉合戦事」', '5月18日卯刻、軍勢は極楽寺の切通・巨福呂坂・粧坂の三方から攻め寄せた（軍記物語の記述）', 'estimated', 'tradition', cast(null as text)),
  ('feature-source-964e7dfdb91f6c76b3b721ad123d228c', 'event', 'okura-gosho-1180', 'azuma-kokushitaikei-4', 'content', '治承4年12月12日条、50頁（コマ28）', '12月12日亥刻に頼朝は新造御亭へ移り、出仕者は311人、御家人も宿館を構え、東国の人々が頼朝を「鎌倉主」として推した', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-7c30fc2aae9070665e325417c96c54b6', 'event', 'okura-gosho-1180', 'naoj-koyomi-caldb', 'date', '治承4年12月12日', 'ユリウス暦1180年12月30日、庚寅（一致）', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-189f52c34648a1ae041df347a898cf70', 'event', 'rokuura-road-1241', 'azuma-kokushitaikei-5', 'content', '仁治2年4月14日条、見開き200〜201頁（コマ105）', '工事が緩んでいたので泰時が臨み、自分の乗馬で土石を運ばせた', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-003d02b33d4b92dce6fbd5c9f130fd43', 'event', 'rokuura-road-1241', 'azuma-kokushitaikei-5', 'date', '仁治2年4月5日条、199頁付近（コマ104）', '六浦道を造り始め、前武州（泰時）が臨み、人々が土石を運んだ', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-186b4e4f0240face024e7588c0b31bd8', 'event', 'rokuura-road-1241', 'azuma-kokushitaikei-5', 'content', '仁治元年11月30日条、見開き188〜189頁（コマ99）', '鎌倉と六浦津の間に道路を通すことを議定し、縄を引いて丈尺を打ち御家人に配分、翌春3月以後に造ることとした', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-a44732d76860ba246a3050530aa36bbb', 'event', 'rokuura-road-1241', 'kamakura-city-asaina', 'location', '「名称の由来」', '朝夷奈切通を含む鎌倉と六浦を結ぶ道筋は、『吾妻鏡』で「六浦路」と呼ばれていたと考えられる', 'estimated', 'interpretation', cast(null as text)),
  ('feature-source-6f72429aa39247cc1a9c695319bc68be', 'event', 'rokuura-road-1241', 'naoj-koyomi-caldb', 'date', '仁治元年11月30日、仁治2年4月5日', 'ユリウス暦1241年1月13日（己未、一致）、1241年5月17日（癸亥、一致）', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-96f15ae8a7f49b05a05b8ea44048ec90', 'event', 'tsurugaoka-relocated-1180', 'azuma-kokushitaikei-4', 'date', '治承4年10月12日条、38頁（コマ22）', '10月12日寅刻に遷宮した', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-ad7152ed37c377d78c2aa14bb1fec0be', 'event', 'tsurugaoka-relocated-1180', 'naoj-koyomi-caldb', 'date', '治承4年10月12日', 'ユリウス暦1180年11月1日、辛卯（一致）', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-706780223da3253b1ce7ced6339cbe58', 'event', 'wakaejima-1232', 'azuma-kokushitaikei-5', 'content', '貞永元年7月12日・15日条、見開き42〜43頁（コマ26）', '勧進聖人往阿弥陀仏の申請で、舟船の着岸の煩いをなくすため和賀江島を築くこととし、泰時が合力した。15日に築き始めた', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-fb4ced03e71acf091a7501f9900f1798', 'event', 'wakaejima-1232', 'azuma-kokushitaikei-5', 'date', '貞永元年8月9日条、見開き44〜45頁（コマ27）', '8月9日に和賀江島の工事を終えた', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-3bd66bee8379b87dac92e97fb8455226', 'event', 'wakaejima-1232', 'naoj-koyomi-caldb', 'date', '貞永元年7月12日、8月9日', 'ユリウス暦1232年7月31日（辛卯）、1232年8月26日（丁巳）', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-9fa79cca0c83cb99460a00f099587731', 'event', 'wakamiya-oji-road-1182', 'azuma-kokushitaikei-4', 'content', '寿永元年3月15日条、76頁（コマ41）', '政子の懐妊の祈りのため、鶴岡の社頭から由比浦まで道を造った。頼朝が自ら沙汰し、北条時政以下が土石を運んだ（条文に「若宮大路」「段葛」の語は無い）', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-912b17868ab965b1f0e2ac278f9eed82', 'event', 'wakamiya-oji-road-1182', 'kcn-sisekihi', 'content', '段葛（dankazura.htm）碑文', '大正7年の碑文は、段葛を寿永元年3月に政子の安産祈願のため築いたとする', 'estimated', 'interpretation', cast(null as text)),
  ('feature-source-14afad7284d206fb2810be847029db5a', 'event', 'wakamiya-oji-road-1182', 'naoj-koyomi-caldb', 'date', '養和2年3月15日', 'ユリウス暦1182年4月19日、乙酉（一致）。同データベースは寿永元年を6月1日から表示する', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-24f6ede5de9e4b971b6837d10a55fe5c', 'event', 'yoritomo-enters-kamakura-1180', 'azuma-kokushitaikei-4', 'date', '治承4年10月6日条、37〜38頁（コマ21〜22）', '10月6日、頼朝は相模国に着き、民家を宿館とした（この条に「鎌倉」の語は無い）', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-552c89f718a131997a1e85fbcf4f9acf', 'event', 'yoritomo-enters-kamakura-1180', 'azuma-kokushitaikei-4', 'date', '治承4年10月7日条、38頁（コマ22）', '翌7日に鶴岡を遥拝し亀谷を訪れているので、6日には鎌倉に入っていたと読める', 'estimated', 'interpretation', cast(null as text)),
  ('feature-source-dccb66c075194f39aab79d69e503cee9', 'event', 'yoritomo-enters-kamakura-1180', 'naoj-koyomi-caldb', 'date', '和暦→西暦 治承4年10月6日（デフォルト）', 'ユリウス暦1180年10月26日、日の干支は乙酉（『吾妻鏡』の干支と一致）', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-65146e63f201fe2e9dce40e342dbb8ca', 'event', 'yoriyoshi-yui-gou-1063', 'azuma-kokushitaikei-4', 'date', '治承4年10月12日条、38頁（コマ22）', '本社は康平6年秋8月に源頼義が石清水を勧請して由比郷に建て、永保元年2月に義家が修復した（1180年の記事の中で伝える由緒）', 'estimated', 'historical_fact', cast(null as text)),
  ('feature-source-547042f4aea843893c324e6247f99d81', 'site', 'inamuragasaki-monument', 'azuma-kokushitaikei-4', 'location', '元仁元年12月26日条、854頁（コマ431）', '四角四境鬼気祭の四境は東が六浦、南が小壺、西が稲村、北が山内', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-db4ba94b64dc60b90f33e417b432f278', 'site', 'inamuragasaki-monument', 'bunka-online-inamuragasaki', 'content', '名称・指定年月日・解説', '1934年3月13日指定の史跡「稲村ヶ崎（新田義貞徒渉伝説地）」。解説は、義貞が渡るとき干潟になり進軍できたことを伝承の形（「伝フ」）で記す', 'confirmed', 'tradition', cast(null as text)),
  ('feature-source-339b60d62ce62d5cbedfaef029f658e3', 'site', 'inamuragasaki-monument', 'kamakura-navimap-monument', 'location', '_95_monument.geojson features[8] name=稲村崎', '史跡碑「稲村崎」の座標は 139.5250559, 35.30271866', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-22dd00657f5c79b947e732ccc149a1de', 'site', 'inamuragasaki-monument', 'kcn-sisekihi', 'content', '稲村崎（inamura.htm）の建之・位置欄', '碑は大正6年（1917）3月建立で、鎌倉海浜公園稲村ガ崎地区の石碑群の一つ', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-10e8db636c9d1dbfde537c5f026e0b2f', 'site', 'jufukuji', 'kamakura-navimap-nameplace', 'location', '_91_NamePlace.geojson features[35] name=寿福寺', '代表点の座標は 139.549941, 35.324337', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-0e920aff45d65aef495975753e2ea5a5', 'site', 'jufukuji', 'kanagawa-buke-no-koto', 'location', '「(3)寿福寺」', '寿福寺は義朝の館跡とされる地に1200年に建立された', 'estimated', 'interpretation', cast(null as text)),
  ('feature-source-fa05e50c1943232007dcfc278af80611', 'site', 'kiridoshi-asaina', 'kamakura-city-asaina', 'content', '「朝夷奈切通の概要」', '鎌倉と六浦を結ぶ交通路として造られ、『吾妻鏡』により仁治2〜3年に北条泰時の監督で工事が行われたとされる', 'confirmed', 'interpretation', cast(null as text)),
  ('feature-source-6c060cf37001b2c67bf63dba2be054d7', 'site', 'kiridoshi-asaina', 'kamakura-city-shiseki-list', 'content', '43〜44頁「国指定」', '名越切通 昭41.4.11、朝夷奈切通・亀ヶ谷坂 昭44.6.5、巨福呂坂・仮粧坂 昭44.11.29、大仏切通 昭52.8.10 に国史跡指定。極楽寺切通は一覧に無い', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-e79f00dda3b578be8323023866247312', 'site', 'kiridoshi-asaina', 'kamakura-navimap-nameplace', 'location', 'features[6] name=朝夷奈切通', '代表点 139.5888138, 35.32664139（史跡碑の点と307 m、景観百選の点と150 m ずれる）', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-0d116e0dc7e64d8d7fd0faee78500e51', 'site', 'kiridoshi-daibutsu', 'kamakura-city-shiseki-list', 'content', '43〜44頁「国指定」', '名越切通 昭41.4.11、朝夷奈切通・亀ヶ谷坂 昭44.6.5、巨福呂坂・仮粧坂 昭44.11.29、大仏切通 昭52.8.10 に国史跡指定。極楽寺切通は一覧に無い', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-a99d4dfa6ae5bae56a1a8fb9ab5d32c2', 'site', 'kiridoshi-daibutsu', 'kamakura-navimap-nameplace', 'location', 'features[10] name=大仏切通', '代表点 139.531601, 35.31859818（景観百選の点と314 m ずれる）', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-dc5eca8e01c619b1ba185a3814cf813f', 'site', 'kiridoshi-gokurakuji', 'kamakura-city-shiseki-list', 'content', '43〜44頁「国指定」', '名越切通 昭41.4.11、朝夷奈切通・亀ヶ谷坂 昭44.6.5、巨福呂坂・仮粧坂 昭44.11.29、大仏切通 昭52.8.10 に国史跡指定。極楽寺切通は一覧に無い', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-e9290c6b96b72d6abc4f4403b9fcf32b', 'site', 'kiridoshi-gokurakuji', 'kamakura-navimap-nameplace', 'location', 'features[11] name=極楽寺切通', '代表点 139.532282, 35.3092422', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-962b5a35f86304d061341ddf8665f9dc', 'site', 'kiridoshi-kamegayatsu', 'kamakura-city-shiseki-list', 'content', '43〜44頁「国指定」', '名越切通 昭41.4.11、朝夷奈切通・亀ヶ谷坂 昭44.6.5、巨福呂坂・仮粧坂 昭44.11.29、大仏切通 昭52.8.10 に国史跡指定。極楽寺切通は一覧に無い', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-b6d7ab999ed13a0decd5e6237200302f', 'site', 'kiridoshi-kamegayatsu', 'kamakura-navimap-nameplace', 'location', 'features[8] name=亀ケ谷坂', '代表点 139.5500062, 35.33009674', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-32e3564a437eccea0f161699e3818c16', 'site', 'kiridoshi-kewaizaka', 'kamakura-city-shiseki-list', 'content', '43〜44頁「国指定」', '名越切通 昭41.4.11、朝夷奈切通・亀ヶ谷坂 昭44.6.5、巨福呂坂・仮粧坂 昭44.11.29、大仏切通 昭52.8.10 に国史跡指定。極楽寺切通は一覧に無い', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-993c668589f6d0013f05d9748e031e3b', 'site', 'kiridoshi-kewaizaka', 'kamakura-navimap-nameplace', 'location', 'features[9] name=仮粧坂', '代表点 139.5450347, 35.32607895', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-7fda1729423f5a0d64f304c818fefe72', 'site', 'kiridoshi-kobukurozaka', 'kamakura-city-shiseki-list', 'content', '43〜44頁「国指定」', '名越切通 昭41.4.11、朝夷奈切通・亀ヶ谷坂 昭44.6.5、巨福呂坂・仮粧坂 昭44.11.29、大仏切通 昭52.8.10 に国史跡指定。極楽寺切通は一覧に無い', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-dfd8d5cb7b4e4370179ca852af49c472', 'site', 'kiridoshi-kobukurozaka', 'kamakura-navimap-nameplace', 'location', '_91_NamePlace.geojson features[5] name=巨福呂坂', '代表点の座標は 139.5545528, 35.32752241（点の決め方は記載なし）', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-67a7e523a641498dd3ace1b0ea7dc16c', 'site', 'kiridoshi-nagoe', 'kamakura-city-shiseki-list', 'content', '43〜44頁「国指定」', '名越切通 昭41.4.11、朝夷奈切通・亀ヶ谷坂 昭44.6.5、巨福呂坂・仮粧坂 昭44.11.29、大仏切通 昭52.8.10 に国史跡指定。極楽寺切通は一覧に無い', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-8e8017868649a9595a7b4fc04905fc71', 'site', 'kiridoshi-nagoe', 'kamakura-navimap-nameplace', 'location', 'features[7] name=名越切通', '代表点 139.5639525, 35.3083677', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-bcf5f07642c565e021fe89609e8eae1f', 'site', 'okura-bakufu-monument', 'azuma-kokushitaikei-4', 'location', '治承4年12月12日条、50頁（コマ28）', '頼朝の新造御亭は大倉郷に営まれた（郷名のみで、地点・範囲は記さない）', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-36c9b6b6da14475f2520f4276047c541', 'site', 'okura-bakufu-monument', 'kamakura-navimap-monument', 'location', '_95_monument.geojson features[17] name=大蔵幕府旧蹟', '史跡碑「大蔵幕府旧蹟」の座標は 139.5611807, 35.32447924', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-d31e34196a00061b03497d1b76d7018c', 'site', 'okura-bakufu-monument', 'kcn-sisekihi', 'location', 'ohkura.htm 碑文', '碑文は、治承4年に頼朝がこの地に邸を営んだとする（大正期の比定で、御所の範囲は示さない）', 'estimated', 'interpretation', cast(null as text)),
  ('feature-source-1edf1df1886e0749aacec7fa9a656b5d', 'site', 'okura-bakufu-monument', 'kcn-sisekihi', 'content', '大蔵幕府旧蹟（ohkura.htm）の建之・位置欄', '碑は大正6年（1917）3月に鎌倉町青年会が建て、清泉小学校の南西端にある', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-2cbef0a15837c0d80e53393e36b8ac59', 'site', 'toshoji-ato', 'bunka-online-toshojiato', 'location', '指定年月日・解説', '1998年7月31日指定。葛西ケ谷の谷戸に立地し、発掘で元弘3年に存在したと推定される石垣・道・建物跡などの遺構が確認された', 'confirmed', 'interpretation', cast(null as text)),
  ('feature-source-f967808b46e2e7b12f87a4c764abce7d', 'site', 'toshoji-ato', 'kamakura-city-toshojiato', 'content', '「発掘調査結果」「腹切りやぐらについて」', '1975年と1996〜97年の発掘で遺構と火災の痕跡が見つかった。「腹切りやぐら」の名は高時らがここで自害したという伝承による', 'confirmed', 'interpretation', cast(null as text)),
  ('feature-source-503929be1d1558ee80d63cddbe330cd2', 'site', 'toshoji-ato', 'kamakura-navimap-remains', 'location', '_94_Remains.geojson features[0] name=東勝寺跡、address「小町3-10付近」', '遺跡の概略点の座標は 139.559152, 35.320463（住所は「付近」）', 'estimated', 'geographic_observation', cast(null as text)),
  ('feature-source-5863f3d63e54718523d631e201fa71f3', 'site', 'tsurugaoka-hachimangu', 'azuma-kokushitaikei-4', 'location', '治承4年10月12日条、38頁（コマ22）', '頼朝は祖宗を崇めるため小林郷の北山に宮廟を構え、鶴岡宮をそこへ移した', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-22d87de1fa71461544aab1d4f945436f', 'site', 'tsurugaoka-hachimangu', 'kamakura-navimap-shrine', 'location', '_93_Shrine.geojson features[0] name=鶴岡八幡宮（serialnumber 101）', '現在の鶴岡八幡宮の代表点の座標は 139.555045, 35.323846', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-626abdd722b5fe78ba99814fe9b4c0b2', 'site', 'tsurugaoka-hachimangu', 'kanagawa-buke-no-koto', 'location', '「(1)鶴岡八幡宮・若宮大路」', '頼朝が1180年に現在地に造営し、若宮大路とともに鎌倉の中心・基軸とされた', 'confirmed', 'interpretation', cast(null as text)),
  ('feature-source-7d9e8f8c9078f0c04688d8c1fb3dddd8', 'site', 'wakaejima-monument', 'kamakura-navimap-monument', 'location', '_95_monument.geojson features[81] name=和賀江嶋', '史跡碑「和賀江嶋」の座標は 139.5525624, 35.30080954', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-0e1abd62e21df5daef04d1276716eb9e', 'site', 'wakaejima-monument', 'kanagawa-buke-no-koto', 'content', '「(17)和賀江嶋」', '1232年に船の着岸の安全のため海面を埋め立てて造った、現存する国内最古の築港遺跡', 'confirmed', 'interpretation', cast(null as text)),
  ('feature-source-1d8ba05c866cb30afb1fc7a325d3f6c9', 'site', 'wakamiya-oji-dankazura-monument', 'bunka-online-wakamiyaoji', 'content', '指定年月日・解説', '若宮大路は1935年6月7日指定の国史跡で、解説は鶴岡八幡宮から由比ヶ浜に至る参道を若宮大路とし、寿永元年3月の頼朝の開削とする', 'confirmed', 'interpretation', cast(null as text)),
  ('feature-source-7646d40f8f202441349e512319a18a1b', 'site', 'wakamiya-oji-dankazura-monument', 'kamakura-city-shiseki-list', 'content', '45頁「神奈川県指定」', '段葛は昭和30年8月30日の県指定史跡', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-ea93564746aefede8a6cc903258fecf3', 'site', 'wakamiya-oji-dankazura-monument', 'kamakura-navimap-monument', 'location', '_95_monument.geojson features[44] name=段葛', '史跡碑「段葛」の座標は 139.5525142, 35.31975441', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-aa857dc04ed3990ebd76dceb4bbefd26', 'site', 'wakamiya-oji-dankazura-monument', 'kcn-sisekihi', 'content', '段葛（dankazura.htm）の建之・位置欄', '碑は大正7年（1918）3月建立で、若宮大路の二の鳥居の北の西側にある', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-83dd4257d36dfc2253b14d64db0e591a', 'site', 'yui-wakamiya', 'kamakura-navimap-shrine', 'location', '_93_Shrine.geojson features[12] name=由比若宮（元八幡）', '代表点の座標は 139.552411, 35.312576', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-28c859ba7575cd7994e1aaec9a06275b', 'site', 'yui-wakamiya', 'kcn-sisekihi', 'location', '元八幡（motohachi.htm）碑文・建之', '昭和2年（1927）建立の碑は、『吾妻鏡』の由比郷の社をこの地とする', 'estimated', 'interpretation', cast(null as text)),
  ('feature-source-f46ba4adb3990dff2a04369274e55c6a', 'site', 'yuigahama', 'azuma-kokushitaikei-4', 'content', '寿永元年3月15日条、76頁（コマ41）', '鶴岡の社頭から由比浦まで道が造られた（由比浦が道の南端として出る）', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-01bad58be725f01b2627b61a46b8dc80', 'site', 'yuigahama', 'kamakura-navimap-landscape', 'location', '_100_Landscape.geojson features[66] name=由比ヶ浜海岸（百選8）', '景観百選「由比ヶ浜海岸」の代表点の座標は 139.5389166, 35.31002589（海岸の範囲・汀線ではない）', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-ef3f964071eae53a7172cd60e4de3728', 'step', 'city-development', 'azuma-kokushitaikei-5', 'content', '仁治元年10月19日条、見開き188〜189頁（コマ99）', '泰時の沙汰で山内道を造った。険しく往来に煩いがあったため（巨福呂坂を指すかは未確認）', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-a64d1614f6bb453195b4dcae310b06b1', 'step', 'city-development', 'azuma-kokushitaikei-5', 'content', '建長2年6月3日条、見開き364〜365頁（コマ187）', '山内・六浦などの道路は先年険阻を直したが、いままた土石が埋めているので元のように直すよう命じた', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-37be511d0d76096a5eedbc2a459b3162', 'step', 'city-development', 'bunka-rekishinomichi-29', 'content', '概要', '三方を丘陵、一方を遠浅の海に囲まれ、出入口の丘陵に切通が造られ、のちに7つが「鎌倉七口」と称された。切通は往来口で、防御上も要衝だった', 'confirmed', 'interpretation', cast(null as text)),
  ('feature-source-4d9468625ba7ec5e8e2b6a765a1f8b7e', 'step', 'city-development', 'gsi-dem10b', 'content', 'kamakura-ns.json samples', '標高15 m以下の区間は 130〜2,380 m。段葛碑・鶴岡八幡宮の点の約50 m を通り、3,000 m 付近で約84 m に上がる', 'confirmed', 'geographic_observation', 'kamakura-ns'),
  ('feature-source-72d86ac7072bc5ba6680dbf576a6e3ba', 'step', 'city-development', 'kanagawa-buke-no-koto', 'content', '「(18)切通」', '幕府は13世紀前半頃から、外部との円滑な連絡と防御拠点のため、山稜を掘り下げた切通を造成した。周辺にはやぐら・処刑場・市が置かれた', 'confirmed', 'interpretation', cast(null as text)),
  ('feature-source-6daca9bbd9bb0dd4bbdd06bd4a788d16', 'step', 'city-development', 'naoj-koyomi-caldb', 'date', '建長2年6月3日', 'ユリウス暦1250年7月3日（丁酉、一致）', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-9c48dd4aca982491cfe7e9408fa1b136', 'step', 'fall-1333', 'kanagawa-buke-no-koto', 'content', '「(15)仏法寺跡」', '仏法寺跡は鎌倉の西の出入口を固める交通の要衝で、1333年の鎌倉攻防戦で重要な拠点となった', 'confirmed', 'interpretation', cast(null as text)),
  ('feature-source-418ec9aaa817992de6f2e799339859aa', 'step', 'fall-1333', 'naa-taiheiki-kaisetsu', 'content', '解説本文', '『太平記』は軍記物語で、作者は特定されず、成立は14世紀後半と推定される', 'confirmed', 'interpretation', cast(null as text)),
  ('feature-source-6b1852b562c479c74355a1e8fc5cb969', 'step', 'fall-1333', 'taiheiki-10-wikisource', 'content', '巻第十「73 稲村崎成干潟事」', '極楽寺坂の陣は、北は切通まで山が高く道が険しく、南は稲村崎の浜の道が狭く、沖に船を並べて横矢を射る構えだった（軍記の描写）', 'estimated', 'tradition', cast(null as text)),
  ('feature-source-a759a046b0dc790b8f66b611d51ea7f3', 'step', 'fall-1333', 'tondabayashi-shishi-2-ht000052', 'content', '第二巻（ht000052）', '『梅松論』は足利方の立場から書かれた歴史書', 'confirmed', 'interpretation', cast(null as text)),
  ('feature-source-1450cd043b80d69e65b4a3a7f61628df', 'step', 'kamakura-1180', 'azuma-kokushitaikei-4', 'content', '治承4年9月9日条、32頁（コマ19）', '千葉常胤は、いまの居所は要害の地でも源氏の旧跡（御曩跡）でもないとして、相模国鎌倉へ移るよう勧めた', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-6059d663a008ab6aac19595e508d0b30', 'step', 'kamakura-1180', 'gsi-dem10b', 'content', 'kamakura-ew.json samples', '標高15 m以下の区間は 1,830〜2,630 m（幅約0.8 km）。西側 0〜1,800 m は約20〜64 m、東側は約50 m の高まりと約89 m の高所がある', 'confirmed', 'geographic_observation', 'kamakura-ew'),
  ('feature-source-3cfdf4d71253e74839705d712ece763a', 'step', 'kamakura-1180', 'gsi-dem10b', 'content', 'kamakura-ew.json statistics', '全長約4.5 km、最低約10 m（2,050 m 地点）、最高約89 m（4,260 m 地点）、高低差約79 m、最大傾斜約37%（100 m 窓）、欠損なし。現代の DEM10B による', 'confirmed', 'geographic_observation', 'kamakura-ew'),
  ('feature-source-cd47c45ae8030dfd5a7d6a06edf9c54f', 'step', 'kamakura-1180', 'gyokuyo-kokusho-2', 'content', '治承4年9月3日条、432頁（コマ224）', '九条兼実は、伊豆の配所にいた義朝の子が謀叛を起こし、伊豆・駿河を押領したという伝聞を記す（鎌倉への言及は無い）。画像の判読による', 'estimated', 'historical_fact', cast(null as text)),
  ('feature-source-be1036262dfc11ca3a453f39c04f0ce5', 'step', 'kamakura-1180', 'gyokuyo-kokusho-2', 'content', '治承4年9月5日の宣旨（433頁、コマ224）', '伊豆国の流人源頼朝が凶徒を語らって当国・隣国を虜掠しようとしているとする宣旨の文面を載せる', 'estimated', 'historical_fact', cast(null as text)),
  ('feature-source-b2f91f748d11318d751de106ce55c8a7', 'step', 'kamakura-1180', 'kamakura-city-before-yoritomo', 'content', '本文第1段落', '頼朝は鎌倉に入り、八幡宮を現在の場所に移し、大倉の地を御所と定めて幕府の基礎を築いた', 'confirmed', 'interpretation', cast(null as text)),
  ('feature-source-9b858895cb2dd724b0da0e7cbfc1fec1', 'step', 'kamakura-1180', 'naa-azuma-kaisetsu', 'content', '解説本文', '北条氏一門の金沢氏が編纂に深く関与し、幕府の奉行人らが編纂したとする説が有力', 'confirmed', 'interpretation', cast(null as text)),
  ('feature-source-f3ec2bb3ba409b88f3c817f6fdf4f27e', 'step', 'kamakura-1180', 'teikokushoin-faq-941', 'date', '回答本文', '幕府は1180年から1192年にかけて段階を踏んで整えられたとする見方が優勢で、1180年（侍所設置など）、1183年、1184年、1185年、1190年、1192年の画期を挙げる', 'confirmed', 'interpretation', cast(null as text)),
  ('feature-source-db70030ba8ba95a8ad8e28c737033303', 'step', 'kamakura-before-yoritomo', 'azuma-kokushitaikei-4', 'content', '治承4年10月7日条、38頁（コマ22）', '頼朝は鶴岡を遥拝し、故義朝の亀谷の旧跡を訪れた。そこに御亭を建てる案は、地形が広くないことと岡崎義実の梵宇があることから取りやめた', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-a7e381848c1f92aec25aeae3ac17a80a', 'step', 'kamakura-before-yoritomo', 'azuma-kokushitaikei-4', 'content', '治承4年12月12日条、50頁（コマ28）', '鎌倉はもとは辺鄙で、漁民・農民のほかに住む者は少なかった（後世の幕府編纂の記述。市の解説は発掘成果と異なると指摘）', 'disputed', 'historical_fact', cast(null as text)),
  ('feature-source-f329b5e9018a732e7fb884aa92422ac4', 'step', 'kamakura-before-yoritomo', 'gsi-dem10b', 'content', 'kamakura-ns.json statistics', '全長約4.0 km、0〜120 m は海上で欠損、最低約0 m（130 m 地点）、最高約130 m（3,500 m 地点）、高低差約130 m、最大傾斜約42%（100 m 窓）', 'confirmed', 'geographic_observation', 'kamakura-ns'),
  ('feature-source-8b3bb93faf159d1a19e88060b9aba73a', 'step', 'kamakura-before-yoritomo', 'gsi-dem10b-spec', 'content', 'README「10mメッシュ（地形図の等高線）（DEM10B、高さ精度5m）」', 'DEM10B は地形図の等高線から作られ、高さ精度は5 m', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-9d6b8fc600f686bda1b8f0c419ae05fc', 'step', 'kamakura-before-yoritomo', 'kamakura-city-before-yoritomo', 'content', '出品目録（before_yoritomo_list.pdf）', '出品目録に『吾妻鏡』治承4年9月9日・10月7日・10月12日・12月12日条（写真パネルなど）が含まれる', 'confirmed', 'interpretation', cast(null as text)),
  ('feature-source-a56aa0b9fb175e533edc9614e7620459', 'step', 'kamakura-before-yoritomo', 'kamakura-city-before-yoritomo', 'content', '本文第2段落', '伊勢神宮の文書を集めた『天養記』に、頼朝の父義朝が鎌倉に館を構えていたことが記される', 'confirmed', 'interpretation', cast(null as text)),
  ('feature-source-3a9f360af7d1507089e6194e1ee07cb8', 'step', 'kamakura-before-yoritomo', 'kamakura-city-before-yoritomo', 'content', '本文第2段落', '市内の発掘で奈良時代の郡衙の遺構や「天平五年」銘の木簡が見つかり、『吾妻鏡』の記述と異なる地域の要衝としての一面が明らかになっている', 'confirmed', 'interpretation', cast(null as text)),
  ('feature-source-77d4af7f31a7d8b6f2f00ab4e759dff9', 'step', 'kamakura-before-yoritomo', 'naa-azuma-kaisetsu', 'content', '解説本文', '『吾妻鏡』は編者・成立年未詳で、成立は1300年前後と推定される', 'confirmed', 'interpretation', cast(null as text)),
  ('feature-source-e28048b194baf3cfbd495935536d5af3', 'step', 'limits-of-terrain', 'azuma-kokushitaikei-5', 'content', '建長2年6月3日条、見開き364〜365頁（コマ187）', '山内・六浦などの道路は先年険阻を直したが、いままた土石が埋めているので元のように直すよう命じた', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-6b62d5dd84cb326ceebdf8dd68649b77', 'step', 'limits-of-terrain', 'baishoron-gunsho-13', 'content', '『梅松論』151頁付近（コマ80）', '上野の武士は残らず義貞に属し、武蔵でも軍勢が従った。千葉介貞胤も義貞に同心して攻め上った', 'estimated', 'tradition', cast(null as text)),
  ('feature-source-9b7349379713de8c0206ed7235fd8255', 'step', 'limits-of-terrain', 'baishoron-gunsho-13', 'content', '『梅松論』152頁（コマ81）', '鎌倉は南が海で三方が山だが、寄せ手の大勢が峰続きに陣を取り、麓に下りて在家に火を放ち、風がみな鎌倉に吹き込んで焼き払われた', 'estimated', 'tradition', cast(null as text)),
  ('feature-source-999a7fe9d8fae8b2f20b269a0b09c5e1', 'step', 'limits-of-terrain', 'bunka-rekishinomichi-29', 'content', '概要', '三方を丘陵、一方を遠浅の海に囲まれ、出入口の丘陵に切通が造られ、のちに7つが「鎌倉七口」と称された。切通は往来口で、防御上も要衝だった', 'confirmed', 'interpretation', cast(null as text)),
  ('feature-source-782a1084e9395da3b1428b8c60ca5c0f', 'step', 'limits-of-terrain', 'gsi-dem10b', 'content', 'kamakura-ew.json samples', '標高15 m以下の区間は 1,830〜2,630 m（幅約0.8 km）。西側 0〜1,800 m は約20〜64 m、東側は約50 m の高まりと約89 m の高所がある', 'confirmed', 'geographic_observation', 'kamakura-ew'),
  ('feature-source-7fc953091c4962611e5df74a8f7e6602', 'step', 'limits-of-terrain', 'gsi-dem10b', 'content', 'kamakura-ew.json statistics', '全長約4.5 km、最低約10 m（2,050 m 地点）、最高約89 m（4,260 m 地点）、高低差約79 m、最大傾斜約37%（100 m 窓）、欠損なし。現代の DEM10B による', 'confirmed', 'geographic_observation', 'kamakura-ew'),
  ('feature-source-69454cbf817a2874a723377421ab869a', 'step', 'limits-of-terrain', 'gsi-dem10b', 'content', 'kamakura-ns.json statistics', '全長約4.0 km、0〜120 m は海上で欠損、最低約0 m（130 m 地点）、最高約130 m（3,500 m 地点）、高低差約130 m、最大傾斜約42%（100 m 窓）', 'confirmed', 'geographic_observation', 'kamakura-ns'),
  ('feature-source-da3c82cf51c20e857802f0693017182e', 'step', 'limits-of-terrain', 'kamakura-city-metsubou-2024', 'content', '本文第1段落', '1331年の倒幕計画の挫折後、楠木正成ら倒幕派が挙兵し、後醍醐天皇が倒幕を全国に呼びかけ、足利尊氏が反旗を翻し、関東で新田義貞らが挙兵して幕府は滅亡した', 'confirmed', 'interpretation', cast(null as text)),
  ('feature-source-06eb63518ab57d7bb1384d1b2a0cfc71', 'step', 'natural-fortress', 'bunka-rekishinomichi-29', 'content', '概要', '三方を丘陵、一方を遠浅の海に囲まれ、出入口の丘陵に切通が造られ、のちに7つが「鎌倉七口」と称された。切通は往来口で、防御上も要衝だった', 'confirmed', 'interpretation', cast(null as text)),
  ('feature-source-5d16abe390c631d2dc013bb5ae9c9398', 'step', 'natural-fortress', 'bunka-rekishinomichi-29', 'content', '概要', '陸上交通は低いが険しい丘陵を越える必要があり、鎌倉の出入口の丘陵に切通が造られた。海上交通の拠点として由比浦・和賀江嶋・御霊前浜が発達した', 'confirmed', 'interpretation', cast(null as text)),
  ('feature-source-6ea8b388e4edfa2bfe1110beb5351db1', 'step', 'natural-fortress', 'gsi-dem10b', 'content', 'kamakura-ew.json samples', '標高15 m以下の区間は 1,830〜2,630 m（幅約0.8 km）。西側 0〜1,800 m は約20〜64 m、東側は約50 m の高まりと約89 m の高所がある', 'confirmed', 'geographic_observation', 'kamakura-ew'),
  ('feature-source-b9d0788a074457e426cfc00714718e82', 'step', 'natural-fortress', 'gsi-dem10b', 'content', 'kamakura-ew.json statistics', '全長約4.5 km、最低約10 m（2,050 m 地点）、最高約89 m（4,260 m 地点）、高低差約79 m、最大傾斜約37%（100 m 窓）、欠損なし。現代の DEM10B による', 'confirmed', 'geographic_observation', 'kamakura-ew'),
  ('feature-source-d89df2b0ed2c8f99dfaae2a76160c8c4', 'step', 'natural-fortress', 'gsi-dem10b', 'content', 'kamakura-ns.json samples', '標高15 m以下の区間は 130〜2,380 m。段葛碑・鶴岡八幡宮の点の約50 m を通り、3,000 m 付近で約84 m に上がる', 'confirmed', 'geographic_observation', 'kamakura-ns'),
  ('feature-source-5f92e4729f6a87798d6cf147275c701f', 'step', 'natural-fortress', 'gsi-dem10b', 'content', 'kamakura-ns.json statistics', '全長約4.0 km、0〜120 m は海上で欠損、最低約0 m（130 m 地点）、最高約130 m（3,500 m 地点）、高低差約130 m、最大傾斜約42%（100 m 窓）', 'confirmed', 'geographic_observation', 'kamakura-ns'),
  ('feature-source-95c8275e7470e0857fd53db6d101709b', 'step', 'natural-fortress', 'gsi-dem10b-spec', 'content', 'README「10mメッシュ（地形図の等高線）（DEM10B、高さ精度5m）」', 'DEM10B は地形図の等高線から作られ、高さ精度は5 m', 'confirmed', 'geographic_observation', cast(null as text))
) as input(slug, entity_type, entity_slug, source_slug, aspect, locator, assertion, certainty, claim_type, profile_slug)
join public.historical_sources as source on source.slug = input.source_slug
join public.scenarios as scenario on scenario.slug = 'kamakura-natural-fortress'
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
    ('feature-source-a2f7880296ddb7881ec9b62e5a4276ca'),
    ('feature-source-1acc748ed41ede9833a2843e6663bc6c'),
    ('feature-source-635c32b9e702583d9767b5256adc8837'),
    ('feature-source-e36c4daf02debc93fc13b176d1e1618b'),
    ('feature-source-1e447b40f8c0cfdb52d1106721b85ae8'),
    ('feature-source-215959183bac93aaf33bc8793008a136'),
    ('feature-source-5afe36fb2019249809a491c29bf0e13d'),
    ('feature-source-5d3916ce6b8239b8d5fa398107bc3cc6'),
    ('feature-source-cde26e10188846d139f4f0b07fe38bf8'),
    ('feature-source-3288f52017ac75dba7b1182b120c8ed2'),
    ('feature-source-964e7dfdb91f6c76b3b721ad123d228c'),
    ('feature-source-7c30fc2aae9070665e325417c96c54b6'),
    ('feature-source-189f52c34648a1ae041df347a898cf70'),
    ('feature-source-003d02b33d4b92dce6fbd5c9f130fd43'),
    ('feature-source-186b4e4f0240face024e7588c0b31bd8'),
    ('feature-source-a44732d76860ba246a3050530aa36bbb'),
    ('feature-source-6f72429aa39247cc1a9c695319bc68be'),
    ('feature-source-96f15ae8a7f49b05a05b8ea44048ec90'),
    ('feature-source-ad7152ed37c377d78c2aa14bb1fec0be'),
    ('feature-source-706780223da3253b1ce7ced6339cbe58'),
    ('feature-source-fb4ced03e71acf091a7501f9900f1798'),
    ('feature-source-3bd66bee8379b87dac92e97fb8455226'),
    ('feature-source-9fa79cca0c83cb99460a00f099587731'),
    ('feature-source-912b17868ab965b1f0e2ac278f9eed82'),
    ('feature-source-14afad7284d206fb2810be847029db5a'),
    ('feature-source-24f6ede5de9e4b971b6837d10a55fe5c'),
    ('feature-source-552c89f718a131997a1e85fbcf4f9acf'),
    ('feature-source-dccb66c075194f39aab79d69e503cee9'),
    ('feature-source-65146e63f201fe2e9dce40e342dbb8ca'),
    ('feature-source-547042f4aea843893c324e6247f99d81'),
    ('feature-source-db4ba94b64dc60b90f33e417b432f278'),
    ('feature-source-339b60d62ce62d5cbedfaef029f658e3'),
    ('feature-source-22dd00657f5c79b947e732ccc149a1de'),
    ('feature-source-10e8db636c9d1dbfde537c5f026e0b2f'),
    ('feature-source-0e920aff45d65aef495975753e2ea5a5'),
    ('feature-source-fa05e50c1943232007dcfc278af80611'),
    ('feature-source-6c060cf37001b2c67bf63dba2be054d7'),
    ('feature-source-e79f00dda3b578be8323023866247312'),
    ('feature-source-0d116e0dc7e64d8d7fd0faee78500e51'),
    ('feature-source-a99d4dfa6ae5bae56a1a8fb9ab5d32c2'),
    ('feature-source-dc5eca8e01c619b1ba185a3814cf813f'),
    ('feature-source-e9290c6b96b72d6abc4f4403b9fcf32b'),
    ('feature-source-962b5a35f86304d061341ddf8665f9dc'),
    ('feature-source-b6d7ab999ed13a0decd5e6237200302f'),
    ('feature-source-32e3564a437eccea0f161699e3818c16'),
    ('feature-source-993c668589f6d0013f05d9748e031e3b'),
    ('feature-source-7fda1729423f5a0d64f304c818fefe72'),
    ('feature-source-dfd8d5cb7b4e4370179ca852af49c472'),
    ('feature-source-67a7e523a641498dd3ace1b0ea7dc16c'),
    ('feature-source-8e8017868649a9595a7b4fc04905fc71'),
    ('feature-source-bcf5f07642c565e021fe89609e8eae1f'),
    ('feature-source-36c9b6b6da14475f2520f4276047c541'),
    ('feature-source-d31e34196a00061b03497d1b76d7018c'),
    ('feature-source-1edf1df1886e0749aacec7fa9a656b5d'),
    ('feature-source-2cbef0a15837c0d80e53393e36b8ac59'),
    ('feature-source-f967808b46e2e7b12f87a4c764abce7d'),
    ('feature-source-503929be1d1558ee80d63cddbe330cd2'),
    ('feature-source-5863f3d63e54718523d631e201fa71f3'),
    ('feature-source-22d87de1fa71461544aab1d4f945436f'),
    ('feature-source-626abdd722b5fe78ba99814fe9b4c0b2'),
    ('feature-source-7d9e8f8c9078f0c04688d8c1fb3dddd8'),
    ('feature-source-0e1abd62e21df5daef04d1276716eb9e'),
    ('feature-source-1d8ba05c866cb30afb1fc7a325d3f6c9'),
    ('feature-source-7646d40f8f202441349e512319a18a1b'),
    ('feature-source-ea93564746aefede8a6cc903258fecf3'),
    ('feature-source-aa857dc04ed3990ebd76dceb4bbefd26'),
    ('feature-source-83dd4257d36dfc2253b14d64db0e591a'),
    ('feature-source-28c859ba7575cd7994e1aaec9a06275b'),
    ('feature-source-f46ba4adb3990dff2a04369274e55c6a'),
    ('feature-source-01bad58be725f01b2627b61a46b8dc80'),
    ('feature-source-ef3f964071eae53a7172cd60e4de3728'),
    ('feature-source-a64d1614f6bb453195b4dcae310b06b1'),
    ('feature-source-37be511d0d76096a5eedbc2a459b3162'),
    ('feature-source-4d9468625ba7ec5e8e2b6a765a1f8b7e'),
    ('feature-source-72d86ac7072bc5ba6680dbf576a6e3ba'),
    ('feature-source-6daca9bbd9bb0dd4bbdd06bd4a788d16'),
    ('feature-source-9c48dd4aca982491cfe7e9408fa1b136'),
    ('feature-source-418ec9aaa817992de6f2e799339859aa'),
    ('feature-source-6b1852b562c479c74355a1e8fc5cb969'),
    ('feature-source-a759a046b0dc790b8f66b611d51ea7f3'),
    ('feature-source-1450cd043b80d69e65b4a3a7f61628df'),
    ('feature-source-6059d663a008ab6aac19595e508d0b30'),
    ('feature-source-3cfdf4d71253e74839705d712ece763a'),
    ('feature-source-cd47c45ae8030dfd5a7d6a06edf9c54f'),
    ('feature-source-be1036262dfc11ca3a453f39c04f0ce5'),
    ('feature-source-b2f91f748d11318d751de106ce55c8a7'),
    ('feature-source-9b858895cb2dd724b0da0e7cbfc1fec1'),
    ('feature-source-f3ec2bb3ba409b88f3c817f6fdf4f27e'),
    ('feature-source-db70030ba8ba95a8ad8e28c737033303'),
    ('feature-source-a7e381848c1f92aec25aeae3ac17a80a'),
    ('feature-source-f329b5e9018a732e7fb884aa92422ac4'),
    ('feature-source-8b3bb93faf159d1a19e88060b9aba73a'),
    ('feature-source-9d6b8fc600f686bda1b8f0c419ae05fc'),
    ('feature-source-a56aa0b9fb175e533edc9614e7620459'),
    ('feature-source-3a9f360af7d1507089e6194e1ee07cb8'),
    ('feature-source-77d4af7f31a7d8b6f2f00ab4e759dff9'),
    ('feature-source-e28048b194baf3cfbd495935536d5af3'),
    ('feature-source-6b62d5dd84cb326ceebdf8dd68649b77'),
    ('feature-source-9b7349379713de8c0206ed7235fd8255'),
    ('feature-source-999a7fe9d8fae8b2f20b269a0b09c5e1'),
    ('feature-source-782a1084e9395da3b1428b8c60ca5c0f'),
    ('feature-source-7fc953091c4962611e5df74a8f7e6602'),
    ('feature-source-69454cbf817a2874a723377421ab869a'),
    ('feature-source-da3c82cf51c20e857802f0693017182e'),
    ('feature-source-06eb63518ab57d7bb1384d1b2a0cfc71'),
    ('feature-source-5d16abe390c631d2dc013bb5ae9c9398'),
    ('feature-source-6ea8b388e4edfa2bfe1110beb5351db1'),
    ('feature-source-b9d0788a074457e426cfc00714718e82'),
    ('feature-source-d89df2b0ed2c8f99dfaae2a76160c8c4'),
    ('feature-source-5f92e4729f6a87798d6cf147275c701f'),
    ('feature-source-95c8275e7470e0857fd53db6d101709b')
  ) as v(slug)
),
scenario_entities as (
  select hs.id as site_id, cast(null as bigint) as event_id, cast(null as bigint) as step_id, cast(null as bigint) as road_id
  from public.scenario_sites as ss
  join public.historical_sites as hs on hs.id = ss.site_id
  where ss.scenario_id = (select sc.id from public.scenarios as sc where sc.slug = 'kamakura-natural-fortress')
  union all
  select cast(null as bigint) as site_id, he.id as event_id, cast(null as bigint) as step_id, cast(null as bigint) as road_id
  from public.historical_events as he
  where he.scenario_id = (select sc.id from public.scenarios as sc where sc.slug = 'kamakura-natural-fortress')
  union all
  select cast(null as bigint) as site_id, cast(null as bigint) as event_id, st.id as step_id, cast(null as bigint) as road_id
  from public.scenario_steps as st
  where st.scenario_id = (select sc.id from public.scenarios as sc where sc.slug = 'kamakura-natural-fortress')
  union all
  select cast(null as bigint) as site_id, cast(null as bigint) as event_id, cast(null as bigint) as step_id, hr.id as road_id
  from public.historical_roads as hr
  where hr.scenario_id = (select sc.id from public.scenarios as sc where sc.slug = 'kamakura-natural-fortress')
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
    ('azuma-kokushitaikei-4'),
    ('azuma-kokushitaikei-5'),
    ('baishoron-gunsho-13'),
    ('bunka-online-inamuragasaki'),
    ('bunka-online-toshojiato'),
    ('bunka-online-wakamiyaoji'),
    ('bunka-rekishinomichi-29'),
    ('gsi-dem10b'),
    ('gsi-dem10b-spec'),
    ('gyokuyo-kokusho-2'),
    ('kamakura-city-asaina'),
    ('kamakura-city-before-yoritomo'),
    ('kamakura-city-metsubou-2024'),
    ('kamakura-city-shiseki-list'),
    ('kamakura-city-toshojiato'),
    ('kamakura-navimap-landscape'),
    ('kamakura-navimap-monument'),
    ('kamakura-navimap-nameplace'),
    ('kamakura-navimap-remains'),
    ('kamakura-navimap-shrine'),
    ('kanagawa-buke-no-koto'),
    ('kcn-sisekihi'),
    ('naa-azuma-kaisetsu'),
    ('naa-taiheiki-kaisetsu'),
    ('naoj-koyomi-caldb'),
    ('taiheiki-10-wikisource'),
    ('teikokushoin-faq-941'),
    ('tondabayashi-shishi-2-ht000052')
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
