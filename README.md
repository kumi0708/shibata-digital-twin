# Shibata Digital Twin

新潟県新発田市の実データを表示する、行政・教育・防災向け3D地理情報Webアプリです。Vite + React + TypeScript + CesiumJSで構築し、バックエンド、データベース、APIキー、Cesium ionトークンは使用しません。

## 実装済み

- Phase 1: 地理院淡色地図・全国最新写真の切替、新発田市PLATEAU 2025年度建築物LOD1/LOD2、原色・高さ・用途の色表現、2D/3D、ホーム、建物属性表示、ロード/エラー/再試行、ローカル施設検索、レスポンシブUI
- Phase 2: 市公式の指定避難所・指定緊急避難場所、PLATEAU関連データの公園・ランドマーク・駅、3河川系の洪水浸水想定区域（想定最大規模）
- Phase 3（境界結合前の範囲）: 2025年6月30日時点の人口・世帯数・5歳階級別人口。町丁目境界との結合をしていないため、ヒートマップは表示しません。

## 起動

Node.js 22以上を推奨します。

```bash
npm install
npm run dev
```

本番相当の確認:

```bash
npm run build
npm run preview
```

## テストとデータ更新

```bash
npm test
npm run typecheck
npm run data:fetch
npm run data:validate
```

`data:fetch` はPLATEAU関連データZIPと新発田市公式CSVを再取得し、文字コード（CP932）、必須列、緯度経度、WGS84範囲、欠損、ID/座標重複を検証して `public/data/` の軽量JSONを再生成します。大容量のCityGMLや3D TilesはGitに含めず、公式配信URLから実行時に読み込みます。

## 操作

- 左パネルで建築物LOD、色表現（原色・高さ・用途）、背景地図、施設、河川別の洪水モデルを切り替えます。高さ・用途の色はPLATEAUの建物属性から生成し、原色では配信モデルのテクスチャ・マテリアルを使用します。
- 上部検索は取得済み施設だけをローカル検索します。
- 建物または施設をクリックすると右パネルに取得可能な属性と出典を表示します。
- 上部のホーム、2D、3Dボタンで表示を切り替えます。マウス/タッチによるズーム、回転、傾斜はCesium標準操作です。

## データと利用条件

- 背景地図: 地理院タイル（淡色地図・全国最新写真）。リアルタイム配信は出典明示により申請不要です。
- 3D都市モデル: 国土交通省 Project PLATEAU / 新発田市 2025年度。PLATEAU Site Policy（公共データ利用規約1.0、CC BY 4.0等）に従います。
- 避難所・人口: 新発田市オープンデータ、CC BY 4.0。

詳しいURL、取得日、HTTP/CORS検証、属性、更新日は [docs/DATA_SOURCES.md](docs/DATA_SOURCES.md) を参照してください。

## 既知の制約

- 地形は `EllipsoidTerrainProvider`（WGS84楕円体）です。実標高地形ではなく、画面下部にも常時表示します。
- 洪水レイヤーは2025年度データセットの想定最大規模で、リアルタイム予測ではありません。避難判断には必ず新発田市の公式防災情報を確認してください。
- PLATEAU配信サービスは試験運用で、URL先や可用性が変更される可能性があります。
- 市公式の避難所CSVには、異なる施設へ同一IDが付与された行があります。元IDを保持しつつ行番号を含む内部IDを生成しています。
- PLATEAU関連データでは「新発田駅」が複数路線レコードとして同一位置に重複するため、1地点へ統合し路線属性を併記しています。
- 人口の秘匿元行（`X`/`*`）は集計せず、合算先（`@`）だけを加算します。

## GitHub Pages

`main` ブランチへのpushまたはActionsの手動実行で `.github/workflows/deploy.yml` がビルドし、`/shibata-digital-twin/` のサブパスへデプロイします。Cesiumの `Workers`、`Assets`、`Widgets`、`ThirdParty` も `dist/cesium/` にコピーされます。
