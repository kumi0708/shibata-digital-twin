# アーキテクチャ

## 実行構成

静的SPAのみ。ViteがReact/TypeScriptをビルドし、CesiumJSがブラウザから地理院タイルとPLATEAU 3D Tilesを直接取得する。バックエンド、DB、プロキシ、APIキー、Cesium ionは使用しない。

```text
Browser
├── React UI
│   ├── LayerPanel / DetailPanel / SearchBar / Legend
│   └── public/data/*.json（軽量・再配布可能）
└── Cesium Viewer
    ├── 地理院淡色タイル
    ├── EllipsoidTerrainProvider
    ├── PLATEAU 建築物 LOD1/LOD2
    ├── PLATEAU 洪水 3D Tiles
    ├── e-Stat町丁・字等境界（GeoJSON）
    └── Entity（施設ポイント）
```

## ライフサイクル

`src/map/Viewer.tsx` はReact effect内でViewerを1回生成し、cleanupでScreenSpaceEventHandler、キャッシュ参照、Viewerを破棄する。React StrictModeの開発時再マウントでも同時に二重生成しない。

建築物と洪水tilesetは初回表示時に遅延ロードし、以後はメモリ内で `show` を切り替える。`requestRenderMode=true`、`maximumRenderTimeChange=Infinity`、端末幅別 `maximumScreenSpaceError` とMSAAを設定する。

## ion依存の排除

- `baseLayer` に `UrlTemplateImageryProvider`（地理院タイル）を明示
- `terrainProvider` に `EllipsoidTerrainProvider` を明示
- Geocoder、BaseLayerPicker、既定Home、InfoBox等を無効化
- ionトークンを設定しない

## データパイプライン

`scripts/fetch-data.mjs` が公式配布物を取得し、次を実行する。

1. CP932 CSVをUTF-8へデコード
2. 必須列・自治体コード・欠損を検証
3. 緯度経度を数値化し新発田市周辺のWGS84範囲を検証
4. 元ID重複を記録し、内部IDを衝突しない形式へ変換
5. 同名同座標の駅レコードを統合
6. 秘匿人口行を二重加算せず集計
7. e-Stat ShapefileをShift_JISで読み、JGD2011からWGS84へ変換
8. 全角数字・漢数字・明確な新旧字体を正規化し、人口地域名と境界名を結合
9. 人口カバー率・地域結合率・未結合一覧をmanifestに記録
10. `public/data/*.json` / `population-areas.geojson` とmanifestを出力

データ変換の純粋関数はVitestで検証する。

## GitHub Pages

Actions環境ではViteの `base` を `/shibata-digital-twin/` に設定する。`vite-plugin-static-copy` がCesiumのWorkers/Assets/Widgets/ThirdPartyを `dist/cesium/` へ配置し、実行時の `buildModuleUrl` も `import.meta.env.BASE_URL` から同じサブパスを参照する。

## セキュリティと制約

外部データは読み取りだけで、ユーザー情報を送信しない。表示属性はReactのテキストとして描画しHTMLを注入しない。配信元障害やCORS変更はクライアント側で検出し、成功扱いにせずエラーと再試行を表示する。
