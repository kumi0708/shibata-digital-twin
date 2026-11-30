import { useEffect, useMemo, useRef, useState } from "react";
import { DetailPanel } from "./components/DetailPanel";
import { LayerPanel } from "./components/LayerPanel";
import { Legend, PopulationLegend } from "./components/Legend";
import { SearchBar } from "./components/SearchBar";
import { CITY_HALL, FLOOD_LAYERS, SOURCES } from "./data/catalog";
import { loadFacilities, loadPopulation } from "./data/loaders";
import type {
  BasemapMode,
  BuildingLod,
  BuildingStyleMode,
  Facility,
  FacilityCategory,
  LayerVisibility,
  MapLoadState,
  PopulationData,
  SelectionDetail,
} from "./data/types";
import { MapViewer, type MapViewerHandle } from "./map/Viewer";

const initialDetail: SelectionDetail = {
  kind: "facility",
  title: CITY_HALL.name,
  subtitle: "初期表示地点",
  properties: {
    住所: CITY_HALL.address,
    経度: CITY_HALL.longitude,
    緯度: CITY_HALL.latitude,
    座標確認元: CITY_HALL.coordinateSource,
    地形: "WGS84楕円体（標高地形ではありません）",
  },
  source: "新発田市公式ホームページ / 国土地理院",
};

const initialFacilities: LayerVisibility = {
  shelter: true,
  evacuation: true,
  park: false,
  landmark: false,
  station: true,
};

export default function App() {
  const mapRef = useRef<MapViewerHandle>(null);
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [population, setPopulation] = useState<PopulationData | null>(null);
  const [populationVisible, setPopulationVisible] = useState(false);
  const [dataError, setDataError] = useState("");
  const [buildingLod, setBuildingLod] = useState<BuildingLod>("lod1");
  const [buildingStyle, setBuildingStyle] = useState<BuildingStyleMode>("height");
  const [basemap, setBasemap] = useState<BasemapMode>("pale");
  const [facilityVisibility, setFacilityVisibility] = useState(initialFacilities);
  const [floodVisibility, setFloodVisibility] = useState<Record<string, boolean>>(
    Object.fromEntries(FLOOD_LAYERS.map((layer) => [layer.id, false])),
  );
  const [detail, setDetail] = useState<SelectionDetail>(initialDetail);
  const [loadState, setLoadState] = useState<MapLoadState>({ state: "idle", message: "地図を初期化中…" });
  const [retryToken, setRetryToken] = useState(0);
  const [leftOpen, setLeftOpen] = useState(false);
  const [rightOpen, setRightOpen] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([loadFacilities(), loadPopulation()])
      .then(([facilityDocument, populationDocument]) => {
        if (!active) return;
        setFacilities(facilityDocument.facilities);
        setPopulation(populationDocument);
      })
      .catch((error: unknown) => {
        if (active) setDataError(error instanceof Error ? error.message : String(error));
      });
    return () => {
      active = false;
    };
  }, []);

  const floodActive = useMemo(() => Object.values(floodVisibility).some(Boolean), [floodVisibility]);

  const selectFacility = (facility: Facility) => {
    setDetail({
      kind: "facility",
      title: facility.name,
      subtitle: facility.category === "evacuation" ? "指定緊急避難場所" : "取得済み施設",
      properties: facility.properties,
      source: facility.source,
    });
    setRightOpen(true);
    mapRef.current?.focus(facility.longitude, facility.latitude);
  };

  const updateFacility = (category: FacilityCategory, visible: boolean) => {
    setFacilityVisibility((current) => ({ ...current, [category]: visible }));
  };

  return (
    <main className="app-shell">
      <MapViewer
        ref={mapRef}
        facilities={facilities}
        facilityVisibility={facilityVisibility}
        buildingLod={buildingLod}
        buildingStyle={buildingStyle}
        basemap={basemap}
        floodVisibility={floodVisibility}
        populationVisible={populationVisible}
        retryToken={retryToken}
        onLoadState={setLoadState}
        onSelect={(selected) => { setDetail(selected); setRightOpen(true); }}
      />

      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
          <div><strong>SHIBATA</strong><span>DIGITAL TWIN</span></div>
          <small>新発田市 3D都市ビューワー</small>
        </div>
        <SearchBar facilities={facilities} onSelect={selectFacility} />
        <div className="view-controls" aria-label="地図操作">
          <button onClick={() => setLeftOpen((open) => !open)} className="mobile-only" aria-label="レイヤーパネル">☷</button>
          <button onClick={() => mapRef.current?.home()} aria-label="ホームへ移動">⌂</button>
          <button onClick={() => mapRef.current?.setMode("2d")}>2D</button>
          <button onClick={() => mapRef.current?.setMode("3d")}>3D</button>
          <button onClick={() => setRightOpen((open) => !open)} className="mobile-only" aria-label="詳細パネル">ⓘ</button>
        </div>
      </header>

      <div className={`left-dock ${leftOpen ? "open" : ""}`}>
        <button className="panel-close mobile-only" onClick={() => setLeftOpen(false)} aria-label="閉じる">×</button>
        <LayerPanel
          buildingLod={buildingLod}
          onBuildingLod={setBuildingLod}
          buildingStyle={buildingStyle}
          onBuildingStyle={setBuildingStyle}
          basemap={basemap}
          onBasemap={setBasemap}
          facilities={facilityVisibility}
          onFacility={updateFacility}
          floods={floodVisibility}
          onFlood={(id, visible) => setFloodVisibility((current) => ({ ...current, [id]: visible }))}
          population={population}
          populationVisible={populationVisible}
          onPopulationVisible={setPopulationVisible}
        />
      </div>

      <div className={`right-dock ${rightOpen ? "open" : ""}`}>
        <button className="panel-close mobile-only" onClick={() => setRightOpen(false)} aria-label="閉じる">×</button>
        <DetailPanel detail={detail} />
      </div>

      {(loadState.state === "loading" || loadState.state === "error" || dataError) && (
        <div className={`load-toast ${loadState.state === "error" || dataError ? "error" : ""}`} role="status">
          <span className="load-pulse" />
          <p>{dataError || loadState.message}</p>
          {(loadState.state === "error" || dataError) && (
            <button onClick={() => { setDataError(""); setRetryToken((token) => token + 1); }}>再試行</button>
          )}
        </div>
      )}

      {floodActive && <Legend />}
      {populationVisible && <PopulationLegend />}

      <footer className="attribution-bar">
        <div>
          <span className="terrain-chip">地形: WGS84楕円体</span>
          <span>標高地形ではありません</span>
        </div>
        <nav aria-label="出典">
          <span>出典:</span>
          <a href={SOURCES.gsiTiles} target="_blank" rel="noreferrer">地理院タイル</a>
          <a href={SOURCES.plateauDocs} target="_blank" rel="noreferrer">Project PLATEAU 2025</a>
          <a href={SOURCES.shibataOpenData} target="_blank" rel="noreferrer">新発田市オープンデータ</a>
          <a href={SOURCES.estatBoundary} target="_blank" rel="noreferrer">e-Stat境界</a>
          <a href={SOURCES.officialDisaster} target="_blank" rel="noreferrer">公式防災情報 ↗</a>
        </nav>
      </footer>
    </main>
  );
}
