"use client";

import { useMemo, type KeyboardEvent, type PointerEvent } from "react";

import type { ElevationProfileLoadState } from "@/hooks/useElevationProfile";
import { CERTAINTY_LABELS } from "@/lib/scenarioFormat";
import type { TerrainProfileOutput } from "@/lib/terrain/profileOutputSchema";
import {
  assignRoadComparisonSeries,
  buildRoadComparisonChartGeometry,
  comparisonAccessibilitySummary,
  comparisonEndpointsDiffer,
  comparisonMeasurementConditions,
  comparisonRoadTypesDiffer,
  comparisonTargetSectionsDiffer,
  nearestComparisonSampleAtPoint,
  uncertainComparisonProfiles,
  type RoadComparisonMarkerShape,
} from "@/lib/terrain/roadComparison";

interface RoadComparisonProps {
  profiles: TerrainProfileOutput[];
  loadState: ElevationProfileLoadState;
  errorMessage: string | null;
  highlight: { profileSlug: string; sampleIndex: number } | null;
  onChartHighlight(profileSlug: string | null, sampleIndex: number | null): void;
  onClose(): void;
  hasTimeline?: boolean;
}

function formatDistanceKm(distanceM: number | null): string {
  return distanceM === null ? "—" : `${(distanceM / 1000).toFixed(2)} km`;
}

function formatElevation(elevationM: number | null): string {
  return elevationM === null ? "欠損" : `${Math.round(elevationM)} m`;
}

function formatNullableElevation(elevationM: number | null): string {
  return elevationM === null ? "—" : `${Math.round(elevationM)} m`;
}

function directionLabel(direction: "uphill" | "downhill" | "flat"): string {
  if (direction === "uphill") return "上り";
  if (direction === "downhill") return "下り";
  return "平坦";
}

function nearestSampleIndexByDistance(profile: TerrainProfileOutput, distanceM: number): number {
  let nearestIndex = 0;
  let nearestDifference = Number.POSITIVE_INFINITY;
  profile.samples.forEach((sample, index) => {
    const difference = Math.abs(sample.d_m - distanceM);
    if (difference < nearestDifference) {
      nearestDifference = difference;
      nearestIndex = index;
    }
  });
  return nearestIndex;
}

function SeriesEndMarker({ shape, x, y, color }: { shape: RoadComparisonMarkerShape; x: number; y: number; color: string }) {
  if (shape === "circle") return <circle cx={x} cy={y} r={4.4} fill="#fffefa" stroke={color} strokeWidth={2.2} />;
  if (shape === "triangle") {
    return <polygon points={`${x},${y - 5.3} ${x - 5},${y + 4.1} ${x + 5},${y + 4.1}`} fill="#fffefa" stroke={color} strokeWidth={2} />;
  }
  if (shape === "square") {
    return <rect x={x - 4.2} y={y - 4.2} width={8.4} height={8.4} fill="#fffefa" stroke={color} strokeWidth={2} />;
  }
  return <polygon points={`${x},${y - 5.3} ${x - 5},${y} ${x},${y + 5.3} ${x + 5},${y}`} fill="#fffefa" stroke={color} strokeWidth={2} />;
}

function statValue(profile: TerrainProfileOutput, key: string): string {
  const statistics = profile.statistics;
  if (key === "length") return formatDistanceKm(statistics.total_length_m);
  if (key === "max") return formatNullableElevation(statistics.max_elevation_m);
  if (key === "min") return formatNullableElevation(statistics.min_elevation_m);
  if (key === "relief") return formatNullableElevation(statistics.relief_m);
  if (key === "ascent") return formatNullableElevation(statistics.cumulative_ascent_m);
  if (key === "descent") return formatNullableElevation(statistics.cumulative_descent_m);
  if (key === "slope") {
    return statistics.max_slope
      ? `${statistics.max_slope.absolute_percent.toFixed(1)}%（${directionLabel(statistics.max_slope.direction)}）`
      : "—";
  }
  return `${statistics.missing_sample_count} 点`;
}

const STAT_ROWS = [
  ["length", "全長"],
  ["max", "最高標高"],
  ["min", "最低標高"],
  ["relief", "高低差"],
  ["ascent", "累積上昇"],
  ["descent", "累積下降"],
  ["slope", "最大傾斜"],
  ["missing", "欠損"],
] as const;

export default function RoadComparison({
  profiles,
  loadState,
  errorMessage,
  highlight,
  onChartHighlight,
  onClose,
  hasTimeline = false,
}: RoadComparisonProps) {
  const series = useMemo(() => assignRoadComparisonSeries(profiles), [profiles]);
  const chart = useMemo(
    () => (series.length > 0 ? buildRoadComparisonChartGeometry(series, 720, 260) : null),
    [series],
  );
  const highlightedSeries = series.find((entry) => entry.slug === highlight?.profileSlug) ?? null;
  const highlightedProfile = profiles.find((profile) => profile.slug === highlight?.profileSlug) ?? null;
  const highlightedSample =
    highlightedProfile && highlight ? (highlightedProfile.samples[highlight.sampleIndex] ?? null) : null;
  const sectionsDiffer = comparisonTargetSectionsDiffer(profiles);
  const endpointsDiffer = comparisonEndpointsDiffer(profiles);
  const roadTypesDiffer = comparisonRoadTypesDiffer(profiles);
  const uncertainProfiles = uncertainComparisonProfiles(profiles);
  const sectionDifferenceNote = endpointsDiffer
    ? "比較する区間は同じ起点・終点ではありません。"
    : "起点・終点の名前は一致していますが、比較する区間の全長が異なります。";
  const conditions = comparisonMeasurementConditions(profiles);
  const accessibilitySummary = comparisonAccessibilitySummary(profiles);

  function updateFromPointer(event: PointerEvent<SVGSVGElement>): void {
    if (!chart) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const x = ((event.clientX - rect.left) / rect.width) * chart.width;
    const y = ((event.clientY - rect.top) / rect.height) * chart.height;
    const nearest = nearestComparisonSampleAtPoint(series, chart, x, y, 24);
    if (nearest) onChartHighlight(nearest.profileSlug, nearest.sampleIndex);
    else onChartHighlight(null, null);
  }

  function handleChartKeyDown(event: KeyboardEvent<SVGSVGElement>): void {
    if (series.length === 0) return;
    const activeSeriesIndex = Math.max(
      0,
      series.findIndex((entry) => entry.slug === highlight?.profileSlug),
    );
    let nextSeriesIndex = activeSeriesIndex;
    if (event.key === "ArrowDown") nextSeriesIndex = Math.min(series.length - 1, activeSeriesIndex + 1);
    if (event.key === "ArrowUp") nextSeriesIndex = Math.max(0, activeSeriesIndex - 1);

    const activeEntry = series[activeSeriesIndex];
    const currentSample =
      highlight?.profileSlug === activeEntry.slug && highlightedSample ? highlightedSample : null;
    const currentDistance = currentSample?.d_m ?? 0;
    const nextEntry = series[nextSeriesIndex];
    let nextIndex = nearestSampleIndexByDistance(nextEntry.profile, currentDistance);

    if (event.key === "ArrowRight" || event.key === "ArrowLeft" || event.key === "Home" || event.key === "End") {
      const lastIndex = nextEntry.profile.samples.length - 1;
      const inActiveSeries = nextSeriesIndex === activeSeriesIndex && highlight?.profileSlug === activeEntry.slug;
      const currentIndex = inActiveSeries && highlight ? highlight.sampleIndex : nextIndex;
      if (event.key === "ArrowRight") nextIndex = Math.min(lastIndex, currentIndex + (event.shiftKey ? 10 : 1));
      if (event.key === "ArrowLeft") nextIndex = Math.max(0, currentIndex - (event.shiftKey ? 10 : 1));
      if (event.key === "Home") nextIndex = 0;
      if (event.key === "End") nextIndex = lastIndex;
    } else if (event.key !== "ArrowDown" && event.key !== "ArrowUp") {
      return;
    }

    event.preventDefault();
    onChartHighlight(nextEntry.slug, Math.max(0, Math.min(nextEntry.profile.samples.length - 1, nextIndex)));
  }

  const endLabelYBySlug = useMemo(() => {
    const positions = new Map<string, number>();
    if (!chart) return positions;
    const items = chart.series.flatMap((chartSeries) =>
      chartSeries.endPoint ? [{ slug: chartSeries.slug, preferredY: chartSeries.endPoint.y - 6 }] : [],
    );
    items.sort((a, b) => a.preferredY - b.preferredY);
    const minimumGap = 13;
    let previousY = Number.NEGATIVE_INFINITY;
    for (const item of items) {
      const y = Math.max(item.preferredY, previousY + minimumGap, chart.plotTop + 5);
      positions.set(item.slug, y);
      previousY = y;
    }
    const maximumY = chart.plotBottom - 2;
    const overflow = previousY - maximumY;
    if (overflow > 0) {
      for (const [slug, y] of positions) positions.set(slug, Math.max(chart.plotTop + 5, y - overflow));
    }
    return positions;
  }, [chart]);

  const highlightedStatus = highlightedSeries && highlightedSample
    ? `${highlightedSeries.roadName}、距離 ${formatDistanceKm(highlightedSample.d_m)}、標高 ${formatElevation(highlightedSample.elev_m)}`
    : "位置未選択";

  return (
    <section
      className={hasTimeline ? "elevation-profile-panel road-comparison-panel has-timeline" : "elevation-profile-panel road-comparison-panel"}
      data-state={loadState}
      aria-labelledby="road-comparison-title"
    >
      <div className="profile-heading-row">
        <div>
          <p className="panel-eyebrow">街道断面の比較</p>
          <h2 id="road-comparison-title">歴史街道の標高比較</h2>
        </div>
        <button type="button" className="small-button" onClick={onClose}>
          閉じる
        </button>
      </div>

      {loadState === "loading" && <p className="loading">比較する断面データを読み込んでいます…</p>}
      {loadState === "error" && <p className="profile-error">{errorMessage ?? "比較する断面データを読み込めませんでした。"}</p>}

      {profiles.length > 0 && chart && (
        <>
          <p className="sr-only">{accessibilitySummary}</p>
          {sectionsDiffer && (
            <div className="comparison-section-note" role="note">
              <strong>{sectionDifferenceNote}</strong>
              <ul>
                {series.map((entry) => (
                  <li key={`endpoints-${entry.slug}`}>
                    {entry.roadName}: {entry.profile.endpoints?.start.ja ?? "始点不明"} → {entry.profile.endpoints?.end.ja ?? "終点不明"}（全長 {formatDistanceKm(entry.profile.statistics.total_length_m)}）
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="profile-chart-wrap comparison-chart-wrap">
            <svg
              className="profile-chart comparison-chart"
              viewBox={`0 0 ${chart.width} ${chart.height}`}
              role="img"
              aria-label={accessibilitySummary}
              aria-describedby="comparison-position-help"
              tabIndex={0}
              onKeyDown={handleChartKeyDown}
              onPointerMove={updateFromPointer}
              onPointerLeave={() => onChartHighlight(null, null)}
            >
              <rect x={0} y={0} width={chart.width} height={chart.height} className="chart-background" />
              {chart.yTicks.map((tick) => (
                <g key={`comparison-y-${tick}`}>
                  <line className="chart-grid" x1={chart.plotLeft} x2={chart.plotRight} y1={chart.yForElevation(tick)} y2={chart.yForElevation(tick)} />
                  <text className="chart-tick-label" x={chart.plotLeft - 5} y={chart.yForElevation(tick) + 3} textAnchor="end">
                    {Math.round(tick)}
                  </text>
                </g>
              ))}
              {chart.xTicks.map((tick) => (
                <g key={`comparison-x-${tick}`}>
                  <line className="chart-grid" x1={chart.xForDistance(tick)} x2={chart.xForDistance(tick)} y1={chart.plotTop} y2={chart.plotBottom} />
                  <text className="chart-tick-label" x={chart.xForDistance(tick)} y={chart.height - 10} textAnchor="middle">
                    {(tick / 1000).toFixed(2)}
                  </text>
                </g>
              ))}
              {chart.series.map((chartSeries) => {
                const entry = series.find((candidate) => candidate.slug === chartSeries.slug);
                if (!entry) return null;
                return (
                  <g key={`series-${entry.slug}`}>
                    {chartSeries.linePaths.map((path) => (
                      <path
                        key={`${entry.slug}-${path}`}
                        className="comparison-line"
                        d={path}
                        stroke={entry.color}
                        strokeDasharray={entry.lineDasharray?.join(" ") ?? undefined}
                      />
                    ))}
                    {chartSeries.endPoint && (
                      <>
                        <SeriesEndMarker shape={entry.markerShape} x={chartSeries.endPoint.x} y={chartSeries.endPoint.y} color={entry.color} />
                        <text
                          className="comparison-direct-label"
                          x={Math.min(chartSeries.endPoint.x + 7, chart.plotRight - 120)}
                          y={endLabelYBySlug.get(entry.slug) ?? chartSeries.endPoint.y - 6}
                        >
                          {entry.roadName}
                        </text>
                      </>
                    )}
                  </g>
                );
              })}
              {highlightedSeries && highlightedSample && (
                <g className="profile-highlight comparison-highlight">
                  <line
                    x1={chart.xForDistance(highlightedSample.d_m)}
                    x2={chart.xForDistance(highlightedSample.d_m)}
                    y1={chart.plotTop}
                    y2={chart.plotBottom}
                  />
                  {highlightedSample.elev_m !== null && (
                    <SeriesEndMarker
                      shape={highlightedSeries.markerShape}
                      x={chart.xForDistance(highlightedSample.d_m)}
                      y={chart.yForElevation(highlightedSample.elev_m)}
                      color={highlightedSeries.color}
                    />
                  )}
                  <text x={Math.min(chart.xForDistance(highlightedSample.d_m) + 6, chart.plotRight - 150)} y={chart.plotTop + 13}>
                    {`${highlightedSeries.roadName} ${formatDistanceKm(highlightedSample.d_m)} / ${formatElevation(highlightedSample.elev_m)}`}
                  </text>
                </g>
              )}
              <text className="chart-unit" x={chart.plotRight} y={chart.plotTop - 8} textAnchor="end">
                距離 (km)
              </text>
              <text className="chart-unit" x={5} y={chart.plotTop + 4}>
                標高 (m)
              </text>
            </svg>
            <p id="comparison-position-help" className="profile-position-status" aria-live="polite">
              {highlightedStatus}
              {!highlightedSample && " グラフにポインタを置くか、フォーカスして左右キーで距離、上下キーで系列を動かすと地図と同期します。"}
            </p>
          </div>

          <ul className="comparison-legend" aria-label="比較系列">
            {series.map((entry) => (
              <li key={`legend-${entry.slug}`}>
                <svg className="comparison-legend-line" viewBox="0 0 34 8" aria-hidden="true">
                  <line x1={1} x2={33} y1={4} y2={4} stroke={entry.color} strokeWidth={2.4} strokeDasharray={entry.lineDasharray?.join(" ") ?? undefined} />
                </svg>
                <span className="comparison-marker-symbol" style={{ color: entry.color }} aria-hidden="true">
                  {entry.markerSymbol}
                </span>
                <span className="comparison-legend-name">{entry.roadName}</span>
                <span>{entry.profile.road?.period_label ?? "時代不明"}</span>
                <span>{CERTAINTY_LABELS[entry.profile.road?.segment_certainty ?? "confirmed"]}</span>
                <span>全長 {formatDistanceKm(entry.profile.statistics.total_length_m)}</span>
              </li>
            ))}
          </ul>

          <div className="comparison-table-wrap">
            <table className="comparison-stats-table">
              <caption>系列ごとの統計</caption>
              <thead>
                <tr>
                  <th scope="col">指標</th>
                  {series.map((entry) => (
                    <th key={`stat-heading-${entry.slug}`} scope="col">
                      {entry.markerSymbol} {entry.roadName}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {STAT_ROWS.map(([key, label]) => (
                  <tr key={key}>
                    <th scope="row">{label}</th>
                    {series.map((entry) => (
                      <td key={`${key}-${entry.slug}`}>{statValue(entry.profile, key)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <details className="profile-method comparison-method" open>
            <summary>取得・計測条件</summary>
            <dl>
              {conditions.common.map((row) => (
                <div key={`common-${row.key}`}>
                  <dt>{row.label}</dt>
                  <dd>{row.value}</dd>
                </div>
              ))}
            </dl>
            {conditions.varying.length > 0 && (
              <div className="comparison-varying-conditions">
                <p>系列で異なる条件があります。</p>
                {conditions.varying.map((row) => (
                  <div key={`varying-${row.key}`}>
                    <h3>{row.label}</h3>
                    <ul>
                      {row.values.map((value) => {
                        const entry = series.find((candidate) => candidate.slug === value.slug);
                        return (
                          <li key={`${row.key}-${value.slug}`}>
                            {entry?.roadName ?? value.slug}: {value.value}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </details>

          <div className="profile-notes comparison-notes">
            <p>現代の DEM による計測です。歴史当時の地形ではありません。</p>
            {uncertainProfiles.length > 0 && (
              <p>
                推定を含む区間が含まれています: {uncertainProfiles.map((profile) => profile.road?.road_name ?? profile.name.ja).join("、")}
              </p>
            )}
            {roadTypesDiffer && <p>異なる時代の道を比較しています。同一の道ではありません</p>}
            {[...new Set(profiles.map((profile) => profile.dataset.attribution))].map((attribution) => (
              <p key={attribution}>{attribution}</p>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
