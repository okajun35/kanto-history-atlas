export function isDraftDataEnabled(search: string, nodeEnv: string | undefined = process.env.NODE_ENV): boolean {
  if (nodeEnv !== "development") return false;
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  return params.get("drafts") === "1";
}

export function registryDataUrl(useDraftData: boolean): string {
  return useDraftData ? "/data-drafts/registry.json" : "/data/registry.json";
}

export function scenarioDataUrl(scenarioSlug: string, useDraftData: boolean): string {
  const encodedSlug = encodeURIComponent(scenarioSlug);
  return useDraftData ? `/data-drafts/scenarios/${encodedSlug}.json` : `/data/scenarios/${encodedSlug}.json`;
}
