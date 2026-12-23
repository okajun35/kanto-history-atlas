"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  buildSceneProfileA11yText,
  buildSceneProfileChartModel,
  formatSceneProfileDistance,
  moveSceneProfileZoomIndex,
  sharedSceneProfileElevationDomain,
  type SceneProfileChartModel,
  type SceneProfileElevationProfile,
} from "../../lib/sceneProfiles";
import type { SceneBeatProfile } from "../../lib/seed/schema";
import SceneProfileChart from "./SceneProfileChart";
import SceneProfileZoomDialog from "./SceneProfileZoomDialog";

export type SceneProfilesLoadState = "idle" | "loading" | "ready" | "error";

interface SceneProfilesPanelProps {
  definitions: readonly SceneBeatProfile[];
  profiles: readonly SceneProfileElevationProfile[];
  loadState: SceneProfilesLoadState;
  errorMessage: string | null;
  embedded?: boolean;
  beatKey?: string;
}

const CHART_WIDTH = 320;
const CHART_HEIGHT = 160;

interface SceneProfileZoomState {
  beatKey: string;
  index: number;
  returnFocusKey: string;
}

function SceneProfileChartBlock({
  model,
  zoomButtonRef,
  onOpenZoom,
}: {
  model: SceneProfileChartModel;
  zoomButtonRef(element: HTMLButtonElement | null): void;
  onOpenZoom(): void;
}) {
  const { definition } = model;
  return (
    <section className="scene-profile-chart-block">
      <div className="scene-profile-title-row">
        <div className="scene-profile-title-text">
          <h3>{definition.title}</h3>
          <p className="scene-profile-length">全長 {formatSceneProfileDistance(model.totalLengthM)}</p>
        </div>
        <button
          ref={zoomButtonRef}
          type="button"
          className="scene-profile-zoom-button"
          aria-label={`${definition.title}を拡大`}
          aria-haspopup="dialog"
          data-scene-profile-zoom-key={definition.profile_slug}
          onClick={onOpenZoom}
        >
          拡大
        </button>
      </div>
      <SceneProfileChart model={model} onChartClick={onOpenZoom} />
    </section>
  );
}

function SceneProfilesPanelContent({
  definitions,
  profiles,
  loadState,
  errorMessage,
  embedded = false,
  beatKey: beatKeyProp,
}: SceneProfilesPanelProps) {
  const beatKey = beatKeyProp ?? definitions.map((definition) => definition.profile_slug).join("\n");
  const zoomButtonRefs = useRef(new Map<string, HTMLButtonElement>());
  const focusRestoreKeyRef = useRef<string | null>(null);
  const [zoomState, setZoomState] = useState<SceneProfileZoomState | null>(null);
  const zoomStateForBeat = zoomState?.beatKey === beatKey ? zoomState : null;


  const outputsBySlug = useMemo(() => new Map(profiles.map((profile) => [profile.slug, profile])), [profiles]);
  const orderedOutputs = useMemo(
    () =>
      definitions
        .map((definition) => outputsBySlug.get(definition.profile_slug))
        .filter((profile): profile is SceneProfileElevationProfile => profile !== undefined),
    [definitions, outputsBySlug],
  );
  const sharedDomain = useMemo(() => sharedSceneProfileElevationDomain(orderedOutputs), [orderedOutputs]);
  const models = useMemo(
    () =>
      loadState === "ready"
        ? definitions.flatMap((definition) => {
            const output = outputsBySlug.get(definition.profile_slug);
            return output === undefined ? [] : [buildSceneProfileChartModel(definition, output, sharedDomain, CHART_WIDTH, CHART_HEIGHT)];
          })
        : [],
    [definitions, loadState, outputsBySlug, sharedDomain],
  );
  const outputsForModels = useMemo(
    () =>
      models
        .map((model) => outputsBySlug.get(model.definition.profile_slug))
        .filter((profile): profile is SceneProfileElevationProfile => profile !== undefined),
    [models, outputsBySlug],
  );
  const a11yTexts = useMemo(
    () =>
      models
        .map((model, index) => buildSceneProfileA11yText(model.definition, outputsForModels[index] ?? { samples: [] }))
        .filter((text): text is string => text !== null),
    [models, outputsForModels],
  );

  const openZoom = useCallback(
    (index: number) => {
      const definition = definitions[index];
      if (!definition) return;
      setZoomState({ beatKey, index, returnFocusKey: definition.profile_slug });
    },
    [beatKey, definitions],
  );

  const closeZoom = useCallback(() => {
    focusRestoreKeyRef.current = zoomStateForBeat?.returnFocusKey ?? null;
    setZoomState(null);
  }, [zoomStateForBeat]);

  useEffect(() => {
    if (zoomStateForBeat !== null) return;
    const returnFocusKey = focusRestoreKeyRef.current;
    if (returnFocusKey === null) return;
    focusRestoreKeyRef.current = null;
    zoomButtonRefs.current.get(returnFocusKey)?.focus();
  }, [zoomStateForBeat]);

  const navigateZoom = useCallback(
    (direction: -1 | 1) => {
      setZoomState((current) =>
        current === null || current.beatKey !== beatKey
          ? current
          : { ...current, index: moveSceneProfileZoomIndex(current.index, direction, definitions.length) },
      );
    },
    [beatKey, definitions.length],
  );

  const headingId = embedded ? "scene-profiles-heading-inline" : "scene-profiles-heading";
  const zoomIndex = zoomStateForBeat === null ? null : Math.min(zoomStateForBeat.index, definitions.length - 1);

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
        models.map((model, index) => (
          <SceneProfileChartBlock
            key={model.definition.profile_slug}
            model={model}
            zoomButtonRef={(element) => {
              if (element) zoomButtonRefs.current.set(model.definition.profile_slug, element);
              else zoomButtonRefs.current.delete(model.definition.profile_slug);
            }}
            onOpenZoom={() => openZoom(index)}
          />
        ))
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
      {zoomStateForBeat !== null && zoomIndex !== null && loadState === "ready" ? (
        <SceneProfileZoomDialog
          definitions={definitions}
          profiles={profiles}
          yDomain={sharedDomain}
          activeIndex={zoomIndex}
          onNavigate={navigateZoom}
          onClose={closeZoom}
        />
      ) : null}
    </section>
  );
}

export default function SceneProfilesPanel(props: SceneProfilesPanelProps) {
  if (props.definitions.length === 0) return null;
  const beatKey = props.beatKey ?? props.definitions.map((definition) => definition.profile_slug).join("\n");
  return <SceneProfilesPanelContent key={beatKey} {...props} />;
}
