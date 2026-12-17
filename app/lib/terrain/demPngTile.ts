import { inflateSync } from "node:zlib";

import type { DemTileGrid } from "./demTextTile";
import { decodeGsiDemPixel } from "./gsiEncoding";

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const BYTES_PER_PIXEL = 3;

function paethPredictor(left: number, up: number, upLeft: number): number {
  const estimate = left + up - upLeft;
  const distanceLeft = Math.abs(estimate - left);
  const distanceUp = Math.abs(estimate - up);
  const distanceUpLeft = Math.abs(estimate - upLeft);
  if (distanceLeft <= distanceUp && distanceLeft <= distanceUpLeft) return left;
  if (distanceUp <= distanceUpLeft) return up;
  return upLeft;
}

function inputBuffer(input: ArrayBuffer | Uint8Array | Buffer): Buffer {
  if (Buffer.isBuffer(input)) return input;
  if (input instanceof Uint8Array) return Buffer.from(input.buffer, input.byteOffset, input.byteLength);
  return Buffer.from(input);
}

function unfilterScanlines(raw: Buffer, width: number, height: number): Buffer {
  const rowLength = width * BYTES_PER_PIXEL;
  const expectedLength = (rowLength + 1) * height;
  if (raw.length !== expectedLength) throw new Error(`PNG image data length mismatch (got ${raw.length}, expected ${expectedLength})`);
  const pixels = Buffer.alloc(width * height * BYTES_PER_PIXEL);
  for (let row = 0; row < height; row += 1) {
    const filterType = raw[row * (rowLength + 1)];
    if (filterType < 0 || filterType > 4) throw new Error(`unsupported PNG filter type: ${filterType}`);
    const encodedStart = row * (rowLength + 1) + 1;
    const outputStart = row * rowLength;
    for (let column = 0; column < rowLength; column += 1) {
      const encoded = raw[encodedStart + column];
      const left = column >= BYTES_PER_PIXEL ? pixels[outputStart + column - BYTES_PER_PIXEL] : 0;
      const up = row > 0 ? pixels[outputStart - rowLength + column] : 0;
      const upLeft = row > 0 && column >= BYTES_PER_PIXEL ? pixels[outputStart - rowLength + column - BYTES_PER_PIXEL] : 0;
      let predictor = 0;
      if (filterType === 1) predictor = left;
      else if (filterType === 2) predictor = up;
      else if (filterType === 3) predictor = Math.floor((left + up) / 2);
      else if (filterType === 4) predictor = paethPredictor(left, up, upLeft);
      pixels[outputStart + column] = (encoded + predictor) % 256;
    }
  }
  return pixels;
}

export function parseGsiDemPngTile(input: ArrayBuffer | Uint8Array | Buffer, expectedSize = 256): DemTileGrid {
  const png = inputBuffer(input);
  if (png.length < PNG_SIGNATURE.length || !png.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE)) {
    throw new Error("invalid PNG signature");
  }
  let offset = PNG_SIGNATURE.length;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  let compressionMethod = 0;
  let filterMethod = 0;
  let interlaceMethod = 0;
  const idatParts: Buffer[] = [];
  let sawEnd = false;

  while (offset + 12 <= png.length && !sawEnd) {
    const length = png.readUInt32BE(offset);
    const type = png.subarray(offset + 4, offset + 8).toString("ascii");
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    if (dataEnd + 4 > png.length) throw new Error(`truncated PNG chunk: ${type}`);
    const data = png.subarray(dataStart, dataEnd);
    if (type === "IHDR") {
      if (length !== 13) throw new Error("invalid PNG IHDR length");
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
      compressionMethod = data[10];
      filterMethod = data[11];
      interlaceMethod = data[12];
    } else if (type === "IDAT") {
      idatParts.push(Buffer.from(data));
    } else if (type === "IEND") {
      sawEnd = true;
    }
    offset = dataEnd + 4;
  }

  if (!sawEnd) throw new Error("PNG IEND chunk is missing");
  if (width !== expectedSize || height !== expectedSize) {
    throw new Error(`PNG tile must be ${expectedSize}x${expectedSize} pixels (got ${width}x${height})`);
  }
  if (bitDepth !== 8 || colorType !== 2) {
    throw new Error(`PNG tile must be 8-bit RGB (got bit depth ${bitDepth}, color type ${colorType})`);
  }
  if (compressionMethod !== 0 || filterMethod !== 0 || interlaceMethod !== 0) {
    throw new Error("unsupported PNG compression, filter, or interlace method");
  }
  if (idatParts.length === 0) throw new Error("PNG IDAT chunk is missing");

  const inflated = inflateSync(Buffer.concat(idatParts));
  const pixels = unfilterScanlines(inflated, width, height);
  const values: (number | null)[] = [];
  for (let index = 0; index < width * height; index += 1) {
    const pixelOffset = index * BYTES_PER_PIXEL;
    values.push(decodeGsiDemPixel(pixels[pixelOffset], pixels[pixelOffset + 1], pixels[pixelOffset + 2]));
  }
  return { width, height, values };
}
