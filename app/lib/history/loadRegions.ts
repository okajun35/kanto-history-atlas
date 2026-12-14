import { readFileSync } from "node:fs";

import { validateRegionRegistry, type RegionRegistry, type RegionValidationIssue } from "./regions";

export type LoadRegionRegistryResult =
  | { ok: true; data: RegionRegistry; errors: [] }
  | { ok: false; errors: RegionValidationIssue[] };

export function loadRegionRegistryFile(filePath: string): LoadRegionRegistryResult {
  let input: unknown;
  try {
    input = JSON.parse(readFileSync(filePath, "utf8"));
  } catch (error) {
    return {
      ok: false,
      errors: [
        {
          path: filePath,
          message: error instanceof Error ? error.message : String(error),
        },
      ],
    };
  }
  return validateRegionRegistry(input);
}

export function formatRegionErrors(errors: readonly RegionValidationIssue[]): string {
  return errors.map((error) => `${error.path}: ${error.message}`).join("\n");
}
