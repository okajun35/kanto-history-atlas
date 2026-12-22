import type { TerrainDataset } from "./terrainDatasets";

export interface TerrainDatasetDetailRow {
  label: string;
  value: string;
}

export function terrainDatasetDetailRows(dataset: TerrainDataset, datasetId: string): TerrainDatasetDetailRow[] {
  const rows: TerrainDatasetDetailRow[] = [
    { label: "DEM", value: `${dataset.name.ja}（ID: ${datasetId}）` },
    { label: "解像度", value: `${dataset.resolution_m} m` },
    { label: "測量時期", value: dataset.survey_period.ja },
  ];
  if (dataset.measurement_method) rows.push({ label: "計測方法", value: dataset.measurement_method.ja });
  if (dataset.vertical_accuracy) rows.push({ label: "高さ精度", value: dataset.vertical_accuracy.ja });
  return rows;
}
