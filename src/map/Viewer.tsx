import {
  buildModuleUrl,
  Cesium3DTileFeature,
  Cesium3DTileStyle,
  Cesium3DTileset,
  Color,
  ColorMaterialProperty,
  ConstantProperty,
  Credit,
  EllipsoidTerrainProvider,
  Entity,
  GeoJsonDataSource,
  ImageryLayer,
  JulianDate,
  PostProcessStageLibrary,
  ScreenSpaceEventHandler,
  ScreenSpaceEventType,
  SceneMode,
  UrlTemplateImageryProvider,
  Viewer as CesiumViewer,
} from "cesium";
import "cesium/Build/Cesium/Widgets/widgets.css";
import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { BUILDING_LAYERS, CATEGORY_META, FLOOD_LAYERS } from "../data/catalog";
import type {
  BasemapMode,
  BuildingLod,
  BuildingStyleMode,
  Facility,
  LayerVisibility,
  MapLoadState,
  SelectionDetail,
} from "../data/types";
import { flyHome, flyToPoint, viewHome2D } from "./camera";
import { addFacilityEntities, updateFacilityVisibility } from "./layers";
import { applyBuildingStyle } from "./buildingStyle";

export interface MapViewerHandle {
  home: () => void;
  setMode: (mode: "2d" | "3d") => void;
  focus: (longitude: number, latitude: number) => void;
}

interface Props {
  facilities: Facility[];
  facilityVisibility: LayerVisibility;
  buildingLod: BuildingLod;
  buildingStyle: BuildingStyleMode;
  basemap: BasemapMode;
  floodVisibility: Record<string, boolean>;
  populationVisible: boolean;
  retryToken: number;
  onLoadState: (state: MapLoadState) => void;
  onSelect: (detail: SelectionDetail) => void;
}

function displayValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.find((item) => item !== null && item !== "") ?? "—";
  if (value && typeof value === "object") return JSON.stringify(value);
  return value;
}

function populationDensityColor(density: number | null) {
  if (density === null) return Color.fromCssColorString("#667572").withAlpha(0.18);
  if (density < 500) return Color.fromCssColorString("#e8f7d4").withAlpha(0.42);
  if (density < 1_000) return Color.fromCssColorString("#a7e6bc").withAlpha(0.46);
  if (density < 2_000) return Color.fromCssColorString("#5fd0ae").withAlpha(0.5);
  if (density < 4_000) return Color.fromCssColorString("#2d9f9b").withAlpha(0.54);
  return Color.fromCssColorString("#31578e").withAlpha(0.58);
}

export const MapViewer = forwardRef<MapViewerHandle, Props>(function MapViewer(
  {
    facilities,
    facilityVisibility,
    buildingLod,
    buildingStyle,
    basemap,
    floodVisibility,
    populationVisible,
    retryToken,
    onLoadState,
    onSelect,
  },
  ref,
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<CesiumViewer | null>(null);
  const basemapRef = useRef<{ pale: ImageryLayer; photo: ImageryLayer } | null>(null);
  const buildingRef = useRef(new Map<Exclude<BuildingLod, "off">, Cesium3DTileset>());
  const floodRef = useRef(new Map<string, Cesium3DTileset>());
  const populationRef = useRef<GeoJsonDataSource | null>(null);
  const entityRef = useRef(new Map<string, Entity>());
  const selectedFeatureRef = useRef<Cesium3DTileFeature | null>(null);
  const selectedColorRef = useRef<Color | null>(null);
  const facilityByIdRef = useRef(new Map<string, Facility>());
  const callbacksRef = useRef({ onLoadState, onSelect });
  const buildingLodRef = useRef(buildingLod);

  callbacksRef.current = { onLoadState, onSelect };
  buildingLodRef.current = buildingLod;
  facilityByIdRef.current = new Map(facilities.map((facility) => [facility.id, facility]));

  useImperativeHandle(ref, () => ({
    home: () => {
      const viewer = viewerRef.current;
      if (!viewer || viewer.isDestroyed()) return;
      if (viewer.scene.mode === SceneMode.SCENE2D) viewHome2D(viewer.camera);
      else flyHome(viewer.camera);
    },
    setMode: (mode) => {
      const viewer = viewerRef.current;
      if (!viewer || viewer.isDestroyed()) return;
      const targetMode = mode === "2d" ? SceneMode.SCENE2D : SceneMode.SCENE3D;
      if (viewer.scene.mode === targetMode) {
        if (mode === "2d") viewHome2D(viewer.camera);
        else flyHome(viewer.camera);
        return;
      }
      const removeListener = viewer.scene.morphComplete.addEventListener(() => {
        removeListener();
        if (mode === "2d") viewHome2D(viewer.camera);
        else flyHome(viewer.camera, 0);
        viewer.scene.requestRender();
      });
      if (mode === "2d") viewer.scene.morphTo2D(0.8);
      else viewer.scene.morphTo3D(0.8);
    },
    focus: (longitude, latitude) => {
      const viewer = viewerRef.current;
      if (viewer && !viewer.isDestroyed()) flyToPoint(viewer.camera, longitude, latitude);
    },
  }));

  useEffect(() => {
    if (!containerRef.current) return;
    (buildModuleUrl as typeof buildModuleUrl & { setBaseUrl: (url: string) => void }).setBaseUrl(
      `${import.meta.env.BASE_URL}cesium/`,
    );
    const gsiProvider = new UrlTemplateImageryProvider({
      url: "https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png",
      minimumLevel: 2,
      maximumLevel: 18,
      credit: new Credit(
        '<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noopener">地理院タイル</a>',
      ),
    });
    const photoProvider = new UrlTemplateImageryProvider({
      url: "https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/{z}/{x}/{y}.jpg",
      minimumLevel: 2,
      maximumLevel: 18,
      credit: new Credit(
        '<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noopener">地理院タイル（全国最新写真）</a>',
      ),
    });
    const paleLayer = new ImageryLayer(gsiProvider);
    const viewer = new CesiumViewer(containerRef.current, {
      baseLayer: paleLayer,
      terrainProvider: new EllipsoidTerrainProvider(),
      animation: false,
      baseLayerPicker: false,
      fullscreenButton: false,
      geocoder: false,
      homeButton: false,
      infoBox: false,
      navigationHelpButton: false,
      sceneModePicker: false,
      selectionIndicator: false,
      timeline: false,
      requestRenderMode: true,
      maximumRenderTimeChange: Number.POSITIVE_INFINITY,
      useBrowserRecommendedResolution: true,
      msaaSamples: window.innerWidth < 768 ? 1 : 4,
    });
    const photoLayer = new ImageryLayer(photoProvider);
    viewer.imageryLayers.add(photoLayer);
    photoLayer.show = false;
    basemapRef.current = { pale: paleLayer, photo: photoLayer };
    viewerRef.current = viewer;
    viewer.scene.globe.depthTestAgainstTerrain = false;
    viewer.scene.globe.baseColor = Color.fromCssColorString("#071216");
    viewer.scene.screenSpaceCameraController.minimumZoomDistance = 20;
    viewer.scene.screenSpaceCameraController.maximumZoomDistance = 300000;
    if (window.innerWidth >= 768 && PostProcessStageLibrary.isAmbientOcclusionSupported(viewer.scene)) {
      viewer.scene.postProcessStages.ambientOcclusion.enabled = true;
      viewer.scene.postProcessStages.ambientOcclusion.uniforms.intensity = 1.6;
      viewer.scene.postProcessStages.ambientOcclusion.uniforms.bias = 0.1;
      viewer.scene.postProcessStages.ambientOcclusion.uniforms.lengthCap = 0.12;
    }
    flyHome(viewer.camera, 0);

    const handler = new ScreenSpaceEventHandler(viewer.scene.canvas);
    handler.setInputAction((movement: ScreenSpaceEventHandler.PositionedEvent) => {
      if (selectedFeatureRef.current && selectedColorRef.current) {
        selectedFeatureRef.current.color = Color.clone(selectedColorRef.current);
        selectedFeatureRef.current = null;
        selectedColorRef.current = null;
      }
      const picked = viewer.scene.pick(movement.position);
      if (!picked) {
        viewer.scene.requestRender();
        return;
      }
      const entity = picked.id instanceof Entity ? picked.id : undefined;
      if (entity) {
        const values = entity.properties?.getValue(JulianDate.now()) as Record<string, unknown> | undefined;
        const facilityId = typeof values?.facilityId === "string" ? values.facilityId : undefined;
        const facility = facilityId ? facilityByIdRef.current.get(facilityId) : undefined;
        if (facility) {
          callbacksRef.current.onSelect({
            kind: "facility",
            title: facility.name,
            subtitle: CATEGORY_META[facility.category].label,
            properties: facility.properties,
            source: facility.source,
          });
          return;
        }
        if (typeof values?.boundaryName === "string") {
          const matched = values.matched === true;
          const population = typeof values.currentPopulation === "number" ? values.currentPopulation : null;
          const households = typeof values.currentHouseholds === "number" ? values.currentHouseholds : null;
          const density = typeof values.populationDensity === "number" ? values.populationDensity : null;
          callbacksRef.current.onSelect({
            kind: "population",
            title: String(values.populationName || values.boundaryName),
            subtitle: matched ? "地域別人口密度" : "2025年人口CSVと未結合の境界",
            properties: {
              "人口（2025）": population === null ? "未結合" : `${population.toLocaleString("ja-JP")} 人`,
              "世帯数（2025）": households === null ? "未結合" : `${households.toLocaleString("ja-JP")} 世帯`,
              "人口密度": density === null ? "算出対象外" : `${density.toLocaleString("ja-JP")} 人/km²`,
              "人口集計時点": values.populationAsOf,
              "境界名称（e-Stat）": values.boundaryName,
              "境界年": "2020年国勢調査",
              "境界面積": `${values.areaSquareKilometres} km²`,
              "2020年国勢調査人口": `${Number(values.censusPopulation2020).toLocaleString("ja-JP")} 人`,
              "結合方法": values.matchMethod ?? "未結合",
            },
            source: "新発田市 住民基本台帳人口（2025年6月30日） / e-Stat 2020年国勢調査 町丁・字等境界",
          });
          return;
        }
      }
      if (picked instanceof Cesium3DTileFeature) {
        selectedFeatureRef.current = picked;
        selectedColorRef.current = Color.clone(picked.color);
        picked.color = Color.fromCssColorString("#ffe072");
        const properties = Object.fromEntries(
          picked
            .getPropertyIds()
            .map((id) => [id, displayValue(picked.getProperty(id))])
            .filter(([id, value]) => id !== "attributes" && value !== undefined && value !== null && value !== "")
            .slice(0, 36),
        );
        const title = String(
          properties["gml:name"] ??
            properties["uro:BuildingIDAttribute_uro:buildingID"] ??
            properties.gml_id ??
            "建築物",
        );
        const isFlood = properties.feature_type === "wtr:WaterBody" || properties["wtr:function"] === "洪水浸水想定区域";
        callbacksRef.current.onSelect(
          isFlood
            ? {
                kind: "flood",
                title: String(properties["gml:name"] ?? "洪水浸水想定区域"),
                subtitle: String(properties["uro:scale"] ?? "洪水浸水想定区域"),
                properties,
                source: "国土交通省 Project PLATEAU 2025年度 新発田市 洪水浸水想定区域モデル",
              }
            : {
                kind: "building",
                title,
                subtitle: `PLATEAU 建築物 ${buildingLodRef.current.toUpperCase()}`,
                properties,
                source: "国土交通省 Project PLATEAU 2025年度 新発田市3D都市モデル",
              },
        );
        viewer.scene.requestRender();
      }
    }, ScreenSpaceEventType.LEFT_CLICK);

    const resize = () => viewer.resize();
    window.addEventListener("resize", resize);
    return () => {
      window.removeEventListener("resize", resize);
      handler.destroy();
      entityRef.current.clear();
      buildingRef.current.clear();
      floodRef.current.clear();
      populationRef.current = null;
      selectedFeatureRef.current = null;
      selectedColorRef.current = null;
      if (!viewer.isDestroyed()) viewer.destroy();
      viewerRef.current = null;
      basemapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const viewer = viewerRef.current;
    const layers = basemapRef.current;
    if (!viewer || viewer.isDestroyed() || !layers) return;
    layers.pale.show = basemap === "pale";
    layers.photo.show = basemap === "photo";
    viewer.scene.requestRender();
  }, [basemap]);

  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer || viewer.isDestroyed()) return;
    const cached = populationRef.current;
    if (cached) {
      cached.show = populationVisible;
      callbacksRef.current.onLoadState({
        state: "ready",
        message: populationVisible ? "地域別人口密度 表示中" : "地域別人口密度は非表示です",
      });
      viewer.scene.requestRender();
      return;
    }
    if (!populationVisible) {
      callbacksRef.current.onLoadState({ state: "ready", message: "地域別人口密度は非表示です" });
      return;
    }

    let cancelled = false;
    callbacksRef.current.onLoadState({ state: "loading", message: "地域別人口密度を読み込み中…" });
    void GeoJsonDataSource.load(`${import.meta.env.BASE_URL}data/population-areas.geojson`, {
      clampToGround: true,
    })
      .then((dataSource) => {
        if (cancelled || viewer.isDestroyed()) return;
        for (const entity of dataSource.entities.values) {
          const values = entity.properties?.getValue(JulianDate.now()) as Record<string, unknown> | undefined;
          const density = typeof values?.populationDensity === "number" ? values.populationDensity : null;
          if (entity.polygon) {
            entity.polygon.material = new ColorMaterialProperty(populationDensityColor(density));
            entity.polygon.outline = new ConstantProperty(false);
          }
        }
        populationRef.current = dataSource;
        void viewer.dataSources.add(dataSource);
        dataSource.show = true;
        callbacksRef.current.onLoadState({ state: "ready", message: "地域別人口密度 表示中" });
        viewer.scene.requestRender();
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        callbacksRef.current.onLoadState({
          state: "error",
          message: `人口境界データを読み込めませんでした: ${error instanceof Error ? error.message : String(error)}`,
        });
      });
    return () => {
      cancelled = true;
    };
  }, [populationVisible, retryToken]);

  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer || viewer.isDestroyed() || facilities.length === 0 || entityRef.current.size > 0) return;
    entityRef.current = addFacilityEntities(viewer, facilities);
    updateFacilityVisibility(entityRef.current, facilities, facilityVisibility);
    viewer.scene.requestRender();
  }, [facilities, facilityVisibility]);

  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer || viewer.isDestroyed()) return;
    updateFacilityVisibility(entityRef.current, facilities, facilityVisibility);
    viewer.scene.requestRender();
  }, [facilities, facilityVisibility]);

  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer || viewer.isDestroyed()) return;
    selectedFeatureRef.current = null;
    selectedColorRef.current = null;
    for (const tileset of buildingRef.current.values()) tileset.show = false;
    if (buildingLod === "off") {
      callbacksRef.current.onLoadState({ state: "ready", message: "建築物レイヤーは非表示です" });
      viewer.scene.requestRender();
      return;
    }
    const cached = buildingRef.current.get(buildingLod);
    if (cached) {
      cached.show = true;
      applyBuildingStyle(cached, buildingStyle);
      callbacksRef.current.onLoadState({ state: "ready", message: `${BUILDING_LAYERS[buildingLod].label} 表示中` });
      viewer.scene.requestRender();
      return;
    }
    let cancelled = false;
    callbacksRef.current.onLoadState({ state: "loading", message: `${BUILDING_LAYERS[buildingLod].label} を読み込み中…` });
    void Cesium3DTileset.fromUrl(BUILDING_LAYERS[buildingLod].url, {
      maximumScreenSpaceError: window.innerWidth < 768 ? 28 : 16,
      dynamicScreenSpaceError: true,
      skipLevelOfDetail: true,
      preferLeaves: false,
    })
      .then((tileset) => {
        if (cancelled || viewer.isDestroyed()) return;
        buildingRef.current.set(buildingLod, tileset);
        applyBuildingStyle(tileset, buildingStyle);
        viewer.scene.primitives.add(tileset);
        callbacksRef.current.onLoadState({ state: "ready", message: `${BUILDING_LAYERS[buildingLod].label} 表示中` });
        viewer.scene.requestRender();
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        callbacksRef.current.onLoadState({
          state: "error",
          message: `建築物データを読み込めませんでした: ${error instanceof Error ? error.message : String(error)}`,
        });
      });
    return () => {
      cancelled = true;
    };
  }, [buildingLod, buildingStyle, retryToken]);

  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer || viewer.isDestroyed()) return;
    selectedFeatureRef.current = null;
    selectedColorRef.current = null;
    for (const tileset of buildingRef.current.values()) applyBuildingStyle(tileset, buildingStyle);
    viewer.scene.requestRender();
  }, [buildingStyle]);

  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer || viewer.isDestroyed()) return;
    let cancelled = false;
    for (const layer of FLOOD_LAYERS) {
      const visible = Boolean(floodVisibility[layer.id]);
      const cached = floodRef.current.get(layer.id);
      if (cached) {
        cached.show = visible;
        continue;
      }
      if (!visible) continue;
      callbacksRef.current.onLoadState({ state: "loading", message: `${layer.shortName} 洪水モデルを読み込み中…` });
      void Cesium3DTileset.fromUrl(layer.url, {
        maximumScreenSpaceError: window.innerWidth < 768 ? 30 : 20,
        dynamicScreenSpaceError: true,
      })
        .then((tileset) => {
          if (cancelled || viewer.isDestroyed()) return;
          tileset.style = new Cesium3DTileStyle({
            color: {
              conditions: [
                ['${feature[\'uro:rank\']} === "0.5m未満"', 'color("#fff27a", 0.58)'],
                ['${feature[\'uro:rank\']} === "0.5m以上3m未満"', 'color("#f5a44b", 0.58)'],
                ['${feature[\'uro:rank\']} === "3m以上5m未満"', 'color("#e85b55", 0.62)'],
                ['${feature[\'uro:rank\']} === "5m以上10m未満"', 'color("#8a4aa2", 0.65)'],
                ['${feature[\'uro:rank\']} === "10m以上20m未満"', 'color("#47458e", 0.68)'],
                ['${feature[\'uro:rank\']} === "20m以上"', 'color("#29316f", 0.72)'],
                ["true", 'color("#55bfe5", 0.55)'],
              ],
            },
          });
          floodRef.current.set(layer.id, tileset);
          viewer.scene.primitives.add(tileset);
          tileset.show = Boolean(floodVisibility[layer.id]);
          callbacksRef.current.onLoadState({ state: "ready", message: `${layer.shortName} 洪水モデル 表示中` });
          viewer.scene.requestRender();
        })
        .catch((error: unknown) => {
          if (cancelled) return;
          callbacksRef.current.onLoadState({
            state: "error",
            message: `${layer.shortName}洪水モデルを読み込めませんでした: ${error instanceof Error ? error.message : String(error)}`,
          });
        });
    }
    viewer.scene.requestRender();
    return () => {
      cancelled = true;
    };
  }, [floodVisibility, retryToken]);

  return <div ref={containerRef} className="cesium-map" aria-label="新発田市3D地図" />;
});
