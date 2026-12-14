import path from "node:path";
import { fileURLToPath } from "node:url";

import { EdoRoadDatasetReader } from "../lib/roads/dataset";
import { extractVertexRange } from "../lib/roads/extract";

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const defaultGpkgPath = path.join(appRoot, "data-src", "geopackage", "edo-road-v4.gpkg");

interface CliOptions {
  numbering?: string;
  start?: string;
  end?: string;
  gpkg: string;
  maxSnapM: number;
  help: boolean;
}

function usage(): string {
  return `使い方: npm run roads:extract -- --numbering R001 --start <lon>,<lat> --end <lon>,<lat> [--gpkg path] [--max-snap-m 200]
元の線の頂点番号が進行方向と逆なら、始点・終点を入れ替えたことを endpoints_swapped で報告し、座標列は元の頂点順のまま返します。`;
}

function parseArgs(argv: readonly string[]): CliOptions {
  const options: CliOptions = { gpkg: defaultGpkgPath, maxSnapM: 200, help: false };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    const readValue = () => {
      index += 1;
      const value = argv[index];
      if (value === undefined) throw new Error(`${arg} に値がありません`);
      return value;
    };
    if (arg === "--help" || arg === "-h") options.help = true;
    else if (arg === "--numbering") options.numbering = readValue();
    else if (arg === "--start") options.start = readValue();
    else if (arg === "--end") options.end = readValue();
    else if (arg === "--gpkg") options.gpkg = readValue();
    else if (arg === "--max-snap-m") {
      options.maxSnapM = Number(readValue());
      if (!Number.isFinite(options.maxSnapM) || options.maxSnapM < 0) throw new Error("--max-snap-m は 0 以上の数値にしてください");
    } else {
      throw new Error(`不明な引数です: ${arg}`);
    }
  }
  return options;
}

function parsePoint(value: string, optionName: string): [number, number] {
  const parts = value.split(",");
  if (parts.length !== 2) throw new Error(`${optionName} は <lon>,<lat> 形式にしてください`);
  const lon = Number(parts[0]);
  const lat = Number(parts[1]);
  if (!Number.isFinite(lon) || !Number.isFinite(lat) || Math.abs(lon) > 180 || Math.abs(lat) > 90) {
    throw new Error(`${optionName} は有効な経度・緯度にしてください: ${value}`);
  }
  return [lon, lat];
}

function roundMeter(value: number): number {
  return Math.round(value * 10) / 10;
}

function main(): void {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    console.log(usage());
    return;
  }
  if (!options.numbering || !options.start || !options.end) {
    throw new Error(`--numbering、--start、--end は必須です\n${usage()}`);
  }

  const reader = new EdoRoadDatasetReader(options.gpkg);
  try {
    const feature = reader.getFeature(options.numbering);
    if (!feature) throw new Error(`numbering "${options.numbering}" の線が見つかりません`);
    const extraction = extractVertexRange(
      feature.vertices,
      parsePoint(options.start, "--start"),
      parsePoint(options.end, "--end"),
      options.maxSnapM,
    );
    console.log(
      JSON.stringify(
        {
          dataset: "rois-edo-road-v4",
          numbering: feature.numbering,
          name: feature.name,
          vertex_count: feature.vertices.length,
          vertex_range: extraction.vertexRange,
          endpoints_swapped: extraction.endpointsSwapped,
          start_snap_distance_m: roundMeter(extraction.startSnapDistanceM),
          end_snap_distance_m: roundMeter(extraction.endSnapDistanceM),
          length_m: roundMeter(extraction.lengthM),
          coordinates: extraction.coordinates,
        },
        null,
        2,
      ),
    );
  } finally {
    reader.close();
  }
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
