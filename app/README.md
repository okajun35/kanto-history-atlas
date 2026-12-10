# Kanto History Atlas（Phase 0 試作）

Kanto History Atlas の Phase 0 技術検証用アプリです。最初のシナリオは S06 黒船来航です。全体像、シナリオ、受け入れ条件は [仕様書 v0.3](../kanto-history-atlas-spec.html) を参照してください。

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
| `components/` | 地図と操作 UI を構成する React コンポーネント |
| `lib/` | テキストコマンドの変換や検証など、UI から分離したロジック |
| `migrations/` | Amplify Gen 3 backend のデータベースへ適用する SQL マイグレーション |
| `public/data/` | 加工済みの GeoJSON データ（生成物だがコミット対象） |
| `scripts/` | データ準備、MapLibre Worker のコピー、結合テストなどのスクリプト |

## データの準備

次のコマンドで地理データをダウンロードし、関東周辺向けに加工します。

```bash
uv run --with geopandas --with pyogrio --with shapely python scripts/prepare_data.py
```

元データは `data-src/` にダウンロードされます。`data-src/` は gitignore 済みなのでコミットしません。生成される `public/data/edo-coast.geojson` と `public/data/edo-roads.geojson` はコミット対象です。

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

- `npm test`: Vitest による単体テスト。UI コマンドの変換と検証を確認します。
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
- 『江戸末期海岸線／水域データセット』（ROIS-DS人文学オープンデータ共同利用センター作成）doi:10.20676/00000453、CC BY 4.0。関東周辺で切り抜き、簡略化して境界線に変換しています。
- 『江戸主要街道データセット』（ROIS-DS人文学オープンデータ共同利用センター作成）doi:10.20676/00000452、CC BY 4.0。関東周辺で切り抜いています。

## ライセンス

アプリのコードのライセンスは未決定です（TODO）。
