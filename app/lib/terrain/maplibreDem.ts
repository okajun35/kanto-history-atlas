import type {
  ColorReliefLayerSpecification,
  ExpressionSpecification,
  RasterDEMSourceSpecification,
} from "@maplibre/maplibre-gl-style-spec";

import type { Region } from "../history/regions";
import { buildElevationColorRampExpression } from "./colorRamp";
import { GSI_RELIEF_PROTOCOL, GSI_TERRAIN_PROTOCOL } from "./gsiDemProtocol";

export const TERRAIN_DEM_SOURCE_ID = "gsi-dem-terrain";
export const TINT_DEM_SOURCE_ID = "gsi-dem-relief";

export type GsiDemUse = "terrain" | "relief";

export function createGsiRasterDemSource(use: GsiDemUse): RasterDEMSourceSpecification {
  return {
    type: "raster-dem",
    tiles: [`${use === "terrain" ? GSI_TERRAIN_PROTOCOL : GSI_RELIEF_PROTOCOL}://{z}/{x}/{y}`],
    tileSize: 256,
    minzoom: 1,
    maxzoom: 14,
    encoding: "terrarium",
  };
}

export function createElevationTintLayer(region: Region): ColorReliefLayerSpecification {
  if (!region.elevation_ramp) {
    throw new Error(`region ${region.slug} does not define elevation_ramp`);
  }
  return {
    id: "elevation-tint",
    type: "color-relief",
    source: TINT_DEM_SOURCE_ID,
    paint: {
      "color-relief-opacity": 0.55,
      "color-relief-color": buildElevationColorRampExpression(
        region.elevation_ramp.stops_m,
        region.elevation_ramp.colors,
      ) as unknown as ExpressionSpecification,
    },
  };
}
