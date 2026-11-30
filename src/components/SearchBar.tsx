import { useMemo, useState } from "react";
import { CATEGORY_META } from "../data/catalog";
import type { Facility } from "../data/types";

interface Props {
  facilities: Facility[];
  onSelect: (facility: Facility) => void;
}

export function SearchBar({ facilities, onSelect }: Props) {
  const [query, setQuery] = useState("");
  const results = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase("ja-JP");
    if (!normalized) return [];
    return facilities
      .filter((facility) =>
        `${facility.name} ${Object.values(facility.properties).join(" ")}`.toLocaleLowerCase("ja-JP").includes(normalized),
      )
      .slice(0, 8);
  }, [facilities, query]);

  return (
    <div className="search-wrap">
      <label className="search-box">
        <span aria-hidden="true">⌕</span>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="施設・駅・公園を検索"
          aria-label="施設を検索"
        />
        {query && <button onClick={() => setQuery("")} aria-label="検索をクリア">×</button>}
      </label>
      {query && (
        <div className="search-results">
          {results.length ? results.map((facility) => (
            <button key={facility.id} onClick={() => { onSelect(facility); setQuery(""); }}>
              <span className="result-glyph" style={{ background: CATEGORY_META[facility.category].color }}>
                {CATEGORY_META[facility.category].glyph}
              </span>
              <span><strong>{facility.name}</strong><small>{CATEGORY_META[facility.category].label}</small></span>
            </button>
          )) : <p>該当する取得済み施設はありません</p>}
        </div>
      )}
    </div>
  );
}
