import { Cesium3DTileColorBlendMode, Cesium3DTileStyle, type Cesium3DTileset } from "cesium";
import type { BuildingStyleMode } from "../data/types";

export const BUILDING_STYLE_LEGENDS = {
  height: [
    { label: "0–5m", color: "#57c7a2" },
    { label: "5–10m", color: "#a7d957" },
    { label: "10–20m", color: "#ffd166" },
    { label: "20–40m", color: "#f47d6c" },
    { label: "40m以上", color: "#bc79ed" },
  ],
  usage: [
    { label: "住宅", color: "#74d9b8" },
    { label: "商業", color: "#f2b45f" },
    { label: "公共", color: "#67a9e8" },
    { label: "工業", color: "#c78ae5" },
    { label: "その他", color: "#9aa9aa" },
  ],
} as const;

export function applyBuildingStyle(tileset: Cesium3DTileset, mode: BuildingStyleMode): void {
  if (mode === "original") {
    tileset.style = undefined;
    tileset.colorBlendMode = Cesium3DTileColorBlendMode.HIGHLIGHT;
    return;
  }

  tileset.colorBlendMode = Cesium3DTileColorBlendMode.REPLACE;
  tileset.style = new Cesium3DTileStyle({
    color: {
      conditions:
        mode === "height"
          ? [
              ["${feature['bldg:measuredHeight']} >= 40", 'color("#bc79ed", 1.0)'],
              ["${feature['bldg:measuredHeight']} >= 20", 'color("#f47d6c", 1.0)'],
              ["${feature['bldg:measuredHeight']} >= 10", 'color("#ffd166", 1.0)'],
              ["${feature['bldg:measuredHeight']} >= 5", 'color("#a7d957", 1.0)'],
              ["${feature['bldg:measuredHeight']} >= 0", 'color("#57c7a2", 1.0)'],
              ["true", 'color("#89999a", 0.9)'],
            ]
          : [
              [
                "${feature['bldg:usage']} === '独立住宅' || ${feature['bldg:usage']} === '住宅' || ${feature['bldg:usage']} === '共同住宅' || ${feature['bldg:usage']} === '店舗等併用住宅'",
                'color("#74d9b8", 0.96)',
              ],
              [
                "${feature['bldg:usage']} === '業務施設' || ${feature['bldg:usage']} === '商業施設' || ${feature['bldg:usage']} === '宿泊施設' || ${feature['bldg:usage']} === '商住併用' || ${feature['bldg:usage']} === '店舗等'",
                'color("#f2b45f", 0.96)',
              ],
              [
                "${feature['bldg:usage']} === '官公庁施設' || ${feature['bldg:usage']} === '文教厚生施設' || ${feature['bldg:usage']} === '供給処理施設'",
                'color("#67a9e8", 0.96)',
              ],
              [
                "${feature['bldg:usage']} === '工場' || ${feature['bldg:usage']} === '倉庫' || ${feature['bldg:usage']} === '運輸倉庫施設' || ${feature['bldg:usage']} === '作業所併用住宅' || ${feature['bldg:usage']} === '農林漁業用施設'",
                'color("#c78ae5", 0.96)',
              ],
              ["true", 'color("#9aa9aa", 0.92)'],
            ],
    },
  });
}
