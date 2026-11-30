import {
  Cartesian3,
  Cartesian2,
  Color,
  DistanceDisplayCondition,
  HeightReference,
  HorizontalOrigin,
  LabelStyle,
  NearFarScalar,
  VerticalOrigin,
  type Entity,
  type Viewer,
} from "cesium";
import { CATEGORY_META } from "../data/catalog";
import type { Facility, LayerVisibility } from "../data/types";

export function addFacilityEntities(viewer: Viewer, facilities: Facility[]): Map<string, Entity> {
  const entities = new Map<string, Entity>();
  for (const facility of facilities) {
    const meta = CATEGORY_META[facility.category];
    const entity = viewer.entities.add({
      id: facility.id,
      name: facility.name,
      position: Cartesian3.fromDegrees(facility.longitude, facility.latitude, 4),
      point: {
        pixelSize: facility.category === "station" ? 11 : 9,
        color: Color.fromCssColorString(meta.color),
        outlineColor: Color.fromCssColorString("#071216"),
        outlineWidth: 2,
        heightReference: HeightReference.RELATIVE_TO_GROUND,
        scaleByDistance: new NearFarScalar(400, 1.25, 30000, 0.55),
        distanceDisplayCondition: new DistanceDisplayCondition(0, 60000),
      },
      label: {
        text: facility.name,
        font: "600 13px sans-serif",
        fillColor: Color.WHITE,
        outlineColor: Color.fromCssColorString("#071216"),
        outlineWidth: 3,
        style: LabelStyle.FILL_AND_OUTLINE,
        horizontalOrigin: HorizontalOrigin.LEFT,
        verticalOrigin: VerticalOrigin.CENTER,
        pixelOffset: new Cartesian2(12, 0),
        heightReference: HeightReference.RELATIVE_TO_GROUND,
        scaleByDistance: new NearFarScalar(500, 1, 12000, 0.6),
        distanceDisplayCondition: new DistanceDisplayCondition(0, 8000),
      },
      properties: {
        facilityId: facility.id,
        category: facility.category,
      },
    });
    entities.set(facility.id, entity);
  }
  return entities;
}

export function updateFacilityVisibility(
  entities: Map<string, Entity>,
  facilities: Facility[],
  visibility: LayerVisibility,
) {
  for (const facility of facilities) {
    const entity = entities.get(facility.id);
    if (entity) entity.show = visibility[facility.category];
  }
}
