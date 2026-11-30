import type { FacilityCategory } from "./types";

export const CITY_HALL = {
  name: "新発田市役所（ヨリネスしばた）",
  longitude: 139.326736,
  latitude: 37.9478,
  address: "新潟県新発田市中央町3丁目3番3号",
  coordinateSource: "国土地理院 住所検索（2026-11-30確認）",
} as const;

export const BUILDING_LAYERS = {
  lod1: {
    label: "建築物 LOD1",
    url: "https://api.plateauview.mlit.go.jp/datacatalog/3dtiles/15206-bldg-lod1-texture-2025/tileset.json",
  },
  lod2: {
    label: "建築物 LOD2",
    url: "https://api.plateauview.mlit.go.jp/datacatalog/3dtiles/15206-bldg-lod2-texture-2025/tileset.json",
  },
} as const;

export const FLOOD_LAYERS = [
  {
    id: "kajikawa-l2",
    shortName: "加治川",
    name: "加治川水系 加治川（都道府県管理区間）",
    scenario: "想定最大規模（L2）",
    url: "https://assets.cms.plateau.reearth.io/assets/55/4336e1-2f67-463d-ae94-d4e384500bfd/15206_shibata-shi_city_2025_citygml_1_op_fld_pref_kajikawa-kajikawa_3dtiles_l2_no_texture/tileset.json",
  },
  {
    id: "shibatagawa-l2",
    shortName: "新発田川ほか",
    name: "阿賀野川水系 新発田川・新発田川放水路・中田川（都道府県管理区間）",
    scenario: "想定最大規模（L2）",
    url: "https://assets.cms.plateau.reearth.io/assets/70/e4bdfc-0d33-4a6d-b719-bf50c659aedd/15206_shibata-shi_city_2025_citygml_1_op_fld_pref_aganogawa_shibatagawa-shibatagawahousuiro-nakatagawa_3dtiles_l2_no_texture/tileset.json",
  },
  {
    id: "ootagawa-l2",
    shortName: "太田川ほか",
    name: "阿賀野川水系 太田川・松岡川・芋卸江川（都道府県管理区間）",
    scenario: "想定最大規模（L2）",
    url: "https://assets.cms.plateau.reearth.io/assets/a4/ebb3b2-cfeb-478c-93b8-2ab7d41e84e0/15206_shibata-shi_city_2025_citygml_1_op_fld_pref_aganogawa_ootagawa-matsuokagawa-imooroshiegawa_3dtiles_l2_no_texture/tileset.json",
  },
] as const;

export const CATEGORY_META: Record<FacilityCategory, { label: string; color: string; glyph: string }> = {
  shelter: { label: "指定避難所", color: "#ff6b6b", glyph: "避" },
  evacuation: { label: "指定緊急避難場所", color: "#ffb84d", glyph: "逃" },
  park: { label: "公園", color: "#65d68a", glyph: "公" },
  landmark: { label: "ランドマーク", color: "#c695ff", glyph: "標" },
  station: { label: "駅", color: "#51c8ff", glyph: "駅" },
};

export const SOURCES = {
  plateauCatalog: "https://api.plateauview.mlit.go.jp/datacatalog/plateau-datasets",
  plateauDocs: "https://docs.plateauview.mlit.go.jp/datasets/3d-tiles/",
  plateauPolicy: "https://www.mlit.go.jp/plateau/site-policy/",
  shibataOpenData: "https://www.city.shibata.lg.jp/machidukuri/opendata/1024525.html",
  gsiTiles: "https://maps.gsi.go.jp/development/ichiran.html",
  officialDisaster: "https://www.city.shibata.lg.jp/1008718/index.html",
  estatBoundary: "https://www.e-stat.go.jp/gis/statmap-search?page=1&type=2&aggregateUnitForBoundary=A&toukeiCode=00200521&toukeiYear=2020&serveyId=A002005212020&prefCode=15&coordsys=1&format=shape&datum=2011",
} as const;
