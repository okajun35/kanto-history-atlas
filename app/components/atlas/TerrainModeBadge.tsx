import type { TerrainMode } from "@/lib/mapCommands";

interface TerrainModeBadgeProps {
  mode: TerrainMode;
  exaggeration: number;
}

export default function TerrainModeBadge({ mode, exaggeration }: TerrainModeBadgeProps) {
  if (mode !== "3d") return null;
  return (
    <div className="terrain-mode-badge" role="status">
      現代の地形（国土地理院 DEM10B）・高さ強調 ×{exaggeration}
    </div>
  );
}
