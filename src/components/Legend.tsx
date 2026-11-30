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
