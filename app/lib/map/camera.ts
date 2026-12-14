import type { FlyToOptions, Map as MapLibreMap } from "maplibre-gl";

export interface MapCamera {
  center: [number, number];
  zoom: number;
  pitch?: number;
  bearing?: number;
}

export function flyMapTo(map: MapLibreMap, camera: MapCamera, reducedMotion: boolean, duration = 1400): void {
  const options: FlyToOptions = {
    center: camera.center,
    zoom: camera.zoom,
    duration: reducedMotion ? 0 : duration,
    essential: true,
  };
  if (camera.pitch !== undefined) options.pitch = camera.pitch;
  if (camera.bearing !== undefined) options.bearing = camera.bearing;
  map.flyTo(options);
}
