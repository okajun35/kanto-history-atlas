import { describe, expect, it } from "vitest";

import { flattenGeometryLines, parseGpkgGeometry } from "../gpkg";

function writeUInt32(value: number, littleEndian: boolean): Buffer {
  const buffer = Buffer.alloc(4);
  if (littleEndian) buffer.writeUInt32LE(value);
  else buffer.writeUInt32BE(value);
  return buffer;
}

function writeDouble(value: number, littleEndian: boolean): Buffer {
  const buffer = Buffer.alloc(8);
  if (littleEndian) buffer.writeDoubleLE(value);
  else buffer.writeDoubleBE(value);
  return buffer;
}

function wkbLineString(points: readonly (readonly [number, number])[], littleEndian: boolean): Buffer {
  return Buffer.concat([
    Buffer.from([littleEndian ? 1 : 0]),
    writeUInt32(2, littleEndian),
    writeUInt32(points.length, littleEndian),
    ...points.flatMap(([x, y]) => [writeDouble(x, littleEndian), writeDouble(y, littleEndian)]),
  ]);
}

function wkbMultiLineString(lines: readonly (readonly (readonly [number, number])[])[], littleEndian: boolean): Buffer {
  return Buffer.concat([
    Buffer.from([littleEndian ? 1 : 0]),
    writeUInt32(5, littleEndian),
    writeUInt32(lines.length, littleEndian),
    ...lines.map((line) => wkbLineString(line, littleEndian)),
  ]);
}

function gpkgGeometry(wkb: Buffer, options: { littleEndian?: boolean; envelope?: "none" | "xy" | "xyzm" } = {}): Buffer {
  const littleEndian = options.littleEndian ?? true;
  const envelope = options.envelope ?? "none";
  const envelopeCode = envelope === "none" ? 0 : envelope === "xy" ? 1 : 4;
  const flags = (littleEndian ? 1 : 0) | (envelopeCode << 1);
  const envelopeBytes = envelope === "none" ? 0 : envelope === "xy" ? 32 : 64;
  return Buffer.concat([
    Buffer.from([0x47, 0x50, 0x00, flags]),
    writeUInt32(4326, littleEndian),
    Buffer.alloc(envelopeBytes, 0),
    wkb,
  ]);
}

describe("parseGpkgGeometry", () => {
  it("envelope のない little endian の LineString を読む", () => {
    const points: [number, number][] = [
      [139.1, 35.2],
      [139.2, 35.25],
    ];
    const parsed = parseGpkgGeometry(gpkgGeometry(wkbLineString(points, true)));
    expect(parsed).toEqual({ type: "LineString", lines: [points] });
    expect(flattenGeometryLines(parsed)).toEqual(points);
  });

  it("XY envelope 付きの MultiLineString を読み、頂点列を部品順に連結する", () => {
    const first: [number, number][] = [
      [139.1, 35.2],
      [139.2, 35.25],
    ];
    const second: [number, number][] = [
      [139.3, 35.3],
      [139.35, 35.31],
    ];
    const parsed = parseGpkgGeometry(gpkgGeometry(wkbMultiLineString([first, second], true), { envelope: "xy" }));
    expect(parsed.type).toBe("MultiLineString");
    expect(parsed.lines).toEqual([first, second]);
    expect(flattenGeometryLines(parsed)).toEqual([...first, ...second]);
  });

  it("big endian の GeoPackage ヘッダと WKB を読む", () => {
    const points: [number, number][] = [
      [135.1, 34.2],
      [135.2, 34.25],
    ];
    const parsed = parseGpkgGeometry(gpkgGeometry(wkbLineString(points, false), { littleEndian: false }));
    expect(parsed.lines).toEqual([points]);
  });

  it("XYZM envelope のバイト数を飛ばして WKB を読む", () => {
    const points: [number, number][] = [
      [139.0, 35.0],
      [139.01, 35.01],
    ];
    const parsed = parseGpkgGeometry(gpkgGeometry(wkbLineString(points, true), { envelope: "xyzm" }));
    expect(parsed.lines).toEqual([points]);
  });

  it("magic・対象外のジオメトリ・ truncated 入力を拒否する", () => {
    expect(() => parseGpkgGeometry(Buffer.from("not a geometry"))).toThrow(/GeoPackage/);
    const pointWkb = Buffer.concat([Buffer.from([1]), writeUInt32(1, true), writeDouble(139, true), writeDouble(35, true)]);
    expect(() => parseGpkgGeometry(gpkgGeometry(pointWkb))).toThrow(/LineString/);
    expect(() => parseGpkgGeometry(gpkgGeometry(wkbLineString([[139, 35]], true)).subarray(0, 12))).toThrow(/short|truncated|不足/i);
  });
});
