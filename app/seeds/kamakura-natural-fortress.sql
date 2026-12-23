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
  ('suzaki-battlefield-monument', '州崎古戦場（碑）', 'monument', extensions.st_setsrid(extensions.st_makepoint(139.5211242, 35.33506365), 4326)::extensions.geography, '1956年建立の碑。碑文は、堀口貞満・大島守之が州崎口から攻め、赤橋守時が迎え撃ったと書く。『太平記』は、赤橋守時が州崎の敵に向かったと書く。点は碑の位置で、戦場の範囲ではない。', 'monument', 'draft'),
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
  ('suzaki-battlefield-monument', 'scenario-site-7cff6d66e61d13f6e9dda6ac7d987dfb'),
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
  ('bunka-online-nagoe', '名越切通', '文化庁 文化遺産オンライン', 'https://online.bunka.go.jp/heritages/detail/138084', '指定 1966-04-11', '2026-12-15'::date, '無断転用・引用・改変の禁止、リンクは自由（https://online.bunka.go.jp/about 、ブリーフ2で確認）→ リンクのみ', 'secondary', '文化遺産オンライン「名越切通」'),
  ('bunka-online-toshojiato', '東勝寺跡', '文化遺産オンライン', 'https://online.bunka.go.jp/heritages/detail/207063', '指定 1998-07-31', '2026-12-14'::date, '無断の転用・引用・改変を禁止、リンクは自由（https://online.bunka.go.jp/about 、前回 2026-12-14）→ リンクのみ', 'secondary', '文化遺産オンライン「東勝寺跡」'),
  ('bunka-online-wakamiyaoji', '若宮大路', '文化遺産オンライン', 'https://online.bunka.go.jp/heritages/detail/138074', '指定 1935-06-07', '2026-12-14'::date, '無断の転用・引用・改変を禁止、リンクは自由（https://online.bunka.go.jp/about 、前回 2026-12-14）→ リンクのみ', 'secondary', '文化遺産オンライン「若宮大路」'),
  ('bunka-rekishinomichi-29', '歴史の道百選 29. 鎌倉街道―七口切通', '文化庁', 'https://www.bunka.go.jp/seisaku/bunkazai/shokai/kinenbutsu/rekishinomichi/pdf/92088301_g029.pdf', 'PDF更新 2020-03-12', '2026-12-15'::date, '文化庁ホームページについて（https://www.bunka.go.jp/bunkacho_homepage/ ）: コンテンツ利用は「文部科学省ウェブサイト利用規約」に従う（2026-12-15）。規約本文は未確認（www.mext.go.jp が名前解決できなかった）', 'secondary', '文化庁「歴史の道百選 29. 鎌倉街道―七口切通」'),
  ('gsi-dem10b', '地理院タイル 標高タイル（基盤地図情報数値標高モデル）DEM10B', '国土地理院', 'https://maps.gsi.go.jp/development/ichiran.html', '提供開始 平成25年10月30日（タイル一覧）', '2026-12-15'::date, '国土地理院コンテンツ利用規約（令和7年11月20日改正、https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html 、2026-12-15）: 公共データ利用規約第1.0版（PDL1.0）を適用。出典を記載し、加工した場合はその旨を記載（記載例に「地理院タイル（標高タイル（基盤地図情報数値標高モデル））を加工して作成」）。タイル一覧では標高タイルは「基本測量成果以外で出典の記載のみで利用可能なもの」に分類（前回保存の一覧 HTML で確認）', 'dataset', '国土地理院「地理院タイル（標高タイル（基盤地図情報数値標高モデル））」を加工して作成（https://maps.gsi.go.jp/development/ichiran.html ）'),
  ('gsi-dem10b-spec', 'experimental_dem README（数値標高モデルの仕様の説明）', '国土地理院（gsi-cyberjapan）', 'https://github.com/gsi-cyberjapan/experimental_dem/blob/gh-pages/README.md', '提供実験 2014-08-01〜', '2026-12-15'::date, '国土地理院コンテンツ利用規約に従う、と README に記載', 'dataset', '国土地理院 experimental_dem README（DEM10B の作成元と高さ精度の記載）'),
  ('gsi-dem5a', '地理院タイル 標高タイル（基盤地図情報数値標高モデル）DEM5A', '国土地理院', 'https://maps.gsi.go.jp/development/ichiran.html', '提供開始 平成27年11月（DEM5A の提供実験）。タイル一覧の記載', '2026-12-17'::date, '国土地理院コンテンツ利用規約（令和7年11月20日改正、https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html ）: 公共データ利用規約第1.0版（PDL1.0）を適用。出典を記載し、加工した場合はその旨を記載', 'dataset', '国土地理院「地理院タイル（標高タイル（基盤地図情報数値標高モデル））」を加工して作成（DEM5A、https://maps.gsi.go.jp/development/ichiran.html ）'),
  ('gsi-dem5a-spec', '標高タイルの作成方法と地理院地図で表示される標高値について', '国土地理院', 'https://cyberjapandata.gsi.go.jp/development/hyokochi.html', '公開日不明', '2026-12-17'::date, '国土地理院コンテンツ利用規約（令和7年11月20日改正）: 公共データ利用規約第1.0版（PDL1.0）を適用', 'dataset', '国土地理院「標高タイルの作成方法と地理院地図で表示される標高値について」（DEM5A の測量方法・標高精度の表）'),
  ('gyokuyo-kokusho-2', '玉葉 第二', '藤原兼実 著、国書刊行会', 'https://dl.ndl.go.jp/pid/1920201', '1906（明治39）', '2026-12-15'::date, 'PDM（IIIF マニフェスト、2026-12-15）', 'primary', '九条兼実『玉葉』（国書刊行会、1906年）第二、治承4年9月3日条、432頁（doi:10.11501/1920201）'),
  ('kamakura-city-asaina', '史跡朝夷奈切通', '鎌倉市', 'https://www.city.kamakura.kanagawa.jp/treasury/asainakiritooshi.html', '更新 2025-03-25（ページ番号 33349）', '2026-12-15'::date, '鎌倉市「著作権・免責事項」（https://www.city.kamakura.kanagawa.jp/kouhou/copyright.html ）: 私的使用・引用など著作権法で認められる行為を除き無断転載不可、引用時は出所を明示、無断改変不可（2026-12-15）→ リンクと要約', 'secondary', '鎌倉市「史跡朝夷奈切通」'),
  ('kamakura-city-before-yoritomo', '企画展「頼朝以前―源頼朝はなぜ鎌倉を選んだか―」開催のご案内', '鎌倉市（鎌倉歴史文化交流館）', 'https://www.city.kamakura.kanagawa.jp/rekibun/before_yoritomo.html', '2021年会期、ページ更新 2025-03-27（ページ番号 31417）', '2026-12-15'::date, '鎌倉市「著作権・免責事項」（https://www.city.kamakura.kanagawa.jp/kouhou/copyright.html ）: 私的使用・引用など著作権法で認められる行為を除き無断転載不可、引用時は出所を明示、無断改変不可（2026-12-15）→ リンクと要約', 'secondary', '鎌倉市「企画展『頼朝以前―源頼朝はなぜ鎌倉を選んだか―』開催のご案内」（ページ番号31417）'),
  ('kamakura-city-keikan100', 'かまくら景観百選「歴史」（切岸・朝夷奈切通・仮粧坂ほか）', '鎌倉市（都市調整部都市景観課）', 'https://www.city.kamakura.kanagawa.jp/keikan/100sen/rekisi/20.html', '景観百選は平成11年選定。24名越切通のページ番号1174・更新2023-08-17、ほかのページの更新日は未確認', '2026-12-15'::date, '鎌倉市「著作権・免責事項」: 私的使用・引用など法で認められる行為を除き無断転載不可、引用時は出所を明示、無断改変不可（ブリーフ2で再確認）→ リンクと要約', 'secondary', '鎌倉市「かまくら景観百選 〇〇」'),
  ('kamakura-city-metsubou-2024', '鎌倉歴史文化交流館 企画展「北条氏150年 栄華の果てー鎌倉幕府滅亡ー」開催のご案内', '鎌倉市', 'https://www.city.kamakura.kanagawa.jp/rekibun/2024_9_metubou.html', '2024年会期、更新 2025-03-27（ページ番号 37659）', '2026-12-15'::date, '鎌倉市「著作権・免責事項」（https://www.city.kamakura.kanagawa.jp/kouhou/copyright.html ）: 私的使用・引用など著作権法で認められる行為を除き無断転載不可、引用時は出所を明示、無断改変不可（2026-12-15）→ リンクと要約', 'secondary', '鎌倉市「企画展『北条氏150年 栄華の果て―鎌倉幕府滅亡―』開催のご案内」（ページ番号37659）'),
  ('kamakura-city-shiseki-list', '鎌倉市内の国・県・市指定史跡一覧（PDF）', '鎌倉市', 'https://www.city.kamakura.kanagawa.jp/treasury/documents/shiseki20240215.pdf', 'PDF作成 2024-02-15', '2026-12-15'::date, '鎌倉市「著作権・免責事項」（https://www.city.kamakura.kanagawa.jp/kouhou/copyright.html ）: 私的使用・引用など著作権法で認められる行為を除き無断転載不可、引用時は出所を明示、無断改変不可（2026-12-15）→ リンクと要約', 'secondary', '鎌倉市「史跡」一覧（shiseki20240215.pdf）43〜45頁'),
  ('kamakura-city-toshojiato', '史跡東勝寺跡', '鎌倉市（教育文化財部文化財課）', 'https://www.city.kamakura.kanagawa.jp/treasury/toshojiato.html', '更新 2025-09-25（ページ番号 33311）', '2026-12-15'::date, '鎌倉市「著作権・免責事項」（https://www.city.kamakura.kanagawa.jp/kouhou/copyright.html ）: 私的使用・引用など著作権法で認められる行為を除き無断転載不可、引用時は出所を明示、無断改変不可（2026-12-15）→ リンクと要約', 'secondary', '鎌倉市「史跡東勝寺跡」'),
  ('kamakura-navimap-landscape', '鎌倉なびマップ「かまくら景観百選」（GeoJSON）', 'NPO法人鎌倉シチズンネット（鎌倉市等のオープンデータに独自調査を加味）', 'https://navimap.kcn-net.org/data/GeoJSON/_100_Landscape.geojson', '公開日不明。2026-12-15 再取得、2026-12-14 取得分とバイト一致', '2026-12-15'::date, '「鎌倉市オープンデータ利用規約」に準じ CC BY 4.0（データ一覧・データ利用ページ、2026-12-15）。改変時の表示書式は規約PDFに例あり（前回確認）。正確性は保証しない旨の免責あり', 'dataset', '「この〔アプリ〕は以下の著作物を改変して利用しています。鎌倉なびマップ『かまくら景観百選』、NPO法人鎌倉シチズンネット・鎌倉市、クリエイティブ・コモンズ・ライセンス 表示 4.0 国際（https://creativecommons.org/licenses/by/4.0/deed.ja ）」'),
  ('kamakura-navimap-monument', '鎌倉なびマップ「史跡碑」（GeoJSON）', 'NPO法人鎌倉シチズンネット（鎌倉市等のオープンデータに独自調査を加味）', 'https://navimap.kcn-net.org/data/GeoJSON/_95_monument.geojson', '公開日不明。2026-12-15 再取得、2026-12-14 取得分とバイト一致', '2026-12-15'::date, '「鎌倉市オープンデータ利用規約」に準じ CC BY 4.0（データ一覧・データ利用ページ、2026-12-15）。改変時の表示書式は規約PDFに例あり（前回確認）。正確性は保証しない旨の免責あり', 'dataset', '「この〔アプリ〕は以下の著作物を改変して利用しています。鎌倉なびマップ『史跡碑』、NPO法人鎌倉シチズンネット・鎌倉市、クリエイティブ・コモンズ・ライセンス 表示 4.0 国際（https://creativecommons.org/licenses/by/4.0/deed.ja ）」'),
  ('kamakura-navimap-nameplace', '鎌倉なびマップ「名数（名所旧跡）」（GeoJSON）', 'NPO法人鎌倉シチズンネット（鎌倉市等のオープンデータに独自調査を加味）', 'https://navimap.kcn-net.org/data/GeoJSON/_91_NamePlace.geojson', '公開日不明。2026-12-15 再取得、2026-12-14 取得分とバイト一致', '2026-12-15'::date, '「鎌倉市オープンデータ利用規約」に準じ CC BY 4.0（データ一覧・データ利用ページ、2026-12-15）。改変時の表示書式は規約PDFに例あり（前回確認）。正確性は保証しない旨の免責あり', 'dataset', '「この〔アプリ〕は以下の著作物を改変して利用しています。鎌倉なびマップ『名数（名所旧跡）』、NPO法人鎌倉シチズンネット・鎌倉市、クリエイティブ・コモンズ・ライセンス 表示 4.0 国際（https://creativecommons.org/licenses/by/4.0/deed.ja ）」'),
  ('kamakura-navimap-remains', '鎌倉なびマップ「遺跡」（GeoJSON）', 'NPO法人鎌倉シチズンネット（鎌倉市等のオープンデータに独自調査を加味）', 'https://navimap.kcn-net.org/data/GeoJSON/_94_Remains.geojson', '公開日不明。2026-12-15 再取得、2026-12-14 取得分とバイト一致', '2026-12-15'::date, '「鎌倉市オープンデータ利用規約」に準じ CC BY 4.0（データ一覧・データ利用ページ、2026-12-15）。改変時の表示書式は規約PDFに例あり（前回確認）。正確性は保証しない旨の免責あり', 'dataset', '「この〔アプリ〕は以下の著作物を改変して利用しています。鎌倉なびマップ『遺跡』、NPO法人鎌倉シチズンネット・鎌倉市、クリエイティブ・コモンズ・ライセンス 表示 4.0 国際（https://creativecommons.org/licenses/by/4.0/deed.ja ）」'),
  ('kamakura-navimap-shrine', '鎌倉なびマップ「神社」（GeoJSON）', 'NPO法人鎌倉シチズンネット（鎌倉市等のオープンデータに独自調査を加味）', 'https://navimap.kcn-net.org/data/GeoJSON/_93_Shrine.geojson', '公開日不明。2026-12-15 再取得、2026-12-14 取得分とバイト一致', '2026-12-15'::date, '「鎌倉市オープンデータ利用規約」に準じ CC BY 4.0（データ一覧・データ利用ページ、2026-12-15）。改変時の表示書式は規約PDFに例あり（前回確認）。正確性は保証しない旨の免責あり', 'dataset', '「この〔アプリ〕は以下の著作物を改変して利用しています。鎌倉なびマップ『神社』、NPO法人鎌倉シチズンネット・鎌倉市、クリエイティブ・コモンズ・ライセンス 表示 4.0 国際（https://creativecommons.org/licenses/by/4.0/deed.ja ）」'),
  ('kanagawa-buke-no-koto', '「武家の古都・鎌倉」を構成した文化財', '神奈川県', 'https://www.pref.kanagawa.jp/docs/ar3/cnt/f417245/p442593.html', '更新 2026-06-15', '2026-12-15'::date, '神奈川県サイトポリシー（https://www.pref.kanagawa.jp/master/sitepolicy.html ）: 引用など著作権法で認められる範囲で自由に利用可、出典を記載、書籍への転載等の二次的利用は所管に事前問い合わせ（2026-12-15）', 'secondary', '神奈川県「『武家の古都・鎌倉』を構成した文化財」'),
  ('kcn-sisekihi', '鎌倉史跡碑事典', '片岡・服部／鎌倉シチズンネット', 'https://www.kcn-net.org/sisekihi/', '2001', '2026-12-15'::date, '各ページ「All rights reserved」（2026-12-15） → リンクのみ。碑の建立年と「位置」欄の事実だけを自分の言葉で使う', 'secondary', '鎌倉史跡碑事典（各碑ページ）'),
  ('kunishitei-db', '国指定文化財等データベース', '文化庁', 'https://kunishitei.bunka.go.jp/', '各史跡の指定年月日は個別ページ。ページの更新日は不明', '2026-12-15'::date, 'ページ末尾に「Copyright (c) 1997 Agency for Cultural Affairs, Government of Japan, All Rights Reserved」。利用規約ページは確認できなかったため、リンクのみ、指定年月日・名称などの事実だけを使う（ブリーフ2、2026-12-15）', 'secondary', '文化庁「国指定文化財等データベース」史跡「〇〇」'),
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

insert into public.historical_events (slug, scenario_id, title, start_date, end_date, date_precision, japanese_date, site_id, summary, publish_status, parent_event_id)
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
  input.publish_status,
  cast(null as bigint)
from (values
  ('yoriyoshi-yui-gou-1063', '源頼義が由比郷に八幡宮を勧請したと伝わる', '1063', cast(null as text), 'year', '康平6年8月', 'yui-wakamiya', '『吾妻鏡』は、前九年合戦の際に源頼義が石清水八幡を由比郷に勧請し、永保元年（1081）に義家が修復したと、1180年の記事の中で伝える。', 'draft', cast(null as text)),
  ('okura-gosho-1180', '大倉郷の新しい御所に移る', '1180', cast(null as text), 'year', '治承4年12月12日', 'okura-bakufu-monument', '10月に工事を始めた大倉郷の新しい御所に頼朝が移り、311人が出仕した。御家人も宿所を構え、東国の人々が頼朝を「鎌倉主」として推したと『吾妻鏡』は記す。', 'draft', cast(null as text)),
  ('tsurugaoka-relocated-1180', '鶴岡八幡宮を小林郷の北山に移す', '1180', cast(null as text), 'year', '治承4年10月12日', 'tsurugaoka-hachimangu', '頼朝は祖先をまつるため、由比郷の八幡宮を小林郷の北山に移した。まず茅葺きの仮の社殿とした。', 'draft', cast(null as text)),
  ('yoritomo-enters-kamakura-1180', '源頼朝が鎌倉に入る', '1180', cast(null as text), 'year', '治承4年10月6日', cast(null as text), '『吾妻鏡』は10月6日に頼朝が相模国に着き民家を宿所としたと記し、翌7日には鶴岡を遥拝し、父義朝の亀谷の旧跡を訪れたと記す。', 'draft', cast(null as text)),
  ('wakamiya-oji-road-1182', '鶴岡から由比浦への道をつくる（若宮大路・段葛）', '1182', cast(null as text), 'year', '養和2年（寿永元年）3月15日', 'wakamiya-oji-dankazura-monument', '政子の懐妊の祈りとして、鶴岡の社頭から由比浦まで道をつくった。頼朝が自ら指図し、北条時政らが土石を運んだと『吾妻鏡』は記す。この道を若宮大路・段葛とするのは後の解説・碑による。', 'draft', cast(null as text)),
  ('wakaejima-1232', '和賀江嶋を築く', '1232', cast(null as text), 'year', '貞永元年7月12日〜8月9日', 'wakaejima-monument', '勧進聖の往阿弥陀仏の申請で、船の着岸の不便をなくすため和賀江島を築くことになり、北条泰時が協力した。7月15日に着工し、8月9日に完成したと『吾妻鏡』は記す。', 'draft', cast(null as text)),
  ('rokuura-road-1241', '鎌倉と六浦津を結ぶ道（六浦道）の工事', '1241', cast(null as text), 'year', '仁治元年11月30日（議定）、仁治2年4月5日（着工）', 'kiridoshi-asaina', '鎌倉と六浦津の間に道を通すことを決め、御家人に工区を割り当てた。翌年4月に着工し、北条泰時が現場に臨んだ。工事が遅れたとき泰時は自分の馬で土石を運ばせたと『吾妻鏡』は記す。', 'draft', cast(null as text)),
  ('gokuraku-front-1333', '極楽寺切通の攻防（軍記・伝承）', '1333', cast(null as text), 'year', '元弘3年5月18日〜21日', 'kiridoshi-gokurakuji', '『太平記』は、大館宗氏・江田行義の軍が極楽寺の切通に向かったと記す。碑事典の「十一人塚」の碑文は、宗氏が5月19日に討たれたとする。21日夜に義貞が極楽寺坂へ向かう話は稲村ヶ崎の伝承につながる。軍記と碑文の記述として扱う。', 'draft', 'nitta-attack-1333'),
  ('inamuragasaki-tide-1333', '稲村ヶ崎の干潟（伝承）', '1333', cast(null as text), 'year', '『太平記』元弘3年5月21日夜／『梅松論』5月18日', 'inamuragasaki-monument', '稲村崎の海岸が急に干潟になり、新田勢が渡って鎌倉に入ったという話。『太平記』は義貞が太刀を海に投じて祈ったと書き、『梅松論』は太刀の話を書かず「仏神の加護」と人が言ったとする。伝承として扱う。', 'draft', cast(null as text)),
  ('kamakura-bakufu-falls-1333', '北条高時らが自害し、鎌倉幕府が滅亡する', '1333', cast(null as text), 'year', '元弘3年5月22日', 'toshoji-ato', '北条高時と一門は東勝寺（葛西ヶ谷）で自害し、幕府は滅亡した。鎌倉市の解説は、後醍醐天皇の挙兵、楠木正成らの挙兵、足利尊氏の離反、関東での新田義貞らの挙兵を経て滅亡に至ったとする。', 'draft', cast(null as text)),
  ('kewaizaka-front-1333', '仮粧坂（粧坂）の攻防（軍記・伝承）', '1333', cast(null as text), 'year', '元弘3年5月18日〜22日', 'kiridoshi-kewaizaka', '『太平記』は義貞・義助の本隊を粧坂から寄せたと書き、普恩寺信忍が粧坂で5日間昼夜戦ったと記す。鎌倉市はここが主戦場になったと説明する。軍記と後世の解説による場面として扱う。', 'draft', 'nitta-attack-1333'),
  ('kobukurozaka-front-1333', '巨福呂坂（袋坂）の攻防（軍記・碑文で食い違い）', '1333', cast(null as text), 'year', '元弘3年5月18日〜22日', 'kiridoshi-kobukurozaka', '『太平記』は堀口貞満・大島守之を巨福呂坂へ向かわせたと書く一方、州崎古戦場の碑は同じ2人が州崎口から攻めたとする。『梅松論』は袋坂などの口で戦いが続いたと書く。攻め口の食い違いを両方示す。', 'draft', 'nitta-attack-1333'),
  ('nitta-attack-1333', '新田義貞らの軍勢が鎌倉を攻める', '1333', cast(null as text), 'year', '元弘3年5月18日', cast(null as text), '『太平記』『梅松論』とも、5月18日に新田義貞らの軍勢が鎌倉へ攻め寄せ、22日まで切通などの出入口で戦いが続いたと記す（どちらも軍記・史論）。', 'draft', cast(null as text))
) as input(slug, title, start_date, end_date, date_precision, japanese_date, site_slug, summary, publish_status, parent_event_slug)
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
  publish_status = excluded.publish_status,
  parent_event_id = excluded.parent_event_id;

with input(child_slug, parent_slug) as (values
  ('yoriyoshi-yui-gou-1063', cast(null as text)),
  ('okura-gosho-1180', cast(null as text)),
  ('tsurugaoka-relocated-1180', cast(null as text)),
  ('yoritomo-enters-kamakura-1180', cast(null as text)),
  ('wakamiya-oji-road-1182', cast(null as text)),
  ('wakaejima-1232', cast(null as text)),
  ('rokuura-road-1241', cast(null as text)),
  ('gokuraku-front-1333', 'nitta-attack-1333'),
  ('inamuragasaki-tide-1333', cast(null as text)),
  ('kamakura-bakufu-falls-1333', cast(null as text)),
  ('kewaizaka-front-1333', 'nitta-attack-1333'),
  ('kobukurozaka-front-1333', 'nitta-attack-1333'),
  ('nitta-attack-1333', cast(null as text))
)
update public.historical_events as child
set parent_event_id = parent.id
from input
left join public.historical_events as parent
  on parent.slug = input.parent_slug
where child.slug = input.child_slug
  and child.scenario_id = (select sc.id from public.scenarios as sc where sc.slug = 'kamakura-natural-fortress')
  and child.parent_event_id is distinct from parent.id;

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
    ('gokuraku-front-1333'),
    ('inamuragasaki-tide-1333'),
    ('kamakura-bakufu-falls-1333'),
    ('kewaizaka-front-1333'),
    ('kobukurozaka-front-1333'),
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
    ('suzaki-battlefield-monument'),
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
  ('scenario-step-65fd4bc40764d17e2b566d034d0a7474', 4, 'rokuura-road-1241', 1241, '{"center":[139.565,35.315],"zoom":12.8,"pitch":50,"bearing":-20}'::jsonb, 'city-development', '{"title":"切通と港 ― 都市の発展","question":"山と海に囲まれた鎌倉は、外の世界とどうつながったのか。","narrative":{"terrain":"南北断面は段葛碑の点の約50 m、鶴岡八幡宮の点の約50 mを通り、海側から約2.3 kmは標高15 m以下の低地にある。北端の丘陵は約130 mで、低地から外へ出る道は丘陵を越えなければならない。七口の切通の代表点では、現代の DEM5A（5 mメッシュ、航空レーザ測量、高さ精度（標準偏差）は格子内に計測点がある場合0.3 m以内、ない場合2.0 m以内）から機械的に向きを決めた約300 mの横断面を6本見る。中心の点と150 m以内の両側の高まりの差は、朝夷奈切通で約37 m・約57 m、巨福呂坂で約21 m・約25 m、亀ヶ谷坂で約18 m・約20 m、仮粧坂で約23 m・約27 m、大仏切通で約6 m・約18 m、極楽寺切通で約17 m・約42 mである。名越切通の点は中心に近い両側がそろって高くならず、断面を作らなかった。いずれも現代の地形による暫定の分析線で、切通の道筋そのものや当時の地形ではない。","evidence":"『吾妻鏡』は、寿永元年（養和2年）3月に鶴岡の社頭から由比浦まで道を造ったこと、貞永元年（1232）7〜8月に和賀江島を築いたこと、仁治元年10月に険しい山内道を造ったこと、同年11月に鎌倉と六浦津を結ぶ道を決めて翌年4月に着工し、北条泰時が現場に臨んだことを記す。建長2年（1250）6月には、山内や六浦の道が再び土石で埋まっているので元のように直せと命じている。切通や坂に関する記事は、1233年に名越坂の道筋を警固したこと、1251年に坂の山上など7か所で商いを許したこと、1250年に土石で埋まった道の修理を命じたことに関わるもので、防衛の戦闘を記したものではない。名越切通の発掘では、周辺の山稜部から中世の平場・堀切・切岸に加え、石切場ややぐらも見つかっている。","interpretation":"神奈川県の解説は、切通を外との円滑な連絡と防御の拠点を兼ねた道とし、和賀江嶋を船の着岸の安全のための築港とする。鎌倉市は朝夷奈切通を、東京湾側の外港だった六浦と鎌倉を結ぶ、東国の物資を運んだ道とし、山腹を削った切岸を敵の侵入に備えた中世の防御施設と説明する。一方、名越切通の発掘で石切場ややぐらが見つかっていることは、切通の周辺が防御だけではない多様な性格の場だったことを示す。断面の数値は現代の地形で両側の高まりを示すにとどまり、「岩に囲まれていて入りにくい」と断定できるものではない。山と海は守りに役立つ一方、人と物を通すために道や港を造り、直し続ける必要があった。"},"layer_ids":["hillshade","elevation-tint","sites"],"terrain_mode":"3d","profile_slugs":["kamakura-ns","kiridoshi-kobukurozaka-cross-section","kiridoshi-asaina-cross-section","kiridoshi-kamegayatsu-cross-section","kiridoshi-kewaizaka-cross-section","kiridoshi-daibutsu-cross-section","kiridoshi-gokurakuji-cross-section"]}'::jsonb),
  ('scenario-step-7da75f6cb19b7bb1ec514790967463fa', 5, 'nitta-attack-1333', 1333, '{"center":[139.54,35.314],"zoom":13.4,"pitch":50,"bearing":20}'::jsonb, 'fall-1333', '{"title":"1333年 鎌倉攻め","question":"1333年、鎌倉はどのように攻められたのか。史料と伝承はどう違うのか。","narrative":{"terrain":"稲村崎碑の点は極楽寺切通の点の南西約1 km、鶴岡八幡宮の点の西南西約3.6 kmにある。三方の口の代表点では、現代の DEM5A の横断面で、極楽寺切通は150 m以内の両側に約17 m・約42 m、巨福呂坂は約21 m・約25 m、仮粧坂は約23 m・約27 mの高まりがある。点は碑や代表点で、1333年の陣や進路を示すものではなく、断面も口の周辺の現代の起伏を見る暫定の分析線である。地形は現代のものである。","evidence":"『太平記』巻10は、5月18日に軍勢を三手に分け、大館宗氏・江田行義を極楽寺の切通、堀口貞満・大島守之を巨福呂坂、義貞・義助を粧坂に向かわせたと書く。一方、州崎古戦場の碑は、堀口貞満・大島守之が州崎口から攻めたとし、『太平記』と攻め口が食い違う。『太平記』は21日夜に新田義貞が稲村崎で太刀を海に投じて祈ると潮が引き、干潟を渡って鎌倉に入ったと書く。『梅松論』は、18日に義貞の軍勢が稲村崎を経て前浜の家々を焼き、22日まで山内・袋坂・極楽寺切通などの口で戦いが続いたと書く。稲村崎の波打ち際が急に干潟になった話は『梅松論』では「仏神の加護」と人々が言ったこととして出るが、『梅松論』に太刀の話は無い。両書とも、5月22日に北条高時らが自害したと記す（場所は『太平記』が東勝寺、『梅松論』が葛西谷）。","interpretation":"『太平記』は14世紀後半成立とされる軍記物語、『梅松論』は足利方の立場から書かれた歴史書で、場面や日付は確定した事実として扱わない。鎌倉市は仮粧坂を新田義貞の鎌倉攻めの主戦場になった所と説明するが、巨福呂坂の攻め口の食い違いも含め、いずれも軍記と後世の解説による場面である。稲村ヶ崎の徒渉は、史跡の名称（新田義貞徒渉伝説地）と指定時の解説でも伝承として扱われている。東勝寺跡では、発掘で元弘3年に存在したと推定される遺構と火災の痕跡が確認されている（文化遺産オンライン、鎌倉市）。口ごとの戦いの手順や行軍経路は描かない。"},"layer_ids":["hillshade","sites"],"terrain_mode":"3d","profile_slugs":["kiridoshi-gokurakuji-cross-section","kiridoshi-kobukurozaka-cross-section","kiridoshi-kewaizaka-cross-section"],"highlighted_sites":[{"site_slug":"kiridoshi-gokurakuji","label":"5月18〜21日\n大館宗氏・江田行義（太平記）"},{"site_slug":"kiridoshi-kobukurozaka","label":"5月18〜22日\n太平記：堀口貞満・大島守之\n碑：州崎口"},{"site_slug":"kiridoshi-kewaizaka","label":"5月18〜22日\n義貞・義助（太平記）"},{"site_slug":"inamuragasaki-monument","label":"義貞の徒渉（伝承）\n18日〈梅松論〉／21日夜〈太平記〉"}],"scene":{"beats":[{"label":"1333年5月","claim_type":"interpretation","caption":"鎌倉は三方を丘陵、一方を遠浅の海に囲まれ、陸の出入口には丘陵を越える切通が造られた。1333年5月、新田義貞らの軍勢は、どこから鎌倉に入ろうとしたのか。","source_slugs":["bunka-rekishinomichi-29"],"camera":{"center":[139.556,35.3125],"zoom":13.3,"pitch":60,"bearing":0},"guess":{"candidate_site_slugs":["kiridoshi-asaina","kiridoshi-nagoe","kiridoshi-kobukurozaka","kiridoshi-kamegayatsu","kiridoshi-kewaizaka","kiridoshi-daibutsu","kiridoshi-gokurakuji","inamuragasaki-monument"]}},{"label":"関戸で三手に分かれる","claim_type":"tradition","caption":"『太平記』は、関戸に一日とどまって着到を付けると六十万七千余騎と記され、ここで三手に分かれて鎌倉へ向かったと書く。数は軍記物語の記述で、そのまま実数とは受け取れない。","source_slugs":["taiheiki-10-wikisource","naa-taiheiki-kaisetsu"],"camera":{"center":[139.52,35.335],"zoom":11.8,"pitch":45,"bearing":0},"map_items":{"units":[{"side":"attacker","name":"新田方（関戸から）","strength":"60万7千余騎","state":"advancing","coordinates":[139.505,35.372]}]}},{"label":"5月18日 三方から","claim_type":"tradition","caption":"『太平記』は、18日に三方から寄せ、巳刻から終日終夜戦ったと書く。鎌倉方も三手に分かれて粧坂と極楽寺の切通を固め、州崎の敵に向かい、十万騎を弱い方へ回すため町に残した。","source_slugs":["taiheiki-10-wikisource"],"camera":{"center":[139.538,35.323],"zoom":13.3,"pitch":55,"bearing":-20},"highlighted_sites":[{"site_slug":"kiridoshi-gokurakuji","label":"攻め口"},{"site_slug":"kiridoshi-kobukurozaka","label":"攻め口"},{"site_slug":"kiridoshi-kewaizaka","label":"攻め口"}],"map_items":{"movements":[{"side":"attacker","label":"大館・江田","coordinates":[[139.47,35.372],[139.487,35.345],[139.497,35.316],[139.515,35.309],[139.528,35.3095]]},{"side":"attacker","label":"堀口・大島","coordinates":[[139.522,35.385],[139.541,35.352],[139.5535,35.3315]]},{"side":"attacker","label":"義貞・義助","coordinates":[[139.492,35.385],[139.512,35.352],[139.534,35.334],[139.5428,35.3285]]}],"units":[{"side":"attacker","name":"大館宗氏・江田行義","strength":"10万余騎","state":"fighting","coordinates":[139.521,35.3115]},{"side":"attacker","name":"堀口貞満・大島守之","strength":"10万余騎","state":"advancing","coordinates":[139.552,35.3345]},{"side":"attacker","name":"新田義貞・脇屋義助","strength":"50万7千余騎","state":"fighting","coordinates":[139.536,35.3335]},{"side":"defender","name":"大仏貞直","strength":"5万余騎","state":"holding","coordinates":[139.5375,35.3115]},{"side":"defender","name":"金沢越後左近太夫将監","strength":"3万余騎","state":"holding","coordinates":[139.5485,35.3232]},{"side":"defender","name":"赤橋守時","strength":"6万余騎","state":"fighting","coordinates":[139.5255,35.333]},{"side":"defender","name":"国々の兵（町に残す）","strength":"10万騎","state":"holding","coordinates":[139.5535,35.3165]}],"battles":[{"coordinates":[139.532282,35.3092422],"label":"極楽寺の切通"},{"coordinates":[139.5450347,35.32607895],"label":"粧坂"},{"coordinates":[139.5211242,35.33506365],"label":"州崎"}]},"profiles":[{"profile_slug":"kiridoshi-gokurakuji-cross-section","title":"極楽寺の切通（横断面）","start_label":"A（南）","end_label":"B（北）","units":[{"side":"defender","name":"大仏貞直","strength":"5万余騎","state":"holding","d_m":45},{"side":"attacker","name":"大館宗氏・江田行義","strength":"10万余騎","state":"fighting","d_m":165}],"battles":[{"d_m":150,"label":"極楽寺の切通"}]},{"profile_slug":"kiridoshi-kewaizaka-cross-section","title":"粧坂（横断面）","start_label":"A（西）","end_label":"B（東）","units":[{"side":"defender","name":"金沢越後左近太夫将監","strength":"3万余騎","state":"holding","d_m":195},{"side":"attacker","name":"新田義貞・脇屋義助","strength":"50万7千余騎","state":"fighting","d_m":160}],"battles":[{"d_m":150,"label":"粧坂"}]},{"profile_slug":"kamakura-suzaki-section","title":"州崎（東西断面）","start_label":"西（低地）","end_label":"東（丘陵）","units":[{"side":"defender","name":"赤橋守時","strength":"6万余騎","state":"fighting","d_m":800},{"side":"attacker","name":"攻め手","state":"fighting","d_m":600}],"battles":[{"d_m":700,"label":"州崎"}]}],"reveal":{"label":"『太平記』の三方"}},{"label":"5月18〜22日 『梅松論』","claim_type":"tradition","caption":"足利方の立場から書かれた『梅松論』は、18日に義貞の勢が稲村崎を経て前浜の家々を焼き、22日まで山内・袋坂・極楽寺の切通など鎌倉の口々で合戦が続いたと書く。","source_slugs":["baishoron-gunsho-13","tondabayashi-shishi-2-ht000052"],"camera":{"center":[139.53,35.302],"zoom":13.5,"pitch":55,"bearing":15},"highlighted_sites":[{"site_slug":"inamuragasaki-monument","label":"18日に通過"},{"site_slug":"kiridoshi-kobukurozaka","label":"袋坂"},{"site_slug":"kiridoshi-gokurakuji","label":"極楽寺の切通"}],"map_items":{"movements":[{"side":"attacker","label":"義貞の勢（梅松論）","coordinates":[[139.497,35.309],[139.512,35.3035],[139.5245,35.301],[139.533,35.3035],[139.54,35.3075]]}],"battles":[{"coordinates":[139.5545528,35.32752241],"label":"袋坂"},{"coordinates":[139.532282,35.3092422],"label":"極楽寺の切通"}]},"reveal":{"label":"『梅松論』が挙げる口"}},{"label":"5月18〜19日","claim_type":"tradition","caption":"『太平記』は、州崎で赤橋守時が一日一夜に六十五度切り合い、数万騎が三百余騎になって自害し、18日の晩に州崎が一番に破れたと書く。19日には極楽寺口で大館宗氏が討たれ、その勢は腰越まで退いた。","source_slugs":["taiheiki-10-wikisource"],"camera":{"center":[139.53,35.323],"zoom":13.4,"pitch":55,"bearing":-25},"highlighted_sites":[{"site_slug":"suzaki-battlefield-monument","label":"18日晩 最初に破れる"},{"site_slug":"kiridoshi-gokurakuji","label":"19日 大館宗氏 討死"}],"map_items":{"movements":[{"side":"attacker","label":"山内へ","coordinates":[[139.5255,35.3345],[139.539,35.3385],[139.55,35.3375]]},{"side":"attacker","label":"腰越へ退く","coordinates":[[139.521,35.3105],[139.507,35.3105],[139.497,35.3095]]}],"units":[{"side":"defender","name":"赤橋守時","strength":"数万騎→300余騎","state":"defeated","coordinates":[139.5255,35.333]},{"side":"attacker","name":"大館宗氏の勢","strength":"3万余騎","state":"retreated","coordinates":[139.499,35.311]},{"side":"defender","name":"大仏貞直","strength":"極楽寺口を守る","state":"holding","coordinates":[139.5375,35.3115]}],"battles":[{"coordinates":[139.5450347,35.32607895],"label":"粧坂"}]},"profiles":[{"profile_slug":"kamakura-suzaki-section","title":"州崎（東西断面）","start_label":"西（低地）","end_label":"東（丘陵）","units":[{"side":"defender","name":"赤橋守時","strength":"数万騎→300余騎","state":"defeated","d_m":800},{"side":"attacker","name":"攻め手（山内へ）","state":"advancing","d_m":1150}],"battles":[{"d_m":700,"label":"州崎"}]},{"profile_slug":"kiridoshi-gokurakuji-cross-section","title":"極楽寺の切通（横断面）","start_label":"A（南）","end_label":"B（北）","units":[{"side":"defender","name":"大仏貞直","strength":"極楽寺口を守る","state":"holding","d_m":45},{"side":"attacker","name":"大館宗氏の勢","strength":"3万余騎","state":"retreated","d_m":165}],"battles":[{"d_m":150,"label":"極楽寺口"}]}]},{"label":"5月21日夜半 稲村ヶ崎","claim_type":"tradition","caption":"『太平記』は、義貞が万余騎を率いて片瀬・腰越を回り極楽寺坂に臨み、太刀を海に投じて祈ると稲村崎が干上がり、六万余騎が遠干潟を駆け通って鎌倉中へ入ったと書く。史跡の名称も「新田義貞徒渉伝説地」で、伝承として扱われている。","source_slugs":["taiheiki-10-wikisource","bunka-online-inamuragasaki"],"camera":{"center":[139.527,35.305],"zoom":15,"pitch":65,"bearing":70},"highlighted_sites":[{"site_slug":"inamuragasaki-monument","label":"徒渉の伝承"}],"map_items":{"movements":[{"side":"attacker","label":"六万余騎（太平記）","coordinates":[[139.497,35.309],[139.512,35.3035],[139.5245,35.3008],[139.533,35.303],[139.54,35.307]]}],"units":[{"side":"attacker","name":"新田義貞","strength":"6万余騎","state":"advancing","coordinates":[139.54,35.3075]},{"side":"defender","name":"大仏貞直","strength":"2万余騎","state":"holding","coordinates":[139.5375,35.3115]}]},"profiles":[{"profile_slug":"kiridoshi-gokurakuji-cross-section","title":"極楽寺の切通（横断面）","start_label":"A（南）","end_label":"B（北）","units":[{"side":"defender","name":"大仏貞直","strength":"2万余騎","state":"holding","d_m":45}]},{"profile_slug":"kamakura-gokurakuji-hama-section","title":"極楽寺切通から由比ヶ浜へ","start_label":"極楽寺切通","end_label":"由比ヶ浜の町側","units":[{"side":"defender","name":"大仏貞直","strength":"2万余騎","state":"holding","d_m":0},{"side":"attacker","name":"新田義貞","strength":"6万余騎","state":"advancing","d_m":550}]}]},{"label":"5月22日 浜の合戦","claim_type":"tradition","caption":"『太平記』は、大仏貞直が昨日まで二万余騎で極楽寺の切通を支えたが、浜の合戦で三百余騎に減り、最後は六十余騎で討死したと書く。粧坂の普恩寺信忍も五日の合戦で二十余騎となり、攻め口が皆破れたと聞いて自害した。","source_slugs":["taiheiki-10-wikisource"],"camera":{"center":[139.545,35.316],"zoom":13.7,"pitch":55,"bearing":10},"highlighted_sites":[{"site_slug":"kiridoshi-gokurakuji","label":"大仏貞直 討死"},{"site_slug":"kiridoshi-kewaizaka","label":"普恩寺信忍 自害"}],"map_items":{"movements":[{"side":"attacker","label":"鎌倉中へ","coordinates":[[139.54,35.3075],[139.548,35.3125],[139.5525,35.3175]]}],"units":[{"side":"defender","name":"大仏貞直","strength":"2万→60余騎","state":"defeated","coordinates":[139.5375,35.3115]},{"side":"defender","name":"普恩寺信忍","strength":"20余騎","state":"defeated","coordinates":[139.5485,35.3232]},{"side":"attacker","name":"新田方","strength":"浜から町へ","state":"advancing","coordinates":[139.544,35.3095]}],"battles":[{"coordinates":[139.54,35.3085],"label":"浜の合戦"}]},"profiles":[{"profile_slug":"kamakura-gokurakuji-hama-section","title":"極楽寺切通から由比ヶ浜へ","start_label":"極楽寺切通","end_label":"由比ヶ浜の町側","units":[{"side":"defender","name":"大仏貞直","strength":"2万→60余騎","state":"defeated","d_m":640},{"side":"attacker","name":"新田方","strength":"浜から町へ","state":"advancing","d_m":900}],"battles":[{"d_m":690,"label":"浜の合戦"}]},{"profile_slug":"kiridoshi-kewaizaka-cross-section","title":"粧坂（横断面）","start_label":"A（西）","end_label":"B（東）","units":[{"side":"defender","name":"普恩寺信忍","strength":"20余騎","state":"defeated","d_m":195}]}]},{"label":"峰から見下ろす","claim_type":"tradition","caption":"『梅松論』は、鎌倉は南が海で三方が山だが、寄せ手の大勢が峰続きに陣を取り、麓に下りて家々に火を放つと、風がみな鎌倉に吹き込んで焼き払われたと書く。","source_slugs":["baishoron-gunsho-13"],"camera":{"center":[139.553,35.317],"zoom":14.6,"pitch":72,"bearing":160},"profiles":[{"profile_slug":"kamakura-ew","title":"鎌倉 東西断面","start_label":"西","end_label":"東","units":[{"side":"attacker","name":"寄せ手（峰に陣）","state":"advancing","d_m":900},{"side":"attacker","name":"寄せ手（峰に陣）","state":"advancing","d_m":4350}]}]},{"label":"5月22日 東勝寺","claim_type":"historical_fact","caption":"5月22日、北条高時ら北条一門が自害し、鎌倉幕府は滅びた（鎌倉市の解説）。場所を『太平記』は東勝寺、『梅松論』は葛西谷と書く。東勝寺跡は葛西ケ谷の谷戸にあり、発掘で火災の痕跡が見つかっている。","source_slugs":["kamakura-city-metsubou-2024","taiheiki-10-wikisource","baishoron-gunsho-13","bunka-online-toshojiato","kamakura-city-toshojiato"],"camera":{"center":[139.5592,35.3205],"zoom":15.4,"pitch":60,"bearing":40},"highlighted_sites":[{"site_slug":"toshoji-ato","label":"北条高時ら自害"}],"map_items":{"units":[{"side":"defender","name":"北条高時","strength":"千余騎（太平記）","state":"defeated","coordinates":[139.56,35.3198]}]}},{"label":"数を地形で確かめる","claim_type":"geographic_observation","caption":"『太平記』は新田方を六十万七千余騎と書く。東西断面で見ると、町の標高15 m以下の低地の幅は約0.8 km（現代の DEM10B）。軍記物語の数を、この谷の広さと見比べてみよう。","source_slugs":["taiheiki-10-wikisource","gsi-dem10b"],"camera":{"center":[139.553,35.311],"zoom":14,"pitch":60,"bearing":0},"map_items":{"units":[{"side":"attacker","name":"新田方（太平記の数）","strength":"60万7千余騎","state":"advancing","coordinates":[139.553,35.318]}]},"profiles":[{"profile_slug":"kamakura-ew","title":"鎌倉 東西断面","start_label":"西","end_label":"東","units":[{"side":"attacker","name":"新田方（太平記の数）","strength":"60万7千余騎","state":"advancing","d_m":2230}],"ranges":[{"start_d_m":1830,"end_d_m":2630,"label":"標高15 m以下 約0.8 km"}]}]},{"label":"なぜ守りきれなかったのか","claim_type":"interpretation","caption":"『太平記』の筋では、州崎は初日に破れたが、粧坂と極楽寺の切通は数日もちこたえ、極楽寺口は海沿いを回り込まれて崩れた。鎌倉市は、幕府の滅亡を、後醍醐天皇の呼びかけ、足利尊氏の離反、新田義貞らの挙兵が重なった結果として説明する。","source_slugs":["taiheiki-10-wikisource","kamakura-city-metsubou-2024"],"camera":{"center":[139.555,35.322],"zoom":13,"pitch":60,"bearing":170},"profiles":[{"profile_slug":"kamakura-suzaki-section","title":"州崎（東西断面）","start_label":"西（低地）","end_label":"東（丘陵）","units":[{"side":"defender","name":"赤橋守時","strength":"18日に破れる","state":"defeated","d_m":800}],"battles":[{"d_m":700,"label":"州崎"}]},{"profile_slug":"kiridoshi-kewaizaka-cross-section","title":"粧坂（横断面）","start_label":"A（西）","end_label":"B（東）","units":[{"side":"defender","name":"普恩寺信忍","strength":"数日もちこたえる","state":"holding","d_m":195}],"battles":[{"d_m":150,"label":"粧坂"}]},{"profile_slug":"kiridoshi-gokurakuji-cross-section","title":"極楽寺の切通（横断面）","start_label":"A（南）","end_label":"B（北）","units":[{"side":"defender","name":"大仏貞直","strength":"数日もちこたえる","state":"holding","d_m":45}],"battles":[{"d_m":150,"label":"極楽寺の切通"}]}]}]}}'::jsonb),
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
  ('feature-source-974a403b815dee514765dd54324f20b7', 'event', 'gokuraku-front-1333', 'kcn-sisekihi', 'date', '十一人塚（jyuichi.htm）の建之・碑文', '昭和6年（1931）建立の碑は、元弘3年5月19日に大館宗氏が極楽寺口で本間山城左衛門に切り込まれ、主従11人が戦死したと書く。『太平記』は日付を書かない', 'estimated', 'tradition', cast(null as text)),
  ('feature-source-0c7dbce4389e3e54217ea9037329a029', 'event', 'gokuraku-front-1333', 'naoj-koyomi-caldb', 'date', 'NAOJ（b195, 3-5-21）、（3-5-22）', '元弘3年（正慶2年）5月21日＝ユリウス暦1333年7月3日（癸丑）、22日＝7月4日（甲寅）。『太平記』は21日夜と書く', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-d4522de5fc62b0226a311196d0461354', 'event', 'gokuraku-front-1333', 'taiheiki-10-wikisource', 'content', '巻第十「71 鎌倉合戦事」', '関戸で軍勢を三手に分け、大館宗氏・江田行義が極楽寺の切通、堀口貞満・大島守之が巨福呂坂、義貞・義助が粧坂から向かったと書く（軍記の記述。既存 KC-90 は5月18日の三方からの攻めを書く）', 'estimated', 'tradition', cast(null as text)),
  ('feature-source-ec569ffd7883c26b8cf2d0754c6df51a', 'event', 'gokuraku-front-1333', 'taiheiki-10-wikisource', 'content', '巻第十「73 稲村崎成干潟事」「74 鎌倉兵火事」「75 大仏貞直並金沢貞将討死事」', '大館宗氏は極楽寺の切通へ向かい、本間に討たれたとの報があり、義貞は21日夜に極楽寺坂へ向かった。大仏貞直は「昨日まで二万余騎」で極楽寺の切通を支えて戦い、最後は浜での戦いで兵が減って討死した（軍記の記述。既存 KC-93、106 と同じ巻）', 'estimated', 'tradition', cast(null as text)),
  ('feature-source-afc5b0ee868a296d7c2fe6be39dd2919', 'event', 'inamuragasaki-tide-1333', 'baishoron-gunsho-13', 'content', '『梅松論』152頁（コマ81）', '稲村崎の波打際は石が高く道が細かったが、にわかに潮が干て合戦の間干潟になった。仏神の加護と人は言った（太刀の話は無く、通過は18日とする）', 'disputed', 'tradition', cast(null as text)),
  ('feature-source-0f5818040116357fd2fbf9a9da6f31dd', 'event', 'inamuragasaki-tide-1333', 'bunka-online-inamuragasaki', 'date', '解説', '指定時の解説は、18日に極楽寺口から攻撃し、21日に義貞がこの海岸を徒渉したと伝える', 'disputed', 'tradition', cast(null as text)),
  ('feature-source-fe62175fce3a4e9b0199b03792501366', 'event', 'inamuragasaki-tide-1333', 'taiheiki-10-wikisource', 'content', '巻第十「73 稲村崎成干潟事」', '21日夜半、義貞は極楽寺坂に向かい、太刀を海に投じて竜神に祈ると、稲村崎が二十余町にわたり干上がり、軍勢が干潟を駆け抜けて鎌倉に入った', 'disputed', 'tradition', cast(null as text)),
  ('feature-source-5c4f112a406604d8df6d1d54d9f5521e', 'event', 'kamakura-bakufu-falls-1333', 'baishoron-gunsho-13', 'date', '『梅松論』152頁（コマ81）', '元弘3年5月22日、高時は葛西谷で自害し、一類数百人も自害した', 'estimated', 'tradition', cast(null as text)),
  ('feature-source-df4dcb0fa98a591dea98347f48659dfd', 'event', 'kamakura-bakufu-falls-1333', 'kamakura-city-metsubou-2024', 'date', '本文第1段落', '元弘3年5月22日、北条高時ら北条一門は東勝寺で自害し、幕府は滅亡した', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-33e0c2187a0474b9cdad56d505b8b3df', 'event', 'kamakura-bakufu-falls-1333', 'naoj-koyomi-caldb', 'date', '元弘3年5月22日', 'ユリウス暦1333年7月4日', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-442f287dd149e0f31c630c337fbc4890', 'event', 'kamakura-bakufu-falls-1333', 'taiheiki-10-wikisource', 'content', '巻第十「82 高時並一門以下於東勝寺自害事」', '元弘3年5月22日、高時以下が東勝寺で自害し、この所の死者は870余人', 'estimated', 'tradition', cast(null as text)),
  ('feature-source-4dc03b41ca4e28eaf262e8ba3b27167c', 'event', 'kewaizaka-front-1333', 'taiheiki-10-wikisource', 'content', '巻第十「71 鎌倉合戦事」', '関戸で軍勢を三手に分け、大館宗氏・江田行義が極楽寺の切通、堀口貞満・大島守之が巨福呂坂、義貞・義助が粧坂から向かったと書く（軍記の記述。既存 KC-90 は5月18日の三方からの攻めを書く）', 'estimated', 'tradition', cast(null as text)),
  ('feature-source-8894901741bb225f8fdb9a0b0c29fccb', 'event', 'kewaizaka-front-1333', 'taiheiki-10-wikisource', 'content', '巻第十「76 信忍自害事」', '普恩寺信忍は粧坂に向かい、昼夜5日間戦って郎従がほとんど討死し、諸方の攻め口が破られたと聞いて自害した（軍記の記述）', 'estimated', 'tradition', cast(null as text)),
  ('feature-source-50e4efd106a79e9ad15dd3154e752a0e', 'event', 'kobukurozaka-front-1333', 'kcn-sisekihi', 'location', '州崎古戦場（suzaki.htm）の建之・碑文・位置欄', '昭和31年（1956）3月建立の碑は、堀口貞満・大島守之が州崎口から攻め、赤橋守時が迎え撃って戦闘60数度の末に自刃したと書く。『太平記』（KC2-94）が堀口・大島を巨福呂坂に向かわせたとするのと、攻め口が食い違う。位置は寺分448付近', 'disputed', 'tradition', cast(null as text)),
  ('feature-source-fc1b3bfdb1ad15189140f7548e18e378', 'event', 'kobukurozaka-front-1333', 'taiheiki-10-wikisource', 'content', '巻第十「71 鎌倉合戦事」', '関戸で軍勢を三手に分け、大館宗氏・江田行義が極楽寺の切通、堀口貞満・大島守之が巨福呂坂、義貞・義助が粧坂から向かったと書く（軍記の記述。既存 KC-90 は5月18日の三方からの攻めを書く）', 'estimated', 'tradition', cast(null as text)),
  ('feature-source-f4ca77177aab388874da43bfe9e9c770', 'event', 'kobukurozaka-front-1333', 'taiheiki-10-wikisource', 'content', '巻第十「72 赤橋相摸守自害事」', '赤橋守時は「州崎」に向かい、一日一夜に65度切り合って、残る兵が三百余騎になり、自害した（巨福呂坂とは書かない）', 'estimated', 'tradition', cast(null as text)),
  ('feature-source-84022c9daeba58bbd98291f0a42ce002', 'event', 'nitta-attack-1333', 'baishoron-gunsho-13', 'content', '『梅松論』152頁（コマ81）', '5月18日未刻ごろ義貞の勢が稲村崎を経て前浜の在家を焼き、18日から22日まで山内・袋坂・極楽寺の切通など鎌倉の口々で合戦が続いた', 'estimated', 'tradition', cast(null as text)),
  ('feature-source-c88ffcbc0df8b9ccfee83e07133577a9', 'event', 'nitta-attack-1333', 'naoj-koyomi-caldb', 'date', '元弘3年5月18日', 'ユリウス暦1333年6月30日（史料に干支が無いため照合はしていない）', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-d7474a5536fb5f6e20301166b94ed4e6', 'event', 'nitta-attack-1333', 'taiheiki-10-wikisource', 'date', '巻第十「71 鎌倉合戦事」', '5月18日卯刻、軍勢は極楽寺の切通・巨福呂坂・粧坂の三方から攻め寄せた（軍記物語の記述）', 'estimated', 'tradition', cast(null as text)),
  ('feature-source-afe0b50ddc092698694d0b2902c47619', 'event', 'okura-gosho-1180', 'azuma-kokushitaikei-4', 'content', '治承4年12月12日条、50頁（コマ28）', '12月12日亥刻に頼朝は新造御亭へ移り、出仕者は311人、御家人も宿館を構え、東国の人々が頼朝を「鎌倉主」として推した', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-d2a4ca82e652b80c7916a7e66b92c061', 'event', 'okura-gosho-1180', 'naoj-koyomi-caldb', 'date', '治承4年12月12日', 'ユリウス暦1180年12月30日、庚寅（一致）', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-53afb577eefd1b7ba46dde66713b57fb', 'event', 'rokuura-road-1241', 'azuma-kokushitaikei-5', 'content', '仁治2年4月14日条、見開き200〜201頁（コマ105）', '工事が緩んでいたので泰時が臨み、自分の乗馬で土石を運ばせた', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-cfbc08de12bb9664d518e61cd4f62217', 'event', 'rokuura-road-1241', 'azuma-kokushitaikei-5', 'date', '仁治2年4月5日条、199頁付近（コマ104）', '六浦道を造り始め、前武州（泰時）が臨み、人々が土石を運んだ', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-20fd9f48bb6cbc75b74bad52ff9dae26', 'event', 'rokuura-road-1241', 'azuma-kokushitaikei-5', 'content', '仁治元年11月30日条、見開き188〜189頁（コマ99）', '鎌倉と六浦津の間に道路を通すことを議定し、縄を引いて丈尺を打ち御家人に配分、翌春3月以後に造ることとした', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-a4ea337d1653b1f8900198455dd8805b', 'event', 'rokuura-road-1241', 'kamakura-city-asaina', 'location', '「名称の由来」', '朝夷奈切通を含む鎌倉と六浦を結ぶ道筋は、『吾妻鏡』で「六浦路」と呼ばれていたと考えられる', 'estimated', 'interpretation', cast(null as text)),
  ('feature-source-33a5b778c9407eff36e276482fc2b6a7', 'event', 'rokuura-road-1241', 'naoj-koyomi-caldb', 'date', '仁治元年11月30日、仁治2年4月5日', 'ユリウス暦1241年1月13日（己未、一致）、1241年5月17日（癸亥、一致）', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-c032483e561e6ef8ac50badf72908df2', 'event', 'tsurugaoka-relocated-1180', 'azuma-kokushitaikei-4', 'date', '治承4年10月12日条、38頁（コマ22）', '10月12日寅刻に遷宮した', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-e995eb2cd6e633991acddf87785ab927', 'event', 'tsurugaoka-relocated-1180', 'naoj-koyomi-caldb', 'date', '治承4年10月12日', 'ユリウス暦1180年11月1日、辛卯（一致）', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-63150c06da6d4d0e7346655f12a0a16c', 'event', 'wakaejima-1232', 'azuma-kokushitaikei-5', 'content', '貞永元年7月12日・15日条、見開き42〜43頁（コマ26）', '勧進聖人往阿弥陀仏の申請で、舟船の着岸の煩いをなくすため和賀江島を築くこととし、泰時が合力した。15日に築き始めた', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-b1c6860562c763b9849bbdb0bb388394', 'event', 'wakaejima-1232', 'azuma-kokushitaikei-5', 'date', '貞永元年8月9日条、見開き44〜45頁（コマ27）', '8月9日に和賀江島の工事を終えた', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-5ae98d98160dfd5003b4b4b58a233374', 'event', 'wakaejima-1232', 'naoj-koyomi-caldb', 'date', '貞永元年7月12日、8月9日', 'ユリウス暦1232年7月31日（辛卯）、1232年8月26日（丁巳）', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-d6b64484cd52b2ceee28829c035c0506', 'event', 'wakamiya-oji-road-1182', 'azuma-kokushitaikei-4', 'content', '寿永元年3月15日条、76頁（コマ41）', '政子の懐妊の祈りのため、鶴岡の社頭から由比浦まで道を造った。頼朝が自ら沙汰し、北条時政以下が土石を運んだ（条文に「若宮大路」「段葛」の語は無い）', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-0838b3e0ed0aa024bffe92b23223d7ff', 'event', 'wakamiya-oji-road-1182', 'kcn-sisekihi', 'content', '段葛（dankazura.htm）碑文', '大正7年の碑文は、段葛を寿永元年3月に政子の安産祈願のため築いたとする', 'estimated', 'interpretation', cast(null as text)),
  ('feature-source-45094928a8d11189e9ab0f64a6c7846e', 'event', 'wakamiya-oji-road-1182', 'naoj-koyomi-caldb', 'date', '養和2年3月15日', 'ユリウス暦1182年4月19日、乙酉（一致）。同データベースは寿永元年を6月1日から表示する', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-1607735c249b4ae2132c63fbf469612a', 'event', 'yoritomo-enters-kamakura-1180', 'azuma-kokushitaikei-4', 'date', '治承4年10月6日条、37〜38頁（コマ21〜22）', '10月6日、頼朝は相模国に着き、民家を宿館とした（この条に「鎌倉」の語は無い）', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-a16449372b56e2da210a2fc65a9423b0', 'event', 'yoritomo-enters-kamakura-1180', 'azuma-kokushitaikei-4', 'date', '治承4年10月7日条、38頁（コマ22）', '翌7日に鶴岡を遥拝し亀谷を訪れているので、6日には鎌倉に入っていたと読める', 'estimated', 'interpretation', cast(null as text)),
  ('feature-source-54a5ceddf17ae683080083b53ea88e98', 'event', 'yoritomo-enters-kamakura-1180', 'naoj-koyomi-caldb', 'date', '和暦→西暦 治承4年10月6日（デフォルト）', 'ユリウス暦1180年10月26日、日の干支は乙酉（『吾妻鏡』の干支と一致）', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-8e2cec8995c7922838a042a3bf6f62f6', 'event', 'yoriyoshi-yui-gou-1063', 'azuma-kokushitaikei-4', 'date', '治承4年10月12日条、38頁（コマ22）', '本社は康平6年秋8月に源頼義が石清水を勧請して由比郷に建て、永保元年2月に義家が修復した（1180年の記事の中で伝える由緒）', 'estimated', 'historical_fact', cast(null as text)),
  ('feature-source-e0c5a33c3915ebdd270b67697a51bbde', 'site', 'inamuragasaki-monument', 'azuma-kokushitaikei-4', 'location', '元仁元年12月26日条、854頁（コマ431）', '四角四境鬼気祭の四境は東が六浦、南が小壺、西が稲村、北が山内', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-76d903f980f64d36a5d06a9af74d135d', 'site', 'inamuragasaki-monument', 'bunka-online-inamuragasaki', 'content', '名称・指定年月日・解説', '1934年3月13日指定の史跡「稲村ヶ崎（新田義貞徒渉伝説地）」。解説は、義貞が渡るとき干潟になり進軍できたことを伝承の形（「伝フ」）で記す', 'confirmed', 'tradition', cast(null as text)),
  ('feature-source-904366045444ebb9fbc9715252501e62', 'site', 'inamuragasaki-monument', 'kamakura-navimap-monument', 'location', '_95_monument.geojson features[8] name=稲村崎', '史跡碑「稲村崎」の座標は 139.5250559, 35.30271866', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-b74db84142a93d0d4f1036420fa53042', 'site', 'inamuragasaki-monument', 'kcn-sisekihi', 'content', '稲村崎（inamura.htm）の建之・位置欄', '碑は大正6年（1917）3月建立で、鎌倉海浜公園稲村ガ崎地区の石碑群の一つ', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-a300c61994163d48c49235132ed16a62', 'site', 'jufukuji', 'kamakura-navimap-nameplace', 'location', '_91_NamePlace.geojson features[35] name=寿福寺', '代表点の座標は 139.549941, 35.324337', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-0875f36840609ca996b23f8543f5f412', 'site', 'jufukuji', 'kanagawa-buke-no-koto', 'location', '「(3)寿福寺」', '寿福寺は義朝の館跡とされる地に1200年に建立された', 'estimated', 'interpretation', cast(null as text)),
  ('feature-source-23e6f2498c63ed1e10a63231689b6266', 'site', 'kiridoshi-asaina', 'kamakura-city-asaina', 'content', '「朝夷奈切通の概要」', '鎌倉と六浦を結ぶ交通路として造られ、『吾妻鏡』により仁治2〜3年に北条泰時の監督で工事が行われたとされる', 'confirmed', 'interpretation', cast(null as text)),
  ('feature-source-74d9bed3e9023f11a6f266d3b890b14b', 'site', 'kiridoshi-asaina', 'kamakura-city-keikan100', 'date', '21 朝夷奈切通', '市の景観百選は、1240年に北条泰時が鎌倉と六浦を結ぶ道として開削したとし、東国の物資を鎌倉に運ぶ重要なルートで、周囲に平場などの防御施設が残るとする。同じ市の史跡解説（既存 KC-27）は仁治2〜3年（1241〜42）、文化庁は仁治2年4月から泰時の監督で、建長2年6月に補修とする（kunishitei-db 史跡「朝夷奈切通」）。1240年は和暦の仁治元年の議定を指すとみられ、事実の食い違いではない', 'estimated', 'interpretation', cast(null as text)),
  ('feature-source-02abd06c7b2242c2e159cd07b8bbe91b', 'site', 'kiridoshi-asaina', 'kamakura-city-shiseki-list', 'content', '43〜44頁「国指定」', '名越切通 昭41.4.11、朝夷奈切通・亀ヶ谷坂 昭44.6.5、巨福呂坂・仮粧坂 昭44.11.29、大仏切通 昭52.8.10 に国史跡指定。極楽寺切通は一覧に無い', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-7626b535f8d98c6f8e943aee188d5187', 'site', 'kiridoshi-asaina', 'kamakura-navimap-nameplace', 'location', 'features[6] name=朝夷奈切通', '代表点 139.5888138, 35.32664139（史跡碑の点と307 m、景観百選の点と150 m ずれる）', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-df0e097279e99f35b64de3b607cba854', 'site', 'kiridoshi-daibutsu', 'kamakura-city-shiseki-list', 'content', '43〜44頁「国指定」', '名越切通 昭41.4.11、朝夷奈切通・亀ヶ谷坂 昭44.6.5、巨福呂坂・仮粧坂 昭44.11.29、大仏切通 昭52.8.10 に国史跡指定。極楽寺切通は一覧に無い', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-fffb823de644ca005ef0e4a5675addf9', 'site', 'kiridoshi-daibutsu', 'kamakura-navimap-nameplace', 'location', 'features[10] name=大仏切通', '代表点 139.531601, 35.31859818（景観百選の点と314 m ずれる）', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-21a37b63d10dfb798d7efe01614ec5fe', 'site', 'kiridoshi-gokurakuji', 'kamakura-city-shiseki-list', 'content', '43〜44頁「国指定」', '名越切通 昭41.4.11、朝夷奈切通・亀ヶ谷坂 昭44.6.5、巨福呂坂・仮粧坂 昭44.11.29、大仏切通 昭52.8.10 に国史跡指定。極楽寺切通は一覧に無い', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-eff835b2d4518cd945e0d8e45b425329', 'site', 'kiridoshi-gokurakuji', 'kamakura-navimap-nameplace', 'location', 'features[11] name=極楽寺切通', '代表点 139.532282, 35.3092422', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-cd4af5220cd4652c7a9f66be339bf973', 'site', 'kiridoshi-kamegayatsu', 'kamakura-city-shiseki-list', 'content', '43〜44頁「国指定」', '名越切通 昭41.4.11、朝夷奈切通・亀ヶ谷坂 昭44.6.5、巨福呂坂・仮粧坂 昭44.11.29、大仏切通 昭52.8.10 に国史跡指定。極楽寺切通は一覧に無い', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-94e15ee061ea15bdf2673528020c9343', 'site', 'kiridoshi-kamegayatsu', 'kamakura-navimap-nameplace', 'location', 'features[8] name=亀ケ谷坂', '代表点 139.5500062, 35.33009674', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-51482f5ce3a78e5102d18feac248d8f0', 'site', 'kiridoshi-kewaizaka', 'kamakura-city-keikan100', 'content', '22 仮粧坂', '武蔵方面と鎌倉を結ぶ重要な出入口で、越えると武蔵大路で市街の中心部に直結するため防衛上特に重視され、新田義貞の鎌倉攻めの主戦場になったと、市は説明する', 'confirmed', 'interpretation', cast(null as text)),
  ('feature-source-7da966da2a53b60d1ecef0be4603c4c4', 'site', 'kiridoshi-kewaizaka', 'kamakura-city-shiseki-list', 'content', '43〜44頁「国指定」', '名越切通 昭41.4.11、朝夷奈切通・亀ヶ谷坂 昭44.6.5、巨福呂坂・仮粧坂 昭44.11.29、大仏切通 昭52.8.10 に国史跡指定。極楽寺切通は一覧に無い', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-f1d96c07548bc11bd3907e0e58774648', 'site', 'kiridoshi-kewaizaka', 'kamakura-navimap-nameplace', 'location', 'features[9] name=仮粧坂', '代表点 139.5450347, 35.32607895', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-7c9443f1f3cd502952c7835d9f8034a6', 'site', 'kiridoshi-kewaizaka', 'kunishitei-db', 'content', '史跡「仮粧坂」、解説', '鎌倉中心部につながる幹線道路で、元弘3年の鎌倉攻めで新田義貞が幕府軍を破り（『太平記』）、以後もたびたび戦場になった。1995年と2000年度の調査で、山稜部にやぐら群・火葬遺構・切岸・堀切・削平地・石切場跡の遺構が確認された', 'confirmed', 'interpretation', cast(null as text)),
  ('feature-source-e0f9d95f81612bc531ceadc61ad085bc', 'site', 'kiridoshi-kobukurozaka', 'kamakura-city-shiseki-list', 'content', '43〜44頁「国指定」', '名越切通 昭41.4.11、朝夷奈切通・亀ヶ谷坂 昭44.6.5、巨福呂坂・仮粧坂 昭44.11.29、大仏切通 昭52.8.10 に国史跡指定。極楽寺切通は一覧に無い', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-7a02b38f80a2047cb7266d01e5e4fd23', 'site', 'kiridoshi-kobukurozaka', 'kamakura-navimap-nameplace', 'location', '_91_NamePlace.geojson features[5] name=巨福呂坂', '代表点の座標は 139.5545528, 35.32752241（点の決め方は記載なし）', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-2850984aa691c8be7279feb39a982b38', 'site', 'kiridoshi-nagoe', 'bunka-online-nagoe', 'content', '解説（追加指定の経緯）', '平成12年度の発掘で、切通周辺の山稜部から中世の平場・堀切・切岸、生産活動を示す石切場、祭祀・葬送に関わるやぐらが多数見つかった', 'confirmed', 'interpretation', cast(null as text)),
  ('feature-source-47550652547c969b4223c40c990abbea', 'site', 'kiridoshi-nagoe', 'kamakura-city-shiseki-list', 'content', '43〜44頁「国指定」', '名越切通 昭41.4.11、朝夷奈切通・亀ヶ谷坂 昭44.6.5、巨福呂坂・仮粧坂 昭44.11.29、大仏切通 昭52.8.10 に国史跡指定。極楽寺切通は一覧に無い', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-53b5932cbf90d512673ce5f62b8ebae2', 'site', 'kiridoshi-nagoe', 'kamakura-navimap-nameplace', 'location', 'features[7] name=名越切通', '代表点 139.5639525, 35.3083677', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-59c5047c98e609bca8809cee099f0221', 'site', 'okura-bakufu-monument', 'azuma-kokushitaikei-4', 'location', '治承4年12月12日条、50頁（コマ28）', '頼朝の新造御亭は大倉郷に営まれた（郷名のみで、地点・範囲は記さない）', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-92e6fd09acafdababd17d8da227864d7', 'site', 'okura-bakufu-monument', 'kamakura-navimap-monument', 'location', '_95_monument.geojson features[17] name=大蔵幕府旧蹟', '史跡碑「大蔵幕府旧蹟」の座標は 139.5611807, 35.32447924', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-ea8ba90adba28d1d877334a4e7c4c3e1', 'site', 'okura-bakufu-monument', 'kcn-sisekihi', 'location', 'ohkura.htm 碑文', '碑文は、治承4年に頼朝がこの地に邸を営んだとする（大正期の比定で、御所の範囲は示さない）', 'estimated', 'interpretation', cast(null as text)),
  ('feature-source-cb32d9fb24013f4b597f61a20bf246bb', 'site', 'okura-bakufu-monument', 'kcn-sisekihi', 'content', '大蔵幕府旧蹟（ohkura.htm）の建之・位置欄', '碑は大正6年（1917）3月に鎌倉町青年会が建て、清泉小学校の南西端にある', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-3d26db299fdb02bb50240842fbf38720', 'site', 'suzaki-battlefield-monument', 'kamakura-navimap-monument', 'location', '_95_monument.geojson features[34] name=州崎古戦場', '史跡碑「州崎古戦場」の座標は 139.5211242, 35.33506365', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-badd92c7136b7d3d391ab98df0bcbd61', 'site', 'suzaki-battlefield-monument', 'kcn-sisekihi', 'content', '州崎古戦場（suzaki.htm）の建之・位置欄', '州崎古戦場の碑は昭和31年（1956）3月建立で、位置は寺分448付近', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-c097fb4dd2cfbe3492b30b216b817865', 'site', 'toshoji-ato', 'bunka-online-toshojiato', 'location', '指定年月日・解説', '1998年7月31日指定。葛西ケ谷の谷戸に立地し、発掘で元弘3年に存在したと推定される石垣・道・建物跡などの遺構が確認された', 'confirmed', 'interpretation', cast(null as text)),
  ('feature-source-383bda3f7277a3076cb229633a4e073a', 'site', 'toshoji-ato', 'kamakura-city-toshojiato', 'content', '「発掘調査結果」「腹切りやぐらについて」', '1975年と1996〜97年の発掘で遺構と火災の痕跡が見つかった。「腹切りやぐら」の名は高時らがここで自害したという伝承による', 'confirmed', 'interpretation', cast(null as text)),
  ('feature-source-5e633e723d26738ae6b7a41dfd6d13a4', 'site', 'toshoji-ato', 'kamakura-navimap-remains', 'location', '_94_Remains.geojson features[0] name=東勝寺跡、address「小町3-10付近」', '遺跡の概略点の座標は 139.559152, 35.320463（住所は「付近」）', 'estimated', 'geographic_observation', cast(null as text)),
  ('feature-source-2bb76f958b0cbe6c51ed6c46abcfd007', 'site', 'tsurugaoka-hachimangu', 'azuma-kokushitaikei-4', 'location', '治承4年10月12日条、38頁（コマ22）', '頼朝は祖宗を崇めるため小林郷の北山に宮廟を構え、鶴岡宮をそこへ移した', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-678c1c78b2d9733acd5e9bedf3f4e88d', 'site', 'tsurugaoka-hachimangu', 'kamakura-navimap-shrine', 'location', '_93_Shrine.geojson features[0] name=鶴岡八幡宮（serialnumber 101）', '現在の鶴岡八幡宮の代表点の座標は 139.555045, 35.323846', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-63ecb84decab7854e1b7727c1daac56d', 'site', 'tsurugaoka-hachimangu', 'kanagawa-buke-no-koto', 'location', '「(1)鶴岡八幡宮・若宮大路」', '頼朝が1180年に現在地に造営し、若宮大路とともに鎌倉の中心・基軸とされた', 'confirmed', 'interpretation', cast(null as text)),
  ('feature-source-eda514a9f650bae39c5c42245fa9702f', 'site', 'wakaejima-monument', 'kamakura-navimap-monument', 'location', '_95_monument.geojson features[81] name=和賀江嶋', '史跡碑「和賀江嶋」の座標は 139.5525624, 35.30080954', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-f05a76eb109344df6fc11d7b6c33fac2', 'site', 'wakaejima-monument', 'kanagawa-buke-no-koto', 'content', '「(17)和賀江嶋」', '1232年に船の着岸の安全のため海面を埋め立てて造った、現存する国内最古の築港遺跡', 'confirmed', 'interpretation', cast(null as text)),
  ('feature-source-af9542dc09079cfba468301f52f23ece', 'site', 'wakamiya-oji-dankazura-monument', 'bunka-online-wakamiyaoji', 'content', '指定年月日・解説', '若宮大路は1935年6月7日指定の国史跡で、解説は鶴岡八幡宮から由比ヶ浜に至る参道を若宮大路とし、寿永元年3月の頼朝の開削とする', 'confirmed', 'interpretation', cast(null as text)),
  ('feature-source-a00a50f1ca5fca37268c0ab41eb0b0d5', 'site', 'wakamiya-oji-dankazura-monument', 'kamakura-city-shiseki-list', 'content', '45頁「神奈川県指定」', '段葛は昭和30年8月30日の県指定史跡', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-5f250eb522417a98e3949e82582d9a35', 'site', 'wakamiya-oji-dankazura-monument', 'kamakura-navimap-monument', 'location', '_95_monument.geojson features[44] name=段葛', '史跡碑「段葛」の座標は 139.5525142, 35.31975441', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-acae83c023c32f049440293be1e72823', 'site', 'wakamiya-oji-dankazura-monument', 'kcn-sisekihi', 'content', '段葛（dankazura.htm）の建之・位置欄', '碑は大正7年（1918）3月建立で、若宮大路の二の鳥居の北の西側にある', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-9fcc93f90d1439e27294c39748db9af7', 'site', 'yui-wakamiya', 'kamakura-navimap-shrine', 'location', '_93_Shrine.geojson features[12] name=由比若宮（元八幡）', '代表点の座標は 139.552411, 35.312576', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-6d56ba6defda51db8803c9e4555d6490', 'site', 'yui-wakamiya', 'kcn-sisekihi', 'location', '元八幡（motohachi.htm）碑文・建之', '昭和2年（1927）建立の碑は、『吾妻鏡』の由比郷の社をこの地とする', 'estimated', 'interpretation', cast(null as text)),
  ('feature-source-6347d41c7e23f77c2beb4e029659ef8a', 'site', 'yuigahama', 'azuma-kokushitaikei-4', 'content', '寿永元年3月15日条、76頁（コマ41）', '鶴岡の社頭から由比浦まで道が造られた（由比浦が道の南端として出る）', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-fb3723a2b55eaa4ad30d0a880305184b', 'site', 'yuigahama', 'kamakura-navimap-landscape', 'location', '_100_Landscape.geojson features[66] name=由比ヶ浜海岸（百選8）', '景観百選「由比ヶ浜海岸」の代表点の座標は 139.5389166, 35.31002589（海岸の範囲・汀線ではない）', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-201a584010ab9237e1e5d0f51e109248', 'step', 'city-development', 'azuma-kokushitaikei-5', 'content', 'KC2-70、KC2-78 と既存 KC-84（建長2年6月3日条）', '『吾妻鏡』に出る切通・坂の記事は、警固する道筋（1233）、坂の山上での商い（1251）、土石で埋まった道の修理（1250）で、防衛の戦闘の記事は無い。攻防の場としての切通は、14世紀の軍記（1333年）に出る', 'estimated', 'interpretation', cast(null as text)),
  ('feature-source-d5de4edd80d4c8c8cf260036d744c1db', 'step', 'city-development', 'azuma-kokushitaikei-5', 'content', '仁治元年10月19日条、見開き188〜189頁（コマ99）', '泰時の沙汰で山内道を造った。険しく往来に煩いがあったため（巨福呂坂を指すかは未確認）', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-5433c0e6d3b3cae1b896872bd844672a', 'step', 'city-development', 'azuma-kokushitaikei-5', 'content', '建長2年6月3日条、見開き364〜365頁（コマ187）', '山内・六浦などの道路は先年険阻を直したが、いままた土石が埋めているので元のように直すよう命じた', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-f1859b4aa90703b850867a2d3d8adcc6', 'step', 'city-development', 'bunka-rekishinomichi-29', 'content', '概要', '三方を丘陵、一方を遠浅の海に囲まれ、出入口の丘陵に切通が造られ、のちに7つが「鎌倉七口」と称された。切通は往来口で、防御上も要衝だった', 'confirmed', 'interpretation', cast(null as text)),
  ('feature-source-e900c5ea6f05323111a482fb262cc7ed', 'step', 'city-development', 'gsi-dem10b', 'content', 'kamakura-ns.json samples', '標高15 m以下の区間は 130〜2,380 m。段葛碑・鶴岡八幡宮の点の約50 m を通り、3,000 m 付近で約84 m に上がる', 'confirmed', 'geographic_observation', 'kamakura-ns'),
  ('feature-source-740b4c0e0f00427d523382f0f6c98a69', 'step', 'city-development', 'gsi-dem5a', 'content', 'kiridoshi-asaina-cross-section.json samples', '朝夷奈切通の代表点の標高は約65 mで、中心から150 m以内の両側の高まりはそれぞれ約37 m・約57 m。向きは現代の DEM5A から機械的に決めた暫定の分析線で、当時の地形ではない', 'confirmed', 'geographic_observation', 'kiridoshi-asaina-cross-section'),
  ('feature-source-10155607e7921ddf4a9f86055e70635a', 'step', 'city-development', 'gsi-dem5a', 'content', 'kiridoshi-daibutsu-cross-section.json samples', '大仏切通の代表点の標高は約55 mで、中心から150 m以内の両側の高まりはそれぞれ約6 m・約18 m。向きは現代の DEM5A から機械的に決めた暫定の分析線で、当時の地形ではない', 'confirmed', 'geographic_observation', 'kiridoshi-daibutsu-cross-section'),
  ('feature-source-db67465dd212047725e119dd454576ec', 'step', 'city-development', 'gsi-dem5a', 'content', 'kiridoshi-gokurakuji-cross-section.json samples', '極楽寺切通の代表点の標高は約13 mで、中心から150 m以内の両側の高まりはそれぞれ約17 m・約42 m。向きは現代の DEM5A から機械的に決めた暫定の分析線で、当時の地形ではない', 'confirmed', 'geographic_observation', 'kiridoshi-gokurakuji-cross-section'),
  ('feature-source-2752f9ec89b73fc46993e1b433366113', 'step', 'city-development', 'gsi-dem5a', 'content', 'kiridoshi-kamegayatsu-cross-section.json samples', '亀ヶ谷坂の代表点の標高は約52 mで、中心から150 m以内の両側の高まりはそれぞれ約18 m・約20 m。向きは現代の DEM5A から機械的に決めた暫定の分析線で、当時の地形ではない', 'confirmed', 'geographic_observation', 'kiridoshi-kamegayatsu-cross-section'),
  ('feature-source-034e1f0f51f41798510b6aa2b8ba854e', 'step', 'city-development', 'gsi-dem5a', 'content', 'kiridoshi-kewaizaka-cross-section.json samples', '仮粧坂の代表点の標高は約46 mで、中心から150 m以内の両側の高まりはそれぞれ約23 m・約27 m。向きは現代の DEM5A から機械的に決めた暫定の分析線で、当時の地形ではない', 'confirmed', 'geographic_observation', 'kiridoshi-kewaizaka-cross-section'),
  ('feature-source-e9bfcef74a7ffc5fe29031c09bf9c71b', 'step', 'city-development', 'gsi-dem5a', 'content', 'kiridoshi-kobukurozaka-cross-section.json samples', '巨福呂坂の代表点の標高は約28 mで、中心から150 m以内の両側の高まりはそれぞれ約21 m・約25 m。向きは現代の DEM5A から機械的に決めた暫定の分析線で、当時の地形ではない', 'confirmed', 'geographic_observation', 'kiridoshi-kobukurozaka-cross-section'),
  ('feature-source-fe7c9b3e93da3c113122ea20ef436d27', 'step', 'city-development', 'gsi-dem5a', 'content', 'scripts/probe-kiridoshi-cross-sections.ts による調査', '名越切通の代表点では、中心に近い両側がそろって高くなる15度方位が見つからず、横断面を作らなかった。点が切通の中心から外れている可能性がある', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-0c81ff31f3746576c53149378c4e0eca', 'step', 'city-development', 'gsi-dem5a-spec', 'content', '「標高タイルの作成方法と地理院地図で表示される標高値について」表1', 'DEM5A は航空レーザ測量による5 mメッシュで、標高精度（標準偏差）は格子内に航空レーザ計測点がある場合0.3 m以内、無い場合2.0 m以内とされる', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-733182cba5f22424afaa64cc0b5fad4e', 'step', 'city-development', 'kamakura-city-keikan100', 'content', '20 切岸', '山腹を垂直に削って人工の崖にした切岸は、切通や掘割と同様、敵の侵入に備える中世の防御施設で、鎌倉は山や海の自然地形を利用してまち全体を城に見立てて造られたといわれる（市の説明）', 'estimated', 'interpretation', cast(null as text)),
  ('feature-source-c16bce10756b1dc96ffc3ef63d0180ca', 'step', 'city-development', 'kanagawa-buke-no-koto', 'content', '「(18)切通」', '幕府は13世紀前半頃から、外部との円滑な連絡と防御拠点のため、山稜を掘り下げた切通を造成した。周辺にはやぐら・処刑場・市が置かれた', 'confirmed', 'interpretation', cast(null as text)),
  ('feature-source-e9f3e6663bf2571a8936a5e8be9e66bb', 'step', 'city-development', 'naoj-koyomi-caldb', 'date', '建長2年6月3日', 'ユリウス暦1250年7月3日（丁酉、一致）', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-16df4a4b22042b5546189b70043616f2', 'step', 'fall-1333', 'kanagawa-buke-no-koto', 'content', '「(15)仏法寺跡」', '仏法寺跡は鎌倉の西の出入口を固める交通の要衝で、1333年の鎌倉攻防戦で重要な拠点となった', 'confirmed', 'interpretation', cast(null as text)),
  ('feature-source-2d8f5c008c6c36fe91d485e1e8a25de4', 'step', 'fall-1333', 'naa-taiheiki-kaisetsu', 'content', '解説本文', '『太平記』は軍記物語で、作者は特定されず、成立は14世紀後半と推定される', 'confirmed', 'interpretation', cast(null as text)),
  ('feature-source-af8742bb110af9294251e7edaf91d381', 'step', 'fall-1333', 'taiheiki-10-wikisource', 'content', '巻第十「71 鎌倉合戦事」', '5月18日卯刻に村岡・藤沢・片瀬・腰越・十間坂など五十余か所に火を懸けて三方から寄せ、同日巳刻から終日終夜戦った（軍記の記述）', 'estimated', 'tradition', cast(null as text)),
  ('feature-source-27a4fb392ca0278da510aa66d0af6b6d', 'step', 'fall-1333', 'taiheiki-10-wikisource', 'content', '巻第十「71 鎌倉合戦事」', '三手の勢は、大館宗氏・江田行義の十万余騎が極楽寺の切通、堀口貞満・大島守之の十万余騎が巨福呂坂、義貞・義助の五十万七千余騎が粧坂へ向かった（軍記の記述）', 'estimated', 'tradition', cast(null as text)),
  ('feature-source-71853c88a96dec1baa8a56cf88cc2551', 'step', 'fall-1333', 'taiheiki-10-wikisource', 'content', '巻第十「71 鎌倉合戦事」', '鎌倉方も三手に分かれ、金沢越後左近太夫将監らの三万余騎が粧坂、大仏貞直の五万余騎が極楽寺の切通を固め、赤橋守時（本文は盛時）の六万余騎が州崎の敵に向かい、国々の兵十万騎を弱い方へ向けるため鎌倉中に残した（軍記の記述）', 'estimated', 'tradition', cast(null as text)),
  ('feature-source-24aae9fa9b594430faeb04e1af4ee2b9', 'step', 'fall-1333', 'taiheiki-10-wikisource', 'content', '巻第十「71 鎌倉合戦事」', '関戸に一日逗留して軍勢の着到を付けると六十万七千余騎と記され、ここで勢を三手に分けた（軍記の記述）', 'estimated', 'tradition', cast(null as text)),
  ('feature-source-604fc88815a234f4442283f981099e19', 'step', 'fall-1333', 'taiheiki-10-wikisource', 'content', '巻第十「72 赤橋相摸守自害事」', '18日の晩ほどに州崎が一番に破れ、義貞方は山内まで入った（軍記の記述）', 'estimated', 'tradition', cast(null as text)),
  ('feature-source-161c3ba0bb01ab104cb59cd281a7f1e4', 'step', 'fall-1333', 'taiheiki-10-wikisource', 'content', '巻第十「72 赤橋相摸守自害事」', '5月19日早朝、極楽寺の切通が破れたと聞いた本間山城左衛門が百余人で大館宗氏の三万余騎に懸け入り、腰越まで退かせた。宗氏は本間の郎等と組み合って差し違えた（軍記の記述）', 'estimated', 'tradition', cast(null as text)),
  ('feature-source-3950292d0429906ca02040eadfc62d0f', 'step', 'fall-1333', 'taiheiki-10-wikisource', 'content', '巻第十「73 稲村崎成干潟事」', '極楽寺坂の陣は、北は切通まで山が高く道が険しく、南は稲村崎の浜の道が狭く、沖に船を並べて横矢を射る構えだった（軍記の描写）', 'estimated', 'tradition', cast(null as text)),
  ('feature-source-3190bc0bf9648161cfdfd6aca8f15d1a', 'step', 'fall-1333', 'taiheiki-10-wikisource', 'content', '巻第十「73 稲村崎成干潟事」', '稲村崎が干上がると、越後・上野・武蔵・相摸の軍勢六万余騎が一手となって遠干潟を駆け通り、鎌倉中に乱入した（軍記の記述）', 'disputed', 'tradition', cast(null as text)),
  ('feature-source-d47e00dd619a225054943411f8f18fa5', 'step', 'fall-1333', 'taiheiki-10-wikisource', 'content', '巻第十「73 稲村崎成干潟事」', '義貞は逞兵万余騎を率いて、21日の夜半ごろ片瀬・腰越を回り、極楽寺坂に臨んだ（軍記の記述）', 'estimated', 'tradition', cast(null as text)),
  ('feature-source-9c7ffa8e7020bc213bb00998b1b43798', 'step', 'fall-1333', 'taiheiki-10-wikisource', 'content', '巻第十「74 鎌倉兵火事」', '火が相摸入道の屋形近くに懸かると、高時は千余騎で葛西が谷に引きこもり、諸大将の兵は東勝寺に満ちた（軍記の記述）', 'estimated', 'tradition', cast(null as text)),
  ('feature-source-1a85b4a9d3c73da914b72c58e5c6f47f', 'step', 'fall-1333', 'taiheiki-10-wikisource', 'content', '巻第十「75 大仏貞直並金沢貞将討死事」', '大仏貞直は昨日まで二万余騎で極楽寺の切通を支えたが、今朝の浜の合戦で三百余騎に討ち減らされ、最後は六十余騎となって脇屋義助の陣に駆け入り討死した（軍記の記述）', 'estimated', 'tradition', cast(null as text)),
  ('feature-source-e7317c6c638b191c57e308398e1d0c1c', 'step', 'fall-1333', 'taiheiki-10-wikisource', 'content', '巻第十「76 信忍自害事」', '普恩寺信忍は粧坂に向かい、夜昼五日の合戦で郎従がことごとく討死して二十余騎が残り、諸方の攻め口が皆破れたと聞いて自害した（軍記の記述）', 'estimated', 'tradition', cast(null as text)),
  ('feature-source-afd22e0f452b51e0dff31e82405ab3c0', 'step', 'fall-1333', 'tondabayashi-shishi-2-ht000052', 'content', '第二巻（ht000052）', '『梅松論』は足利方の立場から書かれた歴史書', 'confirmed', 'interpretation', cast(null as text)),
  ('feature-source-185c7fe9a41f445aa1e51ee60dddb71f', 'step', 'kamakura-1180', 'azuma-kokushitaikei-4', 'content', '治承4年9月9日条、32頁（コマ19）', '千葉常胤は、いまの居所は要害の地でも源氏の旧跡（御曩跡）でもないとして、相模国鎌倉へ移るよう勧めた', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-3f4fae2de1215389499b16397e09c517', 'step', 'kamakura-1180', 'gsi-dem10b', 'content', 'kamakura-ew.json samples', '標高15 m以下の区間は 1,830〜2,630 m（幅約0.8 km）。西側 0〜1,800 m は約20〜64 m、東側は約50 m の高まりと約89 m の高所がある', 'confirmed', 'geographic_observation', 'kamakura-ew'),
  ('feature-source-6439f0b27d23544c1e36e9edf1b75610', 'step', 'kamakura-1180', 'gsi-dem10b', 'content', 'kamakura-ew.json statistics', '全長約4.5 km、最低約10 m（2,050 m 地点）、最高約89 m（4,260 m 地点）、高低差約79 m、最大傾斜約37%（100 m 窓）、欠損なし。現代の DEM10B による', 'confirmed', 'geographic_observation', 'kamakura-ew'),
  ('feature-source-e6435da94ca145ee9562b7030a339bbd', 'step', 'kamakura-1180', 'gyokuyo-kokusho-2', 'content', '治承4年9月3日条、432頁（コマ224）', '九条兼実は、伊豆の配所にいた義朝の子が謀叛を起こし、伊豆・駿河を押領したという伝聞を記す（鎌倉への言及は無い）。画像の判読による', 'estimated', 'historical_fact', cast(null as text)),
  ('feature-source-41da3452db0cb64fdd2904e440891511', 'step', 'kamakura-1180', 'gyokuyo-kokusho-2', 'content', '治承4年9月5日の宣旨（433頁、コマ224）', '伊豆国の流人源頼朝が凶徒を語らって当国・隣国を虜掠しようとしているとする宣旨の文面を載せる', 'estimated', 'historical_fact', cast(null as text)),
  ('feature-source-acd71ed597837d849ac3bb694a9deaca', 'step', 'kamakura-1180', 'kamakura-city-before-yoritomo', 'content', '本文第1段落', '頼朝は鎌倉に入り、八幡宮を現在の場所に移し、大倉の地を御所と定めて幕府の基礎を築いた', 'confirmed', 'interpretation', cast(null as text)),
  ('feature-source-6d17a5f939c96c2f569f35cc79a46f66', 'step', 'kamakura-1180', 'naa-azuma-kaisetsu', 'content', '解説本文', '北条氏一門の金沢氏が編纂に深く関与し、幕府の奉行人らが編纂したとする説が有力', 'confirmed', 'interpretation', cast(null as text)),
  ('feature-source-6e3cb5302d657e15ea1db067bccae8cd', 'step', 'kamakura-1180', 'teikokushoin-faq-941', 'date', '回答本文', '幕府は1180年から1192年にかけて段階を踏んで整えられたとする見方が優勢で、1180年（侍所設置など）、1183年、1184年、1185年、1190年、1192年の画期を挙げる', 'confirmed', 'interpretation', cast(null as text)),
  ('feature-source-412e67116ffd8e78fe1d1a9704f96ed0', 'step', 'kamakura-before-yoritomo', 'azuma-kokushitaikei-4', 'content', '治承4年10月7日条、38頁（コマ22）', '頼朝は鶴岡を遥拝し、故義朝の亀谷の旧跡を訪れた。そこに御亭を建てる案は、地形が広くないことと岡崎義実の梵宇があることから取りやめた', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-763be6692d6a27a4566c6aaf83fa3803', 'step', 'kamakura-before-yoritomo', 'azuma-kokushitaikei-4', 'content', '治承4年12月12日条、50頁（コマ28）', '鎌倉はもとは辺鄙で、漁民・農民のほかに住む者は少なかった（後世の幕府編纂の記述。市の解説は発掘成果と異なると指摘）', 'disputed', 'historical_fact', cast(null as text)),
  ('feature-source-e109f03e518db69739a7596e5405fe3d', 'step', 'kamakura-before-yoritomo', 'gsi-dem10b', 'content', 'kamakura-ns.json statistics', '全長約4.0 km、0〜120 m は海上で欠損、最低約0 m（130 m 地点）、最高約130 m（3,500 m 地点）、高低差約130 m、最大傾斜約42%（100 m 窓）', 'confirmed', 'geographic_observation', 'kamakura-ns'),
  ('feature-source-f04a93096fd683142382b63b3aa4d3fe', 'step', 'kamakura-before-yoritomo', 'gsi-dem10b-spec', 'content', 'README「10mメッシュ（地形図の等高線）（DEM10B、高さ精度5m）」', 'DEM10B は地形図の等高線から作られ、高さ精度は5 m', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-44a4c16e3515bb542fdcde352ab2134d', 'step', 'kamakura-before-yoritomo', 'kamakura-city-before-yoritomo', 'content', '出品目録（before_yoritomo_list.pdf）', '出品目録に『吾妻鏡』治承4年9月9日・10月7日・10月12日・12月12日条（写真パネルなど）が含まれる', 'confirmed', 'interpretation', cast(null as text)),
  ('feature-source-dfff7fc41efef43d7556a320d194937c', 'step', 'kamakura-before-yoritomo', 'kamakura-city-before-yoritomo', 'content', '本文第2段落', '伊勢神宮の文書を集めた『天養記』に、頼朝の父義朝が鎌倉に館を構えていたことが記される', 'confirmed', 'interpretation', cast(null as text)),
  ('feature-source-419e7a26db9cb89d35151068264eea92', 'step', 'kamakura-before-yoritomo', 'kamakura-city-before-yoritomo', 'content', '本文第2段落', '市内の発掘で奈良時代の郡衙の遺構や「天平五年」銘の木簡が見つかり、『吾妻鏡』の記述と異なる地域の要衝としての一面が明らかになっている', 'confirmed', 'interpretation', cast(null as text)),
  ('feature-source-58fc97c31445022b333f7029eaffcd3b', 'step', 'kamakura-before-yoritomo', 'naa-azuma-kaisetsu', 'content', '解説本文', '『吾妻鏡』は編者・成立年未詳で、成立は1300年前後と推定される', 'confirmed', 'interpretation', cast(null as text)),
  ('feature-source-2de9819bf3c1ac463f06a716bba312b1', 'step', 'limits-of-terrain', 'azuma-kokushitaikei-5', 'content', '建長2年6月3日条、見開き364〜365頁（コマ187）', '山内・六浦などの道路は先年険阻を直したが、いままた土石が埋めているので元のように直すよう命じた', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-6d0179300d557b042f09aa3b3ff1aa72', 'step', 'limits-of-terrain', 'baishoron-gunsho-13', 'content', '『梅松論』151頁付近（コマ80）', '上野の武士は残らず義貞に属し、武蔵でも軍勢が従った。千葉介貞胤も義貞に同心して攻め上った', 'estimated', 'tradition', cast(null as text)),
  ('feature-source-19e7c7b1fc0b1cf17f5b353687f82afa', 'step', 'limits-of-terrain', 'baishoron-gunsho-13', 'content', '『梅松論』152頁（コマ81）', '鎌倉は南が海で三方が山だが、寄せ手の大勢が峰続きに陣を取り、麓に下りて在家に火を放ち、風がみな鎌倉に吹き込んで焼き払われた', 'estimated', 'tradition', cast(null as text)),
  ('feature-source-737ea895be2ff3f2a6b71b89816c2a1e', 'step', 'limits-of-terrain', 'bunka-rekishinomichi-29', 'content', '概要', '三方を丘陵、一方を遠浅の海に囲まれ、出入口の丘陵に切通が造られ、のちに7つが「鎌倉七口」と称された。切通は往来口で、防御上も要衝だった', 'confirmed', 'interpretation', cast(null as text)),
  ('feature-source-10ec53041552eb69c28cea01a007ea67', 'step', 'limits-of-terrain', 'gsi-dem10b', 'content', 'kamakura-ew.json samples', '標高15 m以下の区間は 1,830〜2,630 m（幅約0.8 km）。西側 0〜1,800 m は約20〜64 m、東側は約50 m の高まりと約89 m の高所がある', 'confirmed', 'geographic_observation', 'kamakura-ew'),
  ('feature-source-ff86bb61bd372135d4cc36372ee4d648', 'step', 'limits-of-terrain', 'gsi-dem10b', 'content', 'kamakura-ew.json statistics', '全長約4.5 km、最低約10 m（2,050 m 地点）、最高約89 m（4,260 m 地点）、高低差約79 m、最大傾斜約37%（100 m 窓）、欠損なし。現代の DEM10B による', 'confirmed', 'geographic_observation', 'kamakura-ew'),
  ('feature-source-4a874af9f263012decbf52dfcdb337e9', 'step', 'limits-of-terrain', 'gsi-dem10b', 'content', 'kamakura-ns.json statistics', '全長約4.0 km、0〜120 m は海上で欠損、最低約0 m（130 m 地点）、最高約130 m（3,500 m 地点）、高低差約130 m、最大傾斜約42%（100 m 窓）', 'confirmed', 'geographic_observation', 'kamakura-ns'),
  ('feature-source-2a57360564e3fc24a37cc010cb7ed2d2', 'step', 'limits-of-terrain', 'kamakura-city-metsubou-2024', 'content', '本文第1段落', '1331年の倒幕計画の挫折後、楠木正成ら倒幕派が挙兵し、後醍醐天皇が倒幕を全国に呼びかけ、足利尊氏が反旗を翻し、関東で新田義貞らが挙兵して幕府は滅亡した', 'confirmed', 'interpretation', cast(null as text)),
  ('feature-source-817c6e49d875d8a89cbe67ef9a2af2ba', 'step', 'natural-fortress', 'bunka-rekishinomichi-29', 'content', '概要', '三方を丘陵、一方を遠浅の海に囲まれ、出入口の丘陵に切通が造られ、のちに7つが「鎌倉七口」と称された。切通は往来口で、防御上も要衝だった', 'confirmed', 'interpretation', cast(null as text)),
  ('feature-source-64507fac4468e8b7a8dea040442fbdea', 'step', 'natural-fortress', 'bunka-rekishinomichi-29', 'content', '概要', '陸上交通は低いが険しい丘陵を越える必要があり、鎌倉の出入口の丘陵に切通が造られた。海上交通の拠点として由比浦・和賀江嶋・御霊前浜が発達した', 'confirmed', 'interpretation', cast(null as text)),
  ('feature-source-716553e930365f744bd4aa90ae1bd7d9', 'step', 'natural-fortress', 'gsi-dem10b', 'content', 'kamakura-ew.json samples', '標高15 m以下の区間は 1,830〜2,630 m（幅約0.8 km）。西側 0〜1,800 m は約20〜64 m、東側は約50 m の高まりと約89 m の高所がある', 'confirmed', 'geographic_observation', 'kamakura-ew'),
  ('feature-source-18d6dc63b5e554a00a43a38d2b509bcc', 'step', 'natural-fortress', 'gsi-dem10b', 'content', 'kamakura-ew.json statistics', '全長約4.5 km、最低約10 m（2,050 m 地点）、最高約89 m（4,260 m 地点）、高低差約79 m、最大傾斜約37%（100 m 窓）、欠損なし。現代の DEM10B による', 'confirmed', 'geographic_observation', 'kamakura-ew'),
  ('feature-source-f7d5a6f76ed2cb61cadbf6462c3ca662', 'step', 'natural-fortress', 'gsi-dem10b', 'content', 'kamakura-ns.json samples', '標高15 m以下の区間は 130〜2,380 m。段葛碑・鶴岡八幡宮の点の約50 m を通り、3,000 m 付近で約84 m に上がる', 'confirmed', 'geographic_observation', 'kamakura-ns'),
  ('feature-source-f2d7f8ef1f209c3c2e6548ffec4b5e40', 'step', 'natural-fortress', 'gsi-dem10b', 'content', 'kamakura-ns.json statistics', '全長約4.0 km、0〜120 m は海上で欠損、最低約0 m（130 m 地点）、最高約130 m（3,500 m 地点）、高低差約130 m、最大傾斜約42%（100 m 窓）', 'confirmed', 'geographic_observation', 'kamakura-ns'),
  ('feature-source-850472acd791b841f6bfb4d56ba031b2', 'step', 'natural-fortress', 'gsi-dem10b-spec', 'content', 'README「10mメッシュ（地形図の等高線）（DEM10B、高さ精度5m）」', 'DEM10B は地形図の等高線から作られ、高さ精度は5 m', 'confirmed', 'geographic_observation', cast(null as text))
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
    ('feature-source-974a403b815dee514765dd54324f20b7'),
    ('feature-source-0c7dbce4389e3e54217ea9037329a029'),
    ('feature-source-d4522de5fc62b0226a311196d0461354'),
    ('feature-source-ec569ffd7883c26b8cf2d0754c6df51a'),
    ('feature-source-afc5b0ee868a296d7c2fe6be39dd2919'),
    ('feature-source-0f5818040116357fd2fbf9a9da6f31dd'),
    ('feature-source-fe62175fce3a4e9b0199b03792501366'),
    ('feature-source-5c4f112a406604d8df6d1d54d9f5521e'),
    ('feature-source-df4dcb0fa98a591dea98347f48659dfd'),
    ('feature-source-33e0c2187a0474b9cdad56d505b8b3df'),
    ('feature-source-442f287dd149e0f31c630c337fbc4890'),
    ('feature-source-4dc03b41ca4e28eaf262e8ba3b27167c'),
    ('feature-source-8894901741bb225f8fdb9a0b0c29fccb'),
    ('feature-source-50e4efd106a79e9ad15dd3154e752a0e'),
    ('feature-source-fc1b3bfdb1ad15189140f7548e18e378'),
    ('feature-source-f4ca77177aab388874da43bfe9e9c770'),
    ('feature-source-84022c9daeba58bbd98291f0a42ce002'),
    ('feature-source-c88ffcbc0df8b9ccfee83e07133577a9'),
    ('feature-source-d7474a5536fb5f6e20301166b94ed4e6'),
    ('feature-source-afe0b50ddc092698694d0b2902c47619'),
    ('feature-source-d2a4ca82e652b80c7916a7e66b92c061'),
    ('feature-source-53afb577eefd1b7ba46dde66713b57fb'),
    ('feature-source-cfbc08de12bb9664d518e61cd4f62217'),
    ('feature-source-20fd9f48bb6cbc75b74bad52ff9dae26'),
    ('feature-source-a4ea337d1653b1f8900198455dd8805b'),
    ('feature-source-33a5b778c9407eff36e276482fc2b6a7'),
    ('feature-source-c032483e561e6ef8ac50badf72908df2'),
    ('feature-source-e995eb2cd6e633991acddf87785ab927'),
    ('feature-source-63150c06da6d4d0e7346655f12a0a16c'),
    ('feature-source-b1c6860562c763b9849bbdb0bb388394'),
    ('feature-source-5ae98d98160dfd5003b4b4b58a233374'),
    ('feature-source-d6b64484cd52b2ceee28829c035c0506'),
    ('feature-source-0838b3e0ed0aa024bffe92b23223d7ff'),
    ('feature-source-45094928a8d11189e9ab0f64a6c7846e'),
    ('feature-source-1607735c249b4ae2132c63fbf469612a'),
    ('feature-source-a16449372b56e2da210a2fc65a9423b0'),
    ('feature-source-54a5ceddf17ae683080083b53ea88e98'),
    ('feature-source-8e2cec8995c7922838a042a3bf6f62f6'),
    ('feature-source-e0c5a33c3915ebdd270b67697a51bbde'),
    ('feature-source-76d903f980f64d36a5d06a9af74d135d'),
    ('feature-source-904366045444ebb9fbc9715252501e62'),
    ('feature-source-b74db84142a93d0d4f1036420fa53042'),
    ('feature-source-a300c61994163d48c49235132ed16a62'),
    ('feature-source-0875f36840609ca996b23f8543f5f412'),
    ('feature-source-23e6f2498c63ed1e10a63231689b6266'),
    ('feature-source-74d9bed3e9023f11a6f266d3b890b14b'),
    ('feature-source-02abd06c7b2242c2e159cd07b8bbe91b'),
    ('feature-source-7626b535f8d98c6f8e943aee188d5187'),
    ('feature-source-df0e097279e99f35b64de3b607cba854'),
    ('feature-source-fffb823de644ca005ef0e4a5675addf9'),
    ('feature-source-21a37b63d10dfb798d7efe01614ec5fe'),
    ('feature-source-eff835b2d4518cd945e0d8e45b425329'),
    ('feature-source-cd4af5220cd4652c7a9f66be339bf973'),
    ('feature-source-94e15ee061ea15bdf2673528020c9343'),
    ('feature-source-51482f5ce3a78e5102d18feac248d8f0'),
    ('feature-source-7da966da2a53b60d1ecef0be4603c4c4'),
    ('feature-source-f1d96c07548bc11bd3907e0e58774648'),
    ('feature-source-7c9443f1f3cd502952c7835d9f8034a6'),
    ('feature-source-e0f9d95f81612bc531ceadc61ad085bc'),
    ('feature-source-7a02b38f80a2047cb7266d01e5e4fd23'),
    ('feature-source-2850984aa691c8be7279feb39a982b38'),
    ('feature-source-47550652547c969b4223c40c990abbea'),
    ('feature-source-53b5932cbf90d512673ce5f62b8ebae2'),
    ('feature-source-59c5047c98e609bca8809cee099f0221'),
    ('feature-source-92e6fd09acafdababd17d8da227864d7'),
    ('feature-source-ea8ba90adba28d1d877334a4e7c4c3e1'),
    ('feature-source-cb32d9fb24013f4b597f61a20bf246bb'),
    ('feature-source-3d26db299fdb02bb50240842fbf38720'),
    ('feature-source-badd92c7136b7d3d391ab98df0bcbd61'),
    ('feature-source-c097fb4dd2cfbe3492b30b216b817865'),
    ('feature-source-383bda3f7277a3076cb229633a4e073a'),
    ('feature-source-5e633e723d26738ae6b7a41dfd6d13a4'),
    ('feature-source-2bb76f958b0cbe6c51ed6c46abcfd007'),
    ('feature-source-678c1c78b2d9733acd5e9bedf3f4e88d'),
    ('feature-source-63ecb84decab7854e1b7727c1daac56d'),
    ('feature-source-eda514a9f650bae39c5c42245fa9702f'),
    ('feature-source-f05a76eb109344df6fc11d7b6c33fac2'),
    ('feature-source-af9542dc09079cfba468301f52f23ece'),
    ('feature-source-a00a50f1ca5fca37268c0ab41eb0b0d5'),
    ('feature-source-5f250eb522417a98e3949e82582d9a35'),
    ('feature-source-acae83c023c32f049440293be1e72823'),
    ('feature-source-9fcc93f90d1439e27294c39748db9af7'),
    ('feature-source-6d56ba6defda51db8803c9e4555d6490'),
    ('feature-source-6347d41c7e23f77c2beb4e029659ef8a'),
    ('feature-source-fb3723a2b55eaa4ad30d0a880305184b'),
    ('feature-source-201a584010ab9237e1e5d0f51e109248'),
    ('feature-source-d5de4edd80d4c8c8cf260036d744c1db'),
    ('feature-source-5433c0e6d3b3cae1b896872bd844672a'),
    ('feature-source-f1859b4aa90703b850867a2d3d8adcc6'),
    ('feature-source-e900c5ea6f05323111a482fb262cc7ed'),
    ('feature-source-740b4c0e0f00427d523382f0f6c98a69'),
    ('feature-source-10155607e7921ddf4a9f86055e70635a'),
    ('feature-source-db67465dd212047725e119dd454576ec'),
    ('feature-source-2752f9ec89b73fc46993e1b433366113'),
    ('feature-source-034e1f0f51f41798510b6aa2b8ba854e'),
    ('feature-source-e9bfcef74a7ffc5fe29031c09bf9c71b'),
    ('feature-source-fe7c9b3e93da3c113122ea20ef436d27'),
    ('feature-source-0c81ff31f3746576c53149378c4e0eca'),
    ('feature-source-733182cba5f22424afaa64cc0b5fad4e'),
    ('feature-source-c16bce10756b1dc96ffc3ef63d0180ca'),
    ('feature-source-e9f3e6663bf2571a8936a5e8be9e66bb'),
    ('feature-source-16df4a4b22042b5546189b70043616f2'),
    ('feature-source-2d8f5c008c6c36fe91d485e1e8a25de4'),
    ('feature-source-af8742bb110af9294251e7edaf91d381'),
    ('feature-source-27a4fb392ca0278da510aa66d0af6b6d'),
    ('feature-source-71853c88a96dec1baa8a56cf88cc2551'),
    ('feature-source-24aae9fa9b594430faeb04e1af4ee2b9'),
    ('feature-source-604fc88815a234f4442283f981099e19'),
    ('feature-source-161c3ba0bb01ab104cb59cd281a7f1e4'),
    ('feature-source-3950292d0429906ca02040eadfc62d0f'),
    ('feature-source-3190bc0bf9648161cfdfd6aca8f15d1a'),
    ('feature-source-d47e00dd619a225054943411f8f18fa5'),
    ('feature-source-9c7ffa8e7020bc213bb00998b1b43798'),
    ('feature-source-1a85b4a9d3c73da914b72c58e5c6f47f'),
    ('feature-source-e7317c6c638b191c57e308398e1d0c1c'),
    ('feature-source-afd22e0f452b51e0dff31e82405ab3c0'),
    ('feature-source-185c7fe9a41f445aa1e51ee60dddb71f'),
    ('feature-source-3f4fae2de1215389499b16397e09c517'),
    ('feature-source-6439f0b27d23544c1e36e9edf1b75610'),
    ('feature-source-e6435da94ca145ee9562b7030a339bbd'),
    ('feature-source-41da3452db0cb64fdd2904e440891511'),
    ('feature-source-acd71ed597837d849ac3bb694a9deaca'),
    ('feature-source-6d17a5f939c96c2f569f35cc79a46f66'),
    ('feature-source-6e3cb5302d657e15ea1db067bccae8cd'),
    ('feature-source-412e67116ffd8e78fe1d1a9704f96ed0'),
    ('feature-source-763be6692d6a27a4566c6aaf83fa3803'),
    ('feature-source-e109f03e518db69739a7596e5405fe3d'),
    ('feature-source-f04a93096fd683142382b63b3aa4d3fe'),
    ('feature-source-44a4c16e3515bb542fdcde352ab2134d'),
    ('feature-source-dfff7fc41efef43d7556a320d194937c'),
    ('feature-source-419e7a26db9cb89d35151068264eea92'),
    ('feature-source-58fc97c31445022b333f7029eaffcd3b'),
    ('feature-source-2de9819bf3c1ac463f06a716bba312b1'),
    ('feature-source-6d0179300d557b042f09aa3b3ff1aa72'),
    ('feature-source-19e7c7b1fc0b1cf17f5b353687f82afa'),
    ('feature-source-737ea895be2ff3f2a6b71b89816c2a1e'),
    ('feature-source-10ec53041552eb69c28cea01a007ea67'),
    ('feature-source-ff86bb61bd372135d4cc36372ee4d648'),
    ('feature-source-4a874af9f263012decbf52dfcdb337e9'),
    ('feature-source-2a57360564e3fc24a37cc010cb7ed2d2'),
    ('feature-source-817c6e49d875d8a89cbe67ef9a2af2ba'),
    ('feature-source-64507fac4468e8b7a8dea040442fbdea'),
    ('feature-source-716553e930365f744bd4aa90ae1bd7d9'),
    ('feature-source-18d6dc63b5e554a00a43a38d2b509bcc'),
    ('feature-source-f7d5a6f76ed2cb61cadbf6462c3ca662'),
    ('feature-source-f2d7f8ef1f209c3c2e6548ffec4b5e40'),
    ('feature-source-850472acd791b841f6bfb4d56ba031b2')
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
    ('bunka-online-nagoe'),
    ('bunka-online-toshojiato'),
    ('bunka-online-wakamiyaoji'),
    ('bunka-rekishinomichi-29'),
    ('gsi-dem10b'),
    ('gsi-dem10b-spec'),
    ('gsi-dem5a'),
    ('gsi-dem5a-spec'),
    ('gyokuyo-kokusho-2'),
    ('kamakura-city-asaina'),
    ('kamakura-city-before-yoritomo'),
    ('kamakura-city-keikan100'),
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
    ('kunishitei-db'),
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
