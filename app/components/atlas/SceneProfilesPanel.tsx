import {
  buildSceneProfileA11yText,
  buildSceneProfileChartModel,
  formatSceneProfileDistance,
  formatSceneProfileElevation,
  layoutSceneProfileBattleLabel,
  sceneProfileElevationTicks,
  sharedSceneProfileElevationDomain,
  type SceneProfileChartModel,
  type SceneProfileElevationProfile,
  type SceneProfileUnitMarker,
} from "../../lib/sceneProfiles";
import type { SceneBeatProfile } from "../../lib/seed/schema";

export type SceneProfilesLoadState = "idle" | "loading" | "ready" | "error";

interface SceneProfilesPanelProps {
  definitions: readonly SceneBeatProfile[];
  profiles: readonly SceneProfileElevationProfile[];
  loadState: SceneProfilesLoadState;
  errorMessage: string | null;
  embedded?: boolean;
}

const CHART_WIDTH = 320;
const CHART_HEIGHT = 160;

function rounded(value: number): number {
  return Math.round(value * 100) / 100;
}

function UnitMarker({ marker }: { marker: SceneProfileUnitMarker }) {
  const rectX = marker.labelCenterX - marker.labelWidth / 2;
  const rectY = marker.labelCenterY - marker.labelHeight / 2;
  const connectorEndY =
    marker.labelCenterY > marker.y ? marker.labelCenterY - marker.labelHeight / 2 : marker.labelCenterY + marker.labelHeight / 2;
  const elevationY = rectY + (marker.unit.strength === undefined ? 23 : 34);
  const isAttacker = marker.unit.side === "attacker";
  const defeated = marker.unit.state === "defeated";

  return (
    <g className={`scene-profile-unit scene-profile-unit-${marker.unit.side}${defeated ? " scene-profile-unit-defeated" : ""}`}>
      <line className="scene-profile-unit-connector" x1={rounded(marker.x)} y1={rounded(marker.y)} x2={rounded(marker.x)} y2={rounded(connectorEndY)} />
      {isAttacker ? (
        <path
          className="scene-profile-unit-point"
          d={`M ${rounded(marker.x)} ${rounded(marker.y - 4)} L ${rounded(marker.x + 4)} ${rounded(marker.y)} L ${rounded(marker.x)} ${rounded(marker.y + 4)} L ${rounded(marker.x - 4)} ${rounded(marker.y)} Z`}
        />
      ) : (
        <circle className="scene-profile-unit-point" cx={rounded(marker.x)} cy={rounded(marker.y)} r="3.6" />
      )}
      <text className="scene-profile-unit-state" x={rounded(marker.x + 6)} y={rounded(marker.y - 5)}>
        {marker.stateSymbol}
      </text>
      <rect
        className="scene-profile-unit-badge"
        x={rounded(rectX)}
        y={rounded(rectY)}
        width={rounded(marker.labelWidth)}
        height={rounded(marker.labelHeight)}
        rx={isAttacker ? 3 : 10}
      />
      <text className="scene-profile-unit-name" x={rounded(marker.labelCenterX)} y={rounded(rectY + 12)} textAnchor="middle">
        {marker.unit.name}
      </text>
      {marker.unit.strength === undefined ? null : (
        <text className="scene-profile-unit-strength" x={rounded(marker.labelCenterX)} y={rounded(rectY + 23)} textAnchor="middle">
          {marker.unit.strength}
        </text>
      )}
      <text className="scene-profile-unit-elevation" x={rounded(marker.labelCenterX)} y={rounded(elevationY)} textAnchor="middle">
        {formatSceneProfileElevation(marker.elevationM)}
      </text>
    </g>
  );
}

function BattleMarker({ model, marker }: { model: SceneProfileChartModel; marker: SceneProfileChartModel["battles"][number] }) {
  const labelLayout =
    marker.battle.label === undefined
      ? null
      : layoutSceneProfileBattleLabel({
          x: marker.x,
          y: marker.y,
          label: marker.battle.label,
          plotLeft: model.chart.plotLeft,
          plotRight: model.chart.plotRight,
          plotTop: model.chart.plotTop,
          plotBottom: model.chart.plotBottom,
          chartHeight: CHART_HEIGHT,
          unitLabels: model.units,
        });
  const labelY = labelLayout?.y ?? 0;
  const anchor = labelLayout?.anchor ?? "middle";
  const labelX = labelLayout?.x ?? marker.x;

  return (
    <g className="scene-profile-battle">
      <g transform={`translate(${rounded(marker.x)} ${rounded(marker.y)})`}>
        <g className="scene-profile-battle-icon">
          <line x1="-5.5" y1="-5.5" x2="5.5" y2="5.5" />
          <line x1="5.5" y1="-5.5" x2="-5.5" y2="5.5" />
          <line className="scene-profile-battle-hilt" x1="-6.5" y1="-2" x2="-2" y2="-6.5" />
          <line className="scene-profile-battle-hilt" x1="6.5" y1="2" x2="2" y2="6.5" />
        </g>
      </g>
      {marker.battle.label === undefined ? null : (
        <text className="scene-profile-battle-label" x={rounded(labelX)} y={rounded(labelY)} textAnchor={anchor}>
          {marker.battle.label}
        </text>
      )}
    </g>
  );
}

function SceneProfileChart({ model }: { model: SceneProfileChartModel }) {
  const { chart, definition } = model;
  const yTicks = sceneProfileElevationTicks(chart.yDomain);
  const plotHeight = chart.plotBottom - chart.plotTop;

  return (
    <section className="scene-profile-chart-block">
      <h3>{definition.title}</h3>
      <p className="scene-profile-length">全長 {formatSceneProfileDistance(model.totalLengthM)}</p>
      <svg className="scene-profile-chart" viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`} aria-hidden="true" focusable="false">
        <rect className="scene-profile-chart-bg" x="0" y="0" width={CHART_WIDTH} height={CHART_HEIGHT} rx="7" />
        {model.ranges.map((range, index) => {
          const labelX = Math.min(chart.plotRight - 12, Math.max(chart.plotLeft + 12, (range.x1 + range.x2) / 2));
          return (
            <g key={range.key}>
              <rect
                className="scene-profile-range-band"
                x={rounded(range.x1)}
                y={chart.plotTop}
                width={rounded(Math.max(1, range.x2 - range.x1))}
                height={plotHeight}
              />
              <text className="scene-profile-range-label" x={rounded(labelX)} y={rounded(chart.plotBottom - 5 - index * 10)} textAnchor="middle">
                {range.range.label}
              </text>
            </g>
          );
        })}
        {yTicks.map((tick) => {
          const y = chart.yForElevation(tick);
          return (
            <g key={tick}>
              <line className="scene-profile-grid-line" x1={chart.plotLeft} y1={rounded(y)} x2={chart.plotRight} y2={rounded(y)} />
              <text className="scene-profile-y-tick" x={chart.plotLeft - 5} y={rounded(y + 3)} textAnchor="end">
                {tick} m
              </text>
            </g>
          );
        })}
        <line className="scene-profile-axis" x1={chart.plotLeft} y1={chart.plotBottom} x2={chart.plotRight} y2={chart.plotBottom} />
        {chart.areaPaths.map((path, index) => (
          <path key={`area-${index}`} className="scene-profile-terrain-area" d={path} />
        ))}
        {chart.linePaths.map((path, index) => (
          <path key={`line-${index}`} className="scene-profile-terrain-line" d={path} />
        ))}
        {model.units.map((marker) => (
          <UnitMarker key={marker.key} marker={marker} />
        ))}
        {model.battles.map((marker) => (
          <BattleMarker key={marker.key} model={model} marker={marker} />
        ))}
        <text className="scene-profile-endpoint scene-profile-endpoint-start" x={chart.plotLeft} y={CHART_HEIGHT - 8} textAnchor="start">
          {definition.start_label}
        </text>
        <text className="scene-profile-endpoint scene-profile-endpoint-end" x={chart.plotRight} y={CHART_HEIGHT - 8} textAnchor="end">
          {definition.end_label}
        </text>
      </svg>
    </section>
  );
}

export default function SceneProfilesPanel({
  definitions,
  profiles,
  loadState,
  errorMessage,
  embedded = false,
}: SceneProfilesPanelProps) {
  if (definitions.length === 0) return null;

  const headingId = embedded ? "scene-profiles-heading-inline" : "scene-profiles-heading";
  const outputsBySlug = new Map(profiles.map((profile) => [profile.slug, profile]));
  const orderedOutputs = definitions
    .map((definition) => outputsBySlug.get(definition.profile_slug))
    .filter((profile): profile is SceneProfileElevationProfile => profile !== undefined);
  const sharedDomain = sharedSceneProfileElevationDomain(orderedOutputs);
  const models =
    loadState === "ready"
      ? definitions.flatMap((definition) => {
          const output = outputsBySlug.get(definition.profile_slug);
          return output === undefined ? [] : [buildSceneProfileChartModel(definition, output, sharedDomain, CHART_WIDTH, CHART_HEIGHT)];
        })
      : [];
  const outputsForModels = models
    .map((model) => outputsBySlug.get(model.definition.profile_slug))
    .filter((profile): profile is SceneProfileElevationProfile => profile !== undefined);
  const a11yTexts = models
    .map((model, index) => buildSceneProfileA11yText(model.definition, outputsForModels[index] ?? { samples: [] }))
    .filter((text): text is string => text !== null);

  return (
    <section
      className={`scene-profiles-panel ${embedded ? "scene-profiles-panel--embedded" : "scene-profiles-panel--desktop"}`}
      aria-labelledby={headingId}
    >
      <h2 id={headingId}>高さで見る（想定図）</h2>
      {loadState === "error" ? (
        definitions.map((definition) => (
          <section className="scene-profile-chart-block" key={definition.profile_slug}>
            <h3>{definition.title}</h3>
            <p className="scene-profile-error">断面を読み込めませんでした</p>
            {errorMessage === null ? null : <span className="sr-only">{errorMessage}</span>}
          </section>
        ))
      ) : loadState === "ready" ? (
        models.map((model) => <SceneProfileChart key={model.definition.profile_slug} model={model} />)
      ) : (
        definitions.map((definition) => (
          <section className="scene-profile-chart-block" key={definition.profile_slug}>
            <h3>{definition.title}</h3>
            <div className="scene-profile-chart-loading" />
          </section>
        ))
      )}
      <p className="scene-profile-note">部隊の位置と高さは想定です。地形は現代の数値標高モデル（国土地理院）で、高さを強調して描いています。</p>
      {a11yTexts.length > 0 ? (
        <ul className="sr-only">
          {a11yTexts.map((text) => (
            <li key={text}>{text}</li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
