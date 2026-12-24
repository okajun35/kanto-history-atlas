import type { SceneBeat, SceneBeatNarration } from "./seed/schema";

export const SCENE_NARRATION_ENDED_ADVANCE_DELAY_MS = 1500;
export const SCENE_NARRATION_FALLBACK_ADVANCE_DELAY_MS = 8000;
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
  onStateChange?(snapshot: SceneNarrationSnapshot): void;
}

export function sceneNarrationAutoAdvanceDelayMs(reason: SceneNarrationAdvanceReason): number {
  return reason === "ended" ? SCENE_NARRATION_ENDED_ADVANCE_DELAY_MS : SCENE_NARRATION_FALLBACK_ADVANCE_DELAY_MS;
}

function initialSnapshot(): SceneNarrationSnapshot {
  return { enabled: false, autoAdvance: false, playbackState: "idle", errorMessage: null };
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
      return;
    }
    if (!progressionBlockedChanged) return;
    if (nextContext.progressionBlocked) {
      this.pauseAdvanceTimer();
    } else {
      this.resumeAdvanceTimer();
    }
  }

  toggleNarration(): void {
    if (!this.context.active || !this.context.narrationAvailable) return;
    if (this.snapshot.enabled) {
      this.clearAdvanceWait();
      this.stopPlayback();
      this.setSnapshot({ enabled: false, autoAdvance: false, playbackState: "idle", errorMessage: null });
      return;
    }

    this.setSnapshot({ enabled: true, errorMessage: null });
    const narration = this.currentNarration();
    if (narration) {
      this.startPlayback(narration);
    } else {
      this.setSnapshot({ playbackState: "idle" });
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
      this.setSnapshot({ playbackState: "idle", errorMessage: null });
      this.requestAutoAdvance("missing");
      return;
    }

    if (this.snapshot.playbackState === "playing") return;
    if (this.snapshot.playbackState === "ended") {
      this.handleTerminalPlayback("ended");
      return;
    }
    if (this.snapshot.playbackState === "error") {
      this.requestAutoAdvance("error");
      return;
    }
    this.startPlayback(narration);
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
      next.errorMessage !== this.snapshot.errorMessage;
    if (!changed) return;
    this.snapshot = next;
    this.emitStateChange();
  }

  private resetSession(): void {
    this.clearAdvanceWait();
    this.stopPlayback();
    this.snapshot = initialSnapshot();
    this.emitStateChange();
  }

  private beginBeat(): void {
    this.clearAdvanceWait();
    const narration = this.currentNarration();
    if (this.snapshot.enabled && narration) {
      this.startPlayback(narration);
      return;
    }
    this.stopPlayback();
    this.setSnapshot({ playbackState: "idle", errorMessage: null });
    if (this.snapshot.autoAdvance && !narration) this.requestAutoAdvance("missing");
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
    this.setSnapshot({ playbackState: "playing", errorMessage: null });

    let playResult: Promise<void>;
    try {
      playResult = audio.play();
    } catch (error) {
      this.handlePlayRejected(token, error);
      return;
    }
    void playResult.catch((reason) => this.handlePlayRejected(token, reason));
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
      errorMessage: SCENE_NARRATION_ERROR_MESSAGE,
    });
  }

  private handleAudioEnded(token: number): void {
    if (token !== this.playbackToken || !this.context.active || !this.snapshot.enabled) return;
    this.setSnapshot({ playbackState: "ended", errorMessage: null });
    this.handleTerminalPlayback("ended");
  }

  private handleAudioError(token: number): void {
    if (token !== this.playbackToken || !this.context.active || !this.snapshot.enabled) return;
    this.clearAdvanceWait();
    this.setSnapshot({ playbackState: "error", errorMessage: SCENE_NARRATION_ERROR_MESSAGE });
    this.requestAutoAdvance("error");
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

  private requestAutoAdvance(reason: SceneNarrationAdvanceReason): void {
    if (!this.snapshot.autoAdvance || this.isLastBeat()) return;
    const delayMs = sceneNarrationAutoAdvanceDelayMs(reason);
    this.clearAdvanceWait();
    if (this.context.progressionBlocked) {
      this.pendingAdvanceDelayMs = delayMs;
      return;
    }
    this.startAdvanceTimer(delayMs);
  }

  private startAdvanceTimer(delayMs: number): void {
    this.clearAdvanceTimer();
    const token = this.playbackToken;
    this.activeAdvanceDelayMs = delayMs;
    this.advanceTimer = setTimeout(() => {
      if (token !== this.playbackToken) return;
      this.advanceTimer = null;
      this.activeAdvanceDelayMs = null;
      if (!this.context.active || !this.snapshot.autoAdvance || this.isLastBeat()) return;
      if (this.context.progressionBlocked) {
        this.pendingAdvanceDelayMs = delayMs;
        return;
      }
      this.pendingAdvanceDelayMs = null;
      this.options.onAdvance();
    }, delayMs);
  }

  private clearAdvanceTimer(): void {
    if (this.advanceTimer !== null) clearTimeout(this.advanceTimer);
    this.advanceTimer = null;
    this.activeAdvanceDelayMs = null;
  }

  private clearAdvanceWait(): void {
    this.clearAdvanceTimer();
    this.pendingAdvanceDelayMs = null;
  }

  private pauseAdvanceTimer(): void {
    if (this.activeAdvanceDelayMs !== null) this.pendingAdvanceDelayMs = this.activeAdvanceDelayMs;
    this.clearAdvanceTimer();
  }

  private resumeAdvanceTimer(): void {
    if (this.pendingAdvanceDelayMs === null) return;
    const delayMs = this.pendingAdvanceDelayMs;
    this.pendingAdvanceDelayMs = null;
    this.startAdvanceTimer(delayMs);
  }
}

export function createSceneNarrationController(options: SceneNarrationControllerOptions): SceneNarrationController {
  return new SceneNarrationControllerImpl(options);
}
