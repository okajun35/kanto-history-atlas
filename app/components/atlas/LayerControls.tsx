import type { Region } from "@/lib/history/regions";
import { LAYER_LABELS, type LayerId } from "@/lib/map/layerCatalog";
import type { LayerVisibility } from "@/lib/map/layerState";

interface LayerControlsProps {
  region: Region;
  layers: LayerVisibility;
  onChangeLayer(layerId: LayerId, enabled: boolean): void;
}

export default function LayerControls({ region, layers, onChangeLayer }: LayerControlsProps) {
  return (
    <fieldset className="layer-controls">
      <legend>レイヤー</legend>
      {region.layer_ids.map((layerId) => (
        <label key={layerId}>
          <input
            type="checkbox"
            checked={layers[layerId]}
            onChange={(event) => onChangeLayer(layerId, event.target.checked)}
          />
          {LAYER_LABELS[layerId]}
        </label>
      ))}
    </fieldset>
  );
}
