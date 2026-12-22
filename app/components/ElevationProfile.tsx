"use client";

import { useMemo, type KeyboardEvent, type PointerEvent } from "react";

import type { ElevationProfileLoadState } from "@/hooks/useElevationProfile";
import { CERTAINTY_LABELS } from "@/lib/scenarioFormat";
import { terrainDatasetDetailRows } from "@/lib/terrain/datasetMetadata";
import { buildProfileChartGeometry, nearestProfileSampleIndexAtX } from "@/lib/terrain/profileChart";
import type { TerrainProfileOutput } from "@/lib/terrain/profileOutputSchema";
import { roadOriginLabel, routeCertaintyNote } from "@/lib/terrain/roadProfileDisplay";

interface ElevationProfileProps {
  profile: TerrainProfileOutput | null;
  loadState: ElevationProfileLoadState;
  errorMessage: string | null;
  highlightedSampleIndex: number | null;
  onChartHighlight(sampleIndex: number | null): void;
  onClose(): void;
  hasTimeline?: boolean;
  embedded?: boolean;
  noteLines?: readonly string[];
  showCloseButton?: boolean;
}

function formatDistanceKm(distanceM: number | null): string {
  return distanceM === null ? "—" : `${(distanceM / 1000).toFixed(2)} km`;
}

function formatElevation(elevationM: number | null): string {
  return elevationM === null ? "欠損" : `${Math.round(elevationM)} m`;
}

function formatElevationAt(distanceM: number | null, elevationM: number | null): string {
  if (elevationM === null || distanceM === null) return "—";
  return `${Math.round(elevationM)} m（${formatDistanceKm(distanceM)}）`;
}

function directionLabel(direction: "uphill" | "downhill" | "flat"): string {
  if (direction === "uphill") return "上り";
  if (direction === "downhill") return "下り";
  return "平坦";
}

export default function ElevationProfile({
  profile,
  loadState,
  errorMessage,
  highlightedSampleIndex,
  onChartHighlight,
  onClose,
  hasTimeline = false,
  embedded = false,
  noteLines,
  showCloseButton = true,
}: ElevationProfileProps) {
  const chart = useMemo(
    () => (profile ? buildProfileChartGeometry(profile.samples, 640, 220) : null),
    [profile],
  );
  const highlightedSample =
    profile && highlightedSampleIndex !== null ? (profile.samples[highlightedSampleIndex] ?? null) : null;

  function updateFromPointer(event: PointerEvent<SVGSVGElement>): void {
    if (!profile || !chart) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const x = ((event.clientX - rect.left) / rect.width) * chart.width;
    onChartHighlight(nearestProfileSampleIndexAtX(profile.samples, chart, x));
  }

  function handleChartKeyDown(event: KeyboardEvent<SVGSVGElement>): void {
    if (!profile) return;
    const lastIndex = profile.samples.length - 1;
    const current = highlightedSampleIndex ?? (event.key === "ArrowLeft" || event.key === "End" ? lastIndex + 1 : -1);
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") nextIndex = Math.min(lastIndex, current + (event.shiftKey ? 10 : 1));
    if (event.key === "ArrowLeft") nextIndex = Math.max(0, current - (event.shiftKey ? 10 : 1));
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = lastIndex;
    if (nextIndex === null) return;
    event.preventDefault();
    onChartHighlight(Math.max(0, Math.min(lastIndex, nextIndex)));
  }

  const statistics = profile?.statistics ?? null;
  const chartSummary =
    profile && statistics
      ? `${profile.name.ja}。全長 ${formatDistanceKm(statistics.total_length_m)}、最高 ${formatElevation(
          statistics.max_elevation_m,
        )}、最低 ${formatElevation(statistics.min_elevation_m)}。`
      : "断面図";
  const sliderValueText = highlightedSample
    ? `距離 ${formatDistanceKm(highlightedSample.d_m)}、標高 ${formatElevation(highlightedSample.elev_m)}`
    : "位置未選択";
  const startEndpointLabel = profile?.endpoints?.start.ja ?? "A";
  const endEndpointLabel = profile?.endpoints?.end.ja ?? "B";

  return (
    <section
      className={
        embedded
          ? "elevation-profile-embedded"
          : hasTimeline
            ? "elevation-profile-panel has-timeline"
            : "elevation-profile-panel"
      }
      data-state={loadState}
      aria-labelledby="elevation-profile-title"
    >
      <div className="profile-heading-row">
        <div>
          <p className="panel-eyebrow">地形断面図</p>
          <h2 id="elevation-profile-title">{profile?.name.ja ?? "断面データ"}</h2>
        </div>
        {showCloseButton && (
          <button type="button" className="small-button" onClick={onClose}>
            閉じる
          </button>
        )}
      </div>

      {loadState === "loading" && <p className="loading">断面データを読み込んでいます…</p>}
      {loadState === "error" && <p className="profile-error">{errorMessage ?? "断面データを読み込めませんでした。"}</p>}

      {profile && chart && statistics && (
        <>
          <p className="profile-description">{profile.description.ja}</p>
          <div className="profile-chart-wrap">
            <svg
              className="profile-chart"
              viewBox={`0 0 ${chart.width} ${chart.height}`}
              role="img"
              aria-label={chartSummary}
              aria-describedby="profile-position-help"
              tabIndex={0}
              onKeyDown={handleChartKeyDown}
              onPointerMove={updateFromPointer}
              onPointerLeave={() => onChartHighlight(null)}
            >
              <rect x={0} y={0} width={chart.width} height={chart.height} className="chart-background" />
              {chart.yTicks.map((tick) => (
                <g key={`y-${tick}`}>
                  <line className="chart-grid" x1={chart.plotLeft} x2={chart.plotRight} y1={chart.yForElevation(tick)} y2={chart.yForElevation(tick)} />
                  <text className="chart-tick-label" x={chart.plotLeft - 5} y={chart.yForElevation(tick) + 3} textAnchor="end">
                    {Math.round(tick)}
                  </text>
                </g>
              ))}
              {chart.xTicks.map((tick) => (
                <g key={`x-${tick}`}>
                  <line className="chart-grid" x1={chart.xForDistance(tick)} x2={chart.xForDistance(tick)} y1={chart.plotTop} y2={chart.plotBottom} />
                  <text className="chart-tick-label" x={chart.xForDistance(tick)} y={chart.height - 10} textAnchor="middle">
                    {(tick / 1000).toFixed(2)}
                  </text>
                </g>
              ))}
              {chart.areaPaths.map((path) => (
                <path key={path} className="profile-area" d={path} />
              ))}
              {chart.linePaths.map((path) => (
                <path key={path} className="profile-line" d={path} />
              ))}
              {highlightedSample && (
                <g className="profile-highlight">
                  <line
                    x1={chart.xForDistance(highlightedSample.d_m)}
                    x2={chart.xForDistance(highlightedSample.d_m)}
                    y1={chart.plotTop}
                    y2={chart.plotBottom}
                  />
                  {highlightedSample.elev_m !== null && (
                    <circle
                      cx={chart.xForDistance(highlightedSample.d_m)}
                      cy={chart.yForElevation(highlightedSample.elev_m)}
                      r={4.5}
                    />
                  )}
                  <text x={Math.min(chart.xForDistance(highlightedSample.d_m) + 6, chart.plotRight - 116)} y={chart.plotTop + 13}>
                    {`${formatDistanceKm(highlightedSample.d_m)} / ${formatElevation(highlightedSample.elev_m)}`}
                  </text>
                </g>
              )}
              <text className="chart-unit" x={chart.plotRight} y={chart.height - 10} textAnchor="end">
                距離 (km)
              </text>
              <text className="chart-unit" x={5} y={chart.plotTop + 4}>
                標高 (m)
              </text>
              <text className="endpoint-label" x={chart.xForDistance(0)} y={chart.plotBottom - 5} textAnchor="start">
                {startEndpointLabel}
              </text>
              <text className="endpoint-label" x={chart.xForDistance(chart.xDomain[1])} y={chart.plotBottom - 5} textAnchor="end">
                {endEndpointLabel}
              </text>
            </svg>
            <label className="profile-position-control">
              断面位置
              <input
                type="range"
                min={0}
                max={profile.samples.length - 1}
                step={1}
                value={highlightedSampleIndex ?? 0}
                aria-valuetext={sliderValueText}
                onChange={(event) => onChartHighlight(Number(event.target.value))}
              />
            </label>
            <p id="profile-position-help" className="profile-position-status" aria-live="polite">
              {highlightedSample ? sliderValueText : "グラフにポインタを置くか、グラフまたは位置スライダーにフォーカスして左右キーを操作すると地図と同期します。"}
            </p>
          </div>

          <dl className="profile-stats">
            <div><dt>全長</dt><dd>{formatDistanceKm(statistics.total_length_m)}</dd></div>
            <div><dt>最高標高</dt><dd>{formatElevationAt(statistics.max_elevation_d_m, statistics.max_elevation_m)}</dd></div>
            <div><dt>最低標高</dt><dd>{formatElevationAt(statistics.min_elevation_d_m, statistics.min_elevation_m)}</dd></div>
            <div><dt>高低差</dt><dd>{statistics.relief_m === null ? "—" : `${Math.round(statistics.relief_m)} m`}</dd></div>
            <div><dt>累積上昇</dt><dd>{statistics.cumulative_ascent_m === null ? "—" : `${Math.round(statistics.cumulative_ascent_m)} m`}</dd></div>
            <div><dt>累積下降</dt><dd>{statistics.cumulative_descent_m === null ? "—" : `${Math.round(statistics.cumulative_descent_m)} m`}</dd></div>
            <div>
              <dt>最大傾斜</dt>
              <dd>
                {statistics.max_slope
                  ? `${statistics.max_slope.absolute_percent.toFixed(1)}%（${directionLabel(statistics.max_slope.direction)}、${formatDistanceKm(statistics.max_slope.start_d_m)}〜${formatDistanceKm(statistics.max_slope.end_d_m)}）`
                  : "—"}
              </dd>
            </div>
            <div>
              <dt>欠損</dt>
              <dd>
                {statistics.missing_sample_count} 点
                {statistics.missing_ranges.length > 0 &&
                  `（${statistics.missing_ranges.map((range) => `${formatDistanceKm(range.start_d_m)}〜${formatDistanceKm(range.end_d_m)}`).join("、")}）`}
              </dd>
            </div>
          </dl>

          <details className="profile-method" open>
            <summary>計測条件</summary>
            <dl>
              {profile.mode === "route" && profile.road && (
                <>
                  <div><dt>道</dt><dd>{profile.road.road_name}</dd></div>
                  <div><dt>時代</dt><dd>{profile.road.period_label}</dd></div>
                  <div><dt>区間の確実性</dt><dd>{CERTAINTY_LABELS[profile.road.segment_certainty]}</dd></div>
                  <div><dt>出どころ</dt><dd>{roadOriginLabel(profile.road.origin)}</dd></div>
                  <div><dt>始点</dt><dd>{profile.endpoints?.start.ja ?? "—"}</dd></div>
                  <div><dt>終点</dt><dd>{profile.endpoints?.end.ja ?? "—"}</dd></div>
                </>
              )}
              {terrainDatasetDetailRows(profile.dataset, profile.dataset_id).map((row) => (
                <div key={row.label}><dt>{row.label}</dt><dd>{row.value}</dd></div>
              ))}
              <div><dt>取得日</dt><dd>{profile.accessed_at}</dd></div>
              <div><dt>サンプリング間隔</dt><dd>{profile.sampling_interval_m} m</dd></div>
              <div><dt>補間</dt><dd>双線形補間（{profile.interpolation}）</dd></div>
              <div><dt>平滑化</dt><dd>なし（{profile.smoothing}）</dd></div>
              <div><dt>傾斜の窓</dt><dd>{profile.slope_window_m} m</dd></div>
              <div><dt>楕円体</dt><dd>{profile.ellipsoid.name}</dd></div>
              <div><dt>算法版</dt><dd>{profile.algorithm_version}</dd></div>
            </dl>
          </details>

          <div className="profile-notes">
            {noteLines ? (
              noteLines.map((line) => <p key={line}>{line}</p>)
            ) : profile.mode === "route" && profile.road ? (
              <>
                <p>街道に沿った断面です。計測は現代の DEM によるもので、当時の地形ではありません。</p>
                <p>{routeCertaintyNote(profile.road.segment_certainty)}</p>
              </>
            ) : (
              <>
                <p>現代の DEM による計測です。歴史当時の地形ではありません。</p>
                <p>2 地点を結ぶ直線の断面で、歴史的な移動経路ではありません。</p>
              </>
            )}
            <p>{profile.dataset.attribution}</p>
          </div>
        </>
      )}
    </section>
  );
}
