import type { FormEventHandler } from "react";

import { microphoneMessage, type MicrophoneState } from "@/hooks/useSpeechRecognition";

interface CommandFormProps {
  commandText: string;
  microphoneState: MicrophoneState;
  microphoneDisabled: boolean;
  onCommandTextChange(value: string): void;
  onStartRecognition(): void;
  onSubmit: FormEventHandler<HTMLFormElement>;
}

export default function CommandForm({
  commandText,
  microphoneState,
  microphoneDisabled,
  onCommandTextChange,
  onStartRecognition,
  onSubmit,
}: CommandFormProps) {
  return (
    <form className="command-form" onSubmit={onSubmit}>
      <label htmlFor="command-input">音声・テキスト操作</label>
      <div className="command-input-row">
        <input
          id="command-input"
          type="text"
          value={commandText}
          onChange={(event) => onCommandTextChange(event.target.value)}
          placeholder="例: 久里浜を見せて"
        />
        <button
          type="button"
          className="microphone-button"
          onClick={onStartRecognition}
          disabled={microphoneDisabled}
          aria-label="音声認識を開始"
          title={microphoneMessage(microphoneState)}
        >
          {microphoneState === "listening" ? "聞き取り中" : "マイク"}
        </button>
      </div>
      <p className="microphone-status">{microphoneMessage(microphoneState)}</p>
      <div className="command-actions">
        <button type="submit">送信</button>
      </div>
    </form>
  );
}
