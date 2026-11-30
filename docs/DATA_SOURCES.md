# データソース記録

調査・HTTP検証日: **2026-11-30〜2026-12-01（Asia/Tokyo）**

架空データを実データとして表示しない。ここに記載した公式カタログまたは自治体公開データだけをアプリに使用する。

## PLATEAU 2025年度 新発田市（自治体コード15206）

公式データカタログAPI:

- `https://api.plateauview.mlit.go.jp/datacatalog/plateau-datasets`
- 配信仕様: `https://docs.plateauview.mlit.go.jp/datasets/3d-tiles/`
- G空間情報センター PLATEAUポータル: `https://front.geospatial.jp/plateau_portal_site/`
- 仕様: 5.0、データセット年度: 2025、3D Tiles: 1.0

### 建築物

| レイヤー | カタログの `composite_url` | 検証 |
|---|---|---|
| LOD1（テクスチャあり） | `https://api.plateauview.mlit.go.jp/datacatalog/3dtiles/15206-bldg-lod1-texture-2025/tileset.json` | GET 200、CORS `*`、root→公式asset tileset、B3DM取得成功 |
| LOD2（テクスチャあり） | `https://api.plateauview.mlit.go.jp/datacatalog/3dtiles/15206-bldg-lod2-texture-2025/tileset.json` | GET 200、CORS `*`、root→公式asset tileset、B3DM取得成功 |

注: APIはHEADに404を返すがGETは200を返すため、可用性検証はGETで行った。LOD1/LOD2のサンプルB3DMは `b3dm` v1、`city_code=15206`、`city_name=新潟県新発田市`。`gml_id`、名称、用途、計測高さ、地上階数、建築年、建物ID等のバッチ属性を確認した。

ブラウザでは地理院タイルとの重畳、LOD1/LOD2の切替、実在建物群のWebGL描画を目視確認済み。

### 洪水浸水想定区域

カタログに各河川系のL1（計画規模）とL2（想定最大規模）が存在する。アプリでは混同を避けるため、以下の**L2だけ**を河川系ごとに独立して表示する。

| 河川系 | tileset URL | 検証 |
|---|---|---|
| 加治川水系 加治川 | `https://assets.cms.plateau.reearth.io/assets/55/4336e1-2f67-463d-ae94-d4e384500bfd/15206_shibata-shi_city_2025_citygml_1_op_fld_pref_kajikawa-kajikawa_3dtiles_l2_no_texture/tileset.json` | GET 200、CORS `*`、B3DM属性確認 |
| 阿賀野川水系 新発田川・新発田川放水路・中田川 | `https://assets.cms.plateau.reearth.io/assets/70/e4bdfc-0d33-4a6d-b719-bf50c659aedd/15206_shibata-shi_city_2025_citygml_1_op_fld_pref_aganogawa_shibatagawa-shibatagawahousuiro-nakatagawa_3dtiles_l2_no_texture/tileset.json` | GET 200、CORS `*` |
| 阿賀野川水系 太田川・松岡川・芋卸江川 | `https://assets.cms.plateau.reearth.io/assets/a4/ebb3b2-cfeb-478c-93b8-2ab7d41e84e0/15206_shibata-shi_city_2025_citygml_1_op_fld_pref_aganogawa_ootagawa-matsuokagawa-imooroshiegawa_3dtiles_l2_no_texture/tileset.json` | GET 200、CORS `*` |

加治川のサンプルB3DMで `uro:scale=L2（想定最大規模）`、`uro:rank`（0.5m未満、0.5m以上3m未満等）、`core:creationDate=2026-03-31` を確認。アプリは `uro:rank` に基づき標準的な浸水深色へスタイル設定する。リアルタイム洪水予測ではない。

### 関連データ

カタログ `citygml[].gspatialjp_files` の「関連データセット（v5）」:

- `https://assets.cms.plateau.reearth.io/assets/b5/aafd8b-76be-4f9b-991f-36ddb2d59d02/15206_shibata-shi_2025_related.zip`
- サイズ（カタログ値）: 127,787 bytes
- 内容: 避難施設、公園、ランドマーク、駅、鉄道、緊急輸送道路、行政界GeoJSON
- アプリ使用: 公園59件、ランドマーク122件、駅（同一位置統合後）7件
- 座標: GeoJSONのWGS84経度緯度として検証

行政界GeoJSONは `MultiLineString` 1フィーチャの新発田市全体境界で、町丁・字等の面境界ではない。そのため、人口分布には以下のe-Stat境界を使用する。

建物3D Tiles/MVT一括版は193,226,050 bytes、CityGMLは345,302,720 bytes。巨大データのためGitにコミットせず、必要時のみダウンロードする。

### ライセンス

PLATEAU Site Policy: `https://www.mlit.go.jp/plateau/site-policy/`

G空間情報センターの3D都市モデルの著作権は各地方公共団体に帰属し、権利表記がない限り公共データ利用規約（第1.0版）に準拠する。CC BY 4.0、ODC BY、ODbLでの利用も許可されている。画面内に「Project PLATEAU 2025」を常時出典表示する。

## 新発田市オープンデータ

公開ページ: `https://www.city.shibata.lg.jp/machidukuri/opendata/1024525.html`

- ページ更新日: 令和8年10月7日（2026-10-07、調査時表示）
- ライセンス: CC BY 4.0（当該ページ掲載データ）
- CSV文字コード: CP932（検証済み）

### 施設

| データ | 基準日 | URL | 生成結果 |
|---|---|---|---:|
| 避難所 | 2024-08-01 | `https://www.city.shibata.lg.jp/_res/projects/default_project/_page_/001/024/525/shelter_list_r060801.csv` | 51件 |
| 避難場所 | 2024-08-01 | `https://www.city.shibata.lg.jp/_res/projects/default_project/_page_/001/024/525/evacuation_area_list_r0608.csv` | 59件 |

緯度経度、必須列、自治体コード、名称欠損、重複を検証。両CSVで元ID `2015001500`、`2015001700`、`2015003300` が異なる施設に重複割当されているため、元IDを属性に保存し、アプリ内部IDには行番号を付与する。

### 人口

- データ: 町丁目字別・5歳階級別人口、世帯数（2025-06-30）
- URL: `https://www.city.shibata.lg.jp/_res/projects/default_project/_page_/001/024/525/r7.6.30__tyoutyoumoku5saikaikyuu.csv`
- 集計: 人口90,965人、37,773世帯、数値を公開する町丁目280行、秘匿元8行
- 秘匿処理: `X`/`*` の秘匿元は集計せず、合算値を持つ `@` 行だけを加算。男女計および年齢階級計が総人口と一致することをテストで検証。

## e-Stat 令和2年国勢調査 町丁・字等境界

- 公開元: 政府統計の総合窓口 e-Stat
- 調査: 令和2年（2020年）国勢調査、小地域（町丁・字等）境界
- 新発田市自治体コード: `15206`
- 検索画面: `https://www.e-stat.go.jp/gis/statmap-search?page=1&type=2&aggregateUnitForBoundary=A&toukeiCode=00200521&toukeiYear=2020&serveyId=A002005212020&prefCode=15&coordsys=1&format=shape&datum=2011`
- 再現可能な取得URL: `https://www.e-stat.go.jp/gis/statmap-search/data?dlserveyId=A002005212020&code=15206&coordSys=1&format=shape&downloadType=5&datum=2011`
- 取得検証: 2026-12-01にGET 200、ZIP内にShapefile/DBF/SHX/PRJを確認、288ポリゴン
- 元座標系: JGD2011緯度経度（EPSG:6668）。変換スクリプトでWGS84（EPSG:4326）へ統一
- 利用案内・注意事項: `https://www.e-stat.go.jp/help/data-definition-information/download`

新発田市人口CSVとは、NFKC、全角数字/漢数字の丁目表記、明確な新旧字体を揃えた正規化地域名で結合する。前方一致や推測による結合は行わない。

| 指標 | 結果 |
|---|---:|
| 人口CSVの地域数 | 280 |
| 結合済み地域 | 270（96.4%） |
| 結合済み人口 | 90,547人（99.5%） |
| 未結合地域 | 10 |

塗り分け値は「2025年地域人口 ÷ 2020年境界面積」の人口密度。e-Statの境界は国勢調査の調査区を基に作成され、一般の住居表示の境界と一致しない場合がある。境界年と人口時点の差、結合率、未結合数を画面とmanifestに明記する。

## 地理院タイル

- 淡色地図: `https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png`
- 全国最新写真（シームレス）: `https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/{z}/{x}/{y}.jpg`
- タイル一覧・利用条件: `https://maps.gsi.go.jp/development/ichiran.html`
- 国土地理院コンテンツ利用規約: `https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html`

地理院サーバからリアルタイムで読み込むWebアプリは、出典を常時明示しタイル一覧へリンクすることで申請不要。CesiumのCreditと画面下部に「地理院タイル」を常時表示する。全国最新写真は撮影時期の異なる空中写真を接合した背景であり、アプリ内の3D都市モデルや統計の時点を示すものではない。

## 初期カメラ

- 施設: 新発田市役所（ヨリネスしばた）
- 公式住所: 新潟県新発田市中央町3丁目3番3号
- WGS84: 経度139.326736、緯度37.9478
- 座標確認: 国土地理院住所検索 `https://msearch.gsi.go.jp/address-search/AddressSearch?q=...`（2026-11-30）

住所検索結果はカメラ位置の確認にのみ使用し、実行時API依存はない。

## 再現コマンド

```bash
npm run data:fetch
npm run data:validate
npm test
```

生成マニフェスト `public/data/manifest.json` に件数、座標系、重複、実行した検証項目を記録する。
