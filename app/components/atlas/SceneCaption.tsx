"use client";

import { useId, useRef, useState } from "react";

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
  initialSceneCaptionTab = "description",
  initialSceneReadingOpen = false,
}: SceneCaptionProps) {
  const captionRef = useRef<HTMLElement | null>(null);
  const descriptionTabRef = useRef<HTMLButtonElement | null>(null);
  const profilesTabRef = useRef<HTMLButtonElement | null>(null);
  const [selectedCaptionTab, setSelectedCaptionTab] = useState<SceneCaptionTab>(initialSceneCaptionTab);
  const [sceneReadingOpen, setSceneReadingOpen] = useState(initialSceneReadingOpen);
  const reactId = useId();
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
  const activeCaptionTab = effectiveSceneCaptionTab(selectedCaptionTab, hasSceneProfiles);
  const profilesBeatKey = `${state.stepSeq}:${state.beatIndex}`;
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

  const descriptionContent = (readingPlacement: "desktop" | "mobile-description") => (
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
      className={`scene-caption scene-caption--mobile-tab-${activeCaptionTab}`}
      aria-label="章のシーン"
      data-scene-beat-index={state.beatIndex}
      data-narration-state={narrationControls?.playbackState ?? "idle"}
    >
      <p className="scene-caption-progress">
        {step.title ?? "章"} <span>{beatNumber} / {scene.beats.length}</span>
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

      <div className="scene-caption-desktop-content">{descriptionContent("desktop")}</div>
      <div className="scene-caption-mobile-content">
        {hasSceneProfiles ? (
          <>
            <div role="tabpanel" id={descriptionPanelId} aria-labelledby={descriptionTabId} hidden={activeCaptionTab !== "description"}>
              {activeCaptionTab === "description" ? descriptionContent("mobile-description") : null}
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
          descriptionContent("mobile-description")
        )}
      </div>

      <div className="scene-caption-footer">
        {sceneHasNarration && narrationControls ? <SceneNarrationControls {...narrationControls} /> : null}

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
