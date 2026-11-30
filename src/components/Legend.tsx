export function Legend() {
  return (
    <div className="legend" aria-label="洪水浸水深の凡例">
      <div><strong>洪水浸水想定</strong><span>想定最大規模</span></div>
      <div className="legend-scale" aria-hidden="true" />
      <div className="legend-labels"><span>浅い</span><span>深い</span></div>
      <small>色は配信3D Tilesの表現に従います</small>
    </div>
  );
}

export function PopulationLegend() {
  return (
    <div className="legend population-legend" aria-label="人口密度の凡例">
      <div><strong>人口密度</strong><span>2025.06.30</span></div>
      <div className="population-legend-scale" aria-hidden="true" />
      <div className="legend-labels"><span>500人/km²未満</span><span>4,000人/km²以上</span></div>
      <small>2020年国勢調査境界と地域名結合</small>
    </div>
  );
}
