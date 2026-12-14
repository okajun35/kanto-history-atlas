import { validateSeedData } from "../seed/validate";
import type { SeedData } from "../seed/schema";
import type { PublicRegistry } from "./publicRegistry";

function validationMessage(errors: readonly { path: string; message: string }[]): string {
  return errors.map((error) => `${error.path}: ${error.message}`).join("; ");
}

export async function fetchScenarioData(
  scenarioSlug: string,
  registry: PublicRegistry,
  signal?: AbortSignal,
): Promise<SeedData> {
  const response = await fetch(`/data/scenarios/${scenarioSlug}.json`, { signal });
  if (!response.ok) throw new Error(`scenario HTTP ${response.status}`);
  const json: unknown = await response.json();
  const validation = validateSeedData(json, { regions: registry.regions });
  if (!validation.ok) {
    throw new Error(`scenario validation failed: ${validationMessage(validation.errors)}`);
  }
  return validation.data;
}
