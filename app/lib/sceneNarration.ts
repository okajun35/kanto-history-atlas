import type { SceneBeat, SceneBeatNarration } from "./seed/schema";

export const SCENE_NARRATION_ENDED_ADVANCE_DELAY_MS = 1500;
export const SCENE_NARRATION_FALLBACK_ADVANCE_DELAY_MS = 8000;
export const SCENE_NARRATION_GUESS_ADVANCE_DELAY_MS = 6000;
export const SCENE_NARRATION_GUESS_SELECTED_ADVANCE_DELAY_MS = 3000;
export const SCENE_NARRATION_ERROR_MESSAGE = "音声を再生できませんでした";

export type SceneNarrationPlaybackState = "idle" | "playing" | "ended" | "error";
export type SceneNarrationAdvanceReason = "ended" | "missing" | "error";

export interface SceneNarrationAudio {
  src: string;
  currentTime: number;
  play(): Promise<void>;
  pause(): void;
  addEventListener(type: "ended" | "error", listener: () => void): void;
  removeEventListener(type: "ended" | "error", listener: () => void): void;
}

export interface SceneNarrationSnapshot {
  enabled: boolean;
  autoAdvance: boolean;
  playbackState: SceneNarrationPlaybackState;
  playbackStateBeatIndex: number | null;
  errorMessage: string | null;
}

export interface SceneNarrationContext {
  active: boolean;
  sceneKey: string | null;
  narrationAvailable: boolean;
  beatIndex: number;
  beatCount: number;
  beat: Pick<SceneBeat, "narration" | "guess"> | null;
  progressionBlocked: boolean;
  guessSelected: boolean;
  nextNarrationAudioSrc: string | null;
}

export interface SceneNarrationController {
  getSnapshot(): SceneNarrationSnapshot;
  updateContext(context: SceneNarrationContext): void;
  toggleNarration(): void;
  toggleAutoAdvance(): void;
  dispose(): void;
}

interface SceneNarrationControllerOptions {
  createAudio(): SceneNarrationAudio;
  onAdvance(): void;
  preloadAudio?(audioSrc: string): void;
  onStateChange?(snapshot: SceneNarrationSnapshot): void;
}

export function sceneNarrationAutoAdvanceDelayMs(
  reason: SceneNarrationAdvanceReason,
  { hasGuess = false }: { hasGuess?: boolean } = {},
): number {
  if (reason === "ended" && hasGuess) return SCENE_NARRATION_GUESS_ADVANCE_DELAY_MS;
  return reason === "ended" ? SCENE_NARRATION_ENDED_ADVANCE_DELAY_MS : SCENE_NARRATION_FALLBACK_ADVANCE_DELAY_MS;
}

function initialSnapshot(): SceneNarrationSnapshot {
  return { enabled: false, autoAdvance: false, playbackState: "idle", playbackStateBeatIndex: null, errorMessage: null };
}

function inactiveContext(): SceneNarrationContext {
  return {
    active: false,
    sceneKey: null,
    narrationAvailable: false,
    beatIndex: 0,
    beatCount: 0,
    beat: null,
    progressionBlocked: false,
    guessSelected: false,
    nextNarrationAudioSrc: null,
  };
}

function narrationSrc(beat: Pick<SceneBeat, "narration" | "guess"> | null): string | null {
  return beat?.narration?.audio_src ?? null;
}

function isMediaResourcePlayRejection(reason: unknown): boolean {
  if (typeof reason !== "object" || reason === null || !("name" in reason)) return false;
  const name = (reason as { name?: unknown }).name;
  return name === "NotSupportedError" || name === "AbortError";
}

class SceneNarrationControllerImpl implements SceneNarrationController {
  private context: SceneNarrationContext = inactiveContext();
  private snapshot: SceneNarrationSnapshot = initialSnapshot();
  private audio: SceneNarrationAudio | null = null;
  private playbackToken = 0;
  private endedListener: (() => void) | null = null;
  private errorListener: (() => void) | null = null;
  private advanceTimer: ReturnType<typeof setTimeout> | null = null;
  private activeAdvanceDelayMs: number | null = null;
  private pendingAdvanceDelayMs: number | null = null;
  private activeAdvanceIsGuessSelection = false;
  private pendingAdvanceIsGuessSelection = false;
  private readonly preloadedAudioSrcs = new Set<string>();

  constructor(private readonly options: SceneNarrationControllerOptions) {}

  getSnapshot(): SceneNarrationSnapshot {
    return { ...this.snapshot };
  }

  updateContext(nextContext: SceneNarrationContext): void {
    const previousContext = this.context;
    if (!nextContext.active || nextContext.sceneKey === null) {
      const wasActive = previousContext.active;
      this.context = { ...nextContext, sceneKey: null, beat: null };
      if (wasActive) this.resetSession();
      return;
    }

    const sceneChanged = !previousContext.active || previousContext.sceneKey !== nextContext.sceneKey;
    if (sceneChanged) {
      this.context = nextContext;
      this.resetSession();
      this.preloadCurrentAndNextNarrationAudio();
      return;
    }

    const beatChanged =
      previousContext.beatIndex !== nextContext.beatIndex ||
      previousContext.beatCount !== nextContext.beatCount ||
      narrationSrc(previousContext.beat) !== narrationSrc(nextContext.beat);
    const progressionBlockedChanged = previousContext.progressionBlocked !== nextContext.progressionBlocked;
    this.context = nextContext;

    if (beatChanged) {
      this.beginBeat();
      this.preloadCurrentAndNextNarrationAudio();
      return;
    }
    if (progressionBlockedChanged) {
      if (nextContext.progressionBlocked) {
        this.pauseAdvanceTimer();
      } else {
        this.resumeAdvanceTimer();
      }
    }
    this.syncGuessSelectionAdvance();
  }

  toggleNarration(): void {
    if (!this.context.active || !this.context.narrationAvailable) return;
    if (this.snapshot.enabled) {
      this.clearAdvanceWait();
      this.stopPlayback();
      this.setSnapshot({ enabled: false, autoAdvance: false, playbackState: "idle", playbackStateBeatIndex: null, errorMessage: null });
      return;
    }

    this.setSnapshot({ enabled: true, errorMessage: null });
    const narration = this.currentNarration();
    if (narration) {
      this.startPlayback(narration);
    } else {
      this.setSnapshot({ playbackState: "idle", playbackStateBeatIndex: null });
    }
  }

  toggleAutoAdvance(): void {
    if (!this.context.active || !this.context.narrationAvailable) return;
    if (this.snapshot.autoAdvance) {
      this.clearAdvanceWait();
      this.setSnapshot({ autoAdvance: false });
      return;
    }

    this.setSnapshot({ enabled: true, autoAdvance: true });
    const narration = this.currentNarration();
    if (!narration) {
      this.setSnapshot({ playbackState: "idle", playbackStateBeatIndex: null, errorMessage: null });
      this.requestAutoAdvance("missing");
      this.syncGuessSelectionAdvance();
      return;
    }

    if (this.snapshot.playbackState === "playing") {
      this.syncGuessSelectionAdvance();
      return;
    }
    if (this.snapshot.playbackState === "ended") {
      this.handleTerminalPlayback("ended");
      this.syncGuessSelectionAdvance();
      return;
    }
    if (this.snapshot.playbackState === "error") {
      this.requestAutoAdvance("error");
      this.syncGuessSelectionAdvance();
      return;
    }
    this.startPlayback(narration);
    this.syncGuessSelectionAdvance();
  }

  dispose(): void {
    this.resetSession();
  }

  private currentNarration(): SceneBeatNarration | null {
    return this.context.beat?.narration ?? null;
  }

  private isLastBeat(): boolean {
    return this.context.beatCount > 0 && this.context.beatIndex >= this.context.beatCount - 1;
  }

  private emitStateChange(): void {
    this.options.onStateChange?.(this.getSnapshot());
  }

  private setSnapshot(patch: Partial<SceneNarrationSnapshot>): void {
    const next = { ...this.snapshot, ...patch };
    const changed =
      next.enabled !== this.snapshot.enabled ||
      next.autoAdvance !== this.snapshot.autoAdvance ||
      next.playbackState !== this.snapshot.playbackState ||
      next.playbackStateBeatIndex !== this.snapshot.playbackStateBeatIndex ||
      next.errorMessage !== this.snapshot.errorMessage;
    if (!changed) return;
    this.snapshot = next;
    this.emitStateChange();
  }

  private resetSession(): void {
    this.clearAdvanceWait();
    this.stopPlayback();
    this.preloadedAudioSrcs.clear();
    this.snapshot = initialSnapshot();
    this.emitStateChange();
  }

  private beginBeat(): void {
    this.clearAdvanceWait();
    const narration = this.currentNarration();
    if (this.snapshot.enabled && narration) {
      this.startPlayback(narration);
    } else {
      this.stopPlayback();
      this.setSnapshot({ playbackState: "idle", playbackStateBeatIndex: null, errorMessage: null });
      if (this.snapshot.autoAdvance && !narration) this.requestAutoAdvance("missing");
    }
    this.syncGuessSelectionAdvance();
  }

  private getAudio(): SceneNarrationAudio {
    if (this.audio === null) this.audio = this.options.createAudio();
    return this.audio;
  }

  private detachAudioListeners(): void {
    if (!this.audio) return;
    if (this.endedListener) this.audio.removeEventListener("ended", this.endedListener);
    if (this.errorListener) this.audio.removeEventListener("error", this.errorListener);
    this.endedListener = null;
    this.errorListener = null;
  }

  private stopPlayback(): void {
    this.playbackToken += 1;
    this.detachAudioListeners();
    this.audio?.pause();
  }

  private startPlayback(narration: SceneBeatNarration): void {
    this.clearAdvanceWait();
    this.stopPlayback();
    const audio = this.getAudio();
    audio.src = narration.audio_src;
    audio.currentTime = 0;
    const token = this.playbackToken;
    this.endedListener = () => this.handleAudioEnded(token);
    this.errorListener = () => this.handleAudioError(token);
    audio.addEventListener("ended", this.endedListener);
    audio.addEventListener("error", this.errorListener);
    this.setSnapshot({ playbackState: "playing", playbackStateBeatIndex: this.context.beatIndex, errorMessage: null });
    this.preloadCurrentAndNextNarrationAudio();

    let playResult: Promise<void>;
    try {
      playResult = audio.play();
    } catch (error) {
      this.handlePlayRejected(token, error);
      return;
    }
    void playResult.catch((reason) => this.handlePlayRejected(token, reason));
  }

  private preloadCurrentAndNextNarrationAudio(): void {
    const preloadAudio = this.options.preloadAudio;
    if (!preloadAudio) return;
    for (const audioSrc of [narrationSrc(this.context.beat), this.context.nextNarrationAudioSrc]) {
      if (audioSrc === null || this.preloadedAudioSrcs.has(audioSrc)) continue;
      this.preloadedAudioSrcs.add(audioSrc);
      preloadAudio(audioSrc);
    }
  }

  private handlePlayRejected(token: number, reason: unknown): void {
    if (token !== this.playbackToken || !this.context.active) return;
    if (isMediaResourcePlayRejection(reason)) {
      this.handleAudioError(token);
      return;
    }
    this.clearAdvanceWait();
    this.stopPlayback();
    this.setSnapshot({
      enabled: false,
      autoAdvance: false,
      playbackState: "error",
      playbackStateBeatIndex: this.context.beatIndex,
      errorMessage: SCENE_NARRATION_ERROR_MESSAGE,
    });
  }

  private handleAudioEnded(token: number): void {
    if (token !== this.playbackToken || !this.context.active || !this.snapshot.enabled) return;
    this.setSnapshot({ playbackState: "ended", playbackStateBeatIndex: this.context.beatIndex, errorMessage: null });
    this.handleTerminalPlayback("ended");
    this.syncGuessSelectionAdvance();
  }

  private handleAudioError(token: number): void {
    if (token !== this.playbackToken || !this.context.active || !this.snapshot.enabled) return;
    this.clearAdvanceWait();
    this.setSnapshot({
      playbackState: "error",
      playbackStateBeatIndex: this.context.beatIndex,
      errorMessage: SCENE_NARRATION_ERROR_MESSAGE,
    });
    this.requestAutoAdvance("error");
    this.syncGuessSelectionAdvance();
  }

  private handleTerminalPlayback(reason: SceneNarrationAdvanceReason): void {
    if (!this.snapshot.autoAdvance) return;
    if (this.isLastBeat()) {
      if (reason === "ended") {
        this.clearAdvanceWait();
        this.setSnapshot({ autoAdvance: false });
      }
      return;
    }
    this.requestAutoAdvance(reason);
  }

  private shouldUseGuessSelectionAdvance(): boolean {
    return Boolean(
      this.context.active &&
        this.snapshot.autoAdvance &&
        !this.isLastBeat() &&
        this.context.beat?.guess &&
        this.context.guessSelected,
    );
  }

  private hasGuessSelectionAdvance(): boolean {
    return this.activeAdvanceIsGuessSelection || this.pendingAdvanceIsGuessSelection;
  }

  private syncGuessSelectionAdvance(): void {
    const shouldAdvance = this.shouldUseGuessSelectionAdvance();
    if (!shouldAdvance) {
      if (this.hasGuessSelectionAdvance()) this.clearAdvanceWait();
      return;
    }
    if (this.hasGuessSelectionAdvance()) return;

    this.clearAdvanceWait();
    if (this.context.progressionBlocked) {
      this.pendingAdvanceDelayMs = SCENE_NARRATION_GUESS_SELECTED_ADVANCE_DELAY_MS;
      this.pendingAdvanceIsGuessSelection = true;
      return;
    }
    this.startAdvanceTimer(SCENE_NARRATION_GUESS_SELECTED_ADVANCE_DELAY_MS, true);
  }

  private requestAutoAdvance(reason: SceneNarrationAdvanceReason): void {
    if (!this.snapshot.autoAdvance || this.isLastBeat() || this.hasGuessSelectionAdvance()) return;
    const delayMs = sceneNarrationAutoAdvanceDelayMs(reason, { hasGuess: this.context.beat?.guess !== undefined });
    this.clearAdvanceWait();
    if (this.context.progressionBlocked) {
      this.pendingAdvanceDelayMs = delayMs;
      return;
    }
    this.startAdvanceTimer(delayMs);
  }

  private startAdvanceTimer(delayMs: number, isGuessSelection = false): void {
    this.clearAdvanceTimer();
    const token = this.playbackToken;
    this.activeAdvanceDelayMs = delayMs;
    this.activeAdvanceIsGuessSelection = isGuessSelection;
    this.advanceTimer = setTimeout(() => {
      if (token !== this.playbackToken) return;
      this.advanceTimer = null;
      this.activeAdvanceDelayMs = null;
      this.activeAdvanceIsGuessSelection = false;
      if (!this.context.active || !this.snapshot.autoAdvance || this.isLastBeat()) return;
      if (this.context.progressionBlocked) {
        this.pendingAdvanceDelayMs = delayMs;
        this.pendingAdvanceIsGuessSelection = isGuessSelection;
        return;
      }
      this.pendingAdvanceDelayMs = null;
      this.pendingAdvanceIsGuessSelection = false;
      this.options.onAdvance();
    }, delayMs);
  }

  private clearAdvanceTimer(): void {
    if (this.advanceTimer !== null) clearTimeout(this.advanceTimer);
    this.advanceTimer = null;
    this.activeAdvanceDelayMs = null;
    this.activeAdvanceIsGuessSelection = false;
  }

  private clearAdvanceWait(): void {
    this.clearAdvanceTimer();
    this.pendingAdvanceDelayMs = null;
    this.pendingAdvanceIsGuessSelection = false;
  }

  private pauseAdvanceTimer(): void {
    const wasGuessSelection = this.activeAdvanceIsGuessSelection;
    if (this.activeAdvanceDelayMs !== null) {
      this.pendingAdvanceDelayMs = this.activeAdvanceDelayMs;
      this.pendingAdvanceIsGuessSelection = wasGuessSelection;
    }
    this.clearAdvanceTimer();
  }

  private resumeAdvanceTimer(): void {
    if (this.pendingAdvanceDelayMs === null) return;
    const delayMs = this.pendingAdvanceDelayMs;
    const isGuessSelection = this.pendingAdvanceIsGuessSelection;
    this.pendingAdvanceDelayMs = null;
    this.pendingAdvanceIsGuessSelection = false;
    this.startAdvanceTimer(delayMs, isGuessSelection);
  }
}

export function createSceneNarrationController(options: SceneNarrationControllerOptions): SceneNarrationController {
  return new SceneNarrationControllerImpl(options);
}
