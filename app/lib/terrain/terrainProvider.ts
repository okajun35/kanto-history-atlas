import { parseGsiDemTextTile, type DemTileGrid } from "./demTextTile";
import type { TerrainDataset } from "./terrainDatasets";

export interface ElevationProvider {
  id: string;
  tileSizePx: number;
  pngTileUrl(dataset: TerrainDataset, z: number, x: number, y: number): string;
  textTileUrl(dataset: TerrainDataset, z: number, x: number, y: number): string;
  parseTextTile(text: string): DemTileGrid;
}

function expandTileTemplate(template: string, z: number, x: number, y: number): string {
  return template.replaceAll("{z}", String(z)).replaceAll("{x}", String(x)).replaceAll("{y}", String(y));
}

export const gsiElevationProvider: ElevationProvider = {
  id: "gsi",
  tileSizePx: 256,
  pngTileUrl(dataset, z, x, y) {
    return expandTileTemplate(dataset.tile_urls.png, z, x, y);
  },
  textTileUrl(dataset, z, x, y) {
    if (!dataset.tile_urls.text) throw new Error(`terrain dataset "${dataset.id}" does not have a text tile URL`);
    return expandTileTemplate(dataset.tile_urls.text, z, x, y);
  },
  parseTextTile(text) {
    return parseGsiDemTextTile(text, 256);
  },
};

const providers = new Map<string, ElevationProvider>([[gsiElevationProvider.id, gsiElevationProvider]]);

export function elevationProviderById(id: string): ElevationProvider {
  const provider = providers.get(id);
  if (!provider) throw new Error(`unknown elevation provider: ${id}`);
  return provider;
}
