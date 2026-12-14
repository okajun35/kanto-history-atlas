import type { PublicTerrainProfileSummary } from "@/lib/history/publicRegistry";

interface TerrainProfileControlsProps {
  profiles: readonly PublicTerrainProfileSummary[];
  selectedProfileSlug: string | null;
  onSelectProfile(profileSlug: string | null): void;
}

export default function TerrainProfileControls({ profiles, selectedProfileSlug, onSelectProfile }: TerrainProfileControlsProps) {
  if (profiles.length === 0) return null;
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
    </section>
  );
}
