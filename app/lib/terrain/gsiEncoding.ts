export const TERRAIN_MISSING_ELEVATION_M = 0;
export const TINT_MISSING_ELEVATION_M = -10000;

const GSI_MISSING_VALUE = 2 ** 23;
const GSI_SIGN_OFFSET = 2 ** 24;

export interface RgbChannels {
  r: number;
  g: number;
  b: number;
}

export function decodeGsiDemPixel(r: number, g: number, b: number): number | null {
  const value = r * 2 ** 16 + g * 2 ** 8 + b;
  if (value === GSI_MISSING_VALUE) return null;
  if (value < GSI_MISSING_VALUE) return value * 0.01;
  return (value - GSI_SIGN_OFFSET) * 0.01;
}

export function encodeTerrariumElevation(elevation: number): RgbChannels {
  if (!Number.isFinite(elevation)) throw new Error("elevation must be finite");
  // MapLibre's terrarium decoder is r * 256 + g + b / 256 - 32768.
  const scaled = Math.round((elevation + 32768) * 256);
  return {
    r: Math.floor(scaled / 65536) % 256,
    g: Math.floor(scaled / 256) % 256,
    b: scaled % 256,
  };
}

export function convertGsiDemRgbaToTerrariumRgba(
  source: Uint8ClampedArray,
  width: number,
  height: number,
  missingElevation: number,
): Uint8ClampedArray {
  const pixelCount = width * height;
  if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0 || source.length !== pixelCount * 4) {
    throw new Error(`RGBA size mismatch for ${width}x${height}`);
  }
  const output = new Uint8ClampedArray(source.length);
  for (let index = 0; index < pixelCount; index += 1) {
    const sourceOffset = index * 4;
    const elevation = decodeGsiDemPixel(source[sourceOffset], source[sourceOffset + 1], source[sourceOffset + 2]);
    const encoded = encodeTerrariumElevation(elevation ?? missingElevation);
    output[sourceOffset] = encoded.r;
    output[sourceOffset + 1] = encoded.g;
    output[sourceOffset + 2] = encoded.b;
    output[sourceOffset + 3] = 255;
  }
  return output;
}

export function createFlatTerrariumRgba(width: number, height: number, elevation: number): Uint8ClampedArray {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0) {
    throw new Error("width and height must be positive integers");
  }
  const encoded = encodeTerrariumElevation(elevation);
  const output = new Uint8ClampedArray(width * height * 4);
  for (let index = 0; index < width * height; index += 1) {
    const offset = index * 4;
    output[offset] = encoded.r;
    output[offset + 1] = encoded.g;
    output[offset + 2] = encoded.b;
    output[offset + 3] = 255;
  }
  return output;
}
