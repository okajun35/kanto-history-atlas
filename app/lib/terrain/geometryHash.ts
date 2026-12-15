import { createHash } from "node:crypto";

export function roadSegmentGeometryHash(coordinates: readonly (readonly [number, number])[]): string {
  return createHash("sha256").update(JSON.stringify(coordinates)).digest("hex");
}
