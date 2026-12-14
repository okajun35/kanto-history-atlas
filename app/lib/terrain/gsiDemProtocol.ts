import { addProtocol } from "maplibre-gl";

import {
  convertGsiDemRgbaToTerrariumRgba,
  createFlatTerrariumRgba,
  TERRAIN_MISSING_ELEVATION_M,
  TINT_MISSING_ELEVATION_M,
} from "./gsiEncoding";

export const GSI_TERRAIN_PROTOCOL = "gsidem-terrain";
export const GSI_RELIEF_PROTOCOL = "gsidem-relief";

export interface ProtocolTileCoord {
  z: number;
  x: number;
  y: number;
}

export function parseGsiProtocolTileUrl(url: string): ProtocolTileCoord {
  const match = /^gsidem-(?:terrain|relief):\/\/(\d+)\/(\d+)\/(\d+)$/.exec(url);
  if (!match) throw new Error(`unsupported GSI DEM protocol URL or coordinates: ${url}`);
  return { z: Number(match[1]), x: Number(match[2]), y: Number(match[3]) };
}

export function buildGsiProtocolTileUrl(template: string, coord: ProtocolTileCoord): string {
  return template.replaceAll("{z}", String(coord.z)).replaceAll("{x}", String(coord.x)).replaceAll("{y}", String(coord.y));
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("could not create a 2D canvas context");
  return [canvas, context];
}

async function decodePngToRgba(blob: Blob, signal: AbortSignal): Promise<{ data: Uint8ClampedArray; width: number; height: number }> {
  const bitmap = await createImageBitmap(blob);
  signal.throwIfAborted();
  try {
    const [canvas, context] = makeCanvas(bitmap.width, bitmap.height);
    context.drawImage(bitmap, 0, 0);
    const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
    return { data: imageData.data, width: canvas.width, height: canvas.height };
  } finally {
    bitmap.close();
  }
}

async function rgbaToImageBitmap(data: Uint8ClampedArray, width: number, height: number): Promise<ImageBitmap> {
  const [canvas, context] = makeCanvas(width, height);
  context.putImageData(new ImageData(new Uint8ClampedArray(data), width, height), 0, 0);
  return createImageBitmap(canvas);
}

async function loadGsiDemTile(
  concreteUrl: string,
  pngTemplate: string,
  missingElevation: number,
  abortController: AbortController,
): Promise<ImageBitmap> {
  const coord = parseGsiProtocolTileUrl(concreteUrl);
  const tileUrl = buildGsiProtocolTileUrl(pngTemplate, coord);
  const response = await fetch(tileUrl, { signal: abortController.signal });
  abortController.signal.throwIfAborted();

  if (response.status === 404) {
    const flat = createFlatTerrariumRgba(256, 256, missingElevation);
    return rgbaToImageBitmap(flat, 256, 256);
  }
  if (!response.ok) {
    throw new Error(`GSI DEM tile request failed (${response.status}) for ${tileUrl}`);
  }

  const decoded = await decodePngToRgba(await response.blob(), abortController.signal);
  abortController.signal.throwIfAborted();
  const converted = convertGsiDemRgbaToTerrariumRgba(decoded.data, decoded.width, decoded.height, missingElevation);
  return rgbaToImageBitmap(converted, decoded.width, decoded.height);
}

let registeredTemplate: string | null = null;

export function registerGsiDemProtocols(pngTemplate: string): void {
  if (typeof window === "undefined" || registeredTemplate === pngTemplate) return;
  addProtocol(GSI_TERRAIN_PROTOCOL, async (params, abortController) => ({
    data: await loadGsiDemTile(params.url, pngTemplate, TERRAIN_MISSING_ELEVATION_M, abortController),
  }));
  addProtocol(GSI_RELIEF_PROTOCOL, async (params, abortController) => ({
    data: await loadGsiDemTile(params.url, pngTemplate, TINT_MISSING_ELEVATION_M, abortController),
  }));
  registeredTemplate = pngTemplate;
}
