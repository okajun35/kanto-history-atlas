import { hasKiridoshiSites } from "@/lib/map/siteSymbols";
import { LOCATION_BASIS_LABELS, LOCATION_BASIS_SYMBOLS } from "@/lib/scenarioFormat";
import type { SiteSeed } from "@/lib/seed/schema";

const LOCATION_BASIS_ORDER: SiteSeed["location_basis"][] = [
  "original_site",
  "ruins",
  "monument",
  "reconstructed",
  "estimated",
];

interface SiteLegendProps {
  sites?: readonly Pick<SiteSeed, "site_type">[];
}

export default function SiteLegend({ sites = [] }: SiteLegendProps) {
  const showKiridoshi = hasKiridoshiSites(sites);
  return (
    <div className="site-legend" aria-label="史跡の記号の凡例">
      <h2>史跡の記号</h2>
      <ul>
        {LOCATION_BASIS_ORDER.map((basis) => (
          <li key={basis}>
            <span className={`basis-symbol basis-${basis}`} aria-hidden="true">
              {LOCATION_BASIS_SYMBOLS[basis]}
            </span>
            <span>{LOCATION_BASIS_LABELS[basis]}</span>
          </li>
        ))}
        {showKiridoshi && (
          <li>
            <span className="basis-symbol basis-kiridoshi" aria-hidden="true">
              ∧
            </span>
            <span>切通（山の切れ目の道）</span>
          </li>
        )}
      </ul>
    </div>
  );
}
