import { Cartesian3, Math as CesiumMath, Rectangle, type Camera } from "cesium";
import { CITY_HALL } from "../data/catalog";

export function flyHome(camera: Camera, duration = 1.4) {
  camera.flyTo({
    destination: Cartesian3.fromDegrees(CITY_HALL.longitude, CITY_HALL.latitude - 0.006, 1050),
    orientation: {
      heading: CesiumMath.toRadians(0),
      pitch: CesiumMath.toRadians(-36),
      roll: 0,
    },
    duration,
  });
}

export function flyToPoint(camera: Camera, longitude: number, latitude: number) {
  camera.flyTo({
    destination: Cartesian3.fromDegrees(longitude, latitude - 0.002, 420),
    orientation: {
      heading: 0,
      pitch: CesiumMath.toRadians(-42),
      roll: 0,
    },
    duration: 1.2,
  });
}

export function viewHome2D(camera: Camera) {
  camera.setView({
    destination: Rectangle.fromDegrees(
      CITY_HALL.longitude - 0.018,
      CITY_HALL.latitude - 0.012,
      CITY_HALL.longitude + 0.018,
      CITY_HALL.latitude + 0.012,
    ),
  });
}
