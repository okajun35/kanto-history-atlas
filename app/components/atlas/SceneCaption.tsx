import { currentSceneBeat, sceneRevealAnswer, type ChapterSceneState } from "@/lib/chapterScene";
import { CLAIM_TYPE_LABELS } from "@/lib/scenarioFormat";
import type { SiteSeed, SourceSeed, StepSeed } from "@/lib/seed/schema";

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
}: SceneCaptionProps) {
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

  return (
    <aside className="scene-caption" aria-label="章のシーン">
      <p className="scene-caption-progress">
        {step.title ?? "章"} <span>{beatNumber} / {scene.beats.length}</span>
      </p>
      <div className="scene-caption-text" aria-live="polite">
        <p className="scene-caption-label">{beat.label}</p>
        <p className="scene-caption-claim-type">{CLAIM_TYPE_LABELS[beat.claim_type]}</p>
        <p className="scene-caption-body">{beat.caption}</p>
      </div>
      <p className="scene-caption-sources">出典: {sourceTitles}</p>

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
    </aside>
  );
}
