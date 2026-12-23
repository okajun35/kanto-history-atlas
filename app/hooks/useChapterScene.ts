"use client";

import { useCallback, useEffect, useState, type RefObject } from "react";

import {
  nextSceneBeat,
  prevSceneBeat,
  selectSceneGuess,
  startChapterScene,
  stepHasScene,
  type ChapterSceneState,
} from "@/lib/chapterScene";
import type { MapCamera } from "@/lib/map/camera";
import type { ScenarioPlaybackState, ScenarioPlayer } from "@/lib/scenarioPlayer";
import { shouldCloseSceneOnEscape } from "@/lib/sceneProfiles";

const SCENE_CAMERA_DURATION_MS = 2000;

interface UseChapterSceneOptions {
  playback: ScenarioPlaybackState | null;
  playerRef: RefObject<ScenarioPlayer | null>;
  mapReady: boolean;
  requestCamera(camera: MapCamera, duration?: number): void;
}

export interface ChapterSceneController {
  sceneState: ChapterSceneState | null;
  startScene(): void;
  closeScene(): void;
  goToNextBeat(): void;
  goToPrevBeat(): void;
  selectGuess(siteSlug: string): void;
}

interface SceneSessionRecord {
  key: string;
  state: ChapterSceneState | null;
}

export function useChapterScene({ playback, playerRef, mapReady, requestCamera }: UseChapterSceneOptions): ChapterSceneController {
  const [sceneSession, setSceneSession] = useState<SceneSessionRecord | null>(null);
  const currentStep = playback?.currentStep ?? null;
  const stepDisplayRevision = playback?.stepDisplayRevision;
  const sceneSessionKey =
    playback && currentStep ? `${playback.scenario.scenario.slug}:${currentStep.seq}:${stepDisplayRevision ?? 0}` : null;

  if (mapReady && sceneSessionKey && sceneSession?.key !== sceneSessionKey) {
    setSceneSession({
      key: sceneSessionKey,
      state: currentStep && stepHasScene(currentStep) ? startChapterScene(currentStep) : null,
    });
  }

  const sceneState = sceneSessionKey !== null && sceneSession?.key === sceneSessionKey ? sceneSession.state : null;
  const sceneActiveKey = sceneState === null ? null : sceneSessionKey;

  useEffect(() => {
    if (sceneActiveKey === null) return;
    playerRef.current?.pause();
  }, [playerRef, sceneActiveKey]);

  const startScene = useCallback(() => {
    if (!currentStep || !sceneSessionKey) return;
    const nextState = startChapterScene(currentStep);
    if (!nextState) return;
    playerRef.current?.pause();
    setSceneSession({ key: sceneSessionKey, state: nextState });
    const firstBeat = currentStep.scene?.beats[0];
    if (firstBeat) requestCamera(firstBeat.camera, SCENE_CAMERA_DURATION_MS);
  }, [currentStep, playerRef, requestCamera, sceneSessionKey]);

  const closeScene = useCallback(() => {
    if (!sceneSessionKey) {
      setSceneSession(null);
      return;
    }
    setSceneSession({ key: sceneSessionKey, state: null });
  }, [sceneSessionKey]);

  const goToNextBeat = useCallback(() => {
    if (!currentStep || !sceneState || !sceneSessionKey) return;
    const nextState = nextSceneBeat(currentStep, sceneState);
    if (nextState === sceneState) return;
    setSceneSession({ key: sceneSessionKey, state: nextState });
    const beat = currentStep.scene?.beats[nextState.beatIndex];
    if (beat) requestCamera(beat.camera, SCENE_CAMERA_DURATION_MS);
  }, [currentStep, requestCamera, sceneSessionKey, sceneState]);

  const goToPrevBeat = useCallback(() => {
    if (!currentStep || !sceneState || !sceneSessionKey) return;
    const prevState = prevSceneBeat(currentStep, sceneState);
    if (prevState === sceneState) return;
    setSceneSession({ key: sceneSessionKey, state: prevState });
    const beat = currentStep.scene?.beats[prevState.beatIndex];
    if (beat) requestCamera(beat.camera, SCENE_CAMERA_DURATION_MS);
  }, [currentStep, requestCamera, sceneSessionKey, sceneState]);

  const selectGuess = useCallback(
    (siteSlug: string) => {
      if (!currentStep || !sceneState || !sceneSessionKey) return;
      setSceneSession({ key: sceneSessionKey, state: selectSceneGuess(currentStep, sceneState, siteSlug) });
    },
    [currentStep, sceneSessionKey, sceneState],
  );

  useEffect(() => {
    if (!sceneState) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      const zoomDialogOpen = document.querySelector("[data-scene-profile-zoom-dialog]") !== null;
      if (!shouldCloseSceneOnEscape({ key: event.key, defaultPrevented: event.defaultPrevented, zoomDialogOpen })) return;
      event.preventDefault();
      closeScene();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [closeScene, sceneState]);

  return {
    sceneState,
    startScene,
    closeScene,
    goToNextBeat,
    goToPrevBeat,
    selectGuess,
  };
}
