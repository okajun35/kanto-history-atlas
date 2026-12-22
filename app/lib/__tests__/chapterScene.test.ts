import { describe, expect, it } from "vitest";

import {
  currentSceneBeat,
  currentSceneHighlights,
  nextSceneBeat,
  prevSceneBeat,
  sceneRevealAnswer,
  selectSceneGuess,
  startChapterScene,
  stepHasScene,
} from "../chapterScene";
import type { StepScene, StepSeed } from "../seed/schema";

function camera(center: [number, number] = [139.5, 35.3]) {
  return { center, zoom: 13, pitch: 50, bearing: 0 };
}

function testScene(): StepScene {
  return {
    beats: [
      {
        label: "予想",
        claim_type: "interpretation",
        caption: "検証用の予想コマ",
        source_slugs: ["source-a"],
        camera: camera(),
        guess: { candidate_site_slugs: ["candidate-a", "candidate-b"] },
      },
      {
        label: "答え",
        claim_type: "tradition",
        caption: "検証用の答えコマ",
        source_slugs: ["source-b"],
        camera: camera(),
        highlighted_sites: [{ site_slug: "candidate-a", label: "史料の答え" }],
        reveal: { label: "史料が挙げる口" },
      },
      {
        label: "地形",
        claim_type: "geographic_observation",
        caption: "検証用の地形コマ",
        source_slugs: ["source-c"],
        camera: camera(),
      },
    ],
  };
}

function testStep(scene?: StepScene): StepSeed {
  return {
    seq: 5,
    slug: "scene-step",
    event_slug: null,
    display_year: 1333,
    camera: camera(),
    ...(scene ? { scene } : {}),
  };
}

describe("chapterScene", () => {
  it("scene を持つ章だけを開始対象とし、開始時は第1コマ・予想なしにする", () => {
    expect(stepHasScene(testStep())).toBe(false);
    expect(startChapterScene(testStep())).toBeNull();

    const step = testStep(testScene());
    expect(stepHasScene(step)).toBe(true);
    expect(startChapterScene(step)).toEqual({ stepSeq: 5, beatIndex: 0, guessedSiteSlug: null });
  });

  it("次へ・前へは端で止まる", () => {
    const step = testStep(testScene());
    const start = startChapterScene(step);
    if (!start) throw new Error("scene must start");

    const second = nextSceneBeat(step, start);
    const third = nextSceneBeat(step, second);
    expect(second.beatIndex).toBe(1);
    expect(third.beatIndex).toBe(2);
    expect(nextSceneBeat(step, third).beatIndex).toBe(2);
    expect(prevSceneBeat(step, third).beatIndex).toBe(1);
    expect(prevSceneBeat(step, prevSceneBeat(step, third)).beatIndex).toBe(0);
    expect(prevSceneBeat(step, start).beatIndex).toBe(0);
  });

  it("予想は guess のコマで候補の slug のときだけ受け付け、そのコマでは選び直せる", () => {
    const step = testStep(testScene());
    const start = startChapterScene(step);
    if (!start) throw new Error("scene must start");

    expect(selectSceneGuess(step, start, "candidate-b").guessedSiteSlug).toBe("candidate-b");
    expect(selectSceneGuess(step, start, "outside-candidate").guessedSiteSlug).toBeNull();
    expect(selectSceneGuess(step, { ...start, guessedSiteSlug: "candidate-a" }, "candidate-b").guessedSiteSlug).toBe("candidate-b");

    const answerBeat = nextSceneBeat(step, start);
    const unchanged = selectSceneGuess(step, { ...answerBeat, guessedSiteSlug: "candidate-a" }, "candidate-b");
    expect(unchanged.guessedSiteSlug).toBe("candidate-a");
  });

  it("予想のコマでは候補を「？」で、選んだ候補を「あなたの予想」で強調する", () => {
    const step = testStep(testScene());
    const start = startChapterScene(step);
    if (!start) throw new Error("scene must start");

    expect(currentSceneHighlights(step, start)).toEqual([
      { site_slug: "candidate-a", label: "？" },
      { site_slug: "candidate-b", label: "？" },
    ]);

    const guessed = selectSceneGuess(step, start, "candidate-b");
    expect(currentSceneHighlights(step, guessed)).toEqual([
      { site_slug: "candidate-a", label: "？" },
      { site_slug: "candidate-b", label: "あなたの予想" },
    ]);
  });

  it("reveal のコマでは答えを強調し、外れた予想を「あなたの予想」で追加する", () => {
    const step = testStep(testScene());
    const start = startChapterScene(step);
    if (!start) throw new Error("scene must start");
    const answerBeat = nextSceneBeat(step, start);

    expect(currentSceneHighlights(step, answerBeat)).toEqual([{ site_slug: "candidate-a", label: "史料の答え" }]);

    const matchingGuess = { ...answerBeat, guessedSiteSlug: "candidate-a" };
    expect(currentSceneHighlights(step, matchingGuess)).toEqual([{ site_slug: "candidate-a", label: "史料の答え" }]);

    const missedGuess = { ...answerBeat, guessedSiteSlug: "candidate-b" };
    expect(currentSceneHighlights(step, missedGuess)).toEqual([
      { site_slug: "candidate-a", label: "史料の答え" },
      { site_slug: "candidate-b", label: "あなたの予想" },
    ]);
  });

  it("highlighted_sites の無いコマでは強調を出さない", () => {
    const step = testStep(testScene());
    const state = { stepSeq: 5, beatIndex: 2, guessedSiteSlug: "candidate-b" };
    expect(currentSceneHighlights(step, state)).toEqual([]);
  });

  it("答え合わせは入っている・入っていない・予想なしを返し、reveal の無いコマでは null を返す", () => {
    const step = testStep(testScene());
    const answerBeat = { stepSeq: 5, beatIndex: 1, guessedSiteSlug: null };

    expect(sceneRevealAnswer(step, answerBeat)).toBe("no_guess");
    expect(sceneRevealAnswer(step, { ...answerBeat, guessedSiteSlug: "candidate-a" })).toBe("match");
    expect(sceneRevealAnswer(step, { ...answerBeat, guessedSiteSlug: "candidate-b" })).toBe("no_match");
    expect(sceneRevealAnswer(step, { stepSeq: 5, beatIndex: 2, guessedSiteSlug: "candidate-a" })).toBeNull();
  });

  it("別の章の状態や範囲外のコマ番号では現在のコマと強調を返さない", () => {
    const step = testStep(testScene());
    expect(currentSceneBeat(step, { stepSeq: 4, beatIndex: 0, guessedSiteSlug: null })).toBeNull();
    expect(currentSceneBeat(step, { stepSeq: 5, beatIndex: 99, guessedSiteSlug: null })).toBeNull();
    expect(currentSceneHighlights(step, { stepSeq: 4, beatIndex: 0, guessedSiteSlug: null })).toEqual([]);
    expect(sceneRevealAnswer(step, { stepSeq: 4, beatIndex: 1, guessedSiteSlug: "candidate-a" })).toBeNull();
  });
});
