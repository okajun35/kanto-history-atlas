import type { Region } from "@/lib/history/regions";

interface RegionSwitcherProps {
  regions: readonly Region[];
  selectedRegionSlug: string | null;
  onSelectRegion(regionSlug: string): void;
}

export default function RegionSwitcher({ regions, selectedRegionSlug, onSelectRegion }: RegionSwitcherProps) {
  const primaryRegions = regions.filter((region) => region.slug !== "tokyo-bay");
  const additionalRegion = regions.find((region) => region.slug === "tokyo-bay");

  function renderButton(region: Region, label = region.name.ja) {
    const selected = region.slug === selectedRegionSlug;
    return (
      <button
        key={region.slug}
        type="button"
        className={selected ? "region-button selected" : "region-button"}
        aria-pressed={selected}
        onClick={() => onSelectRegion(region.slug)}
      >
        {label}
      </button>
    );
  }

  return (
    <nav className="region-switcher" aria-label="地域の切り替え">
      <div className="region-buttons">{primaryRegions.map((region) => renderButton(region))}</div>
      {additionalRegion && (
        <div className="additional-region">
          <span className="additional-region-label">追加コンテンツ</span>
          {renderButton(additionalRegion, `${additionalRegion.name.ja}（黒船来航）`)}
        </div>
      )}
    </nav>
  );
}
