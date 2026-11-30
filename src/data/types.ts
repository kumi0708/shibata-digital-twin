export type FacilityCategory = "shelter" | "evacuation" | "park" | "landmark" | "station";

export interface Facility {
  id: string;
  category: FacilityCategory;
  name: string;
  longitude: number;
  latitude: number;
  properties: Record<string, string | number>;
  source: string;
}

export interface FacilitiesDocument {
  updated: string;
  facilities: Facility[];
}

export interface PopulationArea {
  code: string;
  name: string;
  population: number;
  households: number;
  privacy: string;
}

export interface PopulationData {
  asOf: string;
  totalPopulation: number;
  male: number;
  female: number;
  households: number;
  ageGroups: Array<{ label: string; count: number }>;
  areas: PopulationArea[];
  suppressedAreaCount: number;
  source: string;
}

export interface LayerVisibility {
  shelter: boolean;
  evacuation: boolean;
  park: boolean;
  landmark: boolean;
  station: boolean;
}

export interface SelectionDetail {
  kind: "building" | "facility" | "flood";
  title: string;
  subtitle: string;
  properties: Record<string, unknown>;
  source: string;
}

export type BuildingLod = "off" | "lod1" | "lod2";
export type BuildingStyleMode = "original" | "height" | "usage";
export type BasemapMode = "pale" | "photo";

export interface MapLoadState {
  state: "idle" | "loading" | "ready" | "error";
  message: string;
}
