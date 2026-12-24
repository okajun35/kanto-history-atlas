"use client";

import { useCallback, useEffect, useState } from "react";

import {
  createSceneNarrationController,
  type SceneNarrationAudio,
  type SceneNarrationPlaybackState,
  type SceneNarrationSnapshot,
} from "@/lib/sceneNarration";
import type { SceneBeat } from "@/lib/seed/schema";

export interface SceneNarrationControlState {
  enabled: boolean;
  autoAdvance: boolean;
  playbackState: SceneNarrationPlaybackState;
  playbackStateBeatIndex: number | null;
  errorMessage: string | null;
  toggleNarration(): void;
  toggleAutoAdvance(): void;
}

interface UseSceneNarrationOptions {
  active: boolean;
  sceneKey: string | null;
  narrationAvailable: boolean;
  beat: SceneBeat | null;
  beatIndex: number;
  beatCount: number;
  guessSelected: boolean;
  nextNarrationAudioSrc: string | null;
  onAdvance(): void;
  createAudio?: () => SceneNarrationAudio;
  preloadAudio?: (audioSrc: string) => void;
}

function createBrowserAudio(): SceneNarrationAudio {
  return new Audio();
}

const browserAudioPreloadsInFlight = new Set<string>();

function preloadBrowserAudio(audioSrc: string): void {
  if (typeof fetch === "undefined" || browserAudioPreloadsInFlight.has(audioSrc)) return;
  browserAudioPreloadsInFlight.add(audioSrc);
  void fetch(audioSrc, { cache: "force-cache", credentials: "same-origin" })
    .then((response) => (response.ok ? response.blob() : null))
    .catch(() => null)
    .finally(() => browserAudioPreloadsInFlight.delete(audioSrc));
}

function initialSnapshot(): SceneNarrationSnapshot {
  return { enabled: false, autoAdvance: false, playbackState: "idle", playbackStateBeatIndex: null, errorMessage: null };
}

function useSceneProfileZoomDialogOpen(): boolean {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (typeof document === "undefined" || typeof MutationObserver === "undefined") return;
    const updateOpen = () => {
      setOpen(document.querySelector("[data-scene-profile-zoom-dialog]") !== null);
    };
    updateOpen();
    const observer = new MutationObserver(updateOpen);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  return open;
}

export function useSceneNarration({
  active,
  sceneKey,
  narrationAvailable,
  beat,
  beatIndex,
  beatCount,
  guessSelected,
  nextNarrationAudioSrc,
  onAdvance,
  createAudio = createBrowserAudio,
  preloadAudio = preloadBrowserAudio,
}: UseSceneNarrationOptions): SceneNarrationControlState {
  const progressionBlocked = useSceneProfileZoomDialogOpen();
  const [snapshot, setSnapshot] = useState<SceneNarrationSnapshot>(initialSnapshot);
  const [controllerEntry] = useState(() => {
    let advanceCallback = onAdvance;
    const controller = createSceneNarrationController({
      createAudio,
      preloadAudio,
      onAdvance: () => advanceCallback(),
      onStateChange: setSnapshot,
    });
    return {
      controller,
      updateAdvanceCallback(nextCallback: () => void) {
        advanceCallback = nextCallback;
      },
    };
  });
  const { controller } = controllerEntry;

  useEffect(() => {
    controllerEntry.updateAdvanceCallback(onAdvance);
  }, [controllerEntry, onAdvance]);

  useEffect(() => {
    controller.updateContext({
      active,
      sceneKey,
      narrationAvailable,
      beat,
      beatIndex,
      beatCount,
      progressionBlocked,
      guessSelected,
      nextNarrationAudioSrc,
    });
  }, [active, beat, beatCount, beatIndex, controller, guessSelected, narrationAvailable, nextNarrationAudioSrc, progressionBlocked, sceneKey]);

  useEffect(() => () => controller.dispose(), [controller]);

  const toggleNarration = useCallback(() => controller.toggleNarration(), [controller]);
  const toggleAutoAdvance = useCallback(() => controller.toggleAutoAdvance(), [controller]);

  return {
    enabled: snapshot.enabled,
    autoAdvance: snapshot.autoAdvance,
    playbackState: snapshot.playbackState,
    playbackStateBeatIndex: snapshot.playbackStateBeatIndex,
    errorMessage: snapshot.errorMessage,
    toggleNarration,
    toggleAutoAdvance,
  };
}
