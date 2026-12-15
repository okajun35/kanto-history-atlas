"use client";

import { useMemo, useState, type KeyboardEvent, type PointerEvent } from "react";

import ElevationProfile from "@/components/ElevationProfile";
import type { RadialSectionLoadState } from "@/hooks/useRadialSection";
import { terrainProfileForRadialRay } from "@/lib/terrain/rayProfile";
import { isKiridoshiSiteType } from "@/lib/map/siteSymbols";
import type { RadialSectionOutput } from "@/lib/terrain/radialOutputSchema";
import { buildSkylineChartGeometry, cardinalDirectionLabel, summarizeRadialSection } from "@/lib/terrain/skylineChart";

interface RadialSectionProps {
  radial: RadialSectionOutput | null;
  loadState: RadialSectionLoadState;
  errorMessage: string | null;
  selectedAzimuthDeg: number | null;
  onSelectAzimuth(azimuthDeg: number): void;
  onClose(): void;
  hasTimeline?: boolean;
}

function formatAzimuth(azimuthDeg: number): string {
  return `${Math.round(azimuthDeg * 10) / 10}度（${cardinalDirectionLabel(azimuthDeg)}）`;
}

function formatDistance(distanceM: number | null): string {
  return distanceM === null ? "—" : `${(distanceM / 1000).toFixed(2)} km`;
}

function formatElevation(elevationM: number | null): string {
  return elevationM === null ? "欠損" : `${Math.round(elevationM)} m`;
}

function nearestRayAzimuth(radial: RadialSectionOutput, azimuthDeg: number): number | null {
  let nearest: { azimuth: number; distance: number } | null = null;
  for (const ray of radial.rays) {
    const distance = Math.abs(ray.azimuth_deg - azimuthDeg);
    if (!nearest || distance < nearest.distance) nearest = { azimuth: ray.azimuth_deg, distance };
  }
  return nearest?.azimuth ?? null;
}

export default function RadialSection({
  radial,
  loadState,
  errorMessage,
  selectedAzimuthDeg,
  onSelectAzimuth,
  onClose,
  hasTimeline = false,
}: RadialSectionProps) {
  const [rayProfileSampleIndex, setRayProfileSampleIndex] = useState<number | null>(null);
  const chart = useMemo(
    () => (radial ? buildSkylineChartGeometry(radial.rays, 640, 250, radial.markers) : null),
    [radial],
  );
  const effectiveAzimuth = radial ? (selectedAzimuthDeg ?? radial.rays[0]?.azimuth_deg ?? null) : null;
  const selectedRay = radial && effectiveAzimuth !== null
    ? radial.rays.find((ray) => Math.abs(ray.azimuth_deg - effectiveAzimuth) < 1e-6) ?? null
    : null;
  const rayProfile = useMemo(
    () => (radial && effectiveAzimuth !== null ? terrainProfileForRadialRay(radial, effectiveAzimuth) : null),
    [effectiveAzimuth, radial],
  );
  const summary = radial ? summarizeRadialSection(radial) : "";

  function updateFromPointer(event: PointerEvent<SVGSVGElement>): void {
    if (!radial || !chart) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const x = ((event.clientX - rect.left) / rect.width) * chart.width;
    const ratio = Math.max(0, Math.min(1, (x - chart.plotLeft) / (chart.plotRight - chart.plotLeft)));
    const azimuth = nearestRayAzimuth(radial, ratio * 360);
    if (azimuth !== null) onSelectAzimuth(azimuth);
  }

  function handleChartKeyDown(event: KeyboardEvent<SVGSVGElement>): void {
    if (!radial || effectiveAzimuth === null) return;
    const step = radial.azimuth_step_deg;
    const rayAzimuths = radial.rays.map((ray) => ray.azimuth_deg);
    const minAzimuth = Math.min(...rayAzimuths);
    const maxAzimuth = Math.max(...rayAzimuths);
    let next: number | null = null;
    if (event.key === "ArrowRight") next = effectiveAzimuth + step > maxAzimuth ? minAzimuth : effectiveAzimuth + step;
    if (event.key === "ArrowLeft") next = effectiveAzimuth - step < minAzimuth ? maxAzimuth : effectiveAzimuth - step;
    if (event.key === "Home") next = minAzimuth;
    if (event.key === "End") next = maxAzimuth;
    if (next === null) return;
    event.preventDefault();
    onSelectAzimuth(next);
  }

  const attribution = radial?.dataset.attribution.startsWith("出典:")
    ? radial.dataset.attribution
    : `出典: ${radial?.dataset.attribution ?? ""}`;

  return (
    <section
      className={hasTimeline ? "elevation-profile-panel radial-section-panel has-timeline" : "elevation-profile-panel radial-section-panel"}
      data-state={loadState}
      aria-labelledby="radial-section-title"
    >
      <div className="profile-heading-row">
        <div>
          <p className="panel-eyebrow">全方位断面</p>
          <h2 id="radial-section-title">{radial?.name.ja ?? "全方位断面データ"}</h2>
        </div>
        <button type="button" className="small-button" onClick={onClose}>
          閉じる
        </button>
      </div>

      {loadState === "loading" && <p className="loading">全方位断面データを読み込んでいます…</p>}
      {loadState === "error" && <p className="profile-error">{errorMessage ?? "全方位断面データを読み込めませんでした。"}</p>}

      {radial && chart && (
        <>
          <p className="profile-description">{radial.description.ja}</p>
          <div className="profile-notes radial-standing-note">
            <p>この図は現代の地形です。切通の位置は史跡の代表点で、方位は目安です。</p>
          </div>

          <div className="profile-chart-wrap radial-skyline-wrap">
            <svg
              className="profile-chart radial-skyline-chart"
              viewBox={`0 0 ${chart.width} ${chart.height}`}
              role="img"
              aria-label={`${radial.name.ja}のスカイライン図。${summary}`}
              aria-describedby="radial-position-help"
              tabIndex={0}
              onKeyDown={handleChartKeyDown}
              onPointerMove={updateFromPointer}
              onPointerDown={updateFromPointer}
            >
              <rect x={0} y={0} width={chart.width} height={chart.height} className="chart-background" />
              {chart.yTicks.map((tick) => (
                <g key={`y-${tick}`}>
                  <line className="chart-grid" x1={chart.plotLeft} x2={chart.plotRight} y1={chart.yForAngle(tick)} y2={chart.yForAngle(tick)} />
                  <text className="chart-tick-label" x={chart.plotLeft - 5} y={chart.yForAngle(tick) + 3} textAnchor="end">
                    {tick}
                  </text>
                </g>
              ))}
              {[0, 90, 180, 270, 360].map((azimuth) => (
                <g key={`x-${azimuth}`}>
                  <line className="chart-grid" x1={chart.xForAzimuth(azimuth)} x2={chart.xForAzimuth(azimuth)} y1={chart.plotTop} y2={chart.plotBottom} />
                  <text className="chart-tick-label" x={chart.xForAzimuth(azimuth)} y={chart.height - 9} textAnchor="middle">
                    {azimuth === 0 || azimuth === 360 ? "北" : cardinalDirectionLabel(azimuth)}
                  </text>
                  <text className="chart-tick-label" x={chart.xForAzimuth(azimuth)} y={chart.height - 21} textAnchor="middle">
                    {azimuth}°
                  </text>
                </g>
              ))}
              <line
                className="radial-zero-line"
                x1={chart.plotLeft}
                x2={chart.plotRight}
                y1={chart.zeroY}
                y2={chart.zeroY}
              />
              {chart.linePaths.map((path) => (
                <path key={path} className="radial-skyline-line" d={path} />
              ))}
              {effectiveAzimuth !== null && (
                <line
                  className="radial-selected-azimuth-line"
                  x1={chart.xForAzimuth(effectiveAzimuth)}
                  x2={chart.xForAzimuth(effectiveAzimuth)}
                  y1={chart.plotTop}
                  y2={chart.plotBottom}
                />
              )}
              {chart.markers.map((marker) => {
                const labelY = 10 + marker.lane * 12;
                return (
                  <g key={marker.site_slug} className="radial-marker">
                    <line x1={marker.x} x2={marker.x} y1={labelY + 5} y2={chart.plotTop + 7} />
                    <text x={marker.x} y={labelY} textAnchor="middle">
                      <tspan className="radial-marker-symbol">{marker.symbol}</tspan> {marker.name}
                    </text>
                  </g>
                );
              })}
              <text className="chart-unit" x={chart.plotRight} y={chart.height - 9} textAnchor="end">
                方位
              </text>
              <text className="chart-unit" x={5} y={14}>
                最大仰角 (度)
              </text>
            </svg>
            <label className="profile-position-control">
              方位
              <input
                type="range"
                min={Math.min(...radial.rays.map((ray) => ray.azimuth_deg))}
                max={Math.max(...radial.rays.map((ray) => ray.azimuth_deg))}
                step={radial.azimuth_step_deg}
                value={effectiveAzimuth ?? 0}
                aria-valuetext={effectiveAzimuth === null ? "方位未選択" : formatAzimuth(effectiveAzimuth)}
                onChange={(event) => onSelectAzimuth(Number(event.target.value))}
              />
            </label>
            <p id="radial-position-help" className="profile-position-status" aria-live="polite">
              {effectiveAzimuth === null
                ? "グラフにポインタを置くか、左右キーで方位を選ぶと地図の光線と光線断面が同期します。"
                : `${formatAzimuth(effectiveAzimuth)}を表示しています。左右キーで ${radial.azimuth_step_deg} 度ずつ移動できます。`}
            </p>
            <p className="radial-summary">{summary}</p>
          </div>

          {radial.markers.length > 0 && (
            <ul className="radial-marker-list" aria-label="方位の印">
              {radial.markers.map((marker) => (
                <li key={marker.site_slug}>
                  <span aria-hidden="true">{isKiridoshiSiteType(marker.site_type) ? "∧" : "◦"}</span> {marker.name}: 中心から {formatAzimuth(marker.azimuth_deg)}、{formatDistance(marker.distance_m)}
                </li>
              ))}
            </ul>
          )}

          <dl className="profile-stats">
            <div><dt>中心</dt><dd>{radial.center_label.ja}</dd></div>
            <div><dt>中心標高</dt><dd>{formatElevation(radial.center_elevation_m)}</dd></div>
            <div><dt>半径</dt><dd>{formatDistance(radial.radius_m)}</dd></div>
            <div><dt>方位間隔</dt><dd>{radial.azimuth_step_deg} 度</dd></div>
            <div>
              <dt>最高の方位</dt>
              <dd>
                {radial.statistics.highest_max_elevation_angle_azimuth_deg === null
                  ? "—"
                  : `${formatAzimuth(radial.statistics.highest_max_elevation_angle_azimuth_deg)}、${radial.statistics.highest_max_elevation_angle_deg?.toFixed(1)}度`}
              </dd>
            </div>
            <div>
              <dt>最低の方位</dt>
              <dd>
                {radial.statistics.lowest_max_elevation_angle_azimuth_deg === null
                  ? "—"
                  : `${formatAzimuth(radial.statistics.lowest_max_elevation_angle_azimuth_deg)}、${radial.statistics.lowest_max_elevation_angle_deg?.toFixed(1)}度`}
              </dd>
            </div>
            {selectedRay && (
              <>
                <div>
                  <dt>選択方位</dt>
                  <dd>{formatAzimuth(selectedRay.azimuth_deg)}</dd>
                </div>
                <div>
                  <dt>最大仰角</dt>
                  <dd>
                    {selectedRay.statistics.max_elevation_angle_deg === null
                      ? "—"
                      : `${selectedRay.statistics.max_elevation_angle_deg.toFixed(1)}度（${formatDistance(selectedRay.statistics.max_elevation_angle_d_m)}）`}
                  </dd>
                </div>
                <div>
                  <dt>最高標高</dt>
                  <dd>
                    {formatElevation(selectedRay.statistics.max_elevation_m)}（{formatDistance(selectedRay.statistics.max_elevation_d_m)}）
                  </dd>
                </div>
                <div><dt>欠損</dt><dd>{selectedRay.statistics.missing_sample_count} 点</dd></div>
              </>
            )}
          </dl>

          <details className="profile-method">
            <summary>方位ごとの統計</summary>
            <div className="radial-stats-table-wrap">
              <table className="radial-stats-table">
                <caption>各方位の最大仰角・最高標高・欠損</caption>
                <thead>
                  <tr>
                    <th scope="col">方位</th>
                    <th scope="col">最大仰角</th>
                    <th scope="col">仰角の距離</th>
                    <th scope="col">最高標高</th>
                    <th scope="col">標高の距離</th>
                    <th scope="col">欠損</th>
                  </tr>
                </thead>
                <tbody>
                  {radial.rays.map((ray) => (
                    <tr key={`stats-${ray.azimuth_deg}`}>
                      <th scope="row">{formatAzimuth(ray.azimuth_deg)}</th>
                      <td>{ray.statistics.max_elevation_angle_deg === null ? "—" : `${ray.statistics.max_elevation_angle_deg.toFixed(1)}度`}</td>
                      <td>{formatDistance(ray.statistics.max_elevation_angle_d_m)}</td>
                      <td>{formatElevation(ray.statistics.max_elevation_m)}</td>
                      <td>{formatDistance(ray.statistics.max_elevation_d_m)}</td>
                      <td>{ray.statistics.missing_sample_count} 点</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>

          <details className="profile-method" open>
            <summary>計測条件</summary>
            <dl>
              <div><dt>DEM</dt><dd>{radial.dataset.name.ja}（ID: {radial.dataset_id}）</dd></div>
              <div><dt>解像度</dt><dd>{radial.dataset.resolution_m} m</dd></div>
              <div><dt>測量時期</dt><dd>{radial.dataset.survey_period.ja}</dd></div>
              <div><dt>取得日</dt><dd>{radial.accessed_at}</dd></div>
              <div><dt>サンプリング間隔</dt><dd>{radial.sampling_interval_m} m</dd></div>
              <div><dt>補間</dt><dd>双線形補間（{radial.interpolation}）</dd></div>
              <div><dt>平滑化</dt><dd>なし（{radial.smoothing}）</dd></div>
              <div><dt>楕円体</dt><dd>{radial.ellipsoid.name}</dd></div>
              <div><dt>算法版</dt><dd>{radial.algorithm_version}</dd></div>
            </dl>
          </details>
          <div className="profile-notes">
            <p>{attribution}</p>
          </div>

          {rayProfile && (
            <div className="radial-ray-profile">
              <h3>選択した方位の光線断面</h3>
              <ElevationProfile
                profile={rayProfile}
                loadState="ready"
                errorMessage={null}
                highlightedSampleIndex={rayProfileSampleIndex}
                onChartHighlight={setRayProfileSampleIndex}
                onClose={() => undefined}
                embedded
                showCloseButton={false}
                noteLines={[
                  "現代の DEM による計測です。歴史当時の地形ではありません。",
                  "中心から一方向に伸びる光線の断面で、歴史的な移動経路ではありません。",
                ]}
              />
            </div>
          )}
        </>
      )}
    </section>
  );
}
