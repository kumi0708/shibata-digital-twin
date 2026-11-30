import { CATEGORY_META, FLOOD_LAYERS } from "../data/catalog";
import type {
  BasemapMode,
  BuildingLod,
  BuildingStyleMode,
  FacilityCategory,
  LayerVisibility,
  PopulationData,
} from "../data/types";
import { BUILDING_STYLE_LEGENDS } from "../map/buildingStyle";

interface Props {
  buildingLod: BuildingLod;
  onBuildingLod: (lod: BuildingLod) => void;
  buildingStyle: BuildingStyleMode;
  onBuildingStyle: (style: BuildingStyleMode) => void;
  basemap: BasemapMode;
  onBasemap: (basemap: BasemapMode) => void;
  facilities: LayerVisibility;
  onFacility: (category: FacilityCategory, visible: boolean) => void;
  floods: Record<string, boolean>;
  onFlood: (id: string, visible: boolean) => void;
  population: PopulationData | null;
}

const categories = Object.keys(CATEGORY_META) as FacilityCategory[];

export function LayerPanel({
  buildingLod,
  onBuildingLod,
  buildingStyle,
  onBuildingStyle,
  basemap,
  onBasemap,
  facilities,
  onFacility,
  floods,
  onFlood,
  population,
}: Props) {
  const maxAge = Math.max(...(population?.ageGroups.map((group) => group.count) ?? [1]));
  return (
    <aside className="panel layer-panel" aria-label="レイヤー設定">
      <div className="panel-heading">
        <span className="eyebrow">LAYERS</span>
        <h2>表示レイヤー</h2>
      </div>

      <section className="panel-section">
        <h3><span className="section-index">01</span> 3D都市モデル</h3>
        <div className="segmented" role="group" aria-label="建築物LOD">
          {(["off", "lod1", "lod2"] as BuildingLod[]).map((lod) => (
            <button key={lod} className={buildingLod === lod ? "active" : ""} onClick={() => onBuildingLod(lod)}>
              {lod === "off" ? "OFF" : lod.toUpperCase()}
            </button>
          ))}
        </div>
        <div className="control-caption"><span>色表現</span><small>PLATEAU実属性</small></div>
        <div className="segmented style-segmented" role="group" aria-label="建築物の色表現">
          {(["original", "height", "usage"] as BuildingStyleMode[]).map((style) => (
            <button key={style} className={buildingStyle === style ? "active" : ""} onClick={() => onBuildingStyle(style)}>
              {{ original: "原色", height: "高さ", usage: "用途" }[style]}
            </button>
          ))}
        </div>
        {buildingStyle !== "original" && (
          <div className="building-legend" aria-label={`${buildingStyle === "height" ? "高さ" : "用途"}色分け凡例`}>
            {BUILDING_STYLE_LEGENDS[buildingStyle].map((item) => (
              <span key={item.label}><i style={{ background: item.color }} />{item.label}</span>
            ))}
          </div>
        )}
        <div className="control-caption"><span>背景地図</span></div>
        <div className="segmented basemap-segmented" role="group" aria-label="背景地図">
          {(["pale", "photo"] as BasemapMode[]).map((mode) => (
            <button key={mode} className={basemap === mode ? "active" : ""} onClick={() => onBasemap(mode)}>
              {mode === "pale" ? "淡色地図" : "航空写真"}
            </button>
          ))}
        </div>
        <p className="microcopy">2025年度 / 仕様5.0 / 原色は配信モデルの質感を使用</p>
      </section>

      <section className="panel-section">
        <h3><span className="section-index">02</span> 防災・施設</h3>
        <div className="toggle-list">
          {categories.map((category) => (
            <label key={category}>
              <span className="layer-dot" style={{ background: CATEGORY_META[category].color }} />
              <span>{CATEGORY_META[category].label}</span>
              <input
                type="checkbox"
                checked={facilities[category]}
                onChange={(event) => onFacility(category, event.target.checked)}
              />
              <span className="switch" aria-hidden="true" />
            </label>
          ))}
        </div>
      </section>

      <section className="panel-section flood-section">
        <h3><span className="section-index">03</span> 洪水浸水想定区域</h3>
        <p className="scenario-tag">2025年度・想定最大規模（L2）</p>
        <div className="toggle-list compact">
          {FLOOD_LAYERS.map((layer) => (
            <label key={layer.id} title={layer.name}>
              <span className="flood-swatch" />
              <span>{layer.shortName}</span>
              <input
                type="checkbox"
                checked={Boolean(floods[layer.id])}
                onChange={(event) => onFlood(layer.id, event.target.checked)}
              />
              <span className="switch" aria-hidden="true" />
            </label>
          ))}
        </div>
        <p className="warning-copy">リアルタイム洪水予測ではありません。河川・想定条件ごとに個別表示します。</p>
      </section>

      {population && (
        <section className="panel-section stats-section">
          <h3><span className="section-index">04</span> 人口統計</h3>
          <p className="stats-date">集計時点 {population.asOf.replaceAll("/", ".")}</p>
          <div className="stat-cards">
            <div><strong>{population.totalPopulation.toLocaleString("ja-JP")}</strong><span>人口</span></div>
            <div><strong>{population.households.toLocaleString("ja-JP")}</strong><span>世帯</span></div>
          </div>
          <div className="age-bars" aria-label="5歳階級別人口グラフ">
            {population.ageGroups.map((group) => (
              <div key={group.label} title={`${group.label}: ${group.count.toLocaleString("ja-JP")}人`}>
                <span>{group.label.replace("歳", "")}</span>
                <i style={{ height: `${Math.max(3, (group.count / maxAge) * 42)}px` }} />
              </div>
            ))}
          </div>
          <p className="microcopy">境界結合は未実施のため、架空のヒートマップは表示しません。</p>
        </section>
      )}
    </aside>
  );
}
