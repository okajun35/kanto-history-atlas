import type { Feature, FeatureCollection, Point } from "geojson";

import { siteSymbolText } from "./map/siteSymbols";
import type { SiteSeed, StepHighlightedSite, StepSeed } from "./seed/schema";

export interface SiteFeatureProperties {
  slug: string;
  name: string;
  location_basis: SiteSeed["location_basis"];
  site_type: string;
  symbol: string;
  chapter_highlighted?: true;
}

export type SitesFeatureCollection = FeatureCollection<Point, SiteFeatureProperties>;

export function buildSitesFeatureCollection(sites: readonly SiteSeed[], chapterHighlightedSiteSlugs?: ReadonlySet<string>): SitesFeatureCollection {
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
      ...(chapterHighlightedSiteSlugs?.has(site.slug) ? { chapter_highlighted: true as const } : {}),
    },
  }));

  return {
    type: "FeatureCollection",
    features,
  };
}

export interface ChapterHighlightedSiteFeatureProperties {
  slug: string;
  name: string;
  label: string;
  display_label: string;
  text_anchor: "top" | "bottom" | "left" | "right";
  text_offset: [number, number];
}

type HighlightLabelPlacement = Pick<ChapterHighlightedSiteFeatureProperties, "text_anchor" | "text_offset">;

function approximateDistanceMeters(
  left: readonly number[],
  right: readonly number[],
): { dxM: number; dyM: number; distanceM: number } {
  const meanLatitudeRad = (((left[1] + right[1]) / 2) * Math.PI) / 180;
  const dxM = (right[0] - left[0]) * Math.cos(meanLatitudeRad) * 111_320;
  const dyM = (right[1] - left[1]) * 110_540;
  return { dxM, dyM, distanceM: Math.hypot(dxM, dyM) };
}

function highlightLabelPlacements(features: readonly Feature<Point, ChapterHighlightedSiteFeatureProperties>[]): Map<string, HighlightLabelPlacement> {
  const placements = new Map<string, HighlightLabelPlacement>(
    features.map((feature) => [feature.properties.slug, { text_anchor: "bottom" as const, text_offset: [0, -1.4] as [number, number] }]),
  );
  const assigned = new Set<string>();
  for (let leftIndex = 0; leftIndex < features.length; leftIndex += 1) {
    for (let rightIndex = leftIndex + 1; rightIndex < features.length; rightIndex += 1) {
      const left = features[leftIndex];
      const right = features[rightIndex];
      if (assigned.has(left.properties.slug) || assigned.has(right.properties.slug)) continue;
      const { dxM, dyM, distanceM } = approximateDistanceMeters(left.geometry.coordinates, right.geometry.coordinates);
      if (distanceM > 1200) continue;
      if (Math.abs(dxM) >= Math.abs(dyM)) {
        const western = dxM >= 0 ? left : right;
        const eastern = dxM >= 0 ? right : left;
        placements.set(western.properties.slug, { text_anchor: "right", text_offset: [-0.7, 0] });
        placements.set(eastern.properties.slug, { text_anchor: "left", text_offset: [0.7, 0] });
      } else {
        const northern = dyM >= 0 ? left : right;
        const southern = dyM >= 0 ? right : left;
        placements.set(northern.properties.slug, { text_anchor: "bottom", text_offset: [0, -0.7] });
        placements.set(southern.properties.slug, { text_anchor: "top", text_offset: [0, 0.7] });
      }
      assigned.add(left.properties.slug);
      assigned.add(right.properties.slug);
    }
  }
  return placements;
}

export type ChapterHighlightedSitesFeatureCollection = FeatureCollection<Point, ChapterHighlightedSiteFeatureProperties>;

export function buildHighlightedSitesFeatureCollection(
  sites: readonly SiteSeed[],
  highlightedSites: readonly StepHighlightedSite[] | null | undefined,
): ChapterHighlightedSitesFeatureCollection {
  const sitesBySlug = new Map(sites.map((site) => [site.slug, site]));
  const features: Array<Feature<Point, ChapterHighlightedSiteFeatureProperties>> = (highlightedSites ?? []).flatMap((highlight) => {
    const site = sitesBySlug.get(highlight.site_slug);
    if (!site) return [];
    return [
      {
        type: "Feature" as const,
        geometry: {
          type: "Point" as const,
          coordinates: [site.lon, site.lat] as [number, number],
        },
        properties: {
          slug: site.slug,
          name: site.name,
          label: highlight.label,
          display_label: `${site.name}\n${highlight.label}`,
          text_anchor: "bottom" as const,
          text_offset: [0, -1.4] as [number, number],
        },
      },
    ];
  });
  const placements = highlightLabelPlacements(features);
  for (const feature of features) {
    const placement = placements.get(feature.properties.slug);
    if (placement) Object.assign(feature.properties, placement);
  }
  return { type: "FeatureCollection", features };
}

export function buildChapterHighlightedSitesFeatureCollection(
  sites: readonly SiteSeed[],
  step: StepSeed | null | undefined,
): ChapterHighlightedSitesFeatureCollection {
  return buildHighlightedSitesFeatureCollection(sites, step?.highlighted_sites);
}
