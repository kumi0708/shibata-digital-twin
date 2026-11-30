# Shibata Digital Twin — 開発指示書

## 目的
新発田市の実データを使う、行政・教育・防災向けの3D地理情報Webアプリを実装する。リポジトリ名は `shibata-digital-twin`。日本語UI。架空データを実データとして表示しない。

## 技術・制約
- Vite + React + TypeScript + CesiumJS。CesiumのWorkers/Assets/Widgets/ThirdPartyを配信し、GitHub Pagesのサブパスで動くよう設定する。
- バックエンド、DB、有料API、Cesium ionトークン不要。Viewerには自前の地理院画像プロバイダと楕円体地形を明示設定し、既定のion依存機能を無効化する。実地形を取得できた場合のみ切り替える。
- 地理院地図の利用条件と出典表示を確認する。データ提供元の利用条件・更新日・URLを記録する。
- npm install / npm run dev / npm run build / npm run test を用意する。GitHub ActionsでPagesへのデプロイを設定する。

## データソース
- PLATEAU配信仕様 https://docs.plateauview.mlit.go.jp/datasets/3d-tiles/
- PLATEAU配信サービス https://docs.plateauview.mlit.go.jp/
- 新発田市の自治体コード 15206、2025年度データ。カタログからLOD1/LOD2建物・洪水の実在する配信URLを調べ、HTTP応答、tileset構造、CORS、実描画を検証する。URLを推測してハードコードしない。
- 新発田市オープンデータ https://www.city.shibata.lg.jp/machidukuri/opendata/1024525.html
- G空間情報センター https://front.geospatial.jp/plateau_portal_site/ の新発田市2025年度版。関連GeoJSON（避難施設、ランドマーク、駅、公園、行政界など）を利用条件確認後に取得する。配信APIが使えない場合にはダウンロード版の3D Tilesをローカルで試す。巨大データを通常のGitにコミットしない。
- データ取得・変換スクリプトを scripts/ に用意。CSVの文字コード、列名、緯度経度、欠損、重複を検証。座標系をWGS84に統一する。

## Phase 1 — 3D都市ビューワー（最初に完成させる）
- 初期カメラは新発田市役所周辺。位置を実データで確認する。建築物LOD1/LOD2のレイヤー切替、ズーム、回転、傾斜、2D/3D切替、ホーム、建物クリック時の属性表示。
- 地理院地図と建物モデルを重ねる。データロード中、エラー、再試行を実装。地形が楕円体の場合は明記する。
- 左レイヤーパネル、右詳細パネル、上部検索、下部出典表示。ダークテーマ、スマホ対応。検索は取得済み施設のローカル検索から開始。
- CesiumのrequestRenderMode、適切なmaximumScreenSpaceError、端末別解像度調整を利用。React StrictModeでViewerを二重生成しない。アンマウント時に破棄する。

## Phase 2 — 防災・施設
- 避難所、公園、駅、ランドマーク、洪水浸水想定区域を個別にON/OFF。施設選択時に名称と取得可能な属性、出典を表示。
- 洪水の凡例と想定条件・データ年を表示。複数河川・想定条件を混同しない。リアルタイム洪水予測ではないと明示。公式防災情報へのリンクを掲載する。

## Phase 3 — 統計
- 人口、世帯数、年齢別人口を取り込み、集計時点を表示する。町丁目境界との結合には正規化した名称または公式コードを用い、結合率を記録。境界が取得できない場合は一覧とグラフのみ表示し、架空のヒートマップを作らない。

## 構成
src/components/ (LayerPanel, DetailPanel, SearchBar, Legend)
src/map/ (Viewer, layers, camera, picking)
src/data/ (catalog, schemas, loaders)
public/data/ (再配布可能な軽量データのみ)
scripts/ (データ取得・検証・変換)
docs/ (DATA_SOURCES.md, ARCHITECTURE.md)

## 完了条件
- Phase 1 を優先して実装し、実在する新発田市の建物が描画されることをブラウザで検証する。
- 型チェック、ビルド、データ変換の単体テストが成功する。可能ならPlaywrightで実ブラウザの画面と操作を確認する。
- ネットワークやWebGL等で検証できない場合、未検証の項目と再現手順を明記し、成功扱いにしない。
- READMEに起動手順、データ取得手順、利用条件、既知の制約を記載する。
- Phase 1の完了後、Phase 2、Phase 3を順に進める。取得できないデータは無効化して理由を表示し、ダミーで代替しない。
