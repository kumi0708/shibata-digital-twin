import fs from "node:fs/promises";
import { assertUnique, assertWgs84Point } from "./data-utils.mjs";

const facilitiesDocument = JSON.parse(await fs.readFile(new URL("../public/data/facilities.json", import.meta.url), "utf8"));
const population = JSON.parse(await fs.readFile(new URL("../public/data/population.json", import.meta.url), "utf8"));
const populationAreas = JSON.parse(await fs.readFile(new URL("../public/data/population-areas.geojson", import.meta.url), "utf8"));
const facilities = facilitiesDocument.facilities;

if (!Array.isArray(facilities) || facilities.length < 100) throw new Error("施設数が想定より少なすぎます");
for (const facility of facilities) {
  if (!facility.name || !facility.category) throw new Error(`施設属性欠損: ${facility.id}`);
  assertWgs84Point([facility.longitude, facility.latitude], facility.id);
}
assertUnique(facilities, (facility) => facility.id, "施設ID");
if (population.asOf !== "2025/6/30") throw new Error(`人口集計時点が不正です: ${population.asOf}`);
if (population.totalPopulation <= 0 || population.households <= 0) throw new Error("人口集計が空です");
if (population.male + population.female !== population.totalPopulation) {
  throw new Error("男女計と総人口が一致しません");
}
const ageTotal = population.ageGroups.reduce((sum, group) => sum + group.count, 0);
if (ageTotal !== population.totalPopulation) throw new Error("年齢階級計と総人口が一致しません");
if (population.boundaryJoin.populationCoverageRate < 0.95 || population.boundaryJoin.areaJoinRate < 0.9) {
  throw new Error("人口と境界の結合率が下限値を下回りました");
}
if (populationAreas.type !== "FeatureCollection" || populationAreas.features.length !== 288) {
  throw new Error(`e-Stat境界フィーチャ数が不正です: ${populationAreas.features?.length}`);
}
for (const feature of populationAreas.features) {
  if (!["Polygon", "MultiPolygon"].includes(feature.geometry?.type)) {
    throw new Error(`人口境界の形状が不正です: ${feature.properties?.keyCode}`);
  }
  if (feature.properties?.matched && !Number.isFinite(feature.properties.populationDensity)) {
    throw new Error(`結合済み境界の人口密度が不正です: ${feature.properties?.keyCode}`);
  }
}

console.log(
  `検証成功: 施設 ${facilities.length}件、人口 ${population.totalPopulation.toLocaleString("ja-JP")}人、世帯 ${population.households.toLocaleString("ja-JP")}世帯、人口境界 ${populationAreas.features.length}件（人口カバー ${(population.boundaryJoin.populationCoverageRate * 100).toFixed(1)}%）`,
);
