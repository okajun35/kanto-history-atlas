import type { Feature, FeatureCollection, Point } from "geojson";

import { siteSymbolText } from "./map/siteSymbols";
import type { SiteSeed } from "./seed/schema";

export interface SiteFeatureProperties {
  slug: string;
  name: string;
  location_basis: SiteSeed["location_basis"];
  site_type: string;
  symbol: string;
}

export type SitesFeatureCollection = FeatureCollection<Point, SiteFeatureProperties>;

export function buildSitesFeatureCollection(sites: readonly SiteSeed[]): SitesFeatureCollection {
  const features: Array<Feature<Point, SiteFeatureProperties>> = sites.map((site) => ({
    type: "Feature",
    geometry: {
      type: "Point",
      coordinates: [site.lon, site.lat],
    },
    properties: {
      slug: site.slug,
      name: site.name,
      location_basis: site.location_basis,
      site_type: site.site_type,
      symbol: siteSymbolText(site.site_type, site.location_basis),
    },
  }));

  return {
    type: "FeatureCollection",
    features,
  };
}
