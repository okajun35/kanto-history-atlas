"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

type SpeechRecognitionInstance = EventTarget & {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: Event & { results: SpeechRecognitionResultList }) => void) | null;
  onerror: ((event: Event & { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

type SpeechWindow = Window & {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
};

export type MicrophoneState = "ready" | "listening" | "unsupported" | "denied" | "error";

function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | undefined {
  if (typeof window === "undefined") return undefined;
  const speechWindow = window as SpeechWindow;
  return speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
}

function speechSupportSnapshot(): boolean {
  return getSpeechRecognitionConstructor() !== undefined;
}

function speechSupportServerSnapshot(): boolean {
  return false;
}

function noopSubscribe(): () => void {
  return () => {};
}

export function microphoneMessage(state: MicrophoneState): string {
  if (state === "unsupported") return "このブラウザは音声認識に対応していません。テキスト入力を使えます。";
  if (state === "denied") return "マイクの利用が許可されていません。ブラウザの設定を確認してください。";
  if (state === "error") return "音声認識でエラーが発生しました。もう一度試すか、テキスト入力を使ってください。";
  if (state === "listening") return "音声を認識しています。認識結果は送信前に確認できます。";
  return "音声認識はブラウザの機能を使います。認識結果は送信前に確認できます。";
}

export function useSpeechRecognition(onTranscript: (transcript: string) => void) {
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const onTranscriptRef = useRef(onTranscript);
  const [microphoneState, setMicrophoneState] = useState<MicrophoneState>("ready");
  const speechSupported = useSyncExternalStore(noopSubscribe, speechSupportSnapshot, speechSupportServerSnapshot);

  useEffect(() => {
    onTranscriptRef.current = onTranscript;
  }, [onTranscript]);

  useEffect(() => {
    return () => recognitionRef.current?.abort();
  }, []);

  const startRecognition = useCallback(() => {
    const Recognition = getSpeechRecognitionConstructor();
    if (!Recognition) {
      setMicrophoneState("unsupported");
      return;
    }

    recognitionRef.current?.abort();
    const recognition = new Recognition();
    recognitionRef.current = recognition;
    recognition.lang = "ja-JP";
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const transcript = Array.from({ length: event.results.length }, (_, index) => event.results[index][0].transcript).join("");
      if (transcript) onTranscriptRef.current(transcript);
    };
    recognition.onerror = (event) => {
      setMicrophoneState(event.error === "not-allowed" || event.error === "service-not-allowed" ? "denied" : "error");
    };
    recognition.onend = () => {
      setMicrophoneState((current) => (current === "listening" ? "ready" : current));
    };

    try {
      recognition.start();
      setMicrophoneState("listening");
    } catch {
      setMicrophoneState("error");
    }
  }, []);

  return {
    speechSupported,
    microphoneState,
    startRecognition,
  };
}
