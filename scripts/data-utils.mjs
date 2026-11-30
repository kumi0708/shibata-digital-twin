export const SHIBATA_BOUNDS = Object.freeze({
  west: 139.2,
  south: 37.7,
  east: 139.8,
  north: 38.2,
});

export function assertWgs84Point(coordinates, label) {
  if (!Array.isArray(coordinates) || coordinates.length < 2) {
    throw new Error(`${label}: 座標がありません`);
  }
  const [longitude, latitude] = coordinates.map(Number);
  if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) {
    throw new Error(`${label}: 緯度経度が数値ではありません`);
  }
  const { west, south, east, north } = SHIBATA_BOUNDS;
  if (longitude < west || longitude > east || latitude < south || latitude > north) {
    throw new Error(`${label}: 新発田市周辺の範囲外です (${longitude}, ${latitude})`);
  }
  return [longitude, latitude];
}

export function assertUnique(items, keyOf, label) {
  const seen = new Set();
  for (const item of items) {
    const key = keyOf(item);
    if (seen.has(key)) throw new Error(`${label}: 重複 ${key}`);
    seen.add(key);
  }
}

export function compactProperties(properties) {
  return Object.fromEntries(
    Object.entries(properties).filter(([, value]) => value !== null && value !== undefined && value !== ""),
  );
}

const AGE_SOURCE_LABELS = [
  "0-4歳",
  "5-9歳",
  "10-14歳",
  "15-19歳",
  "20-24歳",
  "25-29歳",
  "30-34歳",
  "35-39歳",
  "40-44歳",
  "45-49歳",
  "50-54歳",
  "55-59歳",
  "60-64歳",
  "65-69歳",
  "70-74歳",
  "75-79歳",
  "80-84歳",
  "85歳以上",
];

function numeric(value) {
  if (typeof value === "number") return value;
  if (typeof value !== "string" || value.trim() === "" || value.trim().toUpperCase() === "X") return null;
  const parsed = Number(value.replaceAll(",", "").trim());
  return Number.isFinite(parsed) ? parsed : null;
}

export function aggregatePopulation(rows) {
  if (!Array.isArray(rows) || rows.length === 0) throw new Error("人口CSVに行がありません");
  const usable = rows.filter((row) => numeric(row["総人口"]) !== null);
  const sum = (field) => usable.reduce((total, row) => total + (numeric(row[field]) ?? 0), 0);
  const ageGroups = AGE_SOURCE_LABELS.map((sourceLabel) => ({
    label: sourceLabel.replace("-", "–"),
    count: sum(`${sourceLabel}の男性`) + sum(`${sourceLabel}の女性`),
  }));
  const areas = usable.map((row) => ({
    code: String(row["地域コード"]),
    name: String(row["地域名"]),
    population: numeric(row["総人口"]) ?? 0,
    households: numeric(row["世帯数"]) ?? 0,
    privacy: String(row["秘匿区分"] ?? ""),
  }));
  assertUnique(areas, (area) => area.code, "人口地域コード");
  const dates = new Set(rows.map((row) => String(row["調査年月日"])).filter(Boolean));
  if (dates.size !== 1) throw new Error(`人口CSVの調査年月日が不統一です: ${[...dates].join(", ")}`);
  return {
    asOf: [...dates][0],
    totalPopulation: sum("総人口"),
    male: sum("男性"),
    female: sum("女性"),
    households: sum("世帯数"),
    ageGroups,
    areas,
    suppressedAreaCount: rows.length - usable.length,
  };
}
