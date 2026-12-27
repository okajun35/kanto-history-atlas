# History in Terrain（旧 Kanto History Atlas）

History in Terrain は、鎌倉・京都・箱根などの歴史を地形から読み解く地図アプリです。互換性確認用の追加コンテンツとして、既存の S06 黒船来航シナリオ（江戸湾地域）も公開しています。全体像、シナリオ、受け入れ条件は [仕様書 v0.4](../kanto-history-atlas-spec.html) を参照してください。

このアプリは Next.js App Router、MapLibre GL JS、Amplify Gen 3 を使っています。

## 必要なもの

- Node.js 24 以上
- npm
- Docker
- uv
- AWS CLI 2.43 以上（`aws amplifygen3` コマンドが必要）

## ディレクトリ構成

| パス | 役割 |
| --- | --- |
| `app/` | Next.js App Router のページ、レイアウト、グローバルスタイル |
| `components/` | 地図と操作 UI を構成する React コンポーネント。`components/atlas/` に地域切替・レイヤー・コマンド入力などの部品があります |
| `hooks/` | 地図初期化、地域・シナリオ読み込み、コマンド実行、音声認識などのクライアント側フック |
| `lib/` | テキストコマンドや歴史シードデータの検証など、UI から分離したロジック。`lib/history/` に地域レジストリ、`lib/map/` に地図レイヤーカタログがあります |
| `data/regions.json` | 地域レジストリ（JSON、地域データの正） |
| `data/terrain/` | 標高データセット、地形断面、全方位断面の定義（JSON、断面生成の入力） |
| `data/seed/` | 歴史シナリオのシードデータ（JSON、シナリオデータの正） |
| `migrations/` | Amplify Gen 3 backend のデータベースへ適用する SQL マイグレーション |
| `public/data/` | 加工済みの GeoJSON と公開用シナリオ JSON（生成物だがコミット対象） |
| `public/data-drafts/` | 開発時確認用の draft を含むシナリオ JSON（生成物、gitignore 済み） |
| `seeds/` | DB 投入用 SQL（生成物だがコミット対象） |
| `scripts/` | データ準備、MapLibre Worker のコピー、結合テストなどのスクリプト |

## データの準備

次のコマンドで地理データをダウンロードし、関東周辺向けに加工します。

```bash
uv run --with geopandas --with pyogrio --with shapely python scripts/prepare_data.py
```

元データは `data-src/` にダウンロードされます。`data-src/` は gitignore 済みなのでコミットしません。生成される `public/data/edo-coast.geojson` と `public/data/edo-roads.geojson` はコミット対象です。

## 歴史データ

歴史シナリオのデータの正（source of truth）は `data/seed/<scenario>.json` です。シナリオごとに 1 ファイルを置き、`scenario`、`sources`、`sites`、`events`、`steps`、`claims` を持ち、任意で `roads`（歴史街道）を持てます。`scenario.region_slug` は `data/regions.json` に登録された地域を参照します。史跡・出来事・出典は slug で参照し、claim は出典のどの箇所が位置・日付・内容の何を裏付けるかを記録します。claim の `aspect` は `location`、`date`、`content` のいずれかです。

シナリオには任意の `publish_status`（`draft` / `published`）を持たせられます。省略時は `published` です。`draft` のシナリオは公開用の `public/data/scenarios/` と `public/data/registry.json` には出力されませんが、DB 投入用 SQL には含まれます。公開画面に出すのは、レビュー資料と開発画面で内容を確認し、利用者の了承を得てから `published` に変えたシナリオだけです。史跡と出来事にも従来どおり個別の `publish_status` があります。

シナリオには任意の `intro` を持たせられます。形式は `{ question, overview, highlights, how_to }` で、各文字列は空にできず、`highlights` は 1〜8 件、`how_to` は 0〜6 件です。`intro` は公開 JSON と DB 投入 SQL に含まれ、シナリオを開いたとき解説パネルの先頭に「この地域で何を見るか」カードとして表示されます。利用者はカードを閉じたり再度開いたりでき、状態はシナリオごとに sessionStorage に保存します。`intro` が無いシナリオではカードを表示しません。DB 側は `migrations/20261215140000_add_scenario_intro.sql` で `scenarios.intro jsonb` を追加し、`public.get_scenario` の返す `scenario` に `intro` を含めます。既存マイグレーションは変更せず、preview への適用は担当者（Kiro）が行います。

`steps` は「問いを単位とした章」です。従来どおり `seq`、`display_year`、`camera`（中心・zoom・任意の pitch・bearing）を持ち、`event_slug` は null にできます。出来事を持たない地形の章では null にします。章には任意で `slug`、`title`、`question`、`narrative`（`terrain` / `evidence` / `interpretation`）、`layer_ids`、`terrain_mode`、`profile_slugs`、`profile_view`、`road_slugs`、`radial_slug` を持たせられます。`slug` はシナリオ内で一意で、章への claim と `select_chapter` コマンドから参照します。`layer_ids` を指定した章では、その集合が章の表示レイヤーになります。`profile_slugs` を指定した章では、既定の `profile_view: "single"` では先頭の断面を自動で開き、空配列なら断面を閉じます。`profile_view: "compare"` のときは `profile_slugs` に 2 件以上の route 断面が必要で、その集合を街道断面の比較画面で開きます。`radial_slug` は同じ地域に登録済みの全方位断面だけを参照でき、指定した章を開くと `profile_slugs` より優先してその全方位断面を開きます（`profile_slugs` の断面は選択欄から開けます）。`road_slugs` を指定した章では、その章に表示する歴史街道をシナリオ内の slug で選びます。空配列は「この章では道を表示しない」指定です。これらの任意項目のうち `road_slugs` 以外が無い章では対応する画面状態を変えません。`road_slugs` が無い章では、シナリオの published の道すべてを表示します。

章にはさらに任意で `scene` を持たせられます。`scene` は 2〜12 件の `beats`（コマ）を持ち、1 コマは `label`（24 字以内）、`claim_type`、`caption`（140 字以内）、1 件以上の `source_slugs`、`camera`、任意の `highlighted_sites`（章と同じ形）、任意の `map_items`、`guess: { candidate_site_slugs }`（2〜10 件）、`reveal: { label }`（24 字以内）を持ちます。コマのカメラ中心が地域の `max_bounds` に入ること、出典と史跡の参照が存在すること、コマ内で重複しないことを検証します。`guess` のコマはシーン内で 1 件までで、`highlighted_sites` と `reveal` を付けられません。`reveal` は前に `guess` のコマがあり、`reveal` を付けるコマ自身に 1 件以上の `highlighted_sites` があるときだけ付けられます。published のシナリオでは、コマで強調する史跡と予想候補も published の史跡だけです。`claim_type` が `geographic_observation` のコマは、claim と同様に `kind: "dataset"` の出典を 1 件以上含めます。公開 JSON では、コマだけが参照する出典も公開用 `sources` に含めます。SQL では `scene` を章の `chapter` JSON に入れます。レビュー HTML では章の定義にコマの label・分類・caption・出典・強調・`map_items`・`profiles`・予想候補・reveal を出します。

コマには任意で `narration`（`audio_src` / `duration_s`）を持たせられます。音声は `public` 配下の mp3 で、レビュー HTML ではコマごとにパスと長さを出します。
シーン内に `narration` があるとき、字幕カードに「読み上げ」「自動で進む」を出します。シーンを開いたとき最初と次のコマの音声を先読みし、読み上げ中はボタン内に「読み上げ中」を出します。自動では音声終了から通常 1.5 秒後に次のコマへ進みます（音声のないコマでは表示から 8 秒）。`guess` のコマでは 6 秒待ち、予想を選んだときは 3 秒で進みます。
コマには任意で `focus`（`map` / `profile`）と 60 字以内の `subtitle` を持たせられます。`focus` のあるコマでは短い字幕バーを中央下に出し、`profile` では大きな断面パネルを上中央に、`map` では断面を隠して「断面を見る」で出します。幅 899 px 以下では `profile` のコマで高さタブを既定にし、`map` のコマでは字幕カードを低くします。シーン内の断面 JSON は使い回し、開いたときに全コマ分を同時 4 件まで先読みします。

コマには任意で `reading`（高さの読みなど、史料や調査からの解釈）を持たせられます。`text` は空でなく 400 字以内、`source_slugs` は 1〜12 件で重複なし、`claim_ids` は 0〜16 件で `KH1-04` / `KC4-09` の形です。
字幕カードでは出典の下に「高さの読み（解釈）」をたたんで出し、開くと「解釈」札・本文・出典を読めます。開閉状態はコマをまたいで保ち、シーンを閉じると閉じた状態に戻します。`claim_ids` は利用者向け画面には出さず、レビュー HTML に本文・出典と一緒に出します。
鎌倉第5章 `fall-1333` の高さの読みの調査資料は `docs/research/kamakura-1333-height/` にあり、KH 行の claim はレビュー対応づけにも使います。

コマの `map_items` は、史料の記述をもとにした想定の進路・部隊・戦闘をシーンの地図に出すための任意項目で、`movements`、`units`、`battles` の 3 項目を持てます。`movements` の 1 件は `side`（`attacker` / `defender`）、24 字以内の `label`、進む順の 2〜20 点の座標列を持ち、隣り合う同じ点は使えません。`units` の 1 件は `side`、20 字以内の `name`、任意で 16 字以内の `strength`、`state`（`advancing` / `fighting` / `holding` / `defeated` / `retreated`）、1 点の座標を持ちます。`battles` の 1 件は 1 点の座標と任意で 16 字以内の `label` を持ちます。`side` は汎用の「攻め手」「守り手」、`state` は「進む」「戦う」「守る」「敗れる」「退く」として表示します。3 項目のうち少なくとも 1 項目に 1 件以上必要で、空の `map_items` はエラーです。すべての座標は史跡の `validation_bounds` ではなく地域の `max_bounds` 内になければなりません。公開 JSON と SQL では `scene` の一部としてそのまま出力します。
コマの任意項目 `profiles` は、地形断面の上に想定の部隊・戦闘・範囲を重ねるための 1〜3 件の一覧です。1 件は `profile_slug`、24 字以内の `title`、12 字以内の `start_label` / `end_label`、任意の `units`（0〜6 件）・`battles`（0〜4 件）・`ranges`（0〜2 件）を持ち、`units`・`battles`・`ranges` の少なくとも 1 項目に 1 件以上必要です。`units` の 1 件は `side`、20 字以内の `name`、任意で 16 字以内の `strength`、`state`、0 以上の `d_m` を持ちます。`battles` は `d_m` と任意で 16 字以内の `label`、`ranges` は `start_d_m`・`end_d_m`・24 字以内の `label` を持ち、`start_d_m < end_d_m` です。`side` と `state` の値と表示名は `map_items` と同じです。`profile_slug` は同じ地域に登録された cross_section 断面だけを参照でき、同じコマで重複させられません。各部隊・戦闘・範囲の距離は 0 以上で、断面定義の 2 点間の測地線距離（全長）以下です。公開 JSON と SQL では `scene` の一部としてそのまま出力し、レビュー HTML では title・slug・部隊・戦闘・範囲をコマごとに出します。

claim は必須の `claim_type` を持ち、`historical_fact`（史実）、`geographic_observation`（地理的観測）、`interpretation`（歴史的解釈）、`tradition`（伝承・不確実性）の 4 分類です。これは `certainty`（`confirmed` / `estimated` / `disputed`）とは別の属性で、両方を保持します。地理的観測を史実として扱わないため、`aspect` が `location` 以外の `geographic_observation` は地形断面の `profile_slug` を持つか、参照する出典の `kind` が `dataset` である必要があります。`aspect` が `location` の観測は、発掘調査や地図ページに記録された現代の位置・高さも出典にできます。`entity_type` は `site`、`event` に加えて `step`、`road` を指定でき、`entity_slug` に章または歴史街道の slug を入れて、その対象そのものの根拠を記録できます。`profile_slug` は登録済みの同じ地域の断面だけを参照できます。

### 歴史街道（roads）

`roads` は任意項目で、省略時は空配列として扱います。1 件の道は `slug`、`name`、`road_type`（`edo_highway` / `medieval_road` / `ancient_road` / `other`）、`period_label`、任意・null 可の整数 `valid_from_year` / `valid_to_year`、`description`、`publish_status`、1 件以上の `segments` を持ちます。`road_type` は時代・種別の分類で、異なる時代の道を同じ道として扱わないためのものです。別時代に整備・利用された道は、同じ場所を通っていても別の road として分けます。

各区間（segment）は道の中で一意な `id`、`certainty`（`confirmed` / `estimated` / `disputed`）、道の進行順に並べた 2 点以上の `[lon, lat]` 座標列、必須の `origin` を持ちます。`origin.kind` は次の 2 種類です。

- `dataset_extract`: `dataset`、`feature`（ROIS-DS では `numbering`）、両端を含む元の線の頂点範囲 `vertex_range: [i, j]`（0 以上の整数、`i < j`）を持ちます。座標列はこの範囲から再抽出した値と一致させます。
- `points_connected`: どの点を結んだ区間かを短く説明する `note` を持ちます。点そのものは `coordinates` に入れます。

根拠不足の部分を推定で結ばないことが重要です。区間どうしの端点が離れていてもエラーにはせず、地図でも線をつなげません。座標列を補間して連続線にしないでください。`estimated` または `disputed` の区間を含む道では、利用者向けの注意を `description` に書きます。地図では `confirmed` を実線、`estimated` を破線、`disputed` を点線で描き、色だけに頼らず確実性を区別します。この規則は歴史街道（roads）の区間についてのもので、ここで定める roads の検証と表示は変えません。章シーンの `map_items` と、コマの `profiles` が断面に重ねる部隊・戦闘・範囲の位置と高さだけは、史料の記述をもとにした想定図として描く例外です。これらのある画面では常に想定図であることを表示し、それ以外の根拠不足の経路を推定で結んだり描いたりしません。

published の道には 1 件以上の `entity_type: "road"` claim が必要で、そのうち 1 件は `aspect: "location"` です。`valid_from_year` と `valid_to_year` の両方が null の場合は、時代を示す空でない `period_label` が必要です。両方の年がある場合は `valid_from_year` を `valid_to_year` 以前にします。

検証の要点は次のとおりです。

- slug は `^[a-z0-9]+(-[a-z0-9]+)*$` で、種類ごとに一意です。
- `site_slug`、`event_slug`、`entity_slug`、`source_slug` の参照先が存在すること。
- 座標は地域ごとの範囲で検証します。史跡の経度・緯度はその地域の `validation_bounds` 内、シナリオと steps のカメラ中心は `max_bounds` 内です。`region_slug` が地域レジストリにないシナリオはエラーです。
- 日付は `date_precision` と一致する形式で、存在する日付です。`end_date` は `start_date` 以降です。
- 出来事と `display_year` はシナリオの `start_year`〜`end_year` の範囲内です。
- `steps` は 1 からの連番です。`event_slug` が null でない章は published の出来事だけを参照できますが、`publish_status: "draft"` のシナリオでは draft の出来事も参照できます。null の章はこの規則の対象外です。null の章でも `display_year` はシナリオの範囲内です。
- 章の `slug` はシナリオ内で一意、`layer_ids` は地域の `layer_ids` の部分集合、`profile_slugs` は同じ地域に登録済みで生成済みの断面だけ、`radial_slug` は同じ地域に登録済みの全方位断面だけ、`road_slugs` はシナリオ内の道だけです。`profile_view: "compare"` では `profile_slugs` が 2 件以上の route 断面である必要があります。published のシナリオの章は published の道だけを参照しますが、draft のシナリオでは draft の道も参照できます。コマの `profiles` は同じ地域の cross_section 断面だけを参照し、同じコマで断面を重複させず、部隊・戦闘・範囲の `d_m` / `start_d_m` / `end_d_m` は 0 以上かつその断面の全長以下で、範囲は `start_d_m < end_d_m` にします。
- 道の slug はシナリオ内で一意、区間 id は道内で一意です。区間座標は地域の `validation_bounds` 内で 2 点以上、隣接する同一座標を含めません。
- `dataset_extract` の `vertex_range` は 0 以上の整数で `i < j`、`points_connected` の `note` は空文字不可です。
- published の史跡は `aspect: "location"`、published の出来事は `aspect: "date"`、published の道は `aspect: "location"` の claim を少なくとも 1 件持ちます。
- published の出来事が参照する史跡も published です。出典 URL は https で、`license` は必須です。

生成と検証は次のコマンドで実行します。検証に失敗した場合は生成物を書きません。

```bash
npm run data:build
```

生成物は `public/data/scenarios/<scenario-slug>.json`、`public/data/registry.json`、`seeds/<scenario-slug>.sql` です。公開用シナリオ JSON には published のシナリオだけが入り、その中でも published の史跡・出来事・steps・歴史街道と、それらの claim、claim と章のシーンのコマが参照する出典だけが入ります。draft の道は公開 JSON に出しません。`registry.json` には地域一覧と公開シナリオの一覧（slug、title、summary、region_slug、開始・終了年）が入り、画面の地域切替と URL 解釈に使います。道の件数や一覧は registry.json には入れません。DB 用 SQL には draft のシナリオも入り、公開判定は DB 側の関数で行います。`npm run build` の `prebuild` とクラウド側のビルドでも公開用 JSON と registry.json を生成します。

preview 環境への投入は、マイグレーション適用後に担当者が次のコマンドで行います（このリポジトリでの作業時には実行しません）。

```bash
AWS_REGION=ap-northeast-1 aws amplifygen3 backend seed --env preview --file seeds/<scenario-slug>.sql
```

`migrations/20261215090000_add_chapters_and_claim_types.sql` は、章と根拠分類を DB に対応させる追加マイグレーションです。`scenarios.region_slug`、章の nullable な `event_id`・`chapter_slug`・`chapter jsonb`、`feature_sources` の `claim_type`・`profile_slug`・`step_id`、entity_type `step` を含む制約、および新しい項目を返す `public.get_scenario` を追加・更新します。既存行の `region_slug` は現在の公開シナリオが江戸湾だけという前提で `tokyo-bay` を既定値にして埋め、直後に既定値を外します。preview では担当者が利用者へ確認してから次のデプロイでマイグレーションを適用し、その後に seed SQL を投入してください（このリポジトリでの作業時には実行しません）。

```bash
AWS_REGION=ap-northeast-1 aws amplifygen3 deploy --env preview
```

Amplify は適用済みマイグレーションの checksum を記録するため、適用後にファイルを編集せず、必要な修正は別の追加マイグレーションにします。ローカル backend には PostGIS が無いため、この確認は preview で行います。


シナリオ単位の公開状態は `migrations/20261215103000_add_scenario_publish_status.sql` で DB に追加します。`scenarios.publish_status` を `draft` / `published` に制約し、`public.get_scenario` が `published` でないシナリオを返さないようにしています。既存のマイグレーションは変更せず、追加マイグレーションとして適用してください。

歴史街道は `migrations/20261215120000_add_historical_roads.sql` で DB に追加します。`historical_roads`（scenario ごとの `road_slug`、時代区分、年代、説明、segments jsonb、公開状態）、`feature_sources.road_id`、entity_type `road` を許す制約、および published の道を `roads` 配列として返す `public.get_scenario` を追加・更新します（道を一度も持たないシナリオでは、公開用静的 JSON と同様に `roads` キーを省略します）。segments の詳細な検証は seed 側で行い、DB では jsonb の配列であることだけを確認します。このマイグレーションは既存のマイグレーションの後に適用し、適用後に再生成した seed SQL を投入してください。preview への適用は担当者が行い、適用前に既存データの退避・確認をします。`feature_sources` の entity 制約は同名で作り直すため、適用中に古い seed SQL を投入しないでください。

`migrations/20261215140000_add_scenario_intro.sql` は `scenarios.intro jsonb`（null 可）と形状チェックを追加し、`public.get_scenario` を置き換えて、`intro` があるシナリオでは返す `scenario` オブジェクトに `intro` を含めます。`intro` が無いシナリオではキーを返しません。既存のマイグレーションは変更していません。preview への適用と seed SQL の投入は担当者（Kiro）が行ってください。

新しいシナリオを公開するまでの流れは次のとおりです。

1. `data/seed/<scenario>.json` を `publish_status: "draft"` で作ります。
2. `npm run data:review` で `../tmp/review/<scenario-slug>.html` を生成し、章・claim・出典・史跡座標を確認します。レビュー HTML は単独で開ける生成物で、git には入れません。
3. `npm run data:drafts` で `public/data-drafts/` を生成し、開発サーバーで画面を確認します。
4. 利用者の了承後、シナリオの `publish_status` を `published` にし、SQL と公開 JSON を再生成します。

### 箱根シナリオ（draft）

`data/seed/hakone.json` は箱根地域の draft シナリオ `hakone-gateway-to-east` で、H01〜H08 の 8 章を持ちます。公開用 `public/data/scenarios/` と `public/data/registry.json` には出力されません。確認は `npm run data:drafts` のあと開発サーバーで `http://localhost:3000/?region=hakone&drafts=1` を開きます。

江戸時代の東海道（街道 A）は、東坂 `hakone-tokaido-higashizaka`（ROIS-DS R001 の頂点 1741〜1831）と西坂 `hakone-tokaido-nishizaka`（同 1635〜1725）の 2 本に分けています。どちらも 1 区間 `main`、 `road_type: "edo_highway"`、`certainty: "estimated"` です。ROIS-DS は位置精度を公表していないため、道の説明には推定線であることと標高が現代の DEM によることを書いています。関所〜箱根峠の約 2 km はどちらの区間にも入れていません。座標列は `roads:extract` の出力どおり元の線の頂点番号順で、逆向きに並べ替えません。

湯坂道・中世の箱根路（街道 B）は `roads` を作らず、湯本・浅間山・鷹巣山・芦之湯・精進池・箱根神社と、三嶋大社・小沢・元山中・海ノ平などを代表点の史跡として登録しています。これらは地名・山・池・社の代表点で、道の正確な位置ではありません。湯坂山・湯坂城跡・願成寺は座標が確認できなかったため登録していません。B の線を追加する場合は、箱根町教育委員会が持つ湯坂路の位置データ（埋蔵文化財包蔵地の範囲や歴史の道調査の路線図）の提供許諾、または現地で取得した GPS ログを根拠にして、別途レビューしてください。点どうしを直線で結んだだけの道は作らないでください。

箱根の route 断面は勾配を比べやすいよう、どちらも麓から上る向きに揃えています。東坂の `hakone-tokaido-higashizaka-profile` はシード座標が関所→湯本の順なので `reverse: true` で湯本（三枚橋付近）→箱根関所跡付近にし、西坂の `hakone-tokaido-nishizaka-profile` はシード座標が三島→箱根峠の順なので `reverse: false` で三島→箱根峠付近にしています。H07 はこの 2 本を `profile_view: "compare"` で開き、2 本の道だけを `road_slugs` で表示します。

箱根のレビュー資料は `npm run data:review` で `../tmp/review/hakone-gateway-to-east.html` に生成します。章ごとの question・narrative・camera・layer・断面・表示する道に加え、歴史街道の区間・出どころ・確実性、章別および全体の claim 一覧、出典一覧、史跡の座標と `location_basis`（地理院地図リンク付き）を確認できます。claim の番号はブリーフの HC 番号で、`estimated`、`disputed`、`tradition`、`OCRのみ`、`判読に不安`、`未確認`（一次史料なし・一次史料未確認を含む）は行の色と目印で示します。各行のチェック欄はレビュー用で状態は保存されません。シード claim と HC 番号の対応が取れない場合は `data:review` が終了コード 1 になります。

## 章の表示と自由探索

章を表示すると、その章の camera（中心・zoom・指定がある pitch・bearing）へ移動します。`layer_ids` がある章ではその集合を表示レイヤーにし、`terrain_mode`、`profile_slugs`、`radial_slug` の指定があるときはそれぞれ 2D/3D・断面・全方位断面の表示へ反映します。`radial_slug` がある章では全方位断面を優先して開きます。それ以外では、`profile_view` が省略または `single` なら先頭の断面を開き、`compare` なら `profile_slugs` の route 断面を比較画面で開きます。`profile_slugs` の空配列は断面を閉じる指定です。`road_slugs` がある章ではその道だけを表示し、空配列なら道を表示しません。`road_slugs` が無い章ではシナリオの published の道すべてを表示します。指定の無いその他の項目は現在の状態を保ちます。`prefers-reduced-motion` ではカメラ移動時間を 0 にします。

`scene` を持つ章を表示すると、シーンは第 1 コマ・予想なしの状態で始まり、再生中なら一時停止します。章のレイヤー・2D/3D・断面・全方位断面は通常どおり適用しますが、カメラは章の camera ではなく第 1 コマの camera へ移動します。章の解説にある「シーンで見る」ボタンでも第 1 コマから始め直せます。シーンの間は左右のパネル、断面・全方位断面・街道比較、年表を CSS で隠し、地図の下部に字幕カードを出します。字幕カードには章名と進み具合、コマの label、claim_type の日本語名、caption、出典を表示し、コマの切り替えではそのコマの camera へ移動します。`guess` のコマでは候補の史跡を「？」で強調し、地図上の印または候補ボタンで予想を選べます。選んだ史跡は「あなたの予想」と表示し、`reveal` のコマでは予想が史料の答えに入っているかどうかを表示します。`reveal` のコマで予想が答えに入っていない場合も、予想した史跡を「あなたの予想」として残します。シーン中に地図をドラッグ・ズームしてもシーンは続き、「前へ」「次へ」でそのコマの camera へ戻ります。字幕カードの「シーンを閉じる」、最後のコマの「解説を読む」、Escape キー、または別の章の表示でシーンを閉じます。閉じたときはパネルと章の強調表示を戻し、カメラはその位置に残し、再生は一時停止のままです。シーンを開くと 3D 地形の高さ強調を ×2.5 にし、閉じたときは開く前の値へ戻します。ただしシーン中に利用者が倍率を変えたときは、その値を残します。シーンを持たない章ではこれらの動作をしません。

コマに `map_items` があるときは、そのコマの間だけ想定図を地図に重ねます。`movements` は攻め手と守り手で色と線の太さ・破線の形を変えた破線と終点の矢じりで描き、線のそばに「攻め手」「守り手」と label を出します。コマを開いてから約 1.5 秒で線が始点から終点へ伸び、`prefers-reduced-motion` では最初から全体を出します。`units` は side・name・strength・state と state の記号を書いた小さい札を MapLibre Marker で出し、`defeated` は薄くします。`battles` は交差した刀のインライン SVG と label の Marker を出し、reduced-motion でないときだけ脈打たせます。Marker は地形に隠れるとき薄くなり、HTML には `aria-hidden="true"` を付けます。代わりに、コマの進路・部隊・戦闘をまとめた読み上げ用一覧を字幕カードの非表示テキストに入れます。字幕カードには caption の上に「想定図」の札と「進路と部隊の位置は、史料の記述をもとにした想定図です。実際の進路や位置ではありません。」を表示し、`map_items` か `profiles` の部隊に `strength` があるコマでは「兵の数は軍記物語の記述で、実数とは限りません。」も表示します。コマが変わると前のコマの線と Marker を消し、シーンを閉じるとすべて消えます。
コマに `profiles` があるときは、そのコマの間だけ「高さで見る（想定図）」パネルを出します。幅 900 px 以上では画面左側に断面を縦に並べ、幅 899 px 以下では字幕カードに「説明」「高さ（想定図）」のタブを出し、高さのタブには断面パネルだけを出します。タブの選択はコマをまたいで保ち、シーンを閉じると「説明」に戻します。各グラフの「拡大」ボタンまたは SVG のクリックで、距離目盛り付きの大きな断面ダイアログを開けます。断面は生成済み JSON を読み、同じコマのグラフでは 0 m からそのコマの最高点の上まで同じ標高範囲を使います。地形の面と線、両端の `start_label` / `end_label`、標高目盛り、全長を表示し、`elev_m` が null の区間は線を切ります。部隊は `d_m` の前後の標高を線形補間した位置に置き、攻め手と守り手で色と形を変え、state の記号、name、strength、補間した標高を小さい札に出します。重なる札は上下にずらし、`defeated` は薄くします。戦闘は交差した刀と label、範囲は薄い帯と label で出し、戦闘の印は reduced-motion でないときだけ脈打たせます。パネルの下には「部隊の位置と高さは想定です。地形は現代の数値標高モデル（国土地理院）で、高さを強調して描いています。切通の道は後の時代に掘り下げられた所があり、浜や崖も地震などで変わっています。当時の高さとは同じではありません。」を表示します。SVG は `aria-hidden` にし、代わりに部隊・戦闘・範囲と標高をまとめた非表示一覧を置きます。断面 JSON の読み込み中は枠だけを出し、失敗したときはシーンを止めず「断面を読み込めませんでした」を出します。`profiles` のあるコマでは地図の断面線をそのコマの断面にし、`profiles` の無いコマでは章の `profile_slugs` の線にします。`profiles` に部隊があるコマでも、字幕カードの「想定図」の注記を出し、`map_items` か `profiles` の部隊に `strength` があるときは兵数の注記を出します。

再生中に利用者が地図をドラッグ・ズーム・回転などで動かしたとき、レイヤー・2D/3D・断面を変えたとき、または史跡・歴史街道をクリックしたときは、自由探索として再生を一時停止します。MapLibre の操作イベントでは `originalEvent` の有無で利用者操作とプログラムによるカメラ移動を区別します。再生ボタンで再開するときは、現在の章の既定表示へ戻してから再生を進めます。年表のボタン、前へ・次へ、`select_step`、`select_chapter` による章選択でも、その章の既定表示を適用します。

型付きコマンドには従来の `select_step`（`seq`）に加えて `select_chapter`（`chapter_slug`）、`show_elevation_profile`（断面の slug）、`compare_historical_roads`（道の slug を 2〜4 件）があります。`show_elevation_profile` は cross_section と route のどちらの断面 slug も使えます。`compare_historical_roads` は、選択中の地域で route 断面が生成され公開 registry に載っている道だけを受理し、比較画面を開きます。章の題から自然文を解釈する機能はまだ追加していません。テキストの「街道」「歴史街道」は、`historical-roads` を持つ地域ではそのレイヤー、江戸湾では従来の `edo-roads` を切り替えると解釈します。ただし「比較」「比べ」を伴う「街道を比較」「道を比較して」などの文はレイヤー切替や通常の断面表示より先に `compare_historical_roads` と解釈し、その地域で比較できる道を最大 4 件選びます。2 件未満のときは比較できない旨の案内を返します。

## 地域レジストリと地図レイヤー

`data/regions.json` は地域のデータの正です。地域ごとに表示名、説明、地図上部の注意書き、座標検証範囲（`validation_bounds`）、地図の移動範囲（`max_bounds`）、最小ズーム、初期カメラ、カメラプリセット、利用できるレイヤー、初期表示レイヤーを持ちます。スキーマと相互検証は `lib/history/regions.ts`、公開用 registry の検証は `lib/history/publicRegistry.ts` にあります。URL 指定がない場合の既定地域は `lib/history/defaults.ts` の `DEFAULT_REGION_SLUG` で変更できます。

地図レイヤーの定義は `lib/map/layerCatalog.ts` にまとまっています。レイヤー ID は `hillshade`（陰影起伏）、`elevation-tint`（地域別の標高段彩）、`edo-coast`（江戸末期の海岸線）、`edo-roads`（江戸湾地域の静的な江戸の主要街道）、`historical-roads`（シナリオの歴史街道）、`profile-lines`（断面の線）、`sites`（史跡）です。`historical-roads` は `edo-roads` とは別レイヤーで、シナリオの road ごとの区間を 1 つの GeoJSON source に入れ、確実性ごとの line layer で線種を分けます。地図上の道をクリックすると、解説パネルに道の時代・説明・区間の確実性と出どころ、その道の claim を出します。淡色地図は切替対象ではなく常時表示します。選択中の地域の `layer_ids` に含まれるレイヤーだけをスタイルと切替 UI に出すため、江戸湾以外の地域では江戸の海岸線・静的街道 GeoJSON を取得しません。出典表示も地域で使うレイヤーに対応するものだけに切り替わり、ROIS-DS の江戸主要街道データセットから切り出した区間が `historical-roads` に表示されているときだけ、その出典を追加します。

`profile-lines` は鎌倉・京都・箱根で既定で有効です。公開 registry に載る cross_section / route 断面（draft 表示時は draft 依存の断面も）の線を薄く表示し、端点に A / B と断面名を出します。線をクリックするとその断面を開き、選択中の断面は太く強調します。従来の断面選択欄も残し、registry に載るすべての断面を選べます。史跡の `site_type` が `切通` または `kiridoshi` のものは、位置の扱いを示す ●◆▲■◎ とは別に山形の「∧」（地図用の Noto glyph にある logical-and 文字）で表示し、ラベルはズームに関係なく表示します。切通を含むシナリオのときだけ凡例に「切通（山の切れ目の道）」を出します。

画面では `?region=<slug>&scenario=<slug>` で地域とシナリオを共有できます。不正な値は既定の地域・シナリオにフォールバックし、フィードバック欄に説明を表示します。

## 3D 地形と標高段彩

3D 地形と地域別の標高段彩は、国土地理院の標高タイル DEM10B（基盤地図情報 数値標高モデル 10m メッシュ）を使います。3D 表示と断面計算で同じデータセットを使い、表示と数値を一致させています。データセットの名称、解像度、タイル URL、出典、楕円体などの情報は `data/terrain/datasets.json` に置き、zod で検証します。

ブラウザでは、国土地理院の PNG 形式（RGB の 24bit 整数を標高へ変換する形式）を MapLibre GL JS の raster-dem が要求する terrarium 形式へ変換します。変換は `gsidem-terrain://` / `gsidem-relief://` の独自プロトコル（`lib/terrain/gsiDemProtocol.ts`）で行い、地理院固有の仕様は `lib/terrain/` に閉じ込めています。3D 用は欠損画素を表示専用の 0m にし、段彩用は番兵値へ変換して color-relief の色ランプで透明にします。海域などの欠損を最高値・最低値の色では塗りません。

DEM は遅延読み込みです。2D のまま、かつ標高段彩が無効なら DEM タイルを取得しません。標高段彩を有効にしたとき、または初めて 3D に切り替えたときに raster-dem ソースを追加します。3D では pitch を傾け、高さ強調倍率（1〜3倍）を選べます。倍率は表示だけに使い、断面図の数値には使いません。DEM タイルの取得に失敗し続けた場合は 2D へ戻し、2D 地図と事前計算済みの断面図は利用できる状態を保ちます。

地域別の標高段彩は MapLibre の color-relief レイヤーで描画します。色の区切りは `data/regions.json` の `elevation_ramp` に地域ごとに持ち、凡例にも同じ数値を表示します。色の区切りが地域ごとに異なるため、地域間で色を比較しないよう画面に注意を表示します。

シーンに重ねる可視領域（viewshed）の PNG/JSON は `public/data/viewshed/` に置き、コマの `viewshed.slug` と同じ名前にします。作り方は `docs/research/kamakura-1333-height/tools/viewshed.py` を参照してください。

## 地形断面の定義と生成

断面の定義は `data/terrain/profiles.json` に置き、zod と `lib/terrain/terrainProfiles.ts` の追加検証で確認します。共通項目は `slug`、`region_slug`、`mode`、説明、キーワード、`dataset_id`、`sampling_interval_m` です。`mode` は `cross_section`（2 地点を結ぶ分析線）と `route`（歴史街道の区間に沿う断面）があります。頂点が地域の `max_bounds` 内にあること、サンプリング間隔が DEM 解像度以上であることなどを検証し、エラーメッセージは日本語にしています。

`cross_section` は従来どおり、ちょうど 2 点の `geometry` が必須です。`scenario_slug`、`segment_id`、`reverse`、`endpoints` などの route 専用項目は付けられません。

`route` では `geometry` を書かず、次の項目でシードの歴史街道区間を参照します。

- `scenario_slug`: 道を持つシナリオの slug
- `road_slug`: そのシナリオ内の road の slug（route では必須）
- `segment_id`: その道の区間 id
- `reverse`: 省略時 `false`。`true` のとき区間座標列を逆向きに使います。ROIS-DS の切り出しは元の線の頂点番号順なので、道の進行方向と逆になる場合に使います
- `endpoints`: `{ start: { ja, en }, end: { ja, en } }`。比較画面で起終点の違いを示すため必須です

`scenario_slug`、`road_slug`、`segment_id` の参照先が存在すること、道と断面の地域が一致すること、区間座標が範囲内であることを検証します。シナリオや道が `draft` でも定義と生成はできますが、公開の扱いは後述のとおりです。

生成はネットワークを使うため `prebuild` / `data:build` には含めず、必要なときに次を実行します。

```bash
npm run data:terrain
```

ズーム 14 のテキスト標高タイルを `data-src/dem-cache/` にキャッシュしながら取得し、同じタイルは 1 回だけ使います。同時取得は 2 件、リトライは 1 回です。404 のタイルは全画素欠損として扱います。生成物は `public/data/terrain/profiles/<slug>.json` で、レビューできるよう整形 JSONとしてコミット対象にします。一部でも取得・計算に失敗した場合は既存の生成物を上書きせず、全部成功したときだけ一時ファイルから置き換えます。Node.js の fetch が proxy 環境変数を使わない実行環境があるため、スクリプトは直接 fetch に失敗した場合 curl へフォールバックします。

計算は `lib/terrain/` の純粋関数で行います。距離と中間点は測量法に合わせた GRS80 楕円体上の Vincenty 逆解法・順解法で求めます。`cross_section` は 2 点を結び、`route` は `reverse` を適用した区間の全頂点に沿う折れ線を対象にし、各区間の測地距離を累積して `sampling_interval_m` ごとにサンプルを置きます。頂点で折れる経路に沿った距離になり、折れ線の頂点と末端もサンプルに含めます。標高はテキストタイルの画素中心 4 近傍を双線形補間し、4 画素のどれかが欠損ならそのサンプルを null にします。タイル境界をまたぐ近傍には隣接タイルを使います。平滑化はしません。

出力 JSON には、定義内容、データセット情報、取得日 `accessed_at`、`algorithm_version`、`sampling_interval_m`、`interpolation: "bilinear"`、`smoothing: "none"`、`slope_window_m`、楕円体、`samples`（`d_m`、`lon`、`lat`、`elev_m` / null）、統計が入ります。`accessed_at` は断面の生成日時ではなく、その断面の計算に使った標高タイルのうち最も古い取得日を `YYYY-MM-DD` で示します。新しく取得したタイルは `data-src/dem-cache/<z-x-y>.meta.json` に取得日時を記録し、meta の無い既存キャッシュではタイルファイルの更新日時を取得日の代用にします。統計には全長、最高・最低標高と位置、高低差、始点・終点標高、欠損をまたがない累積上昇・下降、100m 窓の最大傾斜、欠損数と欠損区間を含めます。距離は 1m、標高は 0.1m に丸めます。ブラウザでも `lib/terrain/profileOutputSchema.ts` で読み込み時に検証します。

route の出力 JSON にはさらに `road` と `endpoints` が入ります。`road` には `scenario_slug`、`road_slug`、`segment_id`、`road_name`、`road_type`、`period_label`、`segment_certainty`、シードの `origin`、`reverse`、および `geometry_hash` を保持します。`geometry_hash` は `reverse` 適用前のシード区間座標列の SHA-256 で、道の座標が変わったときに再生成が必要なことを検出するためのものです。cross_section の出力にはこれらを追加せず、既存の形を変えません。

シードの区間座標と生成済み route 断面の対応は次で確認できます。

```bash
npm run terrain:verify
```

生成済み JSON の `geometry_hash` と現在のシード座標または全方位断面定義・marker 座標のハッシュが一致しない場合は終了コード 1 です。route 断面や全方位断面が無い場合、または生成物がまだ無い場合はスキップします。`roads:verify` と同様に大きなローカルデータやネットワーク取得を必要としない確認で、`npm run data:build` からは呼びません。

`npm run build:scenario-data`（`npm run data:build` と `prebuild` を含む）は断面定義と生成済み JSON を検証し、生成済みのものだけを `public/data/registry.json` の `terrain_profiles` に載せます。生成 JSON が未作成の断面は一覧に含めず、生成 JSON が壊れている場合はビルドを失敗させます。route 断面では、参照先の道またはそのシナリオが `draft` のとき公開用 registry に載せません。全方位断面でも、印に使うシナリオが `draft` のときは公開用 registry の `radial_sections` に載せません。生成 JSON 自体は `public/data/terrain/profiles/` に置きますが、ブラウザは registry に載る断面だけを開くため公開画面には出ません。`npm run data:drafts` が作る `public/data-drafts/registry.json` には draft の route 断面も載り、開発サーバーで `?drafts=1` を付けたときだけ確認できます。

### 全方位断面（放射断面）

全方位断面は、中心点から一定方位ごとの地形の高さを見るための仕組みです。定義は `data/terrain/radials.json` に置き、zod と `lib/terrain/radialDefinitions.ts` の追加検証で確認します。1 件は `slug`、`region_slug`、名称、説明、中心座標、中心ラベル、`azimuth_step_deg`（北を 0 度とする時計回りで、360 の約数）、`radius_m`、`dataset_id`、`sampling_interval_m`、任意の `marker_scenario_slug` と `marker_site_slugs` を持ちます。中心と全方向の端点が地域の `max_bounds` に入ること、`radius_m` がサンプリング間隔以上であること、marker のシナリオと史跡が存在することなどを検証します。

生成はネットワークを使うため `prebuild` / `data:build` には含めず、必要なときに次を実行します。DEM タイルのキャッシュ、双線形補間、GRS80 楕円体上の Vincenty 順解法、欠損の null 保持は通常の断面と共通です。

```bash
npm run data:radial
```

出力は `public/data/terrain/radials/<slug>.json` で、整形 JSON のコミット対象です。各方位の光線は中心から半径まで `sampling_interval_m` ごとの `d_m`、`lon`、`lat`、`elev_m` / null を持ち、既存の断面と同じ形式です。中心標高が欠損なら生成エラーにし、欠損を 0m として扱いません。方位ごとの統計には最高標高と距離、最大仰角（`atan((h - h0) / d)`。3km 以内なので地球曲率は無視）と距離、欠損数を入れ、有効なサンプルが無い方位は null にします。marker の史跡には中心からの測地方位角と測地距離を入れます。出力にはデータセット、タイルの最も古い取得日、`algorithm_version: "radial-v1"`、楕円体、補間、平滑化なし、中心、光線、marker、`geometry_hash` を含め、ブラウザでも `lib/terrain/radialOutputSchema.ts` で検証します。`geometry_hash` は定義と marker 史跡のシード座標から計算し、`npm run terrain:verify` で一致を確認します。

地域に registry へ載る全方位断面があるとき、断面選択 UI に「全方位断面」を表示します。主表示のスカイライン図は、横軸を方位（北 0・東 90・南 180・西 270・北 360 度）、縦軸を方位ごとの最大仰角とし、有効サンプルの無い方位では線を切ります。marker の史跡は方位に記号と名前で示し、切通は「∧」で色だけに頼らず区別します。グラフにポインタを置くか、左右キーや方位スライダーを動かすと、その方位の光線が地図で強調され、中心からの光線断面（距離対標高）を下部に表示します。選択方位の最大仰角・最高標高・欠損に加えて、「方位ごとの統計」から全方位の表を開けます。地図には中心、全方位の細い光線、選択方位の太い光線、marker への点線を出します。図には常に「この図は現代の地形です。切通の位置は史跡の代表点で、方位は目安です。」と表示し、光線断面には現代の DEM による計測であること、歴史的な移動経路ではないことを表示します。

現在の定義は鎌倉の 2 件です。`kamakura-radial-tsurugaoka` は鶴岡八幡宮の代表点、`kamakura-radial-okura` は大倉幕府旧蹟碑の代表点を中心にし、どちらも 15 度間隔・半径 3km・20m 間隔で、鎌倉七口を marker に持ちます。中心座標がシードの史跡座標と一致することはテストで確認します。

### 街道断面の表示と比較

route 断面を単独で開くと、cross_section の「2 地点を結ぶ直線」という注意の代わりに、現代の DEM で計測した街道に沿った断面であること、区間の確実性に応じた注意（confirmed は出典に基づくこと、estimated は推定を含むこと、disputed は諸説あること）を表示します。計測条件には道の名前、時代、確実性、出どころ、始点・終点も表示します。地図では断面対象の区間線を強調し、グラフ上の位置と地図上のカーソルを同期します。

地域に公開済みの route 断面が 2 件以上あるとき、断面選択 UI のチェックボックスで 2〜4 件を選んで比較できます。比較画面では横軸を各系列の始点からの実距離（km）、縦軸を全系列共通の標高（m）とし、欠損では線を切ります。線種は確実性に対応し、confirmed は実線、estimated は破線、disputed は点線です。終点のマーカー形状（○△□◇）と直接ラベルも付け、色だけに頼らず系列を区別します。凡例には道の名前、時代、確実性、全長を表示します。

比較表には系列ごとの全長、最高・最低標高、高低差、累積上昇・下降、最大傾斜、欠損を出し、DEM、解像度、サンプリング間隔、補間、平滑化なし、算法版、楕円体などの取得条件を表示します。系列間で条件が違う項目は個別に列挙します。始点・終点の名前または全長が違うときは、各系列の始点・終点と全長をグラフの上に表示します。名前が一致しない比較では「比較する区間は同じ起点・終点ではありません」と明記し、名前が一致して全長だけが違う場合はその旨を明記します。確実性が estimated・disputed の系列があるときは、その系列名とともに推定を含む旨を表示します。`road_type` が異なる系列を含むときは、異なる時代の道であって同一の道ではないことを表示します。

グラフのポインタ操作、またはグラフにフォーカスして左右キー（系列は上下キー）を使うと、最も近い系列の地点を地図上の系列別マーカーに同期します。地図上の比較線にポインタを近づけたときは、逆方向にグラフ上の位置を更新します。逆方向は線への近接判定のあと最も近いサンプル点を選ぶため、位置はサンプリング間隔単位の近似です。読み上げ用には各系列の全長・最高・最低標高と起終点の違いをまとめた非表示テキストを付けています。

## ROIS-DS の街道線からの切り出しと検証

ROIS-DS『江戸主要街道データセット』v4 の GeoPackage は `data-src/geopackage/edo-road-v4.gpkg` に置きます（gitignore 済みで、リポジトリには含めません）。テーブル `road_codh_260731` の `numbering`（`R001` など）と `geom` を、追加 npm 依存なしで Node.js 組み込みの `node:sqlite` で読みます。GeoPackage geometry header と LineString / MultiLineString の WKB を読む小さいパーサは `lib/roads/gpkg.ts` にあります。MultiLineString は、切り出し用の頂点番号を付けるときだけ、構成する LineString を順に連結した 1 つの頂点列として扱います。

区間の切り出しは次のように実行します。

```bash
npm run roads:extract -- --numbering R001 --start 139.01061,35.17690 --end 139.04852,35.20231
```

出力は JSON で、`vertex_range`、座標列、頂点数、切り出し長（GRS80 の Vincenty 逆解法、メートル）、始点・終点それぞれの最近頂点までの距離を含みます。最近頂点までの距離が 200m を超えるとエラーです。`--max-snap-m` で上限を変えられ、`--gpkg` で別のファイルを指定できます。始点側の最近頂点が終点側より後ろにある場合でも、seed で必要な `i < j` を保つため頂点番号の小さい順に切り出し、`endpoints_swapped: true` で入れ替わったことを報告します。出力座標列は常に元の線の頂点順です。`roads:verify` はこの向きとだけ完全一致を確認するため、`dataset_extract` の seed には出力どおりの座標列を写し、逆向きに並べ替えないでください。

seed に書いた `dataset_extract` 区間の検証は次のコマンドです。

```bash
npm run roads:verify
```

`data/seed/*.json` のすべての `origin.kind: "dataset_extract"` について、GeoPackage から `vertex_range` を再抽出し、小数第 7 位に丸めた座標が完全一致することを確認します。不一致があれば終了コード 1 です。GeoPackage がない環境では警告を出してスキップし、終了コード 0 です。大きなローカルデータに依存するため、`npm run data:build` からは呼びません。

## ローカルでの開発

```bash
npm ci
npm run dev
```

MapLibre GL JS の Worker は `predev` / `prebuild` で `public/maplibre/` にコピーされます。コピー処理は `scripts/copy-maplibre-worker.mjs` です。バンドラーが `maplibre-gl.mjs` を移動するため、Worker は固定の URL `/maplibre/maplibre-gl-worker.mjs` から読み込んでいます。


draft のシナリオを開発サーバーで確認するときは、先に `npm run data:drafts` を実行してから `npm run dev` を起動し、`?drafts=1` を付けます。例: `http://localhost:3000/?region=kamakura&drafts=1`。`NEXT_PUBLIC_SHOW_DRAFTS=1` を付けずにビルドした本番ビルドでは、`?drafts=1` を付けても公開用の `/data/` だけを読みます。

確認用の本番ビルドに draft を同梱するときは、ビルド時にだけ `NEXT_PUBLIC_SHOW_DRAFTS=1` を付けます。`prebuild` はこの値が `1` のとき `public/data-drafts/` を生成し、`1` でないときは古い `public/data-drafts/` を取り除いてから公開用データだけを生成します。draft 同梱ビルドでは `?drafts=1` が無くても `/data-drafts/registry.json` とシナリオを読み、draft を読んでいる間は画面上部に常に「下書き（確認前）」と出ます。`?drafts=0` を付けると公開用データだけに戻せます。`NEXT_PUBLIC_` 環境変数はビルド時に JS へ固定されるため、ビルド後に値を変えても反映されません。`public/data-drafts/` は生成物で gitignore 済みです。

Amplify へ渡す確認用ビルドは次で作れます。

```bash
npm run build:preview-drafts
```

このコマンドは `NEXT_PUBLIC_SHOW_DRAFTS=1` で `npx @aws-amplifygen3/adapter-nextjs` を実行し、`amplify.jsonc` の `deploy.output_directory` どおり `.amplify` に出力します。デプロイはせず、担当者（Kiro）が `aws amplifygen3 deploy --prebuilt` で利用します。

## ローカル backend の制約

Amplify Gen 3 のローカル backend のイメージには PostGIS が入っていません。そのため、PostGIS を使うマイグレーションはローカル環境に適用できません。DB の確認は preview 環境で行ってください。参考: [Amplify documentation「Local database」の Extensions の節](https://docs.aws.amazon.com/amplify/latest/userguide/backend-local-database.html)。

## テスト

```bash
npm test
npm run lint
npm run build
```

- `npm test`: Vitest による単体テスト。地域レジストリ、地域単位の座標検証、URL 解釈、UI コマンド、章の検証と表示設定、シーンの `map_items` のスキーマ・座標検証・GeoJSON 変換・字幕カードの注記、claim の 4 分類、シナリオ単位の公開状態、draft データの公開出力からの除外と開発時だけの読み込み、レビュー HTML の KC 番号対応、再生の中断・再開判定、公開用 JSON・SQL 生成、歴史街道の検証・公開 JSON・SQL・GeoJSON と章選択、GeoPackage geometry の合成バイト列、頂点範囲の切り出しと再抽出検証、DEM 復号、測地計算、断面統計、タイル取得日の算出、断面図描画ロジック、route 断面定義・折れ線サンプリング・出力スキーマ、`geometry_hash` と `terrain:verify`、draft route 断面の registry 除外、`profile_view: "compare"`、比較系列の共通軸・線種・起終点差の判定、`compare_historical_roads` の検証とテキスト解釈、`NEXT_PUBLIC_SHOW_DRAFTS` の有無による draft 読み込み、`intro` の検証と SQL、全方位断面の定義・光線サンプリング・仰角・測地方位・統計・出力生成・registry 除外、章の `radial_slug`、断面の線の Feature、切通の記号と凡例出し分けを確認します。
- `npm run lint`: ESLint による静的検査です。
- `npm run build`: 本番ビルドの確認です。

周辺検索の結合テストは preview 環境に対して次のコマンドで実行します。架空のテスト地点を登録し、最後に削除します。

```bash
npm run test:nearby
```

直接スクリプトを呼ぶ場合は `bash scripts/test_nearby_preview.sh preview` です。AWS 認証情報と preview backend へのアクセス権が必要です。本番 DB にテストデータを入れないため、`production` を指定した場合は実行せずに終了します。

## デプロイ

preview 環境へのデプロイは次のコマンドです。

```bash
AWS_REGION=ap-northeast-1 aws amplifygen3 deploy --env preview
```

draft 確認用の preview では、担当者が `npm run build:preview-drafts` で `.amplify` を作成し、`aws amplifygen3 deploy --prebuilt` を使います。このリポジトリでの作業時にはデプロイを実行しません。

production 環境へのデプロイは、利用者の確認を得てから行ってください。

## データの出典とライセンス

- 地理院タイル（淡色地図、陰影起伏図）: 国土地理院コンテンツ利用規約に従い、出典表示と[地理院タイル一覧](https://maps.gsi.go.jp/development/ichiran.html)へのリンクを付けて利用しています。
- 地理院タイル（標高タイル（基盤地図情報数値標高モデル））: 3D 地形、地域別標高段彩、事前計算の地形断面と全方位断面に利用しています。加工した結果には「国土地理院『地理院タイル（標高タイル（基盤地図情報数値標高モデル））』を加工して作成」に相当する出典を表示し、利用規約へのリンクとして[地理院タイル一覧](https://maps.gsi.go.jp/development/ichiran.html)を示しています。
- 『江戸末期海岸線／水域データセット』（ROIS-DS人文学オープンデータ共同利用センター作成）doi:10.20676/00000453、CC BY 4.0。関東周辺で切り抜き、簡略化して境界線に変換しています。
- 『江戸主要街道データセット』（ROIS-DS人文学オープンデータ共同利用センター作成）doi:10.20676/00000452、CC BY 4.0。江戸湾の静的な背景レイヤーでは関東周辺で切り抜いています。歴史街道の `dataset_extract` で使う場合は、`origin.dataset` / `origin.feature` / `origin.vertex_range` に基づいて必要な区間だけを切り出し、表示中は同じ出典を示します。

## ライセンス

このリポジトリのコードは MIT License です（リポジトリ直下の [LICENSE](../LICENSE)）。地図タイル、標高データ、海岸線・街道データ、史料からの引用は MIT の対象ではなく、上の「データの出典とライセンス」に書いたそれぞれの利用条件に従います。
