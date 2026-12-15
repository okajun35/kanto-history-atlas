export function isKiridoshiSiteType(siteType: string): boolean {
  return siteType === "kiridoshi" || siteType === "切通";
}

export function siteSymbolText(siteType: string, locationBasis: string): string {
  if (isKiridoshiSiteType(siteType)) return "∧";
  switch (locationBasis) {
    case "original_site":
      return "●";
    case "ruins":
      return "◆";
    case "monument":
      return "▲";
    case "reconstructed":
      return "■";
    case "estimated":
      return "◎";
    default:
      return "●";
  }
}

export function hasKiridoshiSites(sites: readonly { site_type: string }[]): boolean {
  return sites.some((site) => isKiridoshiSiteType(site.site_type));
}
