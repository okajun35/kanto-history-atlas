export type LineVertex = [number, number];

export interface GpkgLineGeometry {
  type: "LineString" | "MultiLineString";
  lines: LineVertex[][];
}

const ENVELOPE_BYTES: Readonly<Record<number, number>> = {
  0: 0,
  1: 32,
  2: 48,
  3: 48,
  4: 64,
};

class BinaryReader {
  private readonly view: DataView;
  offset = 0;

  constructor(bytes: Uint8Array) {
    this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  }

  get length(): number {
    return this.view.byteLength;
  }

  require(length: number, context: string): void {
    if (this.offset + length > this.view.byteLength) {
      throw new Error(`GeoPackage geometry is truncated or too short while reading ${context} / バイト列が不足しています`);
    }
  }

  uint8(context: string): number {
    this.require(1, context);
    const value = this.view.getUint8(this.offset);
    this.offset += 1;
    return value;
  }

  uint32(littleEndian: boolean, context: string): number {
    this.require(4, context);
    const value = this.view.getUint32(this.offset, littleEndian);
    this.offset += 4;
    return value;
  }

  float64(littleEndian: boolean, context: string): number {
    this.require(8, context);
    const value = this.view.getFloat64(this.offset, littleEndian);
    this.offset += 8;
    return value;
  }

  skip(length: number, context: string): void {
    this.require(length, context);
    this.offset += length;
  }
}

function parseWkbLineString(reader: BinaryReader): LineVertex[] {
  const byteOrder = reader.uint8("WKB byte order");
  if (byteOrder !== 0 && byteOrder !== 1) throw new Error(`unsupported WKB byte order: ${byteOrder}`);
  const littleEndian = byteOrder === 1;
  const geometryType = reader.uint32(littleEndian, "WKB geometry type");
  if (geometryType !== 2) {
    throw new Error(`unsupported WKB geometry type ${geometryType}; only XY LineString and MultiLineString are supported`);
  }
  const pointCount = reader.uint32(littleEndian, "LineString point count");
  if (pointCount > 10_000_000) throw new Error(`unreasonable LineString point count: ${pointCount}`);
  const points: LineVertex[] = [];
  for (let index = 0; index < pointCount; index += 1) {
    const x = reader.float64(littleEndian, "LineString x coordinate");
    const y = reader.float64(littleEndian, "LineString y coordinate");
    points.push([x, y]);
  }
  return points;
}

function parseWkb(reader: BinaryReader): GpkgLineGeometry {
  const byteOrder = reader.uint8("WKB byte order");
  if (byteOrder !== 0 && byteOrder !== 1) throw new Error(`unsupported WKB byte order: ${byteOrder}`);
  const littleEndian = byteOrder === 1;
  const geometryType = reader.uint32(littleEndian, "WKB geometry type");

  if (geometryType === 2) {
    reader.offset -= 5;
    return { type: "LineString", lines: [parseWkbLineString(reader)] };
  }

  if (geometryType !== 5) {
    throw new Error(`unsupported WKB geometry type ${geometryType}; only LineString and MultiLineString are supported`);
  }

  const lineCount = reader.uint32(littleEndian, "MultiLineString line count");
  if (lineCount > 1_000_000) throw new Error(`unreasonable MultiLineString line count: ${lineCount}`);
  const lines: LineVertex[][] = [];
  for (let index = 0; index < lineCount; index += 1) {
    lines.push(parseWkbLineString(reader));
  }
  return { type: "MultiLineString", lines };
}

export function parseGpkgGeometry(bytes: Uint8Array): GpkgLineGeometry {
  const reader = new BinaryReader(bytes);
  reader.require(8, "GeoPackage geometry header");
  if (reader.uint8("magic first byte") !== 0x47 || reader.uint8("magic second byte") !== 0x50) {
    throw new Error("not a GeoPackage geometry: magic bytes are not GP / GeoPackage ジオメトリの magic ではありません");
  }
  const version = reader.uint8("GeoPackage geometry version");
  if (version !== 0) throw new Error(`unsupported GeoPackage geometry version: ${version}`);
  const flags = reader.uint8("GeoPackage geometry flags");
  const littleEndianHeader = (flags & 1) === 1;
  const envelopeCode = (flags >> 1) & 0x7;
  const envelopeBytes = ENVELOPE_BYTES[envelopeCode];
  if (envelopeBytes === undefined) throw new Error(`unsupported GeoPackage envelope indicator: ${envelopeCode}`);
  reader.uint32(littleEndianHeader, "GeoPackage srs_id");
  reader.skip(envelopeBytes, "GeoPackage envelope");
  return parseWkb(reader);
}

export function flattenGeometryLines(geometry: GpkgLineGeometry): LineVertex[] {
  return geometry.lines.flatMap((line) => line);
}
