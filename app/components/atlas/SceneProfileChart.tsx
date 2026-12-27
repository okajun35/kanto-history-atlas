import {
  formatSceneProfileElevation,
  layoutSceneProfileBattleLabel,
  sceneProfileDistanceTicks,
  sceneProfileElevationTicks,
  sceneProfileUnitTextOffsets,
  type SceneProfileChartModel,
  type SceneProfileUnitMarker,
} from "../../lib/sceneProfiles";

interface SceneProfileChartProps {
  model: SceneProfileChartModel;
  showDistanceTicks?: boolean;
  largeText?: boolean;
  onChartClick?: () => void;
}

function rounded(value: number): number {
  return Math.round(value * 100) / 100;
}

function UnitMarker({ marker, fontScale }: { marker: SceneProfileUnitMarker; fontScale: number }) {
  const rectX = marker.labelCenterX - marker.labelWidth / 2;
  const rectY = marker.labelCenterY - marker.labelHeight / 2;
  const connectorEndY =
    marker.labelCenterY > marker.y ? marker.labelCenterY - marker.labelHeight / 2 : marker.labelCenterY + marker.labelHeight / 2;
  const textOffsets = sceneProfileUnitTextOffsets(marker.unit, fontScale);
  const elevationY = rectY + textOffsets.elevation;
  const isAttacker = marker.unit.side === "attacker";
  const defeated = marker.unit.state === "defeated";
  const pointRadius = 4 * fontScale;

  return (
    <g className={`scene-profile-unit scene-profile-unit-${marker.unit.side}${defeated ? " scene-profile-unit-defeated" : ""}`}>
      <line className="scene-profile-unit-connector" x1={rounded(marker.x)} y1={rounded(marker.y)} x2={rounded(marker.x)} y2={rounded(connectorEndY)} />
      {isAttacker ? (
        <path
          className="scene-profile-unit-point"
          d={`M ${rounded(marker.x)} ${rounded(marker.y - pointRadius)} L ${rounded(marker.x + pointRadius)} ${rounded(marker.y)} L ${rounded(marker.x)} ${rounded(marker.y + pointRadius)} L ${rounded(marker.x - pointRadius)} ${rounded(marker.y)} Z`}
        />
      ) : (
        <circle className="scene-profile-unit-point" cx={rounded(marker.x)} cy={rounded(marker.y)} r={rounded(3.6 * fontScale)} />
      )}
      <text className="scene-profile-unit-state" x={rounded(marker.x + 6 * fontScale)} y={rounded(marker.y - 5 * fontScale)}>
        {marker.stateSymbol}
      </text>
      <rect
        className="scene-profile-unit-badge"
        x={rounded(rectX)}
        y={rounded(rectY)}
        width={rounded(marker.labelWidth)}
        height={rounded(marker.labelHeight)}
        rx={isAttacker ? 3 * fontScale : 10 * fontScale}
      />
      <text className="scene-profile-unit-name" x={rounded(marker.labelCenterX)} y={rounded(rectY + textOffsets.name)} textAnchor="middle">
        {marker.unit.name}
      </text>
      {marker.unit.strength === undefined ? null : (
        <text className="scene-profile-unit-strength" x={rounded(marker.labelCenterX)} y={rounded(rectY + textOffsets.strength)} textAnchor="middle">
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
          chartHeight: model.chart.height,
          fontScale: model.fontScale,
          unitLabels: model.units,
        });
  const labelY = labelLayout?.y ?? 0;
  const anchor = labelLayout?.anchor ?? "middle";
  const labelX = labelLayout?.x ?? marker.x;

  return (
    <g className="scene-profile-battle">
      <g transform={`translate(${rounded(marker.x)} ${rounded(marker.y)}) scale(${model.fontScale})`}>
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

export default function SceneProfileChart({ model, showDistanceTicks = false, largeText = false, onChartClick }: SceneProfileChartProps) {
  const { chart, definition } = model;
  const yTicks = sceneProfileElevationTicks(chart.yDomain);
  const distanceTicks = showDistanceTicks ? sceneProfileDistanceTicks(model.totalLengthM) : [];
  const plotHeight = chart.plotBottom - chart.plotTop;

  return (
    <svg
      className={`scene-profile-chart${showDistanceTicks ? " scene-profile-chart--zoom" : ""}${largeText ? " scene-profile-chart--focus" : ""}${onChartClick ? " scene-profile-chart--clickable" : ""}`}
      width={largeText ? chart.width : undefined}
      height={largeText ? chart.height : undefined}
      viewBox={`0 0 ${chart.width} ${chart.height}`}
      aria-hidden="true"
      focusable="false"
      tabIndex={-1}
      onClick={onChartClick}
    >
      <rect className="scene-profile-chart-bg" x="0" y="0" width={chart.width} height={chart.height} rx="7" />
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
      {distanceTicks.map((tick) => {
        const x = Math.min(chart.plotRight, Math.max(chart.plotLeft, chart.xForDistance(tick.distanceM)));
        const anchor = tick.distanceM === 0 ? "start" : tick.distanceM >= model.totalLengthM ? "end" : "middle";
        return (
          <g key={tick.distanceM}>
            <line className="scene-profile-distance-grid-line" x1={rounded(x)} y1={chart.plotTop} x2={rounded(x)} y2={chart.plotBottom} />
            <line className="scene-profile-distance-tick-mark" x1={rounded(x)} y1={chart.plotBottom} x2={rounded(x)} y2={chart.plotBottom + 4} />
            <text className="scene-profile-distance-tick" x={rounded(x)} y={rounded(chart.plotBottom + 10)} textAnchor={anchor}>
              {tick.label}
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
        <UnitMarker key={marker.key} marker={marker} fontScale={model.fontScale} />
      ))}
      {model.battles.map((marker) => (
        <BattleMarker key={marker.key} model={model} marker={marker} />
      ))}
      <text className="scene-profile-endpoint scene-profile-endpoint-start" x={chart.plotLeft} y={chart.height - 4} textAnchor="start">
        {definition.start_label}
      </text>
      <text className="scene-profile-endpoint scene-profile-endpoint-end" x={chart.plotRight} y={chart.height - 4} textAnchor="end">
        {definition.end_label}
      </text>
    </svg>
  );
}
