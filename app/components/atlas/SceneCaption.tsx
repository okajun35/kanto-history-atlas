"use client";

import { useEffect, useId, useRef, useState } from "react";

import { currentSceneBeat, sceneRevealAnswer, type ChapterSceneState } from "@/lib/chapterScene";
import { CLAIM_TYPE_LABELS } from "@/lib/scenarioFormat";
import { buildSceneMapItemsA11yText } from "@/lib/sceneMapItems";
import {
  effectiveSceneCaptionTab,
  sceneBeatShowsAssumptionNote,
  sceneBeatShowsStrengthNote,
  sceneCaptionTabAfterArrowKey,
  type SceneCaptionTab,
  type SceneProfileElevationProfile,
} from "@/lib/sceneProfiles";
import type { SceneBeatProfile, SiteSeed, SourceSeed, StepSeed } from "@/lib/seed/schema";
import SceneNarrationControls, { type SceneNarrationControlsProps } from "./SceneNarrationControls";
import SceneProfilesPanel, { type SceneProfilesLoadState } from "./SceneProfilesPanel";
import SceneReading from "./SceneReading";

interface SceneCaptionProps {
  step: StepSeed;
  sites: readonly SiteSeed[];
  sources: readonly SourceSeed[];
  state: ChapterSceneState;
  onPrev(): void;
  onNext(): void;
  onClose(): void;
  onFinish(): void;
  onSelectGuess(siteSlug: string): void;
  sceneProfiles?: readonly SceneBeatProfile[];
  sceneProfileOutputs?: readonly SceneProfileElevationProfile[];
  sceneProfilesLoadState?: SceneProfilesLoadState;
  sceneProfilesErrorMessage?: string | null;
  narrationControls?: SceneNarrationControlsProps;
  initialSceneCaptionTab?: SceneCaptionTab;
  initialSceneReadingOpen?: boolean;
  initialSceneDetailsOpen?: boolean;
  onCaptionHeightChange?(height: number | null): void;
}

export default function SceneCaption({
  step,
  sites,
  sources,
  state,
  onPrev,
  onNext,
  onClose,
  onFinish,
  onSelectGuess,
  sceneProfiles: sceneProfilesProp,
  sceneProfileOutputs = [],
  sceneProfilesLoadState = "idle",
  sceneProfilesErrorMessage = null,
  narrationControls,
  initialSceneCaptionTab,
  initialSceneReadingOpen = false,
  initialSceneDetailsOpen = false,
  onCaptionHeightChange,
}: SceneCaptionProps) {
  const captionRef = useRef<HTMLElement | null>(null);
  const descriptionTabRef = useRef<HTMLButtonElement | null>(null);
  const profilesTabRef = useRef<HTMLButtonElement | null>(null);
  const [selectedCaptionTab, setSelectedCaptionTab] = useState<SceneCaptionTab>(initialSceneCaptionTab ?? "description");
  const [focusCaptionTabSelections, setFocusCaptionTabSelections] = useState<Record<string, SceneCaptionTab>>({});
  const [sceneReadingOpen, setSceneReadingOpen] = useState(initialSceneReadingOpen);
  const profilesBeatKey = `${state.stepSeq}:${state.beatIndex}`;
  const [sceneDetailsOpenState, setSceneDetailsOpenState] = useState({ beatKey: profilesBeatKey, open: initialSceneDetailsOpen });
  const reactId = useId();

  useEffect(() => {
    if (!onCaptionHeightChange) return;
    const element = captionRef.current;
    if (!element) return;
    const notify = () => onCaptionHeightChange(Math.round(element.getBoundingClientRect().height));
    notify();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", notify);
      return () => {
        window.removeEventListener("resize", notify);
        onCaptionHeightChange(null);
      };
    }
    const observer = new ResizeObserver(notify);
    observer.observe(element);
    return () => {
      observer.disconnect();
      onCaptionHeightChange(null);
    };
  }, [onCaptionHeightChange]);

  const scene = step.scene;
  const beat = currentSceneBeat(step, state);
  if (!scene || !beat) return null;

  const sitesBySlug = new Map(sites.map((site) => [site.slug, site]));
  const sourcesBySlug = new Map(sources.map((source) => [source.slug, source]));
  const siteName = (siteSlug: string) => sitesBySlug.get(siteSlug)?.name ?? siteSlug;
  const sourceTitles = beat.source_slugs.map((sourceSlug) => sourcesBySlug.get(sourceSlug)?.title ?? sourceSlug).join("、");
  const beatNumber = state.beatIndex + 1;
  const isFirst = state.beatIndex === 0;
  const isLast = state.beatIndex === scene.beats.length - 1;
  const answer = sceneRevealAnswer(step, state);
  const guessedSiteName = state.guessedSiteSlug === null ? null : siteName(state.guessedSiteSlug);
  const mapItemsA11yText = buildSceneMapItemsA11yText(beat.map_items);
  const hasAssumptionNote = sceneBeatShowsAssumptionNote(beat);
  const hasUnitStrength = sceneBeatShowsStrengthNote(beat);
  const sceneProfiles = sceneProfilesProp ?? beat.profiles ?? [];
  const hasSceneProfiles = sceneProfiles.length > 0;
  const sceneHasNarration = scene.beats.some((sceneBeat) => sceneBeat.narration !== undefined);
  const narrationPlaybackState =
    narrationControls === undefined ||
    narrationControls.playbackState === "idle" ||
    narrationControls.playbackStateBeatIndex === undefined ||
    narrationControls.playbackStateBeatIndex === state.beatIndex
      ? (narrationControls?.playbackState ?? "idle")
      : "idle";
  const narrationControlsForBeat = narrationControls ? { ...narrationControls, playbackState: narrationPlaybackState } : undefined;
  const showGuessAutoAdvanceNotice = Boolean(
    beat.guess && narrationControlsForBeat?.autoAdvance && narrationControlsForBeat.playbackState === "ended",
  );
  const sceneDetailsOpen = sceneDetailsOpenState.beatKey === profilesBeatKey && sceneDetailsOpenState.open;
  const selectedCaptionTabForBeat =
    beat.focus === "profile" ? (focusCaptionTabSelections[profilesBeatKey] ?? initialSceneCaptionTab ?? "profiles") : selectedCaptionTab;
  const activeCaptionTab = effectiveSceneCaptionTab(selectedCaptionTabForBeat, hasSceneProfiles);
  const descriptionTabId = `${reactId}-scene-caption-tab-description`;
  const profilesTabId = `${reactId}-scene-caption-tab-profiles`;
  const descriptionPanelId = `${reactId}-scene-caption-panel-description`;
  const profilesPanelId = `${reactId}-scene-caption-panel-profiles`;
  const readingContent = (placement: "desktop" | "mobile-description" | "mobile-profiles") =>
    beat.reading ? (
      <SceneReading
        reading={beat.reading}
        sources={sources}
        open={sceneReadingOpen}
        onToggle={() => setSceneReadingOpen((current) => !current)}
        contentId={`${reactId}-scene-reading-${placement}`}
      />
    ) : null;

  const selectCaptionTab = (tab: SceneCaptionTab, moveFocus = false) => {
    setSelectedCaptionTab(tab);
    if (beat.focus === "profile") {
      setFocusCaptionTabSelections((current) => ({ ...current, [profilesBeatKey]: tab }));
    }
    if (captionRef.current) captionRef.current.scrollTop = 0;
    if (moveFocus) {
      const button = tab === "description" ? descriptionTabRef.current : profilesTabRef.current;
      button?.focus();
    }
  };

  const handleTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    selectCaptionTab(sceneCaptionTabAfterArrowKey(activeCaptionTab, event.key), true);
  };

  const viewshedLegend = beat.viewshed ? (
    <div className="scene-viewshed-legend">
      <p className="scene-viewshed-legend-line">
        <span className="scene-viewshed-legend-swatch" aria-hidden="true" />
        <span>{beat.viewshed.label}</span>
      </p>
      <p className="scene-viewshed-note">現代の地形で試算。木・建物・当時の地形・夜の暗さは含みません。</p>
    </div>
  ) : null;

  const focusedDescriptionContent = (readingPlacement: "desktop" | "mobile-description") => {
    const detailsId = `${reactId}-scene-focused-details-${readingPlacement}`;
    return (
      <>
        <div className="scene-focused-summary" aria-live="polite">
          <p className="scene-focused-subtitle">{beat.subtitle ?? beat.caption}</p>
          {hasAssumptionNote || hasUnitStrength ? (
            <p className="scene-focused-short-notes">
              {hasAssumptionNote && <span>想定図：進路と部隊の位置は史料をもとにした想定です。</span>}
              {hasUnitStrength && <span>兵の数は軍記物語の記述です。</span>}
            </p>
          ) : null}
          {viewshedLegend}
        </div>
        <button
          type="button"
          className="scene-focused-details-toggle"
          aria-expanded={sceneDetailsOpen}
          aria-controls={detailsId}
          onClick={() => setSceneDetailsOpenState({ beatKey: profilesBeatKey, open: !sceneDetailsOpen })}
        >
          くわしく
        </button>
        {sceneDetailsOpen ? (
          <div id={detailsId} className="scene-focused-details">
            {descriptionContent(readingPlacement, false)}
          </div>
        ) : null}
      </>
    );
  };

  const descriptionContent = (readingPlacement: "desktop" | "mobile-description", includeViewshedLegend = true) => (
    <>
      <div className="scene-caption-text" aria-live="polite">
        <p className="scene-caption-label">{beat.label}</p>
        <p className="scene-caption-claim-type">{CLAIM_TYPE_LABELS[beat.claim_type]}</p>
        {hasAssumptionNote && (
          <div className="scene-map-note">
            <p className="scene-map-note-tag">想定図</p>
            <p>進路と部隊の位置は、史料の記述をもとにした想定図です。実際の進路や位置ではありません。</p>
            {hasUnitStrength && <p>兵の数は軍記物語の記述で、実数とは限りません。</p>}
          </div>
        )}
        <p className="scene-caption-body">{beat.caption}</p>
        {includeViewshedLegend ? viewshedLegend : null}
        {mapItemsA11yText && <p className="sr-only">{mapItemsA11yText}</p>}
      </div>
      <p className="scene-caption-sources">出典: {sourceTitles}</p>
      {readingContent(readingPlacement)}

      {beat.guess && (
        <section className="scene-guess" aria-label="予想を選ぶ">
          <p>地図上の印をクリックするか、下のボタンから1つ選んでください。選ばずに「次へ」でも進めます。</p>
          <div className="scene-guess-buttons">
            {beat.guess.candidate_site_slugs.map((siteSlug) => (
              <button
                key={siteSlug}
                type="button"
                className="scene-guess-button"
                aria-pressed={state.guessedSiteSlug === siteSlug}
                onClick={() => onSelectGuess(siteSlug)}
              >
                {siteName(siteSlug)}
              </button>
            ))}
          </div>
          {state.guessedSiteSlug !== null && guessedSiteName !== null && <p className="scene-guess-result">あなたの予想: {guessedSiteName}</p>}
          {showGuessAutoAdvanceNotice && <p className="scene-guess-auto-advance-notice">6秒後に次へ進みます（選んでも進みます）</p>}
        </section>
      )}

      {beat.reveal && answer !== null && answer !== "no_guess" && guessedSiteName !== null && (
        <p className="scene-answer">
          あなたの予想（{guessedSiteName}）は、{beat.reveal.label}に入って{answer === "match" ? "います" : "いません"}。
        </p>
      )}
    </>
  );

  return (
    <aside
      ref={captionRef}
      className={`scene-caption scene-caption--mobile-tab-${activeCaptionTab}${beat.focus ? ` scene-caption--focused scene-caption--focus-${beat.focus}` : ""}${beat.focus && sceneDetailsOpen ? " scene-caption--focus-details-open" : ""}`}
      aria-label="章のシーン"
      data-scene-beat-index={state.beatIndex}
      data-narration-state={narrationPlaybackState}
    >
      <p className="scene-caption-progress">
        {beat.focus ? (
          <>
            <span className="scene-caption-progress-title">
              {step.title ?? "章"} <span>{beatNumber} / {scene.beats.length}</span>
            </span>
            <span className="scene-focused-progress-label">{beat.label}</span>
          </>
        ) : (
          <>
            {step.title ?? "章"} <span>{beatNumber} / {scene.beats.length}</span>
          </>
        )}
      </p>
      {hasSceneProfiles && (
        <div className="scene-caption-tabs" role="tablist" aria-label="シーンの字幕カードの表示">
          <button
            ref={descriptionTabRef}
            type="button"
            role="tab"
            id={descriptionTabId}
            className="scene-caption-tab"
            aria-selected={activeCaptionTab === "description"}
            aria-controls={descriptionPanelId}
            tabIndex={activeCaptionTab === "description" ? 0 : -1}
            onClick={() => selectCaptionTab("description")}
            onKeyDown={handleTabKeyDown}
          >
            説明
          </button>
          <button
            ref={profilesTabRef}
            type="button"
            role="tab"
            id={profilesTabId}
            className="scene-caption-tab"
            aria-selected={activeCaptionTab === "profiles"}
            aria-controls={profilesPanelId}
            tabIndex={activeCaptionTab === "profiles" ? 0 : -1}
            onClick={() => selectCaptionTab("profiles")}
            onKeyDown={handleTabKeyDown}
          >
            高さ（想定図）
          </button>
        </div>
      )}

      <div className="scene-caption-desktop-content">{beat.focus ? focusedDescriptionContent("desktop") : descriptionContent("desktop")}</div>
      <div className="scene-caption-mobile-content">
        {hasSceneProfiles ? (
          <>
            <div role="tabpanel" id={descriptionPanelId} aria-labelledby={descriptionTabId} hidden={activeCaptionTab !== "description"}>
              {activeCaptionTab === "description" ? (beat.focus ? focusedDescriptionContent("mobile-description") : descriptionContent("mobile-description")) : null}
            </div>
            <div role="tabpanel" id={profilesPanelId} aria-labelledby={profilesTabId} hidden={activeCaptionTab !== "profiles"}>
              {activeCaptionTab === "profiles" ? (
                <SceneProfilesPanel
                  embedded
                  beatKey={profilesBeatKey}
                  definitions={sceneProfiles}
                  profiles={sceneProfileOutputs}
                  loadState={sceneProfilesLoadState}
                  errorMessage={sceneProfilesErrorMessage}
                />
              ) : null}
              {activeCaptionTab === "profiles" ? readingContent("mobile-profiles") : null}
            </div>
          </>
        ) : (
          beat.focus ? focusedDescriptionContent("mobile-description") : descriptionContent("mobile-description")
        )}
      </div>

      <div className="scene-caption-footer">
        {sceneHasNarration && narrationControlsForBeat ? <SceneNarrationControls {...narrationControlsForBeat} /> : null}

        <div className="scene-caption-controls">
          <button type="button" className="scene-control-button" disabled={isFirst} onClick={onPrev}>
            ← 前へ
          </button>
          {isLast ? (
            <button type="button" className="scene-control-button scene-control-primary" onClick={onFinish}>
              解説を読む
            </button>
          ) : (
            <button type="button" className="scene-control-button scene-control-primary" onClick={onNext}>
              次へ →
            </button>
          )}
          <button type="button" className="scene-control-button" onClick={onClose}>
            シーンを閉じる
          </button>
        </div>
      </div>
    </aside>
  );
}
