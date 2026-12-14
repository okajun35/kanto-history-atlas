import datasetsJson from "../../data/terrain/datasets.json";
import { formatTerrainValidationErrors, validateTerrainDatasets, type TerrainDataset } from "./terrainDatasets";

const validation = validateTerrainDatasets(datasetsJson);
if (!validation.ok) {
  throw new Error(`data/terrain/datasets.json is invalid:\n${formatTerrainValidationErrors(validation.errors)}`);
}

export const terrainDatasets = validation.data.datasets;

export function requireTerrainDataset(id: string): TerrainDataset {
  const dataset = terrainDatasets.find((candidate) => candidate.id === id);
  if (!dataset) throw new Error(`terrain dataset is not registered: ${id}`);
  return dataset;
}

export const gsiDem10bDataset = requireTerrainDataset("gsi-dem10b");
