import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  SCENE_NARRATION_ERROR_MESSAGE,
  createSceneNarrationController,
  sceneNarrationAutoAdvanceDelayMs,
  type SceneNarrationAudio,
  type SceneNarrationContext,
} from "../sceneNarration";

class FakeSceneNarrationAudio implements SceneNarrationAudio {
  src = "";
  currentTime = 0;
  playCount = 0;
  pauseCount = 0;
  playError: Error | null = null;
  private readonly listeners = new Map<string, Set<() => void>>();

  play(): Promise<void> {
    this.playCount += 1;
    return this.playError ? Promise.reject(this.playError) : Promise.resolve();
  }

  pause(): void {
    this.pauseCount += 1;
  }

  addEventListener(type: "ended" | "error", listener: () => void): void {
    const listeners = this.listeners.get(type) ?? new Set<() => void>();
    listeners.add(listener);
    this.listeners.set(type, listeners);
  }

  removeEventListener(type: "ended" | "error", listener: () => void): void {
    this.listeners.get(type)?.delete(listener);
  }

  emit(type: "ended" | "error"): void {
    for (const listener of [...(this.listeners.get(type) ?? [])]) listener();
  }

  listenerCount(type: "ended" | "error"): number {
    return this.listeners.get(type)?.size ?? 0;
  }
}

function narrationSrc(beatIndex: number): string {
  return `/audio/scenes/test/scene/beat-${String(beatIndex + 1).padStart(2, "0")}.mp3`;
}

function sceneContext({
  beatIndex = 0,
  beatCount = 3,
  includeNarration = true,
  includeGuess = false,
  guessSelected = false,
  progressionBlocked = false,
}: {
  beatIndex?: number;
  beatCount?: number;
  includeNarration?: boolean;
  includeGuess?: boolean;
  guessSelected?: boolean;
  progressionBlocked?: boolean;
} = {}): SceneNarrationContext {
  return {
    active: true,
    sceneKey: "test-scene",
    narrationAvailable: true,
    beatIndex,
    beatCount,
    progressionBlocked,
    guessSelected,
    nextNarrationAudioSrc: beatIndex + 1 < beatCount && includeNarration ? narrationSrc(beatIndex + 1) : null,
    beat: {
      ...(includeNarration ? { narration: { audio_src: narrationSrc(beatIndex), duration_s: 10 } } : {}),
      ...(includeGuess ? { guess: { candidate_site_slugs: ["candidate-a", "candidate-b"] } } : {}),
    },
  };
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

function createController() {
  const audio = new FakeSceneNarrationAudio();
  const onAdvance = vi.fn();
  const preloadAudio = vi.fn();
  const createAudio = vi.fn(() => audio);
  const controller = createSceneNarrationController({ createAudio, onAdvance, preloadAudio });
  return { audio, controller, createAudio, onAdvance, preloadAudio };
}

describe("sceneNarrationAutoAdvanceDelayMs", () => {
  it("音声が終わったコマは 1.5 秒、音声の無いコマと読み込み失敗は 8 秒にする", () => {
    expect(sceneNarrationAutoAdvanceDelayMs("ended")).toBe(1500);
    expect(sceneNarrationAutoAdvanceDelayMs("missing")).toBe(8000);
    expect(sceneNarrationAutoAdvanceDelayMs("error")).toBe(8000);
    expect(sceneNarrationAutoAdvanceDelayMs("ended", { hasGuess: true })).toBe(6000);
  });
});

describe("scene narration controller", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("読み上げをオンにすると今のコマの音声を先頭から再生する", () => {
    const { audio, controller } = createController();
    controller.updateContext(sceneContext());

    controller.toggleNarration();

    expect(controller.getSnapshot()).toMatchObject({ enabled: true, autoAdvance: false, playbackState: "playing", errorMessage: null });
    expect(audio.src).toBe(narrationSrc(0));
    expect(audio.currentTime).toBe(0);
    expect(audio.playCount).toBe(1);
  });

  it("コマが変わると前の音声を止め、新しいコマの音声を先頭から再生する", () => {
    const { audio, controller } = createController();
    controller.updateContext(sceneContext());
    controller.toggleNarration();
    audio.currentTime = 7.5;

    controller.updateContext(sceneContext({ beatIndex: 1 }));

    expect(audio.pauseCount).toBe(1);
    expect(audio.src).toBe(narrationSrc(1));
    expect(audio.currentTime).toBe(0);
    expect(audio.playCount).toBe(2);
    expect(controller.getSnapshot().playbackState).toBe("playing");
  });

  it("読み上げをオフにすると音声を止め、自動で進むもオフにする", () => {
    const { audio, controller, onAdvance } = createController();
    controller.updateContext(sceneContext());
    controller.toggleAutoAdvance();
    audio.emit("ended");

    controller.toggleNarration();

    expect(controller.getSnapshot()).toMatchObject({ enabled: false, autoAdvance: false, playbackState: "idle" });
    expect(audio.pauseCount).toBe(1);
    vi.advanceTimersByTime(10000);
    expect(onAdvance).not.toHaveBeenCalled();
  });

  it("シーンを閉じると音声を止め、2つのトグルをオフに戻す", () => {
    const { audio, controller } = createController();
    controller.updateContext(sceneContext());
    controller.toggleAutoAdvance();

    controller.updateContext(inactiveContext());

    expect(controller.getSnapshot()).toMatchObject({ enabled: false, autoAdvance: false, playbackState: "idle", errorMessage: null });
    expect(audio.pauseCount).toBe(1);

    controller.updateContext(sceneContext());
    expect(controller.getSnapshot()).toMatchObject({ enabled: false, autoAdvance: false, playbackState: "idle" });
    expect(audio.playCount).toBe(1);
  });

  it("別のシーンへ移ると音声を止め、2つのトグルをオフに戻す", () => {
    const { audio, controller } = createController();
    controller.updateContext(sceneContext());
    controller.toggleAutoAdvance();

    controller.updateContext({ ...sceneContext(), sceneKey: "next-scene" });

    expect(controller.getSnapshot()).toMatchObject({ enabled: false, autoAdvance: false, playbackState: "idle", errorMessage: null });
    expect(audio.pauseCount).toBe(1);
    expect(audio.playCount).toBe(1);
  });

  it("自動で進むをオンにすると読み上げもオンになり、音声終了から 1.5 秒で次へ進む", () => {
    const { audio, controller, onAdvance } = createController();
    controller.updateContext(sceneContext());

    controller.toggleAutoAdvance();
    expect(controller.getSnapshot()).toMatchObject({ enabled: true, autoAdvance: true, playbackState: "playing" });

    audio.emit("ended");
    expect(controller.getSnapshot().playbackState).toBe("ended");
    vi.advanceTimersByTime(1499);
    expect(onAdvance).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(onAdvance).toHaveBeenCalledTimes(1);
  });

  it("narration の無いコマでは 8 秒で次へ進む", () => {
    const { audio, controller, onAdvance } = createController();
    controller.updateContext(sceneContext({ includeNarration: false }));

    controller.toggleAutoAdvance();

    expect(controller.getSnapshot()).toMatchObject({ enabled: true, autoAdvance: true, playbackState: "idle" });
    expect(audio.playCount).toBe(0);
    vi.advanceTimersByTime(7999);
    expect(onAdvance).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(onAdvance).toHaveBeenCalledTimes(1);
  });

  it("予想のコマでは音声終了から 6 秒待って次へ進む", () => {
    const { audio, controller, onAdvance } = createController();
    controller.updateContext(sceneContext({ includeGuess: true }));
    controller.toggleAutoAdvance();

    audio.emit("ended");
    vi.advanceTimersByTime(5999);
    expect(onAdvance).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(onAdvance).toHaveBeenCalledTimes(1);
  });

  it("予想を 6 秒の待ちの間に選ぶと、選んだ時点から 3 秒で次へ進む", () => {
    const { audio, controller, onAdvance } = createController();
    controller.updateContext(sceneContext({ includeGuess: true }));
    controller.toggleAutoAdvance();

    audio.emit("ended");
    vi.advanceTimersByTime(2000);
    controller.updateContext(sceneContext({ includeGuess: true, guessSelected: true }));
    vi.advanceTimersByTime(2999);
    expect(onAdvance).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(onAdvance).toHaveBeenCalledTimes(1);
  });

  it("予想を読み上げ中に選んでも、選んだ時点から 3 秒で次へ進む", () => {
    const { controller, onAdvance } = createController();
    controller.updateContext(sceneContext({ includeGuess: true }));
    controller.toggleAutoAdvance();

    vi.advanceTimersByTime(1000);
    controller.updateContext(sceneContext({ includeGuess: true, guessSelected: true }));
    vi.advanceTimersByTime(2999);
    expect(onAdvance).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(onAdvance).toHaveBeenCalledTimes(1);
  });

  it("最後のコマでは進まず、音声が終わったら自動で進むをオフにする", () => {
    const { audio, controller, onAdvance } = createController();
    controller.updateContext(sceneContext({ beatIndex: 2, beatCount: 3 }));
    controller.toggleAutoAdvance();

    audio.emit("ended");
    vi.advanceTimersByTime(10000);

    expect(onAdvance).not.toHaveBeenCalled();
    expect(controller.getSnapshot()).toMatchObject({ enabled: true, autoAdvance: false, playbackState: "ended" });
  });

  it("拡大ダイアログが開いている間は次へ進む待ちを止め、閉じてから 1.5 秒で進む", () => {
    const { audio, controller, onAdvance } = createController();
    controller.updateContext(sceneContext());
    controller.toggleAutoAdvance();
    audio.emit("ended");

    controller.updateContext(sceneContext({ progressionBlocked: true }));
    vi.advanceTimersByTime(10000);
    expect(onAdvance).not.toHaveBeenCalled();

    controller.updateContext(sceneContext());
    vi.advanceTimersByTime(1499);
    expect(onAdvance).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(onAdvance).toHaveBeenCalledTimes(1);
  });

  it("拡大ダイアログが開いている間に音声が終わっても、閉じてから 1.5 秒で進む", () => {
    const { audio, controller, onAdvance } = createController();
    controller.updateContext(sceneContext({ progressionBlocked: true }));
    controller.toggleAutoAdvance();

    audio.emit("ended");
    vi.advanceTimersByTime(10000);
    expect(onAdvance).not.toHaveBeenCalled();

    controller.updateContext(sceneContext());
    vi.advanceTimersByTime(1500);
    expect(onAdvance).toHaveBeenCalledTimes(1);
  });

  it("play() が拒否されたときは読み上げと自動で進むをオフにし、文言を出す", async () => {
    const { audio, controller, onAdvance } = createController();
    audio.playError = new Error("autoplay rejected");
    controller.updateContext(sceneContext());

    controller.toggleAutoAdvance();
    await vi.advanceTimersByTimeAsync(0);

    expect(controller.getSnapshot()).toMatchObject({
      enabled: false,
      autoAdvance: false,
      playbackState: "error",
      errorMessage: SCENE_NARRATION_ERROR_MESSAGE,
    });
    expect(audio.pauseCount).toBe(1);
    vi.advanceTimersByTime(10000);
    expect(onAdvance).not.toHaveBeenCalled();
  });

  it("音声の読み込みに失敗したときは文言を出し、自動で進む場合は 8 秒で進む", () => {
    const { audio, controller, onAdvance } = createController();
    controller.updateContext(sceneContext());
    controller.toggleAutoAdvance();

    audio.emit("error");

    expect(controller.getSnapshot()).toMatchObject({
      enabled: true,
      autoAdvance: true,
      playbackState: "error",
      errorMessage: SCENE_NARRATION_ERROR_MESSAGE,
    });
    vi.advanceTimersByTime(7999);
    expect(onAdvance).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(onAdvance).toHaveBeenCalledTimes(1);
  });

  it("再生対象を読み込めないための play() 拒否では自動進行を止めず、8 秒で進む", async () => {
    const { audio, controller, onAdvance } = createController();
    const unsupportedError = new Error("unsupported source");
    unsupportedError.name = "NotSupportedError";
    audio.playError = unsupportedError;
    controller.updateContext(sceneContext());

    controller.toggleAutoAdvance();
    await vi.advanceTimersByTimeAsync(0);

    expect(controller.getSnapshot()).toMatchObject({
      enabled: true,
      autoAdvance: true,
      playbackState: "error",
      errorMessage: SCENE_NARRATION_ERROR_MESSAGE,
    });
    vi.advanceTimersByTime(7999);
    expect(onAdvance).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(onAdvance).toHaveBeenCalledTimes(1);
  });

  it("シーンを開くと最初のコマと次のコマの音声を先読みする", () => {
    const { controller, preloadAudio } = createController();

    controller.updateContext(sceneContext());

    expect(preloadAudio).toHaveBeenCalledWith(narrationSrc(0));
    expect(preloadAudio).toHaveBeenCalledWith(narrationSrc(1));
    expect(preloadAudio).toHaveBeenCalledTimes(2);
  });

  it("コマが変わると次のコマの音声を先読みし、再生要素は 1 つのままにする", () => {
    const { audio, controller, createAudio, preloadAudio } = createController();
    controller.updateContext(sceneContext());
    controller.toggleNarration();
    preloadAudio.mockClear();

    controller.updateContext(sceneContext({ beatIndex: 1 }));

    expect(preloadAudio).toHaveBeenCalledWith(narrationSrc(2));
    expect(createAudio).toHaveBeenCalledTimes(1);
    expect(audio.src).toBe(narrationSrc(1));
  });

  it("音声要素はコマをまたいで 1 つだけ使い回す", () => {
    const { audio, controller, createAudio } = createController();
    controller.updateContext(sceneContext());
    controller.toggleNarration();

    controller.updateContext(sceneContext({ beatIndex: 1 }));
    controller.updateContext(sceneContext({ beatIndex: 2 }));

    expect(createAudio).toHaveBeenCalledTimes(1);
    expect(audio.playCount).toBe(3);
  });

  it("自動で進むをオフにしても音声は止めず、予約した進行だけを止める", () => {
    const { audio, controller, onAdvance } = createController();
    controller.updateContext(sceneContext());
    controller.toggleAutoAdvance();
    audio.emit("ended");

    controller.toggleAutoAdvance();

    expect(controller.getSnapshot()).toMatchObject({ enabled: true, autoAdvance: false, playbackState: "ended" });
    expect(audio.pauseCount).toBe(0);
    vi.advanceTimersByTime(10000);
    expect(onAdvance).not.toHaveBeenCalled();
  });

  it("自動で進む状態で利用者が前後のコマへ移っても、そのコマから同じ規則で続ける", () => {
    const { audio, controller, onAdvance } = createController();
    controller.updateContext(sceneContext({ beatIndex: 1 }));
    controller.toggleAutoAdvance();

    controller.updateContext(sceneContext({ beatIndex: 0 }));
    expect(audio.src).toBe(narrationSrc(0));
    expect(audio.playCount).toBe(2);

    audio.emit("ended");
    vi.advanceTimersByTime(1500);
    expect(onAdvance).toHaveBeenCalledTimes(1);
  });

  it("コマを移ると古い音声の ended イベントでは進まない", () => {
    const { audio, controller, onAdvance } = createController();
    controller.updateContext(sceneContext());
    controller.toggleAutoAdvance();
    audio.emit("ended");

    controller.updateContext(sceneContext({ beatIndex: 1 }));
    vi.advanceTimersByTime(1500);

    expect(onAdvance).not.toHaveBeenCalled();
    expect(audio.listenerCount("ended")).toBe(1);
    expect(audio.listenerCount("error")).toBe(1);
  });
});
