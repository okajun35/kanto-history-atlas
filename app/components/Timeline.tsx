import type { ScenarioPlaybackState } from "@/lib/scenarioPlayer";
import { shortTimelineTitle, timelineStepTitle } from "@/lib/scenarioFormat";

interface TimelineProps {
  playback: ScenarioPlaybackState;
  onPlay(): void;
  onPause(): void;
  onNext(): void;
  onPrev(): void;
  onSelectStep(seq: number): void;
}

export default function Timeline({ playback, onPlay, onPause, onNext, onPrev, onSelectStep }: TimelineProps) {
  const eventsBySlug = new Map(playback.scenario.events.map((event) => [event.slug, event]));
  const atEnd = !playback.canNext;
  const playLabel = playback.playing ? "一時停止" : atEnd ? "最初から再生" : "再生";

  return (
    <section className="timeline-panel" aria-label="シナリオの年表">
      <div className="timeline-topline">
        <div className="playback-buttons" aria-label="再生操作">
          <button type="button" onClick={onPrev} disabled={!playback.canPrev} aria-label="前の出来事へ">
            ← 前へ
          </button>
          {playback.playing ? (
            <button type="button" onClick={onPause} aria-label="再生を一時停止">
              {playLabel}
            </button>
          ) : (
            <button type="button" onClick={onPlay} aria-label={atEnd ? "最初から再生" : "再生"}>
              {playLabel}
            </button>
          )}
          <button type="button" onClick={onNext} disabled={!playback.canNext} aria-label="次の出来事へ">
            次へ →
          </button>
        </div>
        <p className="timeline-position">
          <strong>{playback.displayYear}年</strong>
          <span>
            {playback.currentStepIndex + 1} / {playback.stepCount}
          </span>
        </p>
      </div>
      <ol className="timeline-steps">
        {playback.steps.map((step) => {
          const event = step.event_slug === null ? undefined : eventsBySlug.get(step.event_slug);
          const isCurrent = step.seq === playback.currentStep.seq;
          const title = timelineStepTitle(step, event);
          return (
            <li key={step.seq}>
              <button
                type="button"
                className={isCurrent ? "timeline-step current" : "timeline-step"}
                aria-current={isCurrent ? "step" : undefined}
                onClick={() => onSelectStep(step.seq)}
                title={title}
              >
                <span className="timeline-year">{step.display_year}年</span>
                <span className="timeline-title">{shortTimelineTitle(title)}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
