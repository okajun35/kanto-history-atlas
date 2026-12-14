import type { Region } from "@/lib/history/regions";
import { elevationRampLegend } from "@/lib/terrain/colorRamp";

interface ElevationTintLegendProps {
  region: Region;
}

export default function ElevationTintLegend({ region }: ElevationTintLegendProps) {
  if (!region.elevation_ramp) return null;
  const entries = elevationRampLegend(region.elevation_ramp.stops_m, region.elevation_ramp.colors);
  return (
    <section className="elevation-tint-legend" aria-labelledby="elevation-tint-legend-title">
      <h2 id="elevation-tint-legend-title">標高段彩の凡例</h2>
      <ol>
        {entries.map((entry) => (
          <li key={entry.elevation_m}>
            <span className="legend-swatch" style={{ backgroundColor: entry.color }} aria-hidden="true" />
            <span>{entry.elevation_m} m</span>
          </li>
        ))}
      </ol>
      <p>色の区切りは地域ごとに異なります。地域間で色を比べないでください。欠損（海など）は塗りません。</p>
    </section>
  );
}
