import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import AdmZip from "adm-zip";
import iconv from "iconv-lite";
import { parse } from "csv-parse/sync";
import {
  aggregatePopulation,
  assertUnique,
  assertWgs84Point,
  compactProperties,
} from "./data-utils.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUTPUT = path.join(ROOT, "public", "data");

const SOURCES = {
  related:
    "https://assets.cms.plateau.reearth.io/assets/b5/aafd8b-76be-4f9b-991f-36ddb2d59d02/15206_shibata-shi_2025_related.zip",
  shelters:
    "https://www.city.shibata.lg.jp/_res/projects/default_project/_page_/001/024/525/shelter_list_r060801.csv",
  evacuation:
    "https://www.city.shibata.lg.jp/_res/projects/default_project/_page_/001/024/525/evacuation_area_list_r0608.csv",
  population:
    "https://www.city.shibata.lg.jp/_res/projects/default_project/_page_/001/024/525/r7.6.30__tyoutyoumoku5saikaikyuu.csv",
};

async function download(url) {
  const response = await fetch(url, { headers: { "user-agent": "shibata-digital-twin-data-script/0.1" } });
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}

function parseCsv(buffer) {
  return parse(iconv.decode(buffer, "cp932"), {
    columns: true,
    skip_empty_lines: true,
    relax_column_count: false,
    bom: true,
  });
}

function validateHeaders(rows, expected, label) {
  const headers = Object.keys(rows[0] ?? {});
  const missing = expected.filter((header) => !headers.includes(header));
  if (missing.length) throw new Error(`${label}: 必須列がありません: ${missing.join(", ")}`);
}

function readGeoJson(zip, name) {
  const entry = zip.getEntry(name);
  if (!entry) throw new Error(`関連データZIPに ${name} がありません`);
  return JSON.parse(entry.getData().toString("utf8"));
}

function fromPlateauPointFeatures(collection, category, nameField, sourceName) {
  return collection.features.map((feature, index) => {
    if (feature.geometry?.type !== "Point") throw new Error(`${sourceName}[${index}]: Pointではありません`);
    const [longitude, latitude] = assertWgs84Point(feature.geometry.coordinates, `${sourceName}[${index}]`);
    const name = String(feature.properties?.[nameField] ?? "").trim();
    if (!name) throw new Error(`${sourceName}[${index}]: 名称がありません`);
    return {
      id: `${category}-${index + 1}`,
      category,
      name,
      longitude,
      latitude,
      properties: compactProperties(feature.properties ?? {}),
      source: "PLATEAU 2025年度 関連データセット",
    };
  });
}

function fromCityCsv(rows, category, isEvacuation) {
  return rows.map((row, index) => {
    if (!String(row["全国地方公共団体コード"]).startsWith("15206")) {
      throw new Error(`${category}[${index}]: 新発田市以外の自治体コードです`);
    }
    const [longitude, latitude] = assertWgs84Point([row["経度"], row["緯度"]], `${category}[${index}]`);
    const suffix = isEvacuation && row["名称_2"] ? `（${row["名称_2"]}）` : "";
    return {
      // 公開CSVでは異なる施設に同一IDが割り当てられた行があるため、行番号も含める。
      id: `${category}-${row.ID || "no-id"}-${index + 1}`,
      category,
      name: `${row["名称"]}${suffix}`,
      longitude,
      latitude,
      properties: compactProperties({
        公開元ID: row.ID,
        所在地: row["所在地"],
        地域: row["地域"],
        電話番号: row["電話番号"],
        想定収容人数: row["想定収容人数"],
        特記事項: row["特記事項"],
        洪水: row["災害種別_洪水"],
        崖崩れ等: row["災害種別_崖崩れ、土石流及び地滑り"],
        地震: row["災害種別_地震"],
        津波: row["災害種別_津波"],
      }),
      source: "新発田市オープンデータ（令和6年8月1日時点）",
    };
  });
}

await fs.mkdir(OUTPUT, { recursive: true });
const [relatedBuffer, shelterBuffer, evacuationBuffer, populationBuffer] = await Promise.all(
  Object.values(SOURCES).map(download),
);

const zip = new AdmZip(relatedBuffer);
const park = readGeoJson(zip, "15206_shibata-shi_city_2025_park.geojson");
const landmark = readGeoJson(zip, "15206_shibata-shi_city_2025_landmark.geojson");
const station = readGeoJson(zip, "15206_shibata-shi_city_2025_station.geojson");
const shelterRows = parseCsv(shelterBuffer);
const evacuationRows = parseCsv(evacuationBuffer);
validateHeaders(shelterRows, ["ID", "名称", "緯度", "経度", "所在地"], "避難所CSV");
validateHeaders(evacuationRows, ["ID", "名称", "緯度", "経度", "所在地"], "避難場所CSV");

const rawFacilities = [
  ...fromCityCsv(shelterRows, "shelter", false),
  ...fromCityCsv(evacuationRows, "evacuation", true),
  ...fromPlateauPointFeatures(park, "park", "公園名", "公園"),
  ...fromPlateauPointFeatures(landmark, "landmark", "名称", "ランドマーク"),
  ...fromPlateauPointFeatures(station, "station", "駅名", "駅"),
];
const duplicateValues = (values) => {
  const counts = new Map();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts.entries()].filter(([, count]) => count > 1).map(([value, count]) => ({ value, count }));
};
const sourceDuplicateIds = {
  shelter: duplicateValues(shelterRows.map((row) => row.ID)),
  evacuation: duplicateValues(evacuationRows.map((row) => row.ID)),
};
const positionKey = (facility) =>
  `${facility.category}:${facility.name}:${facility.longitude.toFixed(7)}:${facility.latitude.toFixed(7)}`;
const facilityDuplicatePositions = duplicateValues(rawFacilities.map(positionKey));
const facilityMap = new Map();
for (const facility of rawFacilities) {
  const key = positionKey(facility);
  const existing = facilityMap.get(key);
  if (!existing) {
    facilityMap.set(key, facility);
    continue;
  }
  const merged = { ...existing.properties };
  for (const [property, value] of Object.entries(facility.properties)) {
    if (!(property in merged)) merged[property] = value;
    else if (String(merged[property]) !== String(value)) {
      merged[property] = [...new Set(`${merged[property]} / ${value}`.split(" / "))].join(" / ");
    }
  }
  existing.properties = { ...merged, 重複統合件数: (existing.properties.重複統合件数 ?? 1) + 1 };
}
const facilities = [...facilityMap.values()];
assertUnique(facilities, (facility) => facility.id, "施設ID");
assertUnique(
  facilities,
  positionKey,
  "施設位置",
);

const populationRows = parseCsv(populationBuffer);
validateHeaders(
  populationRows,
  ["地域コード", "調査年月日", "地域名", "総人口", "男性", "女性", "世帯数", "秘匿区分"],
  "人口CSV",
);
const population = aggregatePopulation(populationRows);

await fs.writeFile(
  path.join(OUTPUT, "facilities.json"),
  `${JSON.stringify({ updated: "2026-11-30", sources: SOURCES, facilities }, null, 2)}\n`,
);
await fs.writeFile(
  path.join(OUTPUT, "population.json"),
  `${JSON.stringify({ ...population, source: SOURCES.population }, null, 2)}\n`,
);
await fs.writeFile(
  path.join(OUTPUT, "manifest.json"),
  `${JSON.stringify(
    {
      generated: "2026-11-30",
      coordinateReferenceSystem: "WGS84 (EPSG:4326)",
      facilityCount: facilities.length,
      facilityCounts: Object.fromEntries(
        [...new Set(facilities.map((facility) => facility.category))].map((category) => [
          category,
          facilities.filter((facility) => facility.category === category).length,
        ]),
      ),
      populationAreaCount: population.areas.length,
      suppressedAreaCount: population.suppressedAreaCount,
      sourceDuplicateIds,
      facilityDuplicatePositions,
      validation: ["必須列", "緯度経度", "WGS84範囲", "欠損名称", "ID重複", "座標重複"],
    },
    null,
    2,
  )}\n`,
);

console.log(
  JSON.stringify(
    {
      facilities: facilities.length,
      population: population.totalPopulation,
      households: population.households,
      output: path.relative(ROOT, OUTPUT),
    },
    null,
    2,
  ),
);
