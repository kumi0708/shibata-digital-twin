import type { SelectionDetail } from "../data/types";

interface Props {
  detail: SelectionDetail;
}

function formatValue(value: unknown) {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

function readableKey(key: string) {
  const labels: Record<string, string> = {
    gml_id: "GML ID",
    "gml:name": "名称",
    "bldg:measuredHeight": "計測高さ",
    "bldg:storeysAboveGround": "地上階数",
    "bldg:yearOfConstruction": "建築年",
    "bldg:usage": "用途コード",
    "core:creationDate": "作成日",
    city_name: "自治体",
    meshcode: "メッシュコード",
  };
  return labels[key] ?? key.replace(/^uro:/, "");
}

export function DetailPanel({ detail }: Props) {
  const properties = Object.entries(detail.properties).filter(([, value]) => value !== null && value !== undefined && value !== "");
  return (
    <aside className="panel detail-panel" aria-label="選択対象の詳細">
      <div className="panel-heading">
        <span className="eyebrow">INSPECTOR</span>
        <span className={`kind-badge ${detail.kind}`}>
          {detail.kind === "building" ? "BUILDING" : detail.kind === "flood" ? "FLOOD" : detail.kind === "population" ? "POPULATION" : "FACILITY"}
        </span>
      </div>
      <div className="detail-title">
        <h2>{detail.title}</h2>
        <p>{detail.subtitle}</p>
      </div>
      <div className="detail-coordinates-hint">地図上の建物・施設・人口区域をクリックすると属性を確認できます</div>
      <dl className="property-list">
        {properties.length ? properties.map(([key, value]) => (
          <div key={key}>
            <dt>{readableKey(key)}</dt>
            <dd>{formatValue(value)}</dd>
          </div>
        )) : <div><dt>属性</dt><dd>表示できる属性がありません</dd></div>}
      </dl>
      <div className="detail-source">
        <span>DATA SOURCE</span>
        <p>{detail.source}</p>
      </div>
    </aside>
  );
}
