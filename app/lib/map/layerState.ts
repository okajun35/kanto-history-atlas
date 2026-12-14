import type { Region } from "../history/regions";
import { LAYER_IDS, type LayerId } from "./layerCatalog";

export type LayerVisibility = Record<LayerId, boolean>;

export function defaultLayerVisibility(region: Region): LayerVisibility {
  return Object.fromEntries(
    LAYER_IDS.map((layerId) => [layerId, region.default_layer_ids.includes(layerId)]),
  ) as LayerVisibility;
}
