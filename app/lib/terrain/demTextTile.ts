export interface DemTileGrid {
  width: number;
  height: number;
  values: (number | null)[];
}

export function createMissingDemTileGrid(width = 256, height = 256): DemTileGrid {
  return { width, height, values: Array.from({ length: width * height }, () => null) };
}

export function parseGsiDemTextTile(text: string, expectedSize = 256): DemTileGrid {
  const rows = text.trim().split(/\r?\n/);
  if (rows.length !== expectedSize) {
    throw new Error(`DEM text tile must contain ${expectedSize} rows (got ${rows.length})`);
  }
  const values: (number | null)[] = [];
  rows.forEach((row, rowIndex) => {
    const cells = row.split(",");
    if (cells.length !== expectedSize) {
      throw new Error(`DEM text tile row ${rowIndex} must contain ${expectedSize} columns (got ${cells.length})`);
    }
    cells.forEach((cell, columnIndex) => {
      const trimmed = cell.trim();
      if (trimmed === "e") {
        values.push(null);
        return;
      }
      const value = Number(trimmed);
      if (!Number.isFinite(value)) {
        throw new Error(`invalid DEM value at row ${rowIndex}, column ${columnIndex}: ${trimmed}`);
      }
      values.push(value);
    });
  });
  return { width: expectedSize, height: expectedSize, values };
}
