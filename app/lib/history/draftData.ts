const draftBuildEnvValue = process.env.NEXT_PUBLIC_SHOW_DRAFTS;

export function isDraftBuildEnabled(showDraftsBuild: string | undefined = draftBuildEnvValue): boolean {
  return showDraftsBuild === "1";
}

export function isDraftDataEnabled(
  search: string,
  nodeEnv: string | undefined = process.env.NODE_ENV,
  showDraftsBuild: string | undefined = draftBuildEnvValue,
): boolean {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  if (isDraftBuildEnabled(showDraftsBuild)) return params.get("drafts") !== "0";
  if (nodeEnv !== "development") return false;
  return params.get("drafts") === "1";
}

export function registryDataUrl(useDraftData: boolean): string {
  return useDraftData ? "/data-drafts/registry.json" : "/data/registry.json";
}

export function scenarioDataUrl(scenarioSlug: string, useDraftData: boolean): string {
  const encodedSlug = encodeURIComponent(scenarioSlug);
  return useDraftData ? `/data-drafts/scenarios/${encodedSlug}.json` : `/data/scenarios/${encodedSlug}.json`;
}
