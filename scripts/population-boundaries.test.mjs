import { describe, expect, it } from "vitest";
import { buildPopulationAreaGeoJson, normalizeAreaName } from "./population-boundaries.mjs";

describe("normalizeAreaName", () => {
  it("全角数字と漢数字の丁目表記を揃える", () => {
    expect(normalizeAreaName("本町一丁目")).toBe("本町1丁目");
    expect(normalizeAreaName("本町１丁目")).toBe("本町1丁目");
    expect(normalizeAreaName("中央町十一丁目")).toBe("中央町11丁目");
  });

  it("新旧字体の明確な表記揺れを揃える", () => {
    expect(normalizeAreaName("長者舘")).toBe("長者館");
    expect(normalizeAreaName("太斉")).toBe("太斎");
  });
});

describe("buildPopulationAreaGeoJson", () => {
  it("同名の人口行と境界面積を集約して密度を計算する", () => {
    const boundary = [
      {
        type: "Feature",
        properties: { KEY_CODE: "1", S_NAME: "下中", AREA: 600_000, JINKO: 10, SETAI: 4, X_CODE: 139.3, Y_CODE: 37.9 },
        geometry: { type: "Polygon", coordinates: [[[139.3, 37.9], [139.31, 37.9], [139.3, 37.91], [139.3, 37.9]]] },
      },
      {
        type: "Feature",
        properties: { KEY_CODE: "2", S_NAME: "下中", AREA: 400_000, JINKO: 20, SETAI: 8, X_CODE: 139.4, Y_CODE: 38 },
        geometry: { type: "Polygon", coordinates: [[[139.4, 38], [139.41, 38], [139.4, 38.01], [139.4, 38]]] },
      },
    ];
    const population = {
      asOf: "2025/6/30",
      totalPopulation: 300,
      areas: [
        { code: "a", name: "下中", population: 100, households: 40 },
        { code: "b", name: "下中", population: 200, households: 80 },
      ],
    };
    const result = buildPopulationAreaGeoJson(boundary, population);
    expect(result.geoJson.features).toHaveLength(2);
    expect(result.geoJson.features[0].properties.currentPopulation).toBe(300);
    expect(result.geoJson.features[0].properties.populationDensity).toBe(300);
    expect(result.stats.populationCoverageRate).toBe(1);
  });
});
