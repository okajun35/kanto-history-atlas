import type { SceneBeat, StepHighlightedSite, StepScene, StepSeed } from "./seed/schema";

export type SceneRevealAnswer = "match" | "no_match" | "no_guess";

export interface ChapterSceneState {
  stepSeq: number;
  beatIndex: number;
  guessedSiteSlug: string | null;
}

type SceneStep = Pick<StepSeed, "seq" | "scene">;

function sceneOf(step: SceneStep): StepScene | null {
  return step.scene && step.scene.beats.length > 0 ? step.scene : null;
}

function isCurrentScene(step: SceneStep, state: ChapterSceneState): boolean {
  return sceneOf(step) !== null && state.stepSeq === step.seq;
}

function beatAt(step: SceneStep, beatIndex: number): SceneBeat | null {
  const scene = sceneOf(step);
  if (!scene || !Number.isInteger(beatIndex) || beatIndex < 0 || beatIndex >= scene.beats.length) return null;
  return scene.beats[beatIndex];
}

export function stepHasScene(step: Pick<StepSeed, "scene"> | null | undefined): boolean {
  return Boolean(step?.scene && step.scene.beats.length > 0);
}

export function startChapterScene(step: SceneStep): ChapterSceneState | null {
  if (!stepHasScene(step)) return null;
  return { stepSeq: step.seq, beatIndex: 0, guessedSiteSlug: null };
}

export function currentSceneBeat(step: SceneStep, state: ChapterSceneState): SceneBeat | null {
  if (!isCurrentScene(step, state)) return null;
  return beatAt(step, state.beatIndex);
}

export function nextSceneBeat(step: SceneStep, state: ChapterSceneState): ChapterSceneState {
  const scene = sceneOf(step);
  if (!scene || !isCurrentScene(step, state) || state.beatIndex >= scene.beats.length - 1) return state;
  return { ...state, beatIndex: state.beatIndex + 1 };
}

export function prevSceneBeat(step: SceneStep, state: ChapterSceneState): ChapterSceneState {
  if (!isCurrentScene(step, state) || state.beatIndex <= 0) return state;
  return { ...state, beatIndex: state.beatIndex - 1 };
}

export function selectSceneGuess(step: SceneStep, state: ChapterSceneState, siteSlug: string): ChapterSceneState {
  const beat = currentSceneBeat(step, state);
  if (!beat?.guess?.candidate_site_slugs.includes(siteSlug)) return state;
  return { ...state, guessedSiteSlug: siteSlug };
}

export function currentSceneHighlights(step: SceneStep, state: ChapterSceneState): StepHighlightedSite[] {
  const beat = currentSceneBeat(step, state);
  if (!beat) return [];

  if (beat.guess) {
    return beat.guess.candidate_site_slugs.map((siteSlug) => ({
      site_slug: siteSlug,
      label: siteSlug === state.guessedSiteSlug ? "あなたの予想" : "？",
    }));
  }

  const highlights = (beat.highlighted_sites ?? []).map((highlight) => ({ ...highlight }));
  if (
    beat.reveal &&
    state.guessedSiteSlug !== null &&
    !highlights.some((highlight) => highlight.site_slug === state.guessedSiteSlug)
  ) {
    highlights.push({ site_slug: state.guessedSiteSlug, label: "あなたの予想" });
  }
  return highlights;
}

export function sceneRevealAnswer(step: SceneStep, state: ChapterSceneState): SceneRevealAnswer | null {
  const beat = currentSceneBeat(step, state);
  if (!beat?.reveal) return null;
  if (state.guessedSiteSlug === null) return "no_guess";
  return (beat.highlighted_sites ?? []).some((highlight) => highlight.site_slug === state.guessedSiteSlug) ? "match" : "no_match";
}
