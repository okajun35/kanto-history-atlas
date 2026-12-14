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
| `data/terrain/` | 標高データセットと地形断面の定義（JSON、断面生成の入力） |
| `data/seed/` | 歴史シナリオのシードデータ（JSON、シナリオデータの正） |
| `migrations/` | Amplify Gen 3 backend のデータベースへ適用する SQL マイグレーション |
| `public/data/` | 加工済みの GeoJSON と公開用シナリオ JSON（生成物だがコミット対象） |
| `seeds/` | DB 投入用 SQL（生成物だがコミット対象） |
| `scripts/` | データ準備、MapLibre Worker のコピー、結合テストなどのスクリプト |

## データの準備

次のコマンドで地理データをダウンロードし、関東周辺向けに加工します。

```bash
uv run --with geopandas --with pyogrio --with shapely python scripts/prepare_data.py
```

元データは `data-src/` にダウンロードされます。`data-src/` は gitignore 済みなのでコミットしません。生成される `public/data/edo-coast.geojson` と `public/data/edo-roads.geojson` はコミット対象です。

## 歴史データ

歴史シナリオのデータの正（source of truth）は `data/seed/<scenario>.json` です。シナリオごとに 1 ファイルを置き、`scenario`、`sources`、`sites`、`events`、`steps`、`claims` を持ちます。`scenario.region_slug` は `data/regions.json` に登録された地域を参照します。史跡・出来事・出典は slug で参照し、claim は出典のどの箇所が位置・日付・内容の何を裏付けるかを記録します。claim の `aspect` は `location`、`date`、`content` のいずれかです。

検証の要点は次のとおりです。

- slug は `^[a-z0-9]+(-[a-z0-9]+)*$` で、種類ごとに一意です。
- `site_slug`、`event_slug`、`entity_slug`、`source_slug` の参照先が存在すること。
- 座標は地域ごとの範囲で検証します。史跡の経度・緯度はその地域の `validation_bounds` 内、シナリオと steps のカメラ中心は `max_bounds` 内です。`region_slug` が地域レジストリにないシナリオはエラーです。
- 日付は `date_precision` と一致する形式で、存在する日付です。`end_date` は `start_date` 以降です。
- 出来事と `display_year` はシナリオの `start_year`〜`end_year` の範囲内です。
- `steps` は 1 からの連番で、published の出来事だけを参照できます。
- published の史跡は `aspect: "location"`、published の出来事は `aspect: "date"` の claim を少なくとも 1 件持ちます。
- published の出来事が参照する史跡も published です。出典 URL は https で、`license` は必須です。

生成と検証は次のコマンドで実行します。検証に失敗した場合は生成物を書きません。

```bash
npm run data:build
```

生成物は `public/data/scenarios/<scenario-slug>.json`、`public/data/registry.json`、`seeds/<scenario-slug>.sql` です。いずれもレビューできるようコミット対象にします。公開用シナリオ JSON には published の史跡・出来事・steps と、それらの claim、claim が参照する出典だけが入ります。`registry.json` には地域一覧と公開シナリオの一覧（slug、title、summary、region_slug、開始・終了年）が入り、画面の地域切替と URL 解釈に使います。DB 用 SQL には draft も入り、公開判定は DB 側の関数で行います。`npm run build` の `prebuild` とクラウド側のビルドでも公開用 JSON と registry.json を生成します。

preview 環境への投入は、マイグレーション適用後に担当者が次のコマンドで行います（このリポジトリでの作業時には実行しません）。

```bash
AWS_REGION=ap-northeast-1 aws amplifygen3 backend seed --env preview --file seeds/<scenario-slug>.sql
```

## 地域レジストリと地図レイヤー

`data/regions.json` は地域のデータの正です。地域ごとに表示名、説明、地図上部の注意書き、座標検証範囲（`validation_bounds`）、地図の移動範囲（`max_bounds`）、最小ズーム、初期カメラ、カメラプリセット、利用できるレイヤー、初期表示レイヤーを持ちます。スキーマと相互検証は `lib/history/regions.ts`、公開用 registry の検証は `lib/history/publicRegistry.ts` にあります。URL 指定がない場合の既定地域は `lib/history/defaults.ts` の `DEFAULT_REGION_SLUG` で変更できます。

地図レイヤーの定義は `lib/map/layerCatalog.ts` にまとまっています。レイヤー ID は `hillshade`（陰影起伏）、`elevation-tint`（地域別の標高段彩）、`edo-coast`（江戸末期の海岸線）、`edo-roads`（江戸の主要街道）、`sites`（史跡）です。淡色地図は切替対象ではなく常時表示します。選択中の地域の `layer_ids` に含まれるレイヤーだけをスタイルと切替 UI に出すため、江戸湾以外の地域では江戸の海岸線・街道 GeoJSON を取得しません。出典表示も地域で使うレイヤーに対応するものだけに切り替わります。

画面では `?region=<slug>&scenario=<slug>` で地域とシナリオを共有できます。不正な値は既定の地域・シナリオにフォールバックし、フィードバック欄に説明を表示します。

## 3D 地形と標高段彩

3D 地形と地域別の標高段彩は、国土地理院の標高タイル DEM10B（基盤地図情報 数値標高モデル 10m メッシュ）を使います。3D 表示と断面計算で同じデータセットを使い、表示と数値を一致させています。データセットの名称、解像度、タイル URL、出典、楕円体などの情報は `data/terrain/datasets.json` に置き、zod で検証します。

ブラウザでは、国土地理院の PNG 形式（RGB の 24bit 整数を標高へ変換する形式）を MapLibre GL JS の raster-dem が要求する terrarium 形式へ変換します。変換は `gsidem-terrain://` / `gsidem-relief://` の独自プロトコル（`lib/terrain/gsiDemProtocol.ts`）で行い、地理院固有の仕様は `lib/terrain/` に閉じ込めています。3D 用は欠損画素を表示専用の 0m にし、段彩用は番兵値へ変換して color-relief の色ランプで透明にします。海域などの欠損を最高値・最低値の色では塗りません。

DEM は遅延読み込みです。2D のまま、かつ標高段彩が無効なら DEM タイルを取得しません。標高段彩を有効にしたとき、または初めて 3D に切り替えたときに raster-dem ソースを追加します。3D では pitch を傾け、高さ強調倍率（1〜3倍）を選べます。倍率は表示だけに使い、断面図の数値には使いません。DEM タイルの取得に失敗し続けた場合は 2D へ戻し、2D 地図と事前計算済みの断面図は利用できる状態を保ちます。

地域別の標高段彩は MapLibre の color-relief レイヤーで描画します。色の区切りは `data/regions.json` の `elevation_ramp` に地域ごとに持ち、凡例にも同じ数値を表示します。色の区切りが地域ごとに異なるため、地域間で色を比較しないよう画面に注意を表示します。

## 地形断面の定義と生成

断面の定義は `data/terrain/profiles.json` に置き、zod で検証します。`slug`、`region_slug`、`mode`、説明、キーワード、2点以上の `geometry`、`dataset_id`、`sampling_interval_m` を持ちます。`mode` は現在 `cross_section` を使い、将来の街道断面用に `route` の型だけ用意しています。頂点が地域の `max_bounds` 内にあること、サンプリング間隔が DEM 解像度以上であることなどを検証します。

生成はネットワークを使うため `prebuild` / `data:build` には含めず、必要なときに次を実行します。

```bash
npm run data:terrain
```

ズーム 14 のテキスト標高タイルを `data-src/dem-cache/` にキャッシュしながら取得し、同じタイルは 1 回だけ使います。同時取得は 2 件、リトライは 1 回です。404 のタイルは全画素欠損として扱います。生成物は `public/data/terrain/profiles/<slug>.json` で、レビューできるよう整形 JSONとしてコミット対象にします。一部でも取得・計算に失敗した場合は既存の生成物を上書きせず、全部成功したときだけ一時ファイルから置き換えます。Node.js の fetch が proxy 環境変数を使わない実行環境があるため、スクリプトは直接 fetch に失敗した場合 curl へフォールバックします。

計算は `lib/terrain/` の純粋関数で行います。2点間の距離と中間点は測量法に合わせた GRS80 楕円体上の Vincenty 逆解法・順解法で求め、各区間の終点もサンプルに含めます。標高はテキストタイルの画素中心 4 近傍を双線形補間し、4 画素のどれかが欠損ならそのサンプルを null にします。タイル境界をまたぐ近傍には隣接タイルを使います。平滑化はしません。

出力 JSON には、定義内容、データセット情報、取得日 `accessed_at`、`algorithm_version`、`sampling_interval_m`、`interpolation: "bilinear"`、`smoothing: "none"`、`slope_window_m`、楕円体、`samples`（`d_m`、`lon`、`lat`、`elev_m` / null）、統計が入ります。統計には全長、最高・最低標高と位置、高低差、始点・終点標高、欠損をまたがない累積上昇・下降、100m 窓の最大傾斜、欠損数と欠損区間を含めます。距離は 1m、標高は 0.1m に丸めます。ブラウザでも `lib/terrain/profileOutputSchema.ts` で読み込み時に検証します。

`npm run build:scenario-data`（`npm run data:build` と `prebuild` を含む）は断面定義と生成済み JSON を検証し、生成済みのものだけを `public/data/registry.json` の `terrain_profiles` に載せます。生成 JSON が未作成の断面は一覧に含めず、生成 JSON が壊れている場合はビルドを失敗させます。

## ローカルでの開発

```bash
npm ci
npm run dev
```

MapLibre GL JS の Worker は `predev` / `prebuild` で `public/maplibre/` にコピーされます。コピー処理は `scripts/copy-maplibre-worker.mjs` です。バンドラーが `maplibre-gl.mjs` を移動するため、Worker は固定の URL `/maplibre/maplibre-gl-worker.mjs` から読み込んでいます。

## ローカル backend の制約

Amplify Gen 3 のローカル backend のイメージには PostGIS が入っていません。そのため、PostGIS を使うマイグレーションはローカル環境に適用できません。DB の確認は preview 環境で行ってください。参考: [Amplify documentation「Local database」の Extensions の節](https://docs.aws.amazon.com/amplify/latest/userguide/backend-local-database.html)。

## テスト

```bash
npm test
npm run lint
npm run build
```

- `npm test`: Vitest による単体テスト。地域レジストリ、地域単位の座標検証、URL 解釈、UI コマンド、歴史データ検証、公開用 JSON・SQL 生成、DEM 復号、測地計算、断面統計、断面図描画ロジックの中核を確認します。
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

production 環境へのデプロイは、利用者の確認を得てから行ってください。

## データの出典とライセンス

- 地理院タイル（淡色地図、陰影起伏図）: 国土地理院コンテンツ利用規約に従い、出典表示と[地理院タイル一覧](https://maps.gsi.go.jp/development/ichiran.html)へのリンクを付けて利用しています。
- 地理院タイル（標高タイル（基盤地図情報数値標高モデル））: 3D 地形、地域別標高段彩、事前計算の地形断面に利用しています。加工した結果には「国土地理院『地理院タイル（標高タイル（基盤地図情報数値標高モデル））』を加工して作成」に相当する出典を表示し、利用規約へのリンクとして[地理院タイル一覧](https://maps.gsi.go.jp/development/ichiran.html)を示しています。
- 『江戸末期海岸線／水域データセット』（ROIS-DS人文学オープンデータ共同利用センター作成）doi:10.20676/00000453、CC BY 4.0。関東周辺で切り抜き、簡略化して境界線に変換しています。
- 『江戸主要街道データセット』（ROIS-DS人文学オープンデータ共同利用センター作成）doi:10.20676/00000452、CC BY 4.0。関東周辺で切り抜いています。

## ライセンス

アプリのコードのライセンスは未決定です（TODO）。
