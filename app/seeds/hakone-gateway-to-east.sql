begin;

insert into public.scenarios (slug, region_slug, title, summary, start_year, end_year, default_camera, intro, publish_status)
values (
  'hakone-gateway-to-east',
  'hakone',
  '箱根 ― 関東への入口',
  '箱根・足柄はなぜ時代を超えて関東への重要な入口だったのか。古代の足柄道から中世の湯坂道、江戸の東海道と箱根関所、戊辰箱根戦争まで、交通と地形の関係を史料と現代の地形データを分けてたどる。',
  802,
  1868,
  '{"center":[139.03,35.23],"zoom":11.5}'::jsonb,
  cast(null as jsonb),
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
  ('asama-yama', '浅間山（湯坂道沿い）', 'mountain', extensions.st_setsrid(extensions.st_makepoint(139.059573136, 35.233445724), 4326)::extensions.geography, '湯坂道が通るとされる箱根外輪山の峰の一つ。城郭遺構があると日本歴史地名大系は書く。点は山の代表点で、道の正確な位置ではありません。', 'estimated', 'draft'),
  ('ashigara-toge', '足柄峠', 'pass', extensions.st_setsrid(extensions.st_makepoint(139.012097942, 35.319742683), 4326)::extensions.geography, '神奈川県と静岡県の境の峠。古代から東海道の足柄道が越えたとされる（解説による）。足柄道の線の位置は不明', 'estimated', 'draft'),
  ('ashinoko', '芦ノ湖', 'lake', extensions.st_setsrid(extensions.st_makepoint(139.002453635, 35.210422098), 4326)::extensions.geography, '箱根の火山地形にできた湖。箱根関所は湖の南東岸にある', 'estimated', 'draft'),
  ('ashinoyu', '芦之湯', 'place', extensions.st_setsrid(extensions.st_makepoint(139.043486845, 35.219775599), 4326)::extensions.geography, '湯坂道が尾根から下りる温泉地。江戸の東海道は通らない（線から約1.7 km）。点は地名の代表点で、道の正確な位置ではありません。', 'estimated', 'draft'),
  ('fukasawa-castle-ato', '深沢城跡', 'castle', extensions.st_setsrid(extensions.st_makepoint(138.956546901, 35.324597588), 4326)::extensions.geography, '駿河・甲斐・相模の境にあった城。永禄12年（1569）に後北条氏が築いた可能性が高く、元亀2年（1571）正月に武田信玄に包囲されて開城したと伝わる。静岡県史跡', 'original_site', 'draft'),
  ('gangoji-ishidatami', '箱根旧街道 願合寺地区（石畳の発掘地点）', 'ruins', extensions.st_setsrid(extensions.st_makepoint(138.996611, 35.157611), 4326)::extensions.geography, '三島市の石畳整備事業で調査された旧街道の地点。主な遺構は旧街道と石橋、時代は近世から近代。発掘地点の経緯度の分解能は約30 m。', 'original_site', 'draft'),
  ('hakone-jinja', '箱根神社（箱根権現）', 'shrine', extensions.st_setsrid(extensions.st_makepoint(139.02555104, 35.204648992), 4326)::extensions.geography, '中世に箱根権現とよばれた社。『吾妻鏡』は治承4年8月に別当行実らが頼朝を助けたと記す。中世の社地が現在地と同じかは未確認。点は現在の社の代表点で、道の正確な位置ではありません。', 'estimated', 'draft'),
  ('hakone-sekisho-ato', '箱根関跡（箱根関所）', 'barrier', extensions.st_setsrid(extensions.st_makepoint(139.026512694, 35.192643472), 4326)::extensions.geography, '江戸幕府が東海道に置いた関所の跡。公式の解説は、現在地への設置を元和5年（1619）頃と言われると書く。国史跡（1922年指定）。現在の建物は復元', 'original_site', 'draft'),
  ('hakone-shuku', '箱根宿', 'post_station', extensions.st_setsrid(extensions.st_makepoint(139.026355, 35.1904464), 4326)::extensions.geography, '小田原と三島の間の東海道の宿場。関所の東側にある', 'estimated', 'draft'),
  ('hakone-toge', '箱根峠', 'pass', extensions.st_setsrid(extensions.st_makepoint(139.014103558, 35.182434823), 4326)::extensions.geography, '小田原側と三島側の分かれ目の峠。江戸時代の東海道は、ここを越えて西坂（三島側）に下る', 'estimated', 'draft'),
  ('ishibashiyama-kosenjo', '石橋山古戦場', 'battlefield', extensions.st_setsrid(extensions.st_makepoint(139.139812222, 35.220826889), 4326)::extensions.geography, '治承4年（1180）8月23日、頼朝が平家方の大庭景親らと戦って敗れたと『吾妻鏡』が記す場所。点は現在の地図上の代表点', 'estimated', 'draft'),
  ('ishigakiyama', '石垣山（石垣山一夜城）', 'castle', extensions.st_setsrid(extensions.st_makepoint(139.127076415, 35.235004004), 4326)::extensions.geography, '小田原市は、秀吉が小田原全体を見下ろせる笠懸山に対の城を築かせ本陣にしたと説明し、写真の説明に「石垣山一夜城歴史公園」とある。笠懸山＝石垣山であることは同ページの写真説明による（名称の一致は未確認）', 'estimated', 'draft'),
  ('mishima-shuku', '三島宿', 'post_station', extensions.st_setsrid(extensions.st_makepoint(138.9145094, 35.1194394), 4326)::extensions.geography, '西坂の終点にあたる宿場', 'estimated', 'draft'),
  ('mishima-taisha', '三嶋大社', 'shrine', extensions.st_setsrid(extensions.st_makepoint(138.916543861, 35.122397972), 4326)::extensions.geography, '『十六夜日記』の阿仏尼や頼朝の三所詣と結びつけて語られる三島の社。三島市は、箱根路の起点にあたる社として示す（B 西側の起点候補）。点は現在の社の代表点で、道の正確な位置ではありません。', 'estimated', 'draft'),
  ('motoyamanaka', '元山中', 'place', extensions.st_setsrid(extensions.st_makepoint(138.9629194, 35.15459444), 4326)::extensions.geography, '三島市が書く古道に名前が出る地名。点は地名検索「元山中」の代表点で、道の正確な位置ではありません。三島市が書く古道の発掘地とは別の点で、発掘地点の座標は未確認。', 'estimated', 'draft'),
  ('odawara-castle-ato', '小田原城跡', 'castle', extensions.st_setsrid(extensions.st_makepoint(139.154093722, 35.251333667), 4326)::extensions.geography, '後北条氏の本城。天正18年（1590）4月3日から囲まれ、7月5日に氏直が開城した', 'estimated', 'draft'),
  ('ozawa-mishima', '小沢（三島市）', 'place', extensions.st_setsrid(extensions.st_makepoint(138.9470861, 35.14651111), 4326)::extensions.geography, '三島市が書く古道に名前が出る地名。点は地名検索「小沢」の代表点で、道の正確な位置ではありません。', 'estimated', 'draft'),
  ('sanmai-bashi', '湯本三枚橋', 'place', extensions.st_setsrid(extensions.st_makepoint(139.1102944, 35.23417222), 4326)::extensions.geography, '戊辰箱根戦争で戦場の一つになったと報じられた橋の地名。東坂の起点に使う候補', 'estimated', 'draft'),
  ('shojin-ike', '精進池（元箱根石仏群の周辺）', 'pond', extensions.st_setsrid(extensions.st_makepoint(139.035544915, 35.214339069), 4326)::extensions.geography, '鎌倉時代から室町時代前期に造られた石仏・石塔群が池の周辺に残る。国史跡「元箱根石仏群」。湯坂道沿いの地獄のような風景として旅人が地蔵を建てたと箱根町は説明する。点は池の代表点で、道の正確な位置ではありません。', 'estimated', 'draft'),
  ('soun-ji', '早雲寺', 'temple', extensions.st_setsrid(extensions.st_makepoint(139.10396252, 35.231687381), 4326)::extensions.geography, '箱根町は、小田原攻めのとき秀吉が湯本の早雲寺に本陣を構えたと説明する', 'estimated', 'draft'),
  ('takanosu-yama', '鷹巣山（湯坂道沿い）', 'mountain', extensions.st_setsrid(extensions.st_makepoint(139.054184084, 35.226834748), 4326)::extensions.geography, '湯坂道が通るとされる箱根外輪山の峰の一つ。城郭遺構があると日本歴史地名大系は書く。点は山の代表点で、道の正確な位置ではありません。', 'estimated', 'draft'),
  ('takenoshita', '竹之下', 'place', extensions.st_setsrid(extensions.st_makepoint(138.996541714, 35.326024185), 4326)::extensions.geography, '『梅松論』『太平記』が足利尊氏の軍の戦場として記す「竹の下」の地名。現在の静岡県小山町竹之下。点は地名の代表点で、戦闘の位置ではない', 'estimated', 'draft'),
  ('unotaira', '海ノ平', 'place', extensions.st_setsrid(extensions.st_makepoint(139.007997528, 35.184392826), 4326)::extensions.geography, '三島市が書く古道に名前が出る地名。点は地名検索「海ノ平」の代表点で、道の正確な位置ではありません。', 'estimated', 'draft'),
  ('yamanaka-castle-ato', '山中城跡', 'castle', extensions.st_setsrid(extensions.st_makepoint(138.992952836, 35.157761022), 4326)::extensions.geography, '後北条氏が小田原の西の守りに築いた山城。天正18年（1590）、豊臣方の攻撃を受けて落城した。国史跡', 'original_site', 'draft'),
  ('yamazaki-kosenjo', '山崎（山崎古戦場）', 'battlefield', extensions.st_setsrid(extensions.st_makepoint(139.1176556, 35.23678333), 4326)::extensions.geography, '小田原と箱根の境にあり、戊辰戦争で遊撃隊と小田原藩の激しい戦闘があった場所と文化遺産オンラインの絵葉書の解説が書く', 'estimated', 'draft'),
  ('yumoto', '湯本（箱根湯本）', 'place', extensions.st_setsrid(extensions.st_makepoint(139.10518892, 35.232289724), 4326)::extensions.geography, '湯坂道の登り口、江戸の東海道の東坂の起点にあたる集落。箱根町は、山のふもとの湯本が宿場町としてもにぎわったと説明する。点は地名の代表点で、道の正確な位置ではありません。', 'estimated', 'draft')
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
  ('asama-yama', 'scenario-site-5cb319399f708c750c3e41144c71837e'),
  ('ashigara-toge', 'scenario-site-937c4d7eb21a0eedff32fa3f9e51442d'),
  ('ashinoko', 'scenario-site-ec3d6b291e13af8fa720c63edd4d0bff'),
  ('ashinoyu', 'scenario-site-064c7fff21aa17a0a19bd04f75a70b64'),
  ('fukasawa-castle-ato', 'scenario-site-bfd8cd0a5acc5f73a2d5b992c5db3447'),
  ('gangoji-ishidatami', 'scenario-site-d5fe2a7d20f1d1f90451f421bf526aa2'),
  ('hakone-jinja', 'scenario-site-7e43d361141711566fc232acd843b0d9'),
  ('hakone-sekisho-ato', 'scenario-site-9113d2a33240ef49848d400055c14f34'),
  ('hakone-shuku', 'scenario-site-7fdd05ea54c303f3b15b40aa607a987b'),
  ('hakone-toge', 'scenario-site-2431eb0a5eb909ca88479c1d1a0b0d21'),
  ('ishibashiyama-kosenjo', 'scenario-site-f83a5e69d79e28685429e920c3b05f9e'),
  ('ishigakiyama', 'scenario-site-b6aef202e75734b38a97ac9a956260bf'),
  ('mishima-shuku', 'scenario-site-0db127793c2673af486db5f1f6cc4f0e'),
  ('mishima-taisha', 'scenario-site-39d4dab6888edf8b891d055307727cab'),
  ('motoyamanaka', 'scenario-site-f3f8f6a21769c4fea296244e842173f5'),
  ('odawara-castle-ato', 'scenario-site-a0784e1db685e5b00fbdeec1033b87b0'),
  ('ozawa-mishima', 'scenario-site-c53814ab1b9c76268005bb374ef973a1'),
  ('sanmai-bashi', 'scenario-site-4ff42ece5ba279582ef9aa68093f54af'),
  ('shojin-ike', 'scenario-site-df53680cf2f1a07f1ea860d20654c386'),
  ('soun-ji', 'scenario-site-9b9ed93deba6cde28007de66a6214a57'),
  ('takanosu-yama', 'scenario-site-85b295007abf005459c420cd0f6a8901'),
  ('takenoshita', 'scenario-site-902dde26a84e52314a0e98977ca314d1'),
  ('unotaira', 'scenario-site-d49d34438e26436997a81a3f60c47dd0'),
  ('yamanaka-castle-ato', 'scenario-site-177bfc86c5aae124c7170a388a01e9f1'),
  ('yamazaki-kosenjo', 'scenario-site-e6244ef933cd04c60c7b3e08f5320e1f'),
  ('yumoto', 'scenario-site-e68b05b248d27c02aecca407070a7a81')
) as input(site_slug, link_slug)
join public.historical_sites as hs on hs.slug = input.site_slug
join public.scenarios as sc on sc.slug = 'hakone-gateway-to-east'
on conflict (slug) do update set
  scenario_id = excluded.scenario_id,
  site_id = excluded.site_id;

insert into public.historical_sources (slug, title, publisher, url, published, accessed_at, license, kind, citation)
values
  ('azuma-kokushitaikei-4', '国史大系 第4巻 吾妻鏡', '経済雑誌社 編・刊', 'https://dl.ndl.go.jp/pid/991111', '1903（明治36）。鎌倉ブリーフと同じ書誌', '2026-12-15'::date, 'NDL「PDM」（鎌倉ブリーフで確認、本書でも同コマを画像で閲覧）。自由利用', 'primary', '『吾妻鏡』（経済雑誌社編『国史大系』第4巻、1903年）〇年〇月〇日条、〇頁（NDLデジタルコレクション、doi:10.11501/991111）'),
  ('bunka-online-hakone-kyukaido', '箱根旧街道（史跡）', '文化庁（文化遺産オンライン）', 'https://online.bunka.go.jp/heritages/detail/216199', '指定 1960-09-22', '2026-12-15'::date, '文化遺産オンライン。リンクのみ', 'secondary', '文化庁「文化遺産オンライン」箱根旧街道'),
  ('bunka-online-hakone-seki-ato', '箱根関跡（史跡）', '文化庁（文化遺産オンライン）', 'https://online.bunka.go.jp/heritages/detail/138054', '指定 1922-03-08', '2026-12-15'::date, '文化遺産オンライン。リンクのみ', 'secondary', '文化庁「文化遺産オンライン」箱根関跡'),
  ('bunka-online-yamazaki-postcard', '絵葉書「（箱根名所）山崎古戦場」', '文化庁（文化遺産オンライン）。所蔵は箱根町立郷土資料館', 'https://online.bunka.go.jp/heritages/detail/381418', '年不詳（絵葉書）', '2026-12-15'::date, '文化遺産オンライン。リンクのみ。所蔵表示が必要', 'secondary', '文化庁「文化遺産オンライン」絵葉書「（箱根名所）山崎古戦場」（箱根町立郷土資料館蔵）'),
  ('bunka-rekishinomichi-28', '歴史の道百選 28.東海道―箱根旧街道・湯坂道・西坂・宇津ノ谷峠越', '文化庁', 'https://www.bunka.go.jp/seisaku/bunkazai/shokai/kinenbutsu/rekishinomichi/pdf/92088301_g028.pdf', '選定平成8年度、令和元年度に選定箇所を更新（PDF注記）', '2026-12-15'::date, '文部科学省ウェブサイト利用規約に従うと思われるが、本文は鎌倉ブリーフと同様に取得できていない。文字情報の要約のみ。PDF 内の地図はトレースしない', 'secondary', '文化庁「歴史の道百選 28 東海道―箱根旧街道・湯坂道・西坂・宇津ノ谷峠越」'),
  ('edo-rekishi-sagami-chronology', '慶応年間 相模の年表', '個人サイト（biglobe）', 'https://www7b.biglobe.ne.jp/~edorekisi-64syu/keio/tiiki/kanto/sagami/keio-sagami.html', '年不詳', '2026-12-15'::date, '未確認。日付の根拠には使わない（候補探し用）', 'secondary', '慶応年間 相模の年表'),
  ('gotemba-fukasawa', '［県史跡］深沢城跡（御殿場デジタル資料館）', '御殿場市 教育部 社会教育課', 'https://www.city.gotemba.lg.jp/museum/muse-cat-004/693.html', '2026-07-17 掲載', '2026-12-15'::date, '未確認。リンクと要約のみ', 'secondary', '御殿場市「［県史跡］深沢城跡」'),
  ('gsi-address-search', '地理院地図の地名検索（AddressSearch）', '国土地理院', 'https://msearch.gsi.go.jp/address-search/AddressSearch?q=（検索語）', '取得日 2026-12-15', '2026-12-15'::date, '国土地理院コンテンツ利用規約（PDL1.0、令和7年11月20日改正）が本体サイトに適用される。この検索 API 個別の条件は未確認。出典表示は必要', 'dataset', '国土地理院「地理院地図 地名検索」（msearch.gsi.go.jp）の結果を加工して作成'),
  ('gsi-dem10b', '国土地理院 DEM10B（標高タイル 数値標高モデル 10 m メッシュ、ズーム14 テキストタイル）', '国土地理院', 'https://cyberjapandata.gsi.go.jp/xyz/dem/{z}/{x}/{y}.txt', '取得 2026-12-15', '2026-12-15'::date, '国土地理院コンテンツ利用規約（令和7年11月20日改正、https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html 、2026-12-15）: 公共データ利用規約第1.0版（PDL1.0）を適用。出典を記載し、加工した場合はその旨を記載（記載例に「地理院タイル（標高タイル（基盤地図情報数値標高モデル））を加工して作成」）。タイル一覧では標高タイルは「基本測量成果以外で出典の記載のみで利用可能なもの」に分類（前回保存の一覧 HTML で確認）', 'dataset', '国土地理院「地理院タイル（標高タイル（基盤地図情報数値標高モデル））」を加工して作成（https://maps.gsi.go.jp/development/ichiran.html ）'),
  ('hakone-geopark-ashigara', 'Mi1 足柄峠と足柄道（矢倉沢往還）', '箱根ジオパーク推進協議会', 'https://www.hakone-geopark.jp/area-guide/minamiashigara/ashigaratouge.html', '年不詳', '2026-12-15'::date, '未確認。リンクと要約のみ', 'secondary', '箱根ジオパーク「足柄峠と足柄道（矢倉沢往還）」'),
  ('hakone-sekisho-official', '箱根関所『よみがえった箱根関所』（関所書庫「関所の設置」「関所の役割」）', '箱根町', 'https://www.hakonesekisyo.jp/', '2026（ページ表示）', '2026-12-15'::date, '箱根町サイトの「著作権・リンク」は未確認。リンクと要約のみ', 'secondary', '箱根町「箱根関所 よみがえった箱根関所」関所書庫'),
  ('hakone-town-ayumi', '町のあゆみ', '箱根町', 'https://www.town.hakone.kanagawa.jp/www/contents/1100000000353/index.html', '更新 2016-11-09', '2026-12-15'::date, '箱根町サイトの「著作権・リンク」は未確認。リンクと要約のみ', 'secondary', '箱根町「町のあゆみ」'),
  ('hakone-town-bunkazai-list', '箱根の文化財一覧', '箱根町', 'https://www.town.hakone.kanagawa.jp/www/contents/1100000001775/index.html', '2026（ページ表示）', '2026-12-15'::date, '箱根町サイトの「著作権・リンク」は未確認。リンクと要約のみ', 'secondary', '箱根町「箱根の文化財一覧」'),
  ('hakone-town-sekibutsu', '箱根の石仏群について（地図PDF 6本を含む）', '箱根町（教育委員会）', 'https://www.town.hakone.kanagawa.jp/www/contents/1100000001496/index.html', '2026（ページ表示）', '2026-12-15'::date, '箱根町サイトの「著作権・リンク」は未確認。リンクと要約のみ。PDF の地図は参照のみ、トレースしない', 'secondary', '箱根町「箱根の石仏群について」'),
  ('hakone-town-yusaka-kids', '湯坂道（鎌倉・室町）（キッズページ「歴史の道をたどってみよう」）', '箱根町', 'https://www.town.hakone.kanagawa.jp/www/contents/1100000001492/index.html', '更新 2021-01-04', '2026-12-15'::date, '箱根町サイトの「著作権・リンク」は未確認。リンクと要約のみ', 'secondary', '箱根町「湯坂道（鎌倉・室町）」'),
  ('hakone-town-yusakajo-iseki', '湯坂城跡（埋蔵文化財包蔵地の一覧ページ。地図画像のみ）', '箱根町 教育委員会', 'https://www.town.hakone.kanagawa.jp/www/contents/1100000000060/index.html', '更新 2016-03-20', '2026-12-15'::date, '箱根町サイトの「著作権・リンク」は未確認。リンクと要約のみ。地図画像は使わない。このページから座標は得られなかった', 'secondary', '箱根町「湯坂城跡」'),
  ('kazusa-yugeki-hayashi', '遊撃隊戦士墓-請西藩士顕彰碑（林忠崇と箱根戦争のまとめ）', '個人サイト（kazusa.jpn.org）', 'https://kazusa.jpn.org/b/archives/3162', '年不詳', '2026-12-15'::date, '未確認。日付の根拠には使わない（候補探し用）', 'secondary', '遊撃隊戦士墓-請西藩士顕彰碑（林忠崇と箱根戦争のまとめ）'),
  ('kotobank-nihon-rekishi-chimei-taikei', '湯坂路・湯坂城跡（日本歴史地名大系の項目）', '平凡社『日本歴史地名大系』（コトバンク掲載）', 'https://kotobank.jp/word/%E6%B9%AF%E5%9D%82%E8%B7%AF-3046690', '年不詳（項目）', '2026-12-15'::date, 'コトバンクの転載。リンクのみ。項目の内容は自分の言葉で要約し、原典の頁は未確認', 'secondary', '平凡社『日本歴史地名大系』「湯坂路」「湯坂城跡」（コトバンク経由）'),
  ('ktr-yokohama-tokaido-qa8', '東海道Q&A Q8（箱根八里でなぜ尾根を通っていた道から谷沿いの道へ変わったか）', '国土交通省 関東地方整備局 横浜国道事務所', 'https://www.ktr.mlit.go.jp/yokohama/tokaido/02_tokaido/04_qa/index7/answer8.htm', '年不詳', '2026-12-15'::date, '同サイトの「リンク・著作権等について」は未確認。リンクと要約のみ', 'secondary', '国土交通省 関東地方整備局 横浜国道事務所「東海道Q&A Q8」'),
  ('mishima-heian-kamakura-kodo', '推定平安・鎌倉古道（リーフレットPDFへのリンクを含む）', '三島市 文化財課', 'https://www.city.mishima.shizuoka.jp/page/2119.html', '年不詳', '2026-12-15'::date, '三島市の「免責事項・著作権・リンク」は未確認。リンクと要約のみ。リーフレットの地図はトレースしない', 'secondary', '三島市「推定平安・鎌倉古道」'),
  ('mishima-yamanaka-castle', '山中城跡（国指定文化財「史跡」）', '三島市 文化財課', 'https://www.city.mishima.shizuoka.jp/page/2145.html', '更新 2026-02-05', '2026-12-15'::date, '三島市の「免責事項・著作権・リンク」は未確認。リンクと要約のみ', 'secondary', '三島市「山中城跡（国指定文化財『史跡』）」'),
  ('mishima-yamanaka-plan', '史跡山中城跡保存活用計画を策定しました', '三島市 文化財課', 'https://www.city.mishima.shizuoka.jp/page/2926.html', '更新 2026-02-05', '2026-12-15'::date, '三島市の「免責事項・著作権・リンク」は未確認。リンクと要約のみ', 'secondary', '三島市「史跡山中城跡保存活用計画」'),
  ('nabunken-hakone-ishidatami-1999', '箱根旧街道石畳整備事業報告書（5地区の経緯度）', '三島市教育委員会（報告書）。全国文化財総覧（奈良文化財研究所）が書誌と経緯度を掲載', 'https://sitereports.nabunken.go.jp/ja/44135', '1999-03-23（報告書）', '2026-12-15'::date, '全国文化財総覧の利用条件は未確認。経緯度の数値を検証用に引用するにとどめる', 'dataset', '三島市教育委員会『箱根旧街道石畳整備事業報告書』1999（全国文化財総覧 遺跡抄録の経緯度）'),
  ('naoj-koyomi-caldb', '日本の暦日データベース', '国立天文台 暦計算室', 'https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/caldb_s.cgi', '取得 2026-12-15', '2026-12-15'::date, '利用条件は本書では再確認していない（鎌倉ブリーフでは参照のみ）。換算値と干支を claim にする', 'dataset', '国立天文台暦計算室「日本の暦日データベース」（和暦→西暦、1582年10月15日より前はユリウス暦、以後はグレゴリオ暦）'),
  ('nihon-kiryaku-kokushitaikei-5', '国史大系 第5巻 日本紀略', '経済雑誌社 編・刊', 'https://dl.ndl.go.jp/pid/991095', '1897', '2026-12-15'::date, 'NDL「PDM」（IIIF マニフェスト 2026-12-15）', 'primary', '『日本紀略』前篇十三 桓武天皇 延暦21年五月甲戌条、387頁（経済雑誌社編『国史大系』第5巻、1897年、doi:10.11501/991095）'),
  ('odawara-city-odawara-gassen', '小田原合戦（『新・北條五代記』連載、小和田哲男）', '小田原市（広報おだわら連載の再掲）', 'https://www.city.odawara.kanagawa.jp/encycl/neohojo5/011/', '1995〜1998 の連載（ページ表示）', '2026-12-15'::date, '「著作権／編集著作権 小田原市 1995-1998」と表示。リンクと要約のみ', 'secondary', '小和田哲男「小田原合戦」（広報おだわら連載『新・北條五代記』、小田原市）'),
  ('rois-edo-post-v1-1', '江戸宿場データセット v1.1（2026年9月）', 'ROIS-DS 人文学オープンデータ共同利用センター', 'https://codh.rois.ac.jp/historical-gis/edo-post/', '2026-09', '2026-12-15'::date, 'CC BY 4.0', 'dataset', '『江戸宿場データセット』（ROIS-DS人文学オープンデータ共同利用センター作成）doi:10.20676/00000477'),
  ('rois-edo-road-v4', '江戸主要街道データセット v4（2026年8月）', 'ROIS-DS 人文学オープンデータ共同利用センター（CODH）', 'https://codh.rois.ac.jp/historical-gis/edo-road/', '2026-08（v4）。GeoPackage のテーブル名 road_codh_260731', '2026-12-15'::date, 'CC BY 4.0。表示例が指定されている（下記）。位置精度・作成方法の記載なし', 'dataset', '『江戸主要街道データセット』（ROIS-DS人文学オープンデータ共同利用センター作成）doi:10.20676/00000452。箱根区間を切り出し、改変（頂点の抜き出し・断面計算）したことを明記する'),
  ('shizuoka-bunkazai-fukasawa', 'しずおか文化財ナビ 深沢城跡', '静岡県', 'https://www.pref.shizuoka.jp/kankosports/bunkageijutsu/bunkazai/1002825/1041003/1041885/1004965/1020879.html', '県指定 1960-02-23', '2026-12-15'::date, '未確認。リンクと要約のみ', 'secondary', '静岡県「しずおか文化財ナビ 深沢城跡」'),
  ('taiheiki-14-wikisource', '太平記 巻第十四', 'Wikisource（国民文庫本、日本文学電子図書館からのインポート）', 'https://ja.wikisource.org/wiki/%E5%A4%AA%E5%B9%B3%E8%A8%98/%E5%B7%BB%E7%AC%AC%E5%8D%81%E5%9B%9B', '14世紀後半成立と推定される軍記物語', '2026-12-15'::date, '親ページ「太平記」に PD-old の表示（2026-12-15）。ただし Wikisource のページ本文は CC BY-SA 表示。本文は転載せず要約とリンクのみ', 'primary', '『太平記』巻第十四「箱根竹下合戦事」「官軍引退箱根事」（Wikisource、国民文庫本）'),
  ('townnews-456004', '企画展 戊辰箱根戦争 小田原藩×遊撃隊', 'タウンニュース 足柄版', 'https://www.townnews.co.jp/0608/2018/11/03/456004.html', '2018-11-03', '2026-12-15'::date, '報道記事。転載不可、リンクのみ', 'secondary', 'タウンニュース（2018年11月3日）'),
  ('townnews-458052', '山崎などで砲弾の応酬 箱根町郷土資料館 戊辰箱根戦争にスポット', 'タウンニュース 箱根・湯河原・真鶴版', 'https://www.townnews.co.jp/0609/2018/11/16/458052.html', '2018-11-16', '2026-12-15'::date, '報道記事。転載不可、リンクのみ', 'secondary', 'タウンニュース（2018年11月16日）「山崎などで砲弾の応酬」'),
  ('townnews-459016', '風祭や入生田も戦地に 150年前の「戦争」にスポット', 'タウンニュース 小田原・箱根・湯河原・真鶴版', 'https://www.townnews.co.jp/0607/2018/11/24/459016.html', '2018-11-24', '2026-12-15'::date, '報道記事。転載不可、リンクのみ', 'secondary', 'タウンニュース（2018年11月24日）'),
  ('umematsuron-gunsho-13', '群書類従 第拾參輯（『梅松論』所収）', '塙保己一 編、経済雑誌社', 'https://dl.ndl.go.jp/pid/1879780', '1894（明治27）。IIIF マニフェスト', '2026-12-15'::date, 'NDL「PDM」（IIIF マニフェスト 2026-12-15）', 'primary', '『梅松論』（塙保己一編『群書類従』第13輯、経済雑誌社、1894年）〇頁（doi:10.11501/1879780）')
on conflict (slug) do update set
  title = excluded.title,
  publisher = excluded.publisher,
  url = excluded.url,
  published = excluded.published,
  accessed_at = excluded.accessed_at,
  license = excluded.license,
  kind = excluded.kind,
  citation = excluded.citation;

insert into public.historical_roads (slug, scenario_id, road_slug, name, road_type, period_label, valid_from_year, valid_to_year, description, segments, publish_status)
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
  ('scenario-road-55709abdebb98a3ad449edb45456eb81', 'hakone-tokaido-higashizaka', '江戸の東海道 東坂（湯本〜箱根関所）', 'edo_highway', '江戸時代', cast(null as integer), cast(null as integer), 'この線は ROIS-DS『江戸主要街道データセット』による江戸時代の東海道の推定線です。位置の精度は公表されていません。標高は現代の国土地理院 DEM（高さ精度約5 m）による計測で、江戸時代の地形ではありません。東坂は湯本（三枚橋付近）から箱根関所跡付近までの区間で、関所〜箱根峠の約2 kmは含みません。', '[{"id":"main","certainty":"estimated","coordinates":[[139.02637,35.19313],[139.02676,35.19372],[139.02704,35.19361],[139.02891,35.19615],[139.02907,35.19735],[139.02964,35.19811],[139.02979,35.19913],[139.03089,35.20095],[139.03158,35.20116],[139.03224,35.20222],[139.03403,35.20374],[139.0345,35.20369],[139.0358,35.20405],[139.03746,35.20426],[139.03836,35.2039],[139.03906,35.20405],[139.03991,35.20375],[139.04043,35.2039],[139.04074,35.20374],[139.0415,35.20375],[139.04191,35.20384],[139.04204,35.20412],[139.04282,35.20365],[139.04377,35.20375],[139.04542,35.20285],[139.04852,35.20231],[139.05145,35.2027],[139.05338,35.20374],[139.0556,35.20565],[139.05633,35.20685],[139.05714,35.20777],[139.05736,35.20882],[139.05847,35.20875],[139.05907,35.20888],[139.05915,35.20958],[139.0598,35.20981],[139.06044,35.20949],[139.06155,35.21045],[139.06188,35.211],[139.06226,35.21119],[139.06255,35.2119],[139.06328,35.21254],[139.06384,35.21332],[139.06606,35.21383],[139.06601,35.21417],[139.06634,35.21447],[139.06566,35.21471],[139.06615,35.21575],[139.06619,35.21615],[139.06646,35.21641],[139.06917,35.21746],[139.07095,35.21868],[139.07156,35.21931],[139.07224,35.21959],[139.07325,35.2195],[139.07384,35.22006],[139.07408,35.2206],[139.0747,35.22105],[139.07635,35.22086],[139.07802,35.22146],[139.07868,35.22132],[139.08021,35.22194],[139.08113,35.22195],[139.08262,35.22239],[139.08343,35.22236],[139.08387,35.22274],[139.0844,35.22287],[139.08563,35.22275],[139.08647,35.22299],[139.08689,35.22359],[139.08794,35.22376],[139.09057,35.22495],[139.09207,35.22475],[139.09274,35.22481],[139.09326,35.22651],[139.09388,35.22716],[139.09477,35.22725],[139.09485,35.22785],[139.09526,35.22811],[139.0968,35.22812],[139.0974,35.22829],[139.09802,35.22806],[139.09884,35.22815],[139.10029,35.22878],[139.10245,35.22904],[139.10575,35.22981],[139.10856,35.23229],[139.10872,35.23263],[139.10855,35.23312],[139.10883,35.23379],[139.11012,35.23367]],"origin":{"kind":"dataset_extract","dataset":"rois-edo-road-v4","feature":"R001","vertex_range":[1741,1831]}}]'::jsonb, 'draft'),
  ('scenario-road-fe4170ce565d8f1d4e1f8c44343e4f26', 'hakone-tokaido-nishizaka', '江戸の東海道 西坂（箱根峠〜三島）', 'edo_highway', '江戸時代', cast(null as integer), cast(null as integer), 'この線は ROIS-DS『江戸主要街道データセット』による江戸時代の東海道の推定線です。位置の精度は公表されていません。標高は現代の国土地理院 DEM（高さ精度約5 m）による計測で、江戸時代の地形ではありません。西坂は箱根峠付近から三島までの区間で、関所〜箱根峠の約2 kmは含みません。', '[{"id":"main","certainty":"estimated","coordinates":[[138.9148,35.11945],[138.92359,35.12077],[138.92928,35.12263],[138.93073,35.12326],[138.93113,35.12326],[138.93223,35.12377],[138.93309,35.124],[138.93391,35.12379],[138.93481,35.12407],[138.93505,35.12396],[138.9359,35.1243],[138.9406,35.1275],[138.94246,35.12941],[138.94324,35.13087],[138.94377,35.13142],[138.94392,35.13185],[138.94444,35.13231],[138.9489,35.13405],[138.95204,35.13635],[138.95271,35.13665],[138.95375,35.13657],[138.95493,35.13606],[138.95532,35.13619],[138.95606,35.13689],[138.95827,35.13779],[138.95907,35.1378],[138.96042,35.13754],[138.96106,35.13721],[138.96258,35.13803],[138.96634,35.13952],[138.96688,35.14013],[138.96792,35.14047],[138.96966,35.14166],[138.97122,35.14331],[138.97271,35.14456],[138.97356,35.14496],[138.97402,35.14556],[138.9752,35.14619],[138.97629,35.14612],[138.97858,35.14688],[138.98175,35.14869],[138.98254,35.1489],[138.9845,35.15031],[138.98543,35.15041],[138.98571,35.15031],[138.98618,35.15064],[138.98673,35.1502],[138.98828,35.15024],[138.98909,35.1508],[138.99045,35.15103],[138.99148,35.15156],[138.99196,35.15203],[138.99264,35.15231],[138.99428,35.15378],[138.99479,35.15485],[138.99588,35.15649],[138.99591,35.15749],[138.99621,35.15763],[138.99658,35.15756],[138.9973,35.15845],[138.99755,35.1593],[138.99867,35.16075],[138.99999,35.16177],[139.00222,35.16397],[139.00203,35.16464],[139.0025,35.16607],[139.00315,35.16655],[139.00307,35.16715],[139.00321,35.1674],[139.003,35.16776],[139.00357,35.16892],[139.00488,35.16996],[139.00484,35.17015],[139.00608,35.17142],[139.00705,35.17202],[139.00709,35.17265],[139.00778,35.1729],[139.00863,35.17396],[139.00902,35.17556],[139.00927,35.17579],[139.00959,35.17582],[139.00959,35.1761],[139.01061,35.1769],[139.01074,35.17729],[139.01105,35.17757],[139.01142,35.1776],[139.01208,35.17801],[139.01302,35.17908],[139.0136,35.17943],[139.01393,35.18189],[139.01454,35.18282]],"origin":{"kind":"dataset_extract","dataset":"rois-edo-road-v4","feature":"R001","vertex_range":[1635,1725]}}]'::jsonb, 'draft')
) as input(slug, road_slug, name, road_type, period_label, valid_from_year, valid_to_year, description, segments, publish_status)
join public.scenarios as sc on sc.slug = 'hakone-gateway-to-east'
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
  publish_status = excluded.publish_status;

with expected_road_slugs(slug) as (
  select *
  from (values
    ('hakone-tokaido-higashizaka'),
    ('hakone-tokaido-nishizaka')
  ) as v(slug)
)
delete from public.historical_roads as hr
where hr.scenario_id = (select sc.id from public.scenarios as sc where sc.slug = 'hakone-gateway-to-east')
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
  ('ashigara-road-closed-802', '富士山の噴出物で足柄路が使えなくなり、箱根路が開かれる', '0802', cast(null as text), 'year', '延暦21年（五月甲戌条。干支からの逆算で5月19日）', 'ashigara-toge', '『日本紀略』は、相模国の足柄路を廃し、箱荷途を開いたと記す。富士山の焼けた砕石が道をふさいだためという。翌年に足柄路を戻す記事（OCR確認のみ）がある。日本歴史地名大系は同じ文を四月十九日条と書く', 'draft'),
  ('ishibashiyama-1180', '石橋山の戦い（頼朝が敗れる）', '1180', cast(null as text), 'year', '治承4年8月23日', 'ishibashiyama-kosenjo', '頼朝は三百騎ほどで石橋山に陣を取り、大庭景親ら三千余騎と戦って敗れ、山中に逃れた。翌24日には北条時政父子が箱根の湯坂を経て甲斐へ向かおうとし、箱根山別当の弟僧が食糧を届けたと『吾妻鏡』は記す', 'draft'),
  ('jokyu-defense-plan-1221', '鎌倉で、足柄・箱根を固める案が出る（実際の戦闘ではない）', '1221', cast(null as text), 'year', '承久3年5月19日', cast(null as text), '京から後鳥羽院の追討の動きが知らされた日の評議で、足柄・箱根の道を固めて待つ案が出た。しかし同じ条で、政子（二品）は上洛を命じ、諸国へ飛脚が出されたと『吾妻鏡』は記す。当地で戦闘があった記事は本調査では見ていない', 'draft'),
  ('hakone-takenoshita-1335', '箱根・竹之下の戦い（足利尊氏と新田義貞）', '1335', cast(null as text), 'year', '建武2年12月', 'takenoshita', '『梅松論』は、足利方が箱根に籠もった後、将軍（尊氏）が箱根山を越えて竹の下道へ出て新田・脇屋方と戦い勝ったと書く。『太平記』は、直義が箱根路を、尊氏が竹下を受け持ったとする。両書で日付・経過が違うため、日付は disputed', 'draft'),
  ('fukasawa-castle-1569-1571', '深沢城をめぐる後北条氏と武田氏の攻防', '1569', '1571', 'year', '永禄12年（築城の記事）〜元亀2年正月（開城）', 'fukasawa-castle-ato', '御殿場市は、永禄12年に後北条氏が築いた可能性が高く、元亀2年正月に武田信玄に囲まれた城主北条綱成が矢文を受けて開城したと説明する', 'draft'),
  ('odawara-siege-1590', '小田原城の包囲と開城', '1590', cast(null as text), 'year', '天正18年4月3日〜7月5日', 'odawara-castle-ato', '小田原市の解説は、包囲が4月3日に始まり、7月5日に氏直が開城して降伏したと書く', 'draft'),
  ('yamanaka-castle-fall-1590', '山中城が豊臣方の攻撃を受けて落城する', '1590', cast(null as text), 'year', '天正18年3月29日', 'yamanaka-castle-ato', '三島市は、6万7千の豊臣軍の総攻撃を受け、4千の北条勢が半日で落城したと「伝えられています」と書く。数字・時間は伝承の形', 'draft'),
  ('tokaido-route-change-by-1604', '箱根越えの本道が尾根の湯坂路から谷沿いの箱根八里に変わる', '1604', cast(null as text), 'year', '遅くとも慶長9年（1604）には変わっていたと思われる', cast(null as text), '国交省の解説は、中世の湯坂路が箱根山越えの主要道で、江戸時代に箱根八里へ変更されたが、時期・意図は確証がなく、慶長9年の一里塚・並木整備の頃には変わっていたと思われると書く。estimated', 'draft'),
  ('hakone-sekisho-1619', '箱根関所が現在地に設置されたとされる', '1619', cast(null as text), 'year', '元和5年頃', 'hakone-sekisho-ato', '箱根町の公式サイトは、現在の場所に設置されたのは元和5年（1619）頃と言われると書き、それ以前に別の古い関所があったことを伝える史料もあるとする', 'draft'),
  ('hakone-sekisho-fuda-1711', '道中奉行が箱根関所に5項目の取り調べを定める', '1711', cast(null as text), 'year', '正徳元年', 'hakone-sekisho-ato', '関所内の高札に、笠・頭巾を取らせて顔を確かめること、乗物の扉を開けさせること、出女を証文と照合することなど5項目が書かれている（公式サイトの解説）', 'draft'),
  ('boshin-hakone-1868', '戊辰箱根戦争（遊撃隊と小田原藩の戦い）', '1868', cast(null as text), 'year', '慶応4年5月（5月19日の箱根関所、26日の山崎は日付未確認）', 'yamazaki-kosenjo', '新聞記事は、館山から真鶴へ上陸した旧幕府の遊撃隊が、箱根関所で小田原藩と銃撃戦になり、翌日に小田原藩が和睦して小田原城下に入ったが、新政府側が攻める構えを見せて藩論が戻り、山崎の高台に砲台を築くなどして再び戦いになったと報じる。箱根で40人ほどの死者・行方不明者が出たとされる', 'draft')
) as input(slug, title, start_date, end_date, date_precision, japanese_date, site_slug, summary, publish_status)
join public.scenarios as sc on sc.slug = 'hakone-gateway-to-east'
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
    ('ashigara-road-closed-802'),
    ('ishibashiyama-1180'),
    ('jokyu-defense-plan-1221'),
    ('hakone-takenoshita-1335'),
    ('fukasawa-castle-1569-1571'),
    ('odawara-siege-1590'),
    ('yamanaka-castle-fall-1590'),
    ('tokaido-route-change-by-1604'),
    ('hakone-sekisho-1619'),
    ('hakone-sekisho-fuda-1711'),
    ('boshin-hakone-1868')
  ) as v(slug)
)
delete from public.historical_events as he
where he.scenario_id = (select sc.id from public.scenarios as sc where sc.slug = 'hakone-gateway-to-east')
  and not exists (
    select 1
    from expected_event_slugs as expected
    where expected.slug = he.slug
  );

with expected_site_slugs(slug) as (
  select *
  from (values
    ('asama-yama'),
    ('ashigara-toge'),
    ('ashinoko'),
    ('ashinoyu'),
    ('fukasawa-castle-ato'),
    ('gangoji-ishidatami'),
    ('hakone-jinja'),
    ('hakone-sekisho-ato'),
    ('hakone-shuku'),
    ('hakone-toge'),
    ('ishibashiyama-kosenjo'),
    ('ishigakiyama'),
    ('mishima-shuku'),
    ('mishima-taisha'),
    ('motoyamanaka'),
    ('odawara-castle-ato'),
    ('ozawa-mishima'),
    ('sanmai-bashi'),
    ('shojin-ike'),
    ('soun-ji'),
    ('takanosu-yama'),
    ('takenoshita'),
    ('unotaira'),
    ('yamanaka-castle-ato'),
    ('yamazaki-kosenjo'),
    ('yumoto')
  ) as v(slug)
),
stale_links as (
  delete from public.scenario_sites as ss
  where ss.scenario_id = (select sc.id from public.scenarios as sc where sc.slug = 'hakone-gateway-to-east')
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
      and ss.scenario_id <> (select sc.id from public.scenarios as sc where sc.slug = 'hakone-gateway-to-east')
  )
  and not exists (
    select 1
    from public.historical_events as he
    where he.site_id = hs.id
  );

insert into public.scenario_steps (slug, scenario_id, seq, event_id, display_year, camera, chapter_slug, chapter)
select input.slug, sc.id, input.seq, he.id, input.display_year, input.camera, input.chapter_slug, input.chapter
from (values
  ('scenario-step-2ed53bb7d11734113954994b8b542362', 1, 'ashigara-road-closed-802', 802, '{"center":[139.02,35.27],"zoom":11,"pitch":0,"bearing":0}'::jsonb, 'ashigara-road', '{"title":"足柄道と東西交通","question":"古代、人々は箱根をどう越えたのか。","narrative":{"terrain":"足柄峠の代表点は標高約747 m、箱根峠は約849 m。どちらも現代の国土地理院の DEM（DEM10B、高さ精度約5 m）による値で、古代の地形ではない。足柄峠は神奈川県と静岡県の境の峠で、箱根峠の北約13 km にある。","evidence":"『日本紀略』延暦21年（802）の条に、相模国の足柄路を廃して箱荷途（箱根路）を開いたとある。富士山の焼けた砕石が道をふさいだためと書く。箱根ジオパークは、足柄道が奈良・平安の官道で、富士山の噴火で通れなくなった間は箱根道が整備されて1年ほど使われたと説明する。","interpretation":"足柄道は、古代から関東の入口として使われた道とされる。一方、足柄路を廃した記事の月日は、国史大系（五月）と日本歴史地名大系（四月十九日）で食い違う。箱根路が後の湯坂道・東海道とどうつながるかは、本調査では確認できなかった。線は引かない。足柄峠と竹之下の点だけで示す。"},"layer_ids":["hillshade","elevation-tint","sites"],"terrain_mode":"2d","profile_slugs":[]}'::jsonb),
  ('scenario-step-7cd23dce481052948366c5fc9557067e', 2, 'ishibashiyama-1180', 1180, '{"center":[139.09,35.22],"zoom":12,"pitch":0,"bearing":0}'::jsonb, 'ishibashiyama-1180', '{"title":"1180年 石橋山の戦いと頼朝","question":"頼朝は、なぜ箱根の山に逃れたのか。","narrative":{"terrain":"石橋山古戦場の代表点は標高約61 m、箱根神社の代表点は約765 m。海に近い低地から箱根の外輪山へ、数 km で約700 m 上がる。現代の DEM（高さ精度約5 m）による値。","evidence":"『吾妻鏡』治承4年8月23日条は、頼朝が三百騎ほどで石橋山に陣を取り、大庭景親ら三千余騎と戦って敗れ、杉山の中へ逃れたと記す。24日条には、北条時政父子が箱根の湯坂を経て甲斐へ向かおうとした話と、箱根山別当行実の弟僧永実が食糧を届けた話が出る。","interpretation":"山中に逃れた頼朝を箱根権現の僧が助けたことは、後の箱根権現への信仰につながる話として伝えられる（この点は箱根町の解説）。24日条の「湯坂」は、日本歴史地名大系が湯坂路が平安末期には成立していた根拠にしている。ただし、条文だけでは湯坂がどの道筋かは決まらない。戦闘の位置・範囲は代表点でしか示せない。"},"layer_ids":["hillshade","sites"],"terrain_mode":"2d","profile_slugs":[]}'::jsonb),
  ('scenario-step-54f57def8a1da0aada62d4fead3bfd0f', 3, 'jokyu-defense-plan-1221', 1221, '{"center":[139.02,35.26],"zoom":11.5,"pitch":0,"bearing":0}'::jsonb, 'jokyu-defense-plan-1221', '{"title":"1221年 承久の乱 ― 足柄・箱根を固める案","question":"鎌倉の幕府は、京の軍を箱根・足柄で迎え撃とうとしたのか。","narrative":{"terrain":"足柄峠の代表点は標高約747 m、箱根峠は約849 m。2つの峠は直線で約13 km 離れている。現代の DEM による値で、当時の地形ではない。","evidence":"『吾妻鏡』承久3年5月19日条は、京から後鳥羽院が人を集めているという知らせが届いた日の評議の様子を書く。幕府の中枢の人々が集まって意見が分かれ、足柄と箱根の両方の道を固めて待つという案が出たと記す。これに対し大官令（大江広元）は、関を守って日を重ねるのは敗北のもとだと述べ、早く軍勢を京へ出すべきだとした。政子（二品）は、安保実光ら武蔵の勢を待って速やかに上洛するよう命じた。","interpretation":"足柄・箱根を固める案は案として出ただけで、実際に当地で戦闘があった記録は、本調査では見ていない。この章は「防衛案」と「実際の戦闘」を区別して見せる。『吾妻鏡』は鎌倉幕府側が後に編んだ書で、評議の内容は編者の整理を経ている。点は峠の代表点で、防衛線の位置を示すものではない。"},"layer_ids":["hillshade","sites"],"terrain_mode":"2d","profile_slugs":[]}'::jsonb),
  ('scenario-step-20a9e318472e2121d2cd1e985acf9d66', 4, 'hakone-takenoshita-1335', 1335, '{"center":[139.01,35.26],"zoom":11.5,"pitch":55,"bearing":20}'::jsonb, 'hakone-takenoshita-1335', '{"title":"1335年 箱根・竹之下の戦い","question":"尊氏は、なぜ箱根と竹之下の二手に分かれて戦ったのか。","narrative":{"terrain":"竹之下の地名の点は標高約500 m、箱根峠の代表点は約849 m、足柄峠は約747 m。小田原〜芦ノ湖の断面（全長約15.2 km）は、38 m から約1,031 m まで上がる。現代の DEM（高さ精度約5 m）による計測で、当時の地形ではない。","evidence":"建武2年12月はユリウス暦では1336年1月にあたる。『梅松論』は、建武2年12月、足利方が箱根に籠もった後、将軍（尊氏）が8日に鎌倉を出て、10日の夜に竹の下道へ向かったと書く。足柄の明神の南の野で新田・脇屋の軍と戦い、坂の本の戦いに勝ち、藍沢原まで攻めたという。『太平記』は、12月11日に手分けして、直義が箱根路を、尊氏が竹下へ向かったとし、12日の午の刻に戦いが始まったと書く。竹下では中務卿親王の側が戦いに敗れ、これを聞いた箱根の軍も退いたとする。","interpretation":"両書とも軍記・史論で、足利方・新田方のどちらかの立場で書かれている。日付と経過が違うので、日付は日単位で示さない。この戦いの後、新田軍は京へ引き、尊氏は上洛して、南北朝の対立につながる。「箱根の関所が防衛線だった」という一般的な理解は、この章の史料からは確認できない。行軍経路や戦闘の手順は再現しない（点は地名と峠の代表点）。"},"layer_ids":["hillshade","elevation-tint","sites"],"terrain_mode":"3d","profile_slugs":["hakone-ew"]}'::jsonb),
  ('scenario-step-42cf8676e616795beafcfb1021069c6b', 5, 'fukasawa-castle-1569-1571', 1569, '{"center":[138.98,35.3],"zoom":12,"pitch":45,"bearing":0}'::jsonb, 'fukasawa-takeda-hojo-1569', '{"title":"1569〜1571年 武田氏と後北条氏の攻防","question":"足柄の境目の城は、なぜ取り合いになったのか。","narrative":{"terrain":"深沢城跡の代表点は標高約410 m、足柄峠は約747 m、竹之下は約500 m。現代の DEM（高さ精度約5 m）による値。","evidence":"御殿場市は、後北条氏の史料に永禄12年（1569）に「深沢と号す新地」という記述があり、同年に後北条氏が築城した可能性が高いと説明する。この城は、中世以前の東海道に面し、竹之下にも近い境目の城として、武田氏との間で攻防を繰り返した。元亀2年（1571）正月、武田信玄に包囲された城主北条綱成は、矢文を受けて開城した。","interpretation":"江戸時代の地誌は今川氏の築城とするが、市は確かな証拠はないと書く。この章で確認できたのは深沢城に関する市・県の解説までで、他の攻防（信玄の小田原への侵攻など）は本調査では確認していない。章に含めない。"},"layer_ids":["hillshade","elevation-tint","sites"],"terrain_mode":"3d","profile_slugs":[]}'::jsonb),
  ('scenario-step-fb4f0c46301cb2d7b7581949fa182ef0', 6, 'yamanaka-castle-fall-1590', 1590, '{"center":[139.05,35.2],"zoom":11.5,"pitch":55,"bearing":-20}'::jsonb, 'yamanaka-castle-1590', '{"title":"1590年 山中城と小田原征伐","question":"後北条氏は、なぜ箱根の西に山城を築いたのか。","narrative":{"terrain":"山中城跡の代表点は標高約558 m（三島市は標高580 m と書く）、小田原城跡は約23 m、石垣山は約261 m、早雲寺は約120 m。小田原〜芦ノ湖の断面は、38 m から約1,031 m まで上がる。現代の DEM（高さ精度約5 m）による計測で、当時の地形ではない。","evidence":"三島市は、山中城が天文〜永禄年間に後北条氏が築いた番城で、小田原の西の防御の要だったと説明する。天正18年（1590）3月29日、6万7千の豊臣軍の総攻撃を受け、4千の北条勢が半日で落城したと「伝えられている」と書く。小田原市は、小田原城の包囲が4月3日に始まり、7月5日に氏直が開城したと説明し、秀吉が笠懸山に対の城を築かせて本陣にしたと書く。箱根町は、秀吉が湯本の早雲寺に本陣を構えたと説明する。","interpretation":"山中城の兵数・時間は伝承の形で、一次史料（『渡辺水庵覚書』など）は未確認。三島市は、北条氏が尾根道を城に取り込んだと書き、その道は江戸の東海道とほぼ重なる尾根道と説明する（鎌倉〜室町期に開かれた）。江戸の東海道の線（A2）と山中城跡は 271 m の近さにあるが、1590年の道筋と江戸の線は同一とは扱わない。"},"layer_ids":["hillshade","elevation-tint","sites"],"terrain_mode":"3d","profile_slugs":["hakone-ew"]}'::jsonb),
  ('scenario-step-ca20fc0ad1611ba91a7076e3338b534b', 7, 'hakone-sekisho-1619', 1619, '{"center":[139.03,35.17],"zoom":11.5,"pitch":60,"bearing":-30}'::jsonb, 'tokaido-hakone-sekisho', '{"title":"江戸時代の東海道と箱根関所","question":"江戸幕府は、なぜ箱根の山と湖のほとりに関所を置いたのか。","narrative":{"terrain":"東坂（湯本〜箱根関所）は約10.4 km で、標高約92 m から約736 m まで上がる。途中の最高点は約806 m。西坂（箱根峠〜三島）は約12.7 km で、約852 m から約21 m まで下る。平均勾配は東坂が約6.2%、西坂が約6.6%。関所は芦ノ湖の南東岸（約742 m）にある。現代の DEM（高さ精度約5 m）による計測で、江戸時代の地形ではない。東坂と西坂は起点・終点が違う区間の比較。","evidence":"箱根町の公式サイトは、関所が現在地に置かれたのは元和5年（1619）頃と言われ、それ以前に別の古い関所があったことを伝える史料もあると書く。関所の高札には、正徳元年（1711）の5項目の取り調べ内容があり、出女の厳しい検査などが定められていた。三島市の石畳整備事業の調査では、旧街道の遺構が、ROIS-DS の線から 1〜43 m の位置で確認されている。","interpretation":"国交省は、中世には尾根の湯坂路が主要道で、江戸時代に谷沿いの箱根八里へ変わったが、時期・意図は確証がなく、慶長9年（1604）には変わっていたと思われると書く。湯坂路の主要な点（芦之湯、浅間山など）は江戸の東海道の線から1.1〜1.9 km 離れている。異なる時代の道は別の道として示す。江戸時代の道筋のどの時点かは、ROIS-DS の線からは分からない。"},"layer_ids":["hillshade","elevation-tint","sites","historical-roads"],"terrain_mode":"3d","profile_slugs":["hakone-tokaido-higashizaka-profile","hakone-tokaido-nishizaka-profile"],"profile_view":"compare","road_slugs":["hakone-tokaido-higashizaka","hakone-tokaido-nishizaka"]}'::jsonb),
  ('scenario-step-c21525acf5cee8c7980d55b71f5d3fae', 8, 'boshin-hakone-1868', 1868, '{"center":[139.09,35.22],"zoom":12,"pitch":45,"bearing":0}'::jsonb, 'boshin-hakone-1868', '{"title":"1868年 戊辰箱根戦争","question":"幕府がなくなった後の箱根で、なぜ戦いが起きたのか。","narrative":{"terrain":"山崎の代表点は標高約63 m、湯本三枚橋は約114 m、箱根関跡は約742 m。湯本から関所まで、江戸の東海道の東坂で約10.4 km を約640 m 上がる。現代の DEM（高さ精度約5 m）による値。","evidence":"新聞は、箱根町郷土資料館の企画展を紹介し、1868年（慶応4年）、江戸城開城後に旧幕府軍を抜けた遊撃隊が、館山から海路で真鶴に上陸し、伊豆・御殿場を回って沼津から江戸へ進軍しようとしたと報じる。新政府側についた小田原藩は通過を断ったが失敗し、箱根関所で銃撃戦になった。翌日には小田原藩が和睦して遊撃隊は小田原城下に入ったが、新政府側が攻める構えを見せたため藩論が戻り、山崎の高台に砲台を築くなどして再び戦いになった。箱根で40人ほどの死者・行方不明者が出たと報じる。","interpretation":"本章の根拠は、新聞記事（二次）と文化遺産オンラインの絵葉書の解説にとどまる。『復古記』などの一次史料は開けなかったので、日付は「慶応4年5月」までとし、個人サイトにある5月19日・26日・27日は採らない。公開前に一次史料または小田原市史・箱根町の資料で確認する必要がある。"},"layer_ids":["hillshade","sites"],"terrain_mode":"2d","profile_slugs":[]}'::jsonb)
) as input(slug, seq, event_slug, display_year, camera, chapter_slug, chapter)
join public.scenarios as sc on sc.slug = 'hakone-gateway-to-east'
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
    ('scenario-step-2ed53bb7d11734113954994b8b542362'),
    ('scenario-step-7cd23dce481052948366c5fc9557067e'),
    ('scenario-step-54f57def8a1da0aada62d4fead3bfd0f'),
    ('scenario-step-20a9e318472e2121d2cd1e985acf9d66'),
    ('scenario-step-42cf8676e616795beafcfb1021069c6b'),
    ('scenario-step-fb4f0c46301cb2d7b7581949fa182ef0'),
    ('scenario-step-ca20fc0ad1611ba91a7076e3338b534b'),
    ('scenario-step-c21525acf5cee8c7980d55b71f5d3fae')
  ) as v(slug)
)
delete from public.scenario_steps as st
where st.scenario_id = (select sc.id from public.scenarios as sc where sc.slug = 'hakone-gateway-to-east')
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
  ('feature-source-c80660a7b3726e68eab383146209e1eb', 'event', 'ashigara-road-closed-802', 'kotobank-nihon-rekishi-chimei-taikei', 'date', '「湯坂路」の項目', '日本歴史地名大系は同じ記事を「延暦21年四月十九日条」と書く。国史大系の五月甲戌条と月が食い違う', 'disputed', 'interpretation', cast(null as text)),
  ('feature-source-eb9cb70f5fe4213d9ebd52273fa3d028', 'event', 'ashigara-road-closed-802', 'mishima-heian-kamakura-kodo', 'content', '本文', '三島市は、延暦21年（802）正月に富士山が噴火し、足柄路が塞がり、代わりに箱根路が開かれ、翌年に足柄路は復旧したと説明する', 'estimated', 'interpretation', cast(null as text)),
  ('feature-source-15ce3251901393e7f462decdc9c93440', 'event', 'ashigara-road-closed-802', 'naoj-koyomi-caldb', 'date', '延暦21年5月の日の干支', '延暦21年5月19日の日の干支は甲戌（ユリウス暦 802-06-22）。5月5日が庚申、5月1日が丙辰。条文の「庚申」「甲戌」はこれで5月5日・19日に当たる。条文に日の数字は無く、干支からの逆算', 'estimated', 'historical_fact', cast(null as text)),
  ('feature-source-1b92edfbc22fc2ca30a835281d4480d2', 'event', 'ashigara-road-closed-802', 'nihon-kiryaku-kokushitaikei-5', 'content', '前篇十三 桓武天皇 延暦21年、五月甲戌条、387頁（コマ202）', '相模国の足柄路を廃し、箱荷途（箱根路）を開いた。富士山の焼けた砕石が道をふさいだためと書く', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-9e00a06d44bb70957bb90650d3c7bf38', 'event', 'ashigara-road-closed-802', 'nihon-kiryaku-kokushitaikei-5', 'content', '延暦22年条（コマ204付近）', '足柄の旧路を復した記事（OCR で「復足柄旧路」。頁は未確認）', 'estimated', 'historical_fact', cast(null as text)),
  ('feature-source-ac1cd449f48c0fb46ca2e47cc9d10760', 'event', 'boshin-hakone-1868', 'edo-rekishi-sagami-chronology', 'date', '年表（慶応4年）', '年表は「5月19日 遊撃隊と箱根関所を警護する小田原藩兵が戦闘」と書く。個人サイトで、一次史料の確認はできていない', 'estimated', 'historical_fact', cast(null as text)),
  ('feature-source-59cb58d989ec35df3f5882185a39b6d9', 'event', 'boshin-hakone-1868', 'kazusa-yugeki-hayashi', 'date', '本文', '26日の山崎の戦いの後、27日に箱根宿で掃討があったと書く。個人サイトで、一次史料の確認はできていない', 'estimated', 'historical_fact', cast(null as text)),
  ('feature-source-6af22dd51177ada1787aecb48f1de23b', 'event', 'boshin-hakone-1868', 'naoj-koyomi-caldb', 'date', '慶応4年5月19日・26日・27日', '慶応4年5月19日はグレゴリオ暦 1868-07-08、26日は 07-15、27日は 07-16（暦の換算値。出来事の日付そのものは未確認）', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-332304bd4aa6f0e4df7457178173e672', 'event', 'boshin-hakone-1868', 'townnews-456004', 'date', '本文', '戊辰箱根戦争は1868年5月に起きた。企画展は当時の地図、砲弾、写真、古文書で振り返る', 'estimated', 'historical_fact', cast(null as text)),
  ('feature-source-a85dafff2a328d1f94ed853571994390', 'event', 'boshin-hakone-1868', 'townnews-458052', 'content', '本文', '1868年（慶応4年）、館山から真鶴に上陸した遊撃隊が、箱根関所で小田原藩と銃撃戦になり、翌日小田原藩が和睦して、のち新政府側に戻り、山崎などで再び戦った。箱根で40人ほどの死者・行方不明者', 'estimated', 'historical_fact', cast(null as text)),
  ('feature-source-8c0154519e577a23bbc6dab4dd506ad3', 'event', 'boshin-hakone-1868', 'townnews-459016', 'content', '本文', '風祭や入生田も戦地になった。箱根関所での銃撃戦の翌日に小田原藩は藩論を佐幕に変えて和睦した', 'estimated', 'historical_fact', cast(null as text)),
  ('feature-source-2298e0cc8169f4bf27230a5ac88b0560', 'event', 'fukasawa-castle-1569-1571', 'gotemba-fukasawa', 'date', '本文', '後北条氏の史料に永禄12年（1569）に「深沢と号す新地」の記述があり、同年に築城された可能性が高い。元亀2年（1571）正月、武田信玄に包囲された北条綱成は矢文を受けて開城した', 'estimated', 'historical_fact', cast(null as text)),
  ('feature-source-38f09c084af49e8d5c301aceaea29c9c', 'event', 'hakone-sekisho-fuda-1711', 'hakone-sekisho-official', 'content', '関所書庫「関所の役割」', '関所の高札に、正徳元年（1711）の道中奉行による5項目の取り調べが記されている（笠・頭巾を取る、乗物の扉を開ける、出女は証文と照合する、など）', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-aaf4cb95c842c71cc6aa4ddc7b364d60', 'event', 'hakone-takenoshita-1335', 'naoj-koyomi-caldb', 'date', '建武2年12月8日〜12日', '建武2年12月8日はユリウス暦 1336-01-21、10日は 01-23、11日は 01-24、12日は 01-25。建武2年12月は西暦では1336年に入る', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-39c5dd5051e8da6889c526ff719d15d0', 'event', 'hakone-takenoshita-1335', 'taiheiki-14-wikisource', 'content', '巻第十四 108「箱根竹下合戦事」', '12月11日に手分けして、直義が箱根路を、尊氏が竹下へ向かい、12日午刻に開戦した。尊氏の勢は18万騎、直義は6万騎とあり、数字は軍記の誇張を含む', 'estimated', 'tradition', cast(null as text)),
  ('feature-source-68351a0bc1f10ad793d94538766cebe9', 'event', 'hakone-takenoshita-1335', 'taiheiki-14-wikisource', 'content', '巻第十四 109「官軍引退箱根事」', '竹下で敗れた知らせが箱根に届き、新田軍は箱根から退き、天竜川まで進んだと書く', 'estimated', 'tradition', cast(null as text)),
  ('feature-source-4b6cb46010f6e5f5c05352b9a14efa0c', 'event', 'hakone-takenoshita-1335', 'umematsuron-gunsho-13', 'content', '160〜161頁（コマ85）', '13日、足利方は竹の下・佐野山・伊豆の国府の戦いに勝ち、足柄・箱根の両大将が一手になって進んだと書く（161頁）', 'estimated', 'historical_fact', cast(null as text)),
  ('feature-source-408ad89c152fd9482e3cebcf994ae135', 'event', 'hakone-takenoshita-1335', 'umematsuron-gunsho-13', 'content', '160頁（コマ85）', '12月8日に鎌倉を出て、10日の夜に竹の下道へ向かい、足柄の明神の南の野で新田・脇屋の軍と対した。坂の本で戦い、藍沢原まで攻めたと書く', 'estimated', 'historical_fact', cast(null as text)),
  ('feature-source-f2e0635d98e044ef4432bc5bfe3df26e', 'event', 'hakone-takenoshita-1335', 'umematsuron-gunsho-13', 'date', '160頁／『太平記』巻第十四', '開戦の日付が『梅松論』（10日の夜から）と『太平記』（12日午刻）で異なる。どちらの本文も後世の軍記・史論で、諸本差は未確認', 'disputed', 'interpretation', cast(null as text)),
  ('feature-source-940a273ce8bb937ecd5d30d81723f500', 'event', 'hakone-takenoshita-1335', 'umematsuron-gunsho-13', 'content', '群書類従第13輯 159頁（コマ84）', '建武2年12月、手越河原の戦いの後、足利方の「御所」は箱根に引き籠もり、水呑（地名）を堀切って要害とした。「御所」が誰を指すかの同定は本調査では確認していない（一般には直義とされるが未確認）。『梅松論』161頁にも「箱根の籠り」の語が出る', 'estimated', 'historical_fact', cast(null as text)),
  ('feature-source-a46ee3da5320daede51d5f7c9c549700', 'event', 'ishibashiyama-1180', 'azuma-kokushitaikei-4', 'content', '巻1 治承4年8月23日条、24〜25頁（コマ15。画像は未目視、前後のコマから推定）', '頼朝は三百騎ほどで石橋山に陣を取り、大庭景親ら三千余騎と戦って敗れ、杉山の中へ逃れた', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-f83d48f63c2828f508987aa5dd2c8815', 'event', 'ishibashiyama-1180', 'azuma-kokushitaikei-4', 'content', '巻1 治承4年8月24日条、26頁（コマ16）', '北条時政父子は箱根の湯坂を経て甲斐へ向かおうとした（「経筥根湯坂欲赴甲斐国」）。また箱根山別当行実が、弟の永実に食糧を持たせて頼朝を訪ねさせた', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-a3b376cc882327c7d692c3a306d3daa7', 'event', 'ishibashiyama-1180', 'kotobank-nihon-rekishi-chimei-taikei', 'content', '「湯坂路」の項目', '日本歴史地名大系は、24日条の記事を、湯坂路が平安末期には成立していた根拠とする', 'estimated', 'interpretation', cast(null as text)),
  ('feature-source-89504333964e84632ba52dd3eb9a83a3', 'event', 'ishibashiyama-1180', 'naoj-koyomi-caldb', 'date', '治承4年8月23日・24日', '治承4年8月23日はユリウス暦 1180-09-14（癸卯）、24日は 09-15（甲辰）。『吾妻鏡』の干支と一致', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-9d4cd6b2daa8ffaab162e354f4a30feb', 'event', 'jokyu-defense-plan-1221', 'azuma-kokushitaikei-4', 'content', '巻25', '当地での戦闘の記事は見ていない。防衛案は案として出たにとどまる', 'estimated', 'interpretation', cast(null as text)),
  ('feature-source-684d4dffdc48c16ee2b45645f264e012', 'event', 'jokyu-defense-plan-1221', 'azuma-kokushitaikei-4', 'content', '巻25 の編纂', '『吾妻鏡』は鎌倉幕府側が後に編んだ書で、評議の内容は編者の整理を経ている', 'estimated', 'interpretation', cast(null as text)),
  ('feature-source-240a0dd5c2672577da1ab3e0013b1c25', 'event', 'jokyu-defense-plan-1221', 'azuma-kokushitaikei-4', 'content', '巻25 承久3年5月19日条、804〜805頁（コマ406）', '京の院が人を集めているという知らせがあった日、評議の中で、足柄・箱根の両方の道を固めて待つ案が出た', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-3f78b1cf3d6139c7b8f11e913ebab9ad', 'event', 'jokyu-defense-plan-1221', 'azuma-kokushitaikei-4', 'content', '巻25 承久3年5月19日条、804〜805頁（コマ406）', '大官令（覚阿）は、関を守って日を重ねるのは敗北の原因になるとして、早く軍勢を京へ出すよう述べ、政子（二品）は、武蔵の勢を待って速やかに上洛するよう命じた', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-c0f8cfce2267f911a6280bd1d002923b', 'event', 'jokyu-defense-plan-1221', 'azuma-kokushitaikei-4', 'content', '巻25 承久3年5月19日条の末尾（廿日条の前）、804〜805頁（コマ406）', '同じ条で、諸国へ飛脚を出して一族の上洛を命じたと書く', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-08a3c263728782cf0853d7dcd826771b', 'event', 'jokyu-defense-plan-1221', 'naoj-koyomi-caldb', 'date', '承久3年5月19日', '承久3年5月19日はユリウス暦 1221-06-10、日の干支は壬寅。『吾妻鏡』の「十九日壬寅」と一致', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-d0d884d52adf53049ae3c6e3b524731f', 'event', 'odawara-siege-1590', 'odawara-city-odawara-gassen', 'date', '本文', '小田原城包囲は天正18年4月3日に始まり、7月5日に氏直が開城した。秀吉は笠懸山に対の城を築かせ本陣にした', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-d73b6cf82445bddefde2c39d974bae30', 'event', 'tokaido-route-change-by-1604', 'ktr-yokohama-tokaido-qa8', 'date', '本文', '箱根越えの本道が湯坂路から箱根八里に変わった時期・意図は確証がなく、遅くとも慶長9年（1604）には変わっていたと思われる', 'estimated', 'interpretation', cast(null as text)),
  ('feature-source-bfed6a68964741b217a5abec83db1b5a', 'event', 'yamanaka-castle-fall-1590', 'mishima-yamanaka-castle', 'content', '本文', '山中城は天文〜永禄年間に後北条氏が築いた番城。天正18年（1590）3月29日、6万7千の豊臣軍の総攻撃を受け、4千の北条勢が半日で落城したと「伝えられている」。国史跡（1934年指定）', 'estimated', 'tradition', cast(null as text)),
  ('feature-source-ba7025a16e409602e5633ab39edb8bb3', 'event', 'yamanaka-castle-fall-1590', 'naoj-koyomi-caldb', 'date', '天正18年3月29日', '天正18年3月29日はグレゴリオ暦 1590-05-03', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-cbc46cc571026e2410443c13da6e62b3', 'road', 'hakone-tokaido-higashizaka', 'bunka-online-hakone-kyukaido', 'content', '解説', '箱根旧街道は国史跡。石畳と並み木を伴う街道部分（箱根町）に、畑宿の石畳・一里塚、函南町、三島市の街道部分が追加指定された', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-5601d61e97457adcd523b9b50a052049', 'road', 'hakone-tokaido-higashizaka', 'bunka-rekishinomichi-28', 'content', '概要欄', '箱根旧街道は近世に開かれた道で、湯本から須雲川沿いの谷筋を通り芦ノ湖畔に至る。中世までは別ルートの足柄道が主に利用され、江戸時代にこの道筋が東海道として整備された', 'estimated', 'interpretation', cast(null as text)),
  ('feature-source-617ac19f94bca5ffa4272a84f702106f', 'road', 'hakone-tokaido-higashizaka', 'gsi-dem10b', 'location', '断面計算', '東坂の標高は約92 m→736 m、距離約10.4 km、最高約806 m。西坂（HC-65）と合わせて断面にする', 'confirmed', 'geographic_observation', 'hakone-tokaido-higashizaka-profile'),
  ('feature-source-817182f14817b6fd71c878907c2903fe', 'road', 'hakone-tokaido-higashizaka', 'rois-edo-road-v4', 'location', 'R001 の頂点1741〜1831', '東坂区間（湯本〜箱根関所）の線の出どころ。91頂点、約10.4 km', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-3d9186bef7bfeea87673a5791b283fe3', 'road', 'hakone-tokaido-higashizaka', 'rois-edo-road-v4', 'date', '全体', '線は江戸時代のどの時点かを特定していない（付け替えは表現されない）', 'confirmed', 'interpretation', cast(null as text)),
  ('feature-source-fbfd35c828f14d06ed7c156bc3164e33', 'road', 'hakone-tokaido-higashizaka', 'rois-edo-road-v4', 'content', '区間全体', 'R001 の位置精度・作成方法は公表されていない。参考資料に旧版地形図、迅速測図、天保国絵図、各県の歴史の道調査報告書などが挙がるが、区間ごとの典拠は無い', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-1ea2950a835b699eb5c2204e16569a6d', 'road', 'hakone-tokaido-nishizaka', 'gsi-dem10b', 'location', '断面計算', '西坂の標高は約852 m→21 m、距離約12.7 km、最高約854 m', 'confirmed', 'geographic_observation', 'hakone-tokaido-nishizaka-profile'),
  ('feature-source-fe4d2e8f26ec34da81a2cf7b5ba479b2', 'road', 'hakone-tokaido-nishizaka', 'rois-edo-road-v4', 'location', 'R001 の頂点1635〜1725', '西坂区間（箱根峠〜三島）の線の出どころ。91頂点、約12.7 km', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-dc63cedbaa4a5251175d7cf39bb9d496', 'site', 'ashigara-toge', 'gsi-address-search', 'location', '検索語「足柄峠」', '峠の代表点の座標は 139.012097942, 35.319742683', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-69b338136698a8a79dccae51d3739b78', 'site', 'ashigara-toge', 'gsi-address-search', 'location', '検索語「足柄峠」', '峠の代表点の座標は 139.012097942, 35.319742683', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-6112855bca8ee0c71c6b2cdd9107f263', 'site', 'ashigara-toge', 'gsi-dem10b', 'location', 'z14 テキストタイル、双一次補間', '足柄峠の代表点の標高は約747 m（高さ精度約5 m）', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-1055b609a994ad42c0b3abecd2922542', 'site', 'ashigara-toge', 'hakone-geopark-ashigara', 'content', '本文', '足柄道は奈良・平安の官道で、足柄峠は箱根峠より古くから交通の要衝。延暦の噴火で足柄道が通れなくなった間、迂回路の箱根道が1年ほど使われた', 'estimated', 'interpretation', cast(null as text)),
  ('feature-source-9c4b3d34148b00f429d9c952c4c949e6', 'site', 'ashinoko', 'gsi-address-search', 'location', '検索語「芦ノ湖」', '湖の代表点の座標は 139.002453635, 35.210422098', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-b4d30ac30a79c516f1b9e5002b3797f0', 'site', 'ashinoyu', 'rois-edo-road-v4', 'location', 'R001 の最近接', '芦之湯の代表点は R001 から約1.7 km（線分まで1,736 m）離れる。湯坂道（芦之湯を通る）と R001 は同じ道ではない', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-5fcb1581c5a10e55c4c45935f06373fc', 'site', 'fukasawa-castle-ato', 'shizuoka-bunkazai-fukasawa', 'content', '本文', '深沢城跡は静岡県指定史跡（1960年2月23日）。抜川と馬伏川の合流点にある平城で、東西約300 m、南北約400 m', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-ece2dd10deead0f90c7878146caec049', 'site', 'gangoji-ishidatami', 'nabunken-hakone-ishidatami-1999', 'location', '遺跡抄録 本内順位2（願合寺地区）', '経緯度（世界測地系）は 138.996611, 35.157611（秒単位）。主な遺構は旧街道・石橋、時代は近世・近代、調査は1995年10月〜1996年1月', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-40efb109739a5036e6c65680d6373147', 'site', 'gangoji-ishidatami', 'rois-edo-road-v4', 'location', 'R001 頂点1693付近', '願合寺地区の経緯度から R001 の線分まで 0.8 m。笹原 9.5 m、腰巻 43 m、上長坂 10.7 m、浅間平 9.1 m', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-2076ecaf0d347fb75d2eea9207a08129', 'site', 'hakone-jinja', 'gsi-address-search', 'location', '検索語「箱根神社」', '箱根神社の代表点の座標は 139.025551040, 35.204648992', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-b65ea98dd1fe2e81ae4e3898a1bcb35b', 'site', 'hakone-jinja', 'hakone-town-yusaka-kids', 'content', '本文', '湯坂道は源頼朝の箱根権現への参詣道として整備されたと箱根町は説明する', 'estimated', 'interpretation', cast(null as text)),
  ('feature-source-0eead4afead5c0bdf72d83287af5b6dd', 'site', 'hakone-sekisho-ato', 'bunka-online-hakone-seki-ato', 'content', '解説', '箱根関跡は国史跡（大正11年3月8日指定）。江戸幕府が最初の関所を設けた跡で、礎石・石垣が残る', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-8562bd08c535d08f23c75c6b993d1d12', 'site', 'hakone-sekisho-ato', 'hakone-sekisho-official', 'date', '関所書庫「関所の設置」', '関所が現在の場所に設置されたのは元和5年（1619）頃と言われる。それ以前の関所を伝える史料もあり、移設が元和5年と考える説もある。6か所の関所の中で、東海道本道を監視する箱根関所の成立は他より遅れると書く', 'estimated', 'interpretation', cast(null as text)),
  ('feature-source-c98fbd021fbb3007f8881bbfc271a237', 'site', 'hakone-shuku', 'rois-edo-post-v1-1', 'location', 'R001-011（箱根）、R001-012（三島）', '箱根宿の代表点は 139.026355, 35.1904464、三島宿は 138.9145094, 35.1194394', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-d06adc925ca9fa101f2907eeb85a1683', 'site', 'hakone-toge', 'gsi-address-search', 'location', '検索語「箱根峠」', '箱根峠の代表点の座標は 139.014103558, 35.182434823', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-25e2c2e2f02152c2c2d1bdf667bb359b', 'site', 'hakone-toge', 'gsi-dem10b', 'location', 'z14 テキストタイル、双一次補間', '箱根峠の代表点の標高は約849 m', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-aa74da50ca259c493d4ced968b162ac0', 'site', 'hakone-toge', 'rois-edo-road-v4', 'location', 'R001 の線分 1724〜1725', '箱根峠の代表点から R001 の線分まで 15 m', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-38769d9fd34a334b97c56eb06b4aa35b', 'site', 'ishibashiyama-kosenjo', 'azuma-kokushitaikei-4', 'location', '巻1 治承4年8月23日条', '戦場の位置を「相模国石橋山」と書く。範囲・地点は書かない', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-530d27465734b490a842d9ac5e2493b3', 'site', 'ishibashiyama-kosenjo', 'gsi-address-search', 'location', '検索語「石橋山」', '「石橋山古戦場」の代表点の座標は 139.139812222, 35.220826889', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-ba1ef193cb0b0f26999071082e83246e', 'site', 'sanmai-bashi', 'gsi-address-search', 'location', '検索語「三枚橋」', '三枚橋の地名の代表点の座標は 139.1102944, 35.23417222（箱根町）', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-7487a2fd677d85351e6573e706fa2d92', 'site', 'shojin-ike', 'hakone-town-bunkazai-list', 'content', '一覧', '元箱根石仏群は国指定史跡（昭和16年10月3日）。箱根旧街道は国指定史跡（昭和35年9月22日）', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-7182986eb64466a5a3ab6f0ce31bbdb8', 'site', 'shojin-ike', 'hakone-town-yusaka-kids', 'content', '本文', '湯坂道沿いの精進池のほとりに、旅人が救いを求めて多くの地蔵や石塔を建て、現在は国の文化財になっている', 'estimated', 'interpretation', cast(null as text)),
  ('feature-source-202240d639a824a8f9221a9451a29a75', 'site', 'soun-ji', 'hakone-town-yusaka-kids', 'content', '本文', '小田原攻めのとき、秀吉は湯本の早雲寺に本陣を構えた', 'estimated', 'interpretation', cast(null as text)),
  ('feature-source-1e90c9c30d2fdc1ff9dc0390378ceb8e', 'site', 'takenoshita', 'gsi-address-search', 'location', '検索語「竹之下」', '「竹之下」の地名の代表点の座標は 138.996541714, 35.326024185', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-cb38cc7ff69d3762f016ab238acc7e42', 'site', 'takenoshita', 'gsi-dem10b', 'location', 'z14 テキストタイル、双一次補間', '竹之下の地名の点の標高は約500 m', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-cdfc0f6b99c1cb01879547f4eba8f343', 'site', 'takenoshita', 'umematsuron-gunsho-13', 'location', '160頁', '戦いの地は「竹の下道」「足柄の明神の南の野」と書かれる。戦闘の位置を現在の地図の一点に特定する記述ではない', 'estimated', 'historical_fact', cast(null as text)),
  ('feature-source-d1a6871bb3bfc9fa552119025fbe9bb2', 'site', 'yamazaki-kosenjo', 'bunka-online-yamazaki-postcard', 'location', '解説', '山崎は小田原と箱根の境にあり、戊辰戦争のとき遊撃隊と小田原藩の激しい戦闘があった場所', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-4513458eabe72feff194ef814c2b9b2b', 'site', 'yamazaki-kosenjo', 'gsi-address-search', 'location', '検索語「山崎」', '山崎の地名の代表点の座標は 139.1176556, 35.23678333（箱根町）', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-38c8f454428dc0964f94e8dd0e911b62', 'site', 'yumoto', 'hakone-town-yusaka-kids', 'content', '本文', '湯本は湯坂道の山のふもとで、宿場町としてもにぎわった', 'estimated', 'interpretation', cast(null as text)),
  ('feature-source-b212db60e7c33ab6a840470a7d5dc22c', 'step', 'tokaido-hakone-sekisho', 'bunka-rekishinomichi-28', 'content', '概要欄', '湯坂道は主に中世（鎌倉〜室町）に用いられ、湯本から浅間山・鷹巣山などを通り、芦之湯から元箱根で箱根旧街道と合流する。沿道に国史跡「元箱根石仏群」がある', 'estimated', 'interpretation', cast(null as text)),
  ('feature-source-e30ef255f69a3ef40015802c7457da46', 'step', 'tokaido-hakone-sekisho', 'gsi-address-search', 'location', '検索語（湯本、浅間山、鷹巣山、芦之湯、精進池）', '5点の代表点の座標は、3章・4.4.2節の値', 'confirmed', 'geographic_observation', cast(null as text)),
  ('feature-source-bb25f8833fba3c5e3352d62c92e5c7be', 'step', 'tokaido-hakone-sekisho', 'hakone-town-sekibutsu', 'content', '本文', '精進池周辺に、鎌倉から室町時代前期にかけて多くの石仏・石塔が造られ、国の重要文化財・史跡になっている。箱根町は「頼朝信仰の道コース・中世の湯坂路」の地図PDFを公開している（地図は使わない）', 'confirmed', 'historical_fact', cast(null as text)),
  ('feature-source-1435cd0f4ba6ab58fb4864a61ee3f418', 'step', 'tokaido-hakone-sekisho', 'hakone-town-yusaka-kids', 'content', '本文', '箱根町は、湯坂道が箱根権現を経て箱根峠を越え、三島へ下る道だと説明する（HC-56 と一致しない）', 'disputed', 'interpretation', cast(null as text)),
  ('feature-source-f9cc91bcf400e93cd326c0034fb104ea', 'step', 'tokaido-hakone-sekisho', 'ktr-yokohama-tokaido-qa8', 'content', '本文', '中世は湯坂路という尾根づたいの道が使われ、箱根峠を越え、芦ノ湖を経て、鷹巣山・浅間山・湯坂山の尾根をたどり湯本へ下るコースだった。阿仏尼『十六夜日記』に「湯坂」の語がある', 'estimated', 'interpretation', cast(null as text)),
  ('feature-source-6e9c77e9277e58184a204f12295802f4', 'step', 'tokaido-hakone-sekisho', 'mishima-heian-kamakura-kodo', 'content', '本文', '平安・鎌倉古道（箱根路）は、三嶋大社から北へ向かい、願成寺、小沢、元山中を通って海の平から湖畔に出るルートと推定される。元山中では中世の古銭などが出土し古道が確認された（平成2年）', 'estimated', 'interpretation', cast(null as text)),
  ('feature-source-5a47bbd0cc311c53da74747fb97850b4', 'step', 'tokaido-hakone-sekisho', 'mishima-heian-kamakura-kodo', 'content', '本文', '鎌倉〜室町期に、平安・鎌倉古道の南側に、江戸の東海道とほぼ重なる尾根道（三嶋大社〜川原ヶ谷〜市山〜山中新田〜箱根峠）が別に開かれたと推定する', 'estimated', 'interpretation', cast(null as text))
) as input(slug, entity_type, entity_slug, source_slug, aspect, locator, assertion, certainty, claim_type, profile_slug)
join public.historical_sources as source on source.slug = input.source_slug
join public.scenarios as scenario on scenario.slug = 'hakone-gateway-to-east'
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
    ('feature-source-c80660a7b3726e68eab383146209e1eb'),
    ('feature-source-eb9cb70f5fe4213d9ebd52273fa3d028'),
    ('feature-source-15ce3251901393e7f462decdc9c93440'),
    ('feature-source-1b92edfbc22fc2ca30a835281d4480d2'),
    ('feature-source-9e00a06d44bb70957bb90650d3c7bf38'),
    ('feature-source-ac1cd449f48c0fb46ca2e47cc9d10760'),
    ('feature-source-59cb58d989ec35df3f5882185a39b6d9'),
    ('feature-source-6af22dd51177ada1787aecb48f1de23b'),
    ('feature-source-332304bd4aa6f0e4df7457178173e672'),
    ('feature-source-a85dafff2a328d1f94ed853571994390'),
    ('feature-source-8c0154519e577a23bbc6dab4dd506ad3'),
    ('feature-source-2298e0cc8169f4bf27230a5ac88b0560'),
    ('feature-source-38f09c084af49e8d5c301aceaea29c9c'),
    ('feature-source-aaf4cb95c842c71cc6aa4ddc7b364d60'),
    ('feature-source-39c5dd5051e8da6889c526ff719d15d0'),
    ('feature-source-68351a0bc1f10ad793d94538766cebe9'),
    ('feature-source-4b6cb46010f6e5f5c05352b9a14efa0c'),
    ('feature-source-408ad89c152fd9482e3cebcf994ae135'),
    ('feature-source-f2e0635d98e044ef4432bc5bfe3df26e'),
    ('feature-source-940a273ce8bb937ecd5d30d81723f500'),
    ('feature-source-a46ee3da5320daede51d5f7c9c549700'),
    ('feature-source-f83d48f63c2828f508987aa5dd2c8815'),
    ('feature-source-a3b376cc882327c7d692c3a306d3daa7'),
    ('feature-source-89504333964e84632ba52dd3eb9a83a3'),
    ('feature-source-9d4cd6b2daa8ffaab162e354f4a30feb'),
    ('feature-source-684d4dffdc48c16ee2b45645f264e012'),
    ('feature-source-240a0dd5c2672577da1ab3e0013b1c25'),
    ('feature-source-3f78b1cf3d6139c7b8f11e913ebab9ad'),
    ('feature-source-c0f8cfce2267f911a6280bd1d002923b'),
    ('feature-source-08a3c263728782cf0853d7dcd826771b'),
    ('feature-source-d0d884d52adf53049ae3c6e3b524731f'),
    ('feature-source-d73b6cf82445bddefde2c39d974bae30'),
    ('feature-source-bfed6a68964741b217a5abec83db1b5a'),
    ('feature-source-ba7025a16e409602e5633ab39edb8bb3'),
    ('feature-source-cbc46cc571026e2410443c13da6e62b3'),
    ('feature-source-5601d61e97457adcd523b9b50a052049'),
    ('feature-source-617ac19f94bca5ffa4272a84f702106f'),
    ('feature-source-817182f14817b6fd71c878907c2903fe'),
    ('feature-source-3d9186bef7bfeea87673a5791b283fe3'),
    ('feature-source-fbfd35c828f14d06ed7c156bc3164e33'),
    ('feature-source-1ea2950a835b699eb5c2204e16569a6d'),
    ('feature-source-fe4d2e8f26ec34da81a2cf7b5ba479b2'),
    ('feature-source-dc63cedbaa4a5251175d7cf39bb9d496'),
    ('feature-source-69b338136698a8a79dccae51d3739b78'),
    ('feature-source-6112855bca8ee0c71c6b2cdd9107f263'),
    ('feature-source-1055b609a994ad42c0b3abecd2922542'),
    ('feature-source-9c4b3d34148b00f429d9c952c4c949e6'),
    ('feature-source-b4d30ac30a79c516f1b9e5002b3797f0'),
    ('feature-source-5fcb1581c5a10e55c4c45935f06373fc'),
    ('feature-source-ece2dd10deead0f90c7878146caec049'),
    ('feature-source-40efb109739a5036e6c65680d6373147'),
    ('feature-source-2076ecaf0d347fb75d2eea9207a08129'),
    ('feature-source-b65ea98dd1fe2e81ae4e3898a1bcb35b'),
    ('feature-source-0eead4afead5c0bdf72d83287af5b6dd'),
    ('feature-source-8562bd08c535d08f23c75c6b993d1d12'),
    ('feature-source-c98fbd021fbb3007f8881bbfc271a237'),
    ('feature-source-d06adc925ca9fa101f2907eeb85a1683'),
    ('feature-source-25e2c2e2f02152c2c2d1bdf667bb359b'),
    ('feature-source-aa74da50ca259c493d4ced968b162ac0'),
    ('feature-source-38769d9fd34a334b97c56eb06b4aa35b'),
    ('feature-source-530d27465734b490a842d9ac5e2493b3'),
    ('feature-source-ba1ef193cb0b0f26999071082e83246e'),
    ('feature-source-7487a2fd677d85351e6573e706fa2d92'),
    ('feature-source-7182986eb64466a5a3ab6f0ce31bbdb8'),
    ('feature-source-202240d639a824a8f9221a9451a29a75'),
    ('feature-source-1e90c9c30d2fdc1ff9dc0390378ceb8e'),
    ('feature-source-cb38cc7ff69d3762f016ab238acc7e42'),
    ('feature-source-cdfc0f6b99c1cb01879547f4eba8f343'),
    ('feature-source-d1a6871bb3bfc9fa552119025fbe9bb2'),
    ('feature-source-4513458eabe72feff194ef814c2b9b2b'),
    ('feature-source-38c8f454428dc0964f94e8dd0e911b62'),
    ('feature-source-b212db60e7c33ab6a840470a7d5dc22c'),
    ('feature-source-e30ef255f69a3ef40015802c7457da46'),
    ('feature-source-bb25f8833fba3c5e3352d62c92e5c7be'),
    ('feature-source-1435cd0f4ba6ab58fb4864a61ee3f418'),
    ('feature-source-f9cc91bcf400e93cd326c0034fb104ea'),
    ('feature-source-6e9c77e9277e58184a204f12295802f4'),
    ('feature-source-5a47bbd0cc311c53da74747fb97850b4')
  ) as v(slug)
),
scenario_entities as (
  select hs.id as site_id, cast(null as bigint) as event_id, cast(null as bigint) as step_id, cast(null as bigint) as road_id
  from public.scenario_sites as ss
  join public.historical_sites as hs on hs.id = ss.site_id
  where ss.scenario_id = (select sc.id from public.scenarios as sc where sc.slug = 'hakone-gateway-to-east')
  union all
  select cast(null as bigint) as site_id, he.id as event_id, cast(null as bigint) as step_id, cast(null as bigint) as road_id
  from public.historical_events as he
  where he.scenario_id = (select sc.id from public.scenarios as sc where sc.slug = 'hakone-gateway-to-east')
  union all
  select cast(null as bigint) as site_id, cast(null as bigint) as event_id, st.id as step_id, cast(null as bigint) as road_id
  from public.scenario_steps as st
  where st.scenario_id = (select sc.id from public.scenarios as sc where sc.slug = 'hakone-gateway-to-east')
  union all
  select cast(null as bigint) as site_id, cast(null as bigint) as event_id, cast(null as bigint) as step_id, hr.id as road_id
  from public.historical_roads as hr
  where hr.scenario_id = (select sc.id from public.scenarios as sc where sc.slug = 'hakone-gateway-to-east')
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
    ('bunka-online-hakone-kyukaido'),
    ('bunka-online-hakone-seki-ato'),
    ('bunka-online-yamazaki-postcard'),
    ('bunka-rekishinomichi-28'),
    ('edo-rekishi-sagami-chronology'),
    ('gotemba-fukasawa'),
    ('gsi-address-search'),
    ('gsi-dem10b'),
    ('hakone-geopark-ashigara'),
    ('hakone-sekisho-official'),
    ('hakone-town-ayumi'),
    ('hakone-town-bunkazai-list'),
    ('hakone-town-sekibutsu'),
    ('hakone-town-yusaka-kids'),
    ('hakone-town-yusakajo-iseki'),
    ('kazusa-yugeki-hayashi'),
    ('kotobank-nihon-rekishi-chimei-taikei'),
    ('ktr-yokohama-tokaido-qa8'),
    ('mishima-heian-kamakura-kodo'),
    ('mishima-yamanaka-castle'),
    ('mishima-yamanaka-plan'),
    ('nabunken-hakone-ishidatami-1999'),
    ('naoj-koyomi-caldb'),
    ('nihon-kiryaku-kokushitaikei-5'),
    ('odawara-city-odawara-gassen'),
    ('rois-edo-post-v1-1'),
    ('rois-edo-road-v4'),
    ('shizuoka-bunkazai-fukasawa'),
    ('taiheiki-14-wikisource'),
    ('townnews-456004'),
    ('townnews-458052'),
    ('townnews-459016'),
    ('umematsuron-gunsho-13')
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
