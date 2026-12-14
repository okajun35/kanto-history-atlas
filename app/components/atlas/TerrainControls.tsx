import type { TerrainMode } from "@/lib/mapCommands";

export const TERRAIN_EXAGGERATION_OPTIONS = [1, 1.5, 2, 2.5, 3] as const;

interface TerrainControlsProps {
  mode: TerrainMode;
  exaggeration: number;
  onModeChange(mode: TerrainMode): void;
  onExaggerationChange(exaggeration: number): void;
}

export default function TerrainControls({ mode, exaggeration, onModeChange, onExaggerationChange }: TerrainControlsProps) {
  return (
    <fieldset className="terrain-controls">
      <legend>地形表示</legend>
      <div className="terrain-mode-options" role="group" aria-label="2D / 3D の切り替え">
        <label>
          <input type="radio" name="terrain-mode" checked={mode === "2d"} onChange={() => onModeChange("2d")} />
          2D
        </label>
        <label>
          <input type="radio" name="terrain-mode" checked={mode === "3d"} onChange={() => onModeChange("3d")} />
          3D
        </label>
      </div>
      <label className="exaggeration-select">
        高さ強調
        <select
          value={String(exaggeration)}
          disabled={mode !== "3d"}
          onChange={(event) => onExaggerationChange(Number(event.target.value))}
        >
          {TERRAIN_EXAGGERATION_OPTIONS.map((option) => (
            <option key={option} value={option}>
              ×{option}
            </option>
          ))}
        </select>
      </label>
    </fieldset>
  );
}
