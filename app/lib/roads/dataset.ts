import { DatabaseSync } from "node:sqlite";

import { flattenGeometryLines, parseGpkgGeometry, type LineVertex } from "./gpkg";

export const ROIS_EDO_ROAD_V4_DATASET = "rois-edo-road-v4";

export interface RoadDatasetFeature {
  numbering: string;
  name: string;
  vertices: LineVertex[];
}

export class EdoRoadDatasetReader {
  private readonly db: DatabaseSync;

  constructor(gpkgPath: string) {
    this.db = new DatabaseSync(gpkgPath, { readOnly: true });
  }

  getFeature(numbering: string): RoadDatasetFeature | null {
    const row = this.db
      .prepare("select numbering, name, geom from road_codh_260731 where numbering = ?")
      .get(numbering) as { numbering?: unknown; name?: unknown; geom?: unknown } | undefined;
    if (!row || typeof row.numbering !== "string" || typeof row.name !== "string" || !(row.geom instanceof Uint8Array)) {
      return null;
    }
    return {
      numbering: row.numbering,
      name: row.name,
      vertices: flattenGeometryLines(parseGpkgGeometry(row.geom)),
    };
  }

  close(): void {
    this.db.close();
  }
}
