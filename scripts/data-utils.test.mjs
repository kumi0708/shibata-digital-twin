import { describe, expect, it } from "vitest";
import { aggregatePopulation, assertUnique, assertWgs84Point } from "./data-utils.mjs";

describe("data-utils", () => {
  it("新発田市内のWGS84座標を受理する", () => {
    expect(assertWgs84Point([139.326736, 37.9478], "市役所")).toEqual([139.326736, 37.9478]);
  });

  it("範囲外座標を拒否する", () => {
    expect(() => assertWgs84Point([135, 35], "範囲外")).toThrow("範囲外");
  });

  it("重複キーを拒否する", () => {
    expect(() => assertUnique([{ id: "a" }, { id: "a" }], (item) => item.id, "ID")).toThrow("重複");
  });

  it("秘匿行を重複加算せず人口を集計する", () => {
    const row = {
      地域コード: "1",
      調査年月日: "2025/6/30",
      地域名: "集約先",
      総人口: "3",
      男性: "1",
      女性: "2",
      世帯数: "2",
      秘匿区分: "@1",
    };
    for (const label of [
      "0-4歳", "5-9歳", "10-14歳", "15-19歳", "20-24歳", "25-29歳", "30-34歳", "35-39歳",
      "40-44歳", "45-49歳", "50-54歳", "55-59歳", "60-64歳", "65-69歳", "70-74歳", "75-79歳",
      "80-84歳", "85歳以上",
    ]) {
      row[`${label}の男性`] = label === "0-4歳" ? "1" : "0";
      row[`${label}の女性`] = label === "0-4歳" ? "2" : "0";
    }
    const hidden = Object.fromEntries(Object.keys(row).map((key) => [key, "X"]));
    hidden["地域コード"] = "2";
    hidden["地域名"] = "秘匿元";
    hidden["調査年月日"] = "2025/6/30";
    const result = aggregatePopulation([row, hidden]);
    expect(result.totalPopulation).toBe(3);
    expect(result.suppressedAreaCount).toBe(1);
  });
});
