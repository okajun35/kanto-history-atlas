import { registryDataUrl } from "./draftData";
import { validatePublicRegistry, type PublicRegistry } from "./publicRegistry";

function validationMessage(errors: readonly { path: string; message: string }[]): string {
  return errors.map((error) => `${error.path}: ${error.message}`).join("; ");
}

export async function fetchPublicRegistry(signal?: AbortSignal, useDraftData = false): Promise<PublicRegistry> {
  const response = await fetch(registryDataUrl(useDraftData), { signal });
  if (!response.ok) throw new Error(`registry HTTP ${response.status}`);
  const json: unknown = await response.json();
  const validation = validatePublicRegistry(json);
  if (!validation.ok) {
    throw new Error(`registry validation failed: ${validationMessage(validation.errors)}`);
  }
  return validation.data;
}
