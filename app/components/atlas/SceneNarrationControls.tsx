"use client";

import type { SceneNarrationPlaybackState } from "@/lib/sceneNarration";

export interface SceneNarrationControlsProps {
  enabled: boolean;
  autoAdvance: boolean;
  playbackState: SceneNarrationPlaybackState;
  playbackStateBeatIndex?: number | null;
  errorMessage: string | null;
  onToggleNarration(): void;
  onToggleAutoAdvance(): void;
}

export default function SceneNarrationControls({
  enabled,
  autoAdvance,
  playbackState,
  errorMessage,
  onToggleNarration,
  onToggleAutoAdvance,
}: SceneNarrationControlsProps) {
  return (
    <div className="scene-narration-controls">
      <div className="scene-narration-buttons">
        <button type="button" className="scene-narration-toggle" aria-pressed={enabled} onClick={onToggleNarration}>
          {enabled && playbackState === "playing" ? (
            <>
              <span className="scene-narration-playing-indicator" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
              <span>読み上げ中</span>
            </>
          ) : (
            "読み上げ"
          )}
        </button>
        <button type="button" className="scene-narration-toggle" aria-pressed={autoAdvance} onClick={onToggleAutoAdvance}>
          自動で進む
        </button>
      </div>
      {errorMessage !== null ? <p className="scene-narration-error">{errorMessage}</p> : null}
    </div>
  );
}
