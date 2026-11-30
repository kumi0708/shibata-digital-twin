import type { FacilitiesDocument, PopulationData } from "./types";

async function loadJson<T>(relativePath: string): Promise<T> {
  const response = await fetch(`${import.meta.env.BASE_URL}${relativePath}`);
  if (!response.ok) throw new Error(`${relativePath} の取得に失敗しました（HTTP ${response.status}）`);
  return (await response.json()) as T;
}

export const loadFacilities = () => loadJson<FacilitiesDocument>("data/facilities.json");
export const loadPopulation = () => loadJson<PopulationData>("data/population.json");
