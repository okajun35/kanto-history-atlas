import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { parseKamakuraBrief, type KamakuraBrief } from "./kamakuraBrief";

export function kamakuraHeightClaimFileNames(directory: string): string[] {
  if (!existsSync(directory)) return [];
  return readdirSync(directory, { withFileTypes: true })
    .filter((entry) => entry.isFile() && /^claims-.*\.md$/u.test(entry.name))
    .map((entry) => entry.name)
    .sort();
}

export function loadKamakuraHeightBriefs(directory: string): KamakuraBrief[] {
  return kamakuraHeightClaimFileNames(directory).map((fileName) =>
    parseKamakuraBrief(readFileSync(path.join(directory, fileName), "utf8"), { required: false }),
  );
}
