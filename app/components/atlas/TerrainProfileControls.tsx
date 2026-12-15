import { useMemo } from "react";

import type { PublicRadialSectionSummary, PublicTerrainProfileSummary } from "@/lib/history/publicRegistry";

interface TerrainProfileControlsProps {
  profiles: readonly PublicTerrainProfileSummary[];
  radialSections: readonly PublicRadialSectionSummary[];
  selectedRadialSlug: string | null;
  selectedProfileSlug: string | null;
  selectedComparisonSlugs: readonly string[];
  comparisonCheckedSlugs: readonly string[];
  comparisonPickerOpen: boolean;
  onSelectProfile(profileSlug: string | null): void;
  onToggleComparisonProfile(profileSlug: string, checked: boolean): void;
  onComparisonPickerOpenChange(open: boolean): void;
  onCompareProfiles(profileSlugs: readonly string[]): void;
  onClearComparison(): void;
  onSelectRadialSection(radialSlug: string | null): void;
}

export default function TerrainProfileControls({
  profiles,
  radialSections,
  selectedRadialSlug,
  selectedProfileSlug,
  selectedComparisonSlugs,
  comparisonCheckedSlugs,
  comparisonPickerOpen,
  onSelectProfile,
  onToggleComparisonProfile,
  onComparisonPickerOpenChange,
  onCompareProfiles,
  onClearComparison,
  onSelectRadialSection,
}: TerrainProfileControlsProps) {
  const routeProfiles = useMemo(() => profiles.filter((profile) => profile.mode === "route"), [profiles]);

  if (profiles.length === 0 && radialSections.length === 0) return null;

  return (
    <section className="terrain-profile-controls" aria-labelledby="terrain-profile-controls-title">
      <h2 id="terrain-profile-controls-title">地形断面</h2>
      <label>
        断面図
        <select value={selectedProfileSlug ?? ""} onChange={(event) => onSelectProfile(event.target.value || null)}>
          <option value="">表示しない</option>
          {profiles.map((profile) => (
            <option key={profile.slug} value={profile.slug}>
              {profile.name.ja}
            </option>
          ))}
        </select>
      </label>

      {radialSections.length > 0 && (
        <label>
          全方位断面
          <select value={selectedRadialSlug ?? ""} onChange={(event) => onSelectRadialSection(event.target.value || null)}>
            <option value="">表示しない</option>
            {radialSections.map((radial) => (
              <option key={radial.slug} value={radial.slug}>
                {radial.name.ja}
              </option>
            ))}
          </select>
        </label>
      )}

      {routeProfiles.length >= 2 && (
        <details
          className="comparison-picker"
          open={comparisonPickerOpen}
          onToggle={(event) => onComparisonPickerOpenChange(event.currentTarget.open)}
        >
          <summary>街道断面を比較</summary>
          <fieldset>
            <legend>比較する route 断面（2〜4 本）</legend>
            {routeProfiles.map((profile) => {
              const checked = comparisonCheckedSlugs.includes(profile.slug);
              const disabled = !checked && comparisonCheckedSlugs.length >= 4;
              return (
                <label key={`compare-${profile.slug}`}>
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={disabled}
                    onChange={(event) => onToggleComparisonProfile(profile.slug, event.target.checked)}
                  />
                  {profile.name.ja}
                </label>
              );
            })}
          </fieldset>
          <div className="comparison-picker-actions">
            <button type="button" disabled={comparisonCheckedSlugs.length < 2} onClick={() => onCompareProfiles(comparisonCheckedSlugs)}>
              比較を開く
            </button>
            {selectedComparisonSlugs.length > 0 && (
              <button type="button" className="small-button" onClick={onClearComparison}>
                比較を閉じる
              </button>
            )}
          </div>
          <p>横軸は各系列の始点からの実距離、縦軸は共通の標高です。</p>
        </details>
      )}
    </section>
  );
}
