import proj4 from "proj4";

const JGD2011_GEOGRAPHIC = "+proj=longlat +ellps=GRS80 +no_defs +type=crs";
const WGS84 = "EPSG:4326";

const KANJI_DIGITS = Object.freeze({
  一: 1,
  二: 2,
  三: 3,
  四: 4,
  五: 5,
  六: 6,
  七: 7,
  八: 8,
  九: 9,
});

function kanjiNumber(value) {
  if (value === "十") return 10;
  if (value.includes("十")) {
    const [tens, ones] = value.split("十");
    return (KANJI_DIGITS[tens] ?? 1) * 10 + (KANJI_DIGITS[ones] ?? 0);
  }
  return [...value].reduce((number, character) => number * 10 + (KANJI_DIGITS[character] ?? 0), 0);
}

/**
 * e-Statの漢数字表記と新発田市CSVの全角数字表記を揃える。
 * 表記揺れが明確な旧字体のみ同一視し、曖昧な前方一致は行わない。
 */
export function normalizeAreaName(value) {
  return String(value ?? "")
    .normalize("NFKC")
    .replaceAll("ヶ", "ケ")
    .replaceAll("舘", "館")
    .replace("太斉", "太斎")
    .replace(/[一二三四五六七八九十]+(?=丁目)/g, (match) => String(kanjiNumber(match)))
    .replace(/[\s　・]/g, "");
}

function transformCoordinates(coordinates) {
  if (typeof coordinates?.[0] === "number") {
    const [longitude, latitude] = proj4(JGD2011_GEOGRAPHIC, WGS84, coordinates);
    return [Number(longitude.toFixed(6)), Number(latitude.toFixed(6))];
  }
  return coordinates.map(transformCoordinates);
}

function groupByNormalizedName(items, nameOf) {
  const groups = new Map();
  for (const item of items) {
    const key = normalizeAreaName(nameOf(item));
    if (!key) continue;
    const group = groups.get(key) ?? [];
    group.push(item);
    groups.set(key, group);
  }
  return groups;
}

export function buildPopulationAreaGeoJson(boundaryFeatures, population) {
  if (!Array.isArray(boundaryFeatures) || boundaryFeatures.length === 0) {
    throw new Error("e-Stat境界データにフィーチャがありません");
  }

  const populationGroups = groupByNormalizedName(population.areas, (area) => area.name);
  const boundaryGroups = groupByNormalizedName(boundaryFeatures, (feature) => feature.properties?.S_NAME);
  const matchedPopulationAreas = population.areas.filter((area) => boundaryGroups.has(normalizeAreaName(area.name)));
  const unmatchedPopulationAreas = population.areas.filter((area) => !boundaryGroups.has(normalizeAreaName(area.name)));

  const features = boundaryFeatures.map((feature) => {
    if (!feature.geometry || !["Polygon", "MultiPolygon"].includes(feature.geometry.type)) {
      throw new Error(`e-Stat境界 ${feature.properties?.KEY_CODE ?? "unknown"}: Polygonではありません`);
    }
    const boundaryName = String(feature.properties?.S_NAME ?? "").trim();
    const key = normalizeAreaName(boundaryName);
    const populationRows = populationGroups.get(key) ?? [];
    const sameNameBoundaries = boundaryGroups.get(key) ?? [feature];
    const areaSquareMetres = sameNameBoundaries.reduce(
      (sum, item) => sum + (Number(item.properties?.AREA) || 0),
      0,
    );
    const currentPopulation = populationRows.length
      ? populationRows.reduce((sum, area) => sum + area.population, 0)
      : null;
    const currentHouseholds = populationRows.length
      ? populationRows.reduce((sum, area) => sum + area.households, 0)
      : null;
    const density = currentPopulation !== null && areaSquareMetres > 0
      ? Math.round(currentPopulation / (areaSquareMetres / 1_000_000))
      : null;

    return {
      type: "Feature",
      properties: {
        keyCode: String(feature.properties?.KEY_CODE ?? ""),
        boundaryName,
        populationName: populationRows.map((area) => area.name).filter((name, index, names) => names.indexOf(name) === index).join(" / ") || null,
        sourceAreaCodes: populationRows.map((area) => area.code).join(",") || null,
        currentPopulation,
        currentHouseholds,
        populationDensity: density,
        populationAsOf: population.asOf,
        censusPopulation2020: Number(feature.properties?.JINKO) || 0,
        censusHouseholds2020: Number(feature.properties?.SETAI) || 0,
        areaSquareKilometres: Number((areaSquareMetres / 1_000_000).toFixed(3)),
        matched: populationRows.length > 0,
        matchMethod: populationRows.length > 0 ? "正規化地域名" : null,
        centroidLongitude: Number(feature.properties?.X_CODE),
        centroidLatitude: Number(feature.properties?.Y_CODE),
      },
      geometry: {
        type: feature.geometry.type,
        coordinates: transformCoordinates(feature.geometry.coordinates),
      },
    };
  });

  const matchedPopulation = matchedPopulationAreas.reduce((sum, area) => sum + area.population, 0);
  return {
    geoJson: { type: "FeatureCollection", features },
    stats: {
      boundaryYear: 2020,
      boundaryFeatureCount: boundaryFeatures.length,
      matchedBoundaryFeatureCount: features.filter((feature) => feature.properties.matched).length,
      populationAreaCount: population.areas.length,
      matchedPopulationAreaCount: matchedPopulationAreas.length,
      unmatchedPopulationAreaCount: unmatchedPopulationAreas.length,
      matchedPopulation,
      populationCoverageRate: Number((matchedPopulation / population.totalPopulation).toFixed(4)),
      areaJoinRate: Number((matchedPopulationAreas.length / population.areas.length).toFixed(4)),
      unmatchedAreas: unmatchedPopulationAreas.map((area) => ({ code: area.code, name: area.name, population: area.population })),
      matchMethod: "正規化地域名（全角数字・漢数字・明確な旧字体の表記揺れを吸収）",
      sourceCoordinateReferenceSystem: "JGD2011 緯度経度 (EPSG:6668)",
      outputCoordinateReferenceSystem: "WGS84 緯度経度 (EPSG:4326)",
    },
  };
}
