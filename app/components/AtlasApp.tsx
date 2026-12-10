"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Map as MapLibreMap, NavigationControl, setWorkerUrl } from "maplibre-gl";
import type { StyleSpecification } from "@maplibre/maplibre-gl-style-spec";

import { parseTextToCommands } from "@/lib/commandParser";
import { LAYER_IDS, MapController, type CameraPreset, type LayerId } from "@/lib/mapCommands";

const KANTO_BOUNDS: [[number, number], [number, number]] = [
  [138.9, 34.8],
  [140.9, 36.6],
];

const CAMERA_POSITIONS: Record<CameraPreset, { center: [number, number]; zoom: number }> = {
  "tokyo-bay": { center: [139.75, 35.4], zoom: 9 },
  kanto: { center: [139.9, 35.7], zoom: 7 },
};

const MAP_LAYER_IDS: Record<LayerId, string[]> = {
  hillshade: ["hillshade"],
  "edo-coast": ["edo-coast-line"],
  "edo-roads": ["edo-roads-line", "edo-roads-label"],
};

const LAYER_LABELS: Record<LayerId, string> = {
  hillshade: "陰影起伏",
  "edo-coast": "江戸末期の海岸線",
  "edo-roads": "江戸の主要街道",
};

const ATTRIBUTIONS = [
  '<a href="https://maps.gsi.go.jp/development/ichiran.html">地理院タイル</a>',
  '『江戸末期海岸線／水域データセット』（ROIS-DS人文学オープンデータ共同利用センター作成）<a href="https://doi.org/10.20676/00000453">doi:10.20676/00000453</a>',
  '『江戸主要街道データセット』（ROIS-DS人文学オープンデータ共同利用センター作成）<a href="https://doi.org/10.20676/00000452">doi:10.20676/00000452</a>',
];

const INITIAL_LAYERS: Record<LayerId, boolean> = {
  hillshade: true,
  "edo-coast": true,
  "edo-roads": true,
};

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

type MicrophoneState = "ready" | "listening" | "unsupported" | "denied" | "error";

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

function createMapStyle(): StyleSpecification {
  return {
    version: 8,
    glyphs: "https://maps.gsi.go.jp/xyz/noto-jp/{fontstack}/{range}.pbf",
    sources: {
      "gsi-pale": {
        type: "raster",
        tiles: ["https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png"],
        tileSize: 256,
        maxzoom: 18,
      },
      "gsi-hillshade": {
        type: "raster",
        tiles: ["https://cyberjapandata.gsi.go.jp/xyz/hillshademap/{z}/{x}/{y}.png"],
        tileSize: 256,
        maxzoom: 16,
      },
      "edo-coast": {
        type: "geojson",
        data: "/data/edo-coast.geojson",
      },
      "edo-roads": {
        type: "geojson",
        data: "/data/edo-roads.geojson",
      },
    },
    layers: [
      {
        id: "gsi-pale-layer",
        type: "raster",
        source: "gsi-pale",
      },
      {
        id: "hillshade",
        type: "raster",
        source: "gsi-hillshade",
        paint: { "raster-opacity": 0.32 },
      },
      {
        id: "edo-coast-line",
        type: "line",
        source: "edo-coast",
        paint: {
          "line-color": "#a46b2d",
          "line-width": ["interpolate", ["linear"], ["zoom"], 7, 1.2, 12, 3],
          "line-opacity": 0.9,
        },
      },
      {
        id: "edo-roads-line",
        type: "line",
        source: "edo-roads",
        paint: {
          "line-color": "#245b4e",
          "line-width": ["interpolate", ["linear"], ["zoom"], 7, 1.4, 12, 3.2],
          "line-opacity": 0.9,
        },
      },
      {
        id: "edo-roads-label",
        type: "symbol",
        source: "edo-roads",
        minzoom: 9.5,
        layout: {
          "symbol-placement": "line",
          "text-field": ["get", "name"],
          "text-font": ["NotoSansCJKjp-Regular"],
          "text-size": 12,
          "text-max-angle": 35,
        },
        paint: {
          "text-color": "#173f36",
          "text-halo-color": "#fffefa",
          "text-halo-width": 1.4,
        },
      },
    ],
  };
}

function microphoneMessage(state: MicrophoneState): string {
  if (state === "unsupported") return "このブラウザは音声認識に対応していません。テキスト入力を使ってください。";
  if (state === "denied") return "マイクの利用が拒否されました。テキスト入力を使ってください。";
  if (state === "error") return "音声認識でエラーが発生しました。テキスト入力を使ってください。";
  if (state === "listening") return "音声を認識しています。認識結果は送信前に確認できます。";
  return "音声認識はブラウザの機能を使います。認識結果は送信前に確認できます。";
}

export default function AtlasApp() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [layers, setLayers] = useState<Record<LayerId, boolean>>(INITIAL_LAYERS);
  const [commandText, setCommandText] = useState("");
  const [feedback, setFeedback] = useState("テキストまたは音声で地図を操作できます。");
  const [microphoneState, setMicrophoneState] = useState<MicrophoneState>("ready");

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // The bundler moves maplibre-gl.mjs, so point MapLibre at the worker copied to public/ (scripts/copy-maplibre-worker.mjs).
    setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");
    const map = new MapLibreMap({
      container,
      style: createMapStyle(),
      center: CAMERA_POSITIONS["tokyo-bay"].center,
      zoom: CAMERA_POSITIONS["tokyo-bay"].zoom,
      minZoom: 7,
      maxBounds: KANTO_BOUNDS,
      attributionControl: {
        compact: false,
        customAttribution: ATTRIBUTIONS,
      },
    });
    mapRef.current = map;
    map.addControl(new NavigationControl({ visualizePitch: true }), "top-right");
    map.on("load", () => setMapReady(true));

    return () => {
      setMapReady(false);
      mapRef.current = null;
      map.remove();
    };
  }, []);

  useEffect(() => {
    if (!mapReady || !mapRef.current) return;
    for (const layerId of LAYER_IDS) {
      for (const mapLayerId of MAP_LAYER_IDS[layerId]) {
        mapRef.current.setLayoutProperty(mapLayerId, "visibility", layers[layerId] ? "visible" : "none");
      }
    }
  }, [layers, mapReady]);

  const speechSupported = useSyncExternalStore(noopSubscribe, speechSupportSnapshot, speechSupportServerSnapshot);

  useEffect(() => {
    return () => recognitionRef.current?.abort();
  }, []);

  function updateLayer(layerId: LayerId, enabled: boolean) {
    setLayers((current) => ({ ...current, [layerId]: enabled }));
  }

  function startRecognition() {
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
      if (transcript) {
        setCommandText(transcript);
        setFeedback("音声認識の結果を入力欄に入れました。内容を確認して送信してください。");
      }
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
  }

  function submitCommand(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = parseTextToCommands(commandText);
    if (!parsed.matched) {
      setFeedback(parsed.message ?? "コマンドに変換できませんでした。");
      return;
    }

    const controller = new MapController({
      setLayers(layerIds, enabled) {
        setLayers((current) => {
          const next = { ...current };
          for (const layerId of layerIds) next[layerId] = enabled;
          return next;
        });
      },
      flyToPreset(preset) {
        const position = CAMERA_POSITIONS[preset];
        mapRef.current?.flyTo({
          center: position.center,
          zoom: position.zoom,
          duration: 1400,
          essential: true,
        });
      },
    });
    const failures = parsed.commands
      .map((command) => controller.execute(command))
      .filter((result) => result.status === "rejected");

    if (failures.length > 0) {
      const reason = failures[0].status === "rejected" ? failures[0].reason : "コマンドを拒否しました。";
      setFeedback(`コマンドを実行できませんでした: ${reason}`);
    } else {
      setFeedback(`${parsed.commands.length} 件のコマンドを実行しました。`);
    }
  }

  const effectiveMicrophoneState: MicrophoneState = speechSupported ? microphoneState : "unsupported";
  const microphoneDisabled = effectiveMicrophoneState !== "ready" && effectiveMicrophoneState !== "listening";

  return (
    <main className="atlas-shell">
      <div ref={containerRef} className="map-container" aria-label="関東の歴史地図" />
      <section className="control-panel" aria-labelledby="atlas-title">
        <div>
          <p className="eyebrow">Phase 0 技術検証</p>
          <h1 id="atlas-title">Kanto History Atlas</h1>
          <p className="notice">海岸線と街道は江戸時代末期のデータ、背景は現代の地図です。</p>
        </div>

        <fieldset className="layer-controls">
          <legend>レイヤー</legend>
          {LAYER_IDS.map((layerId) => (
            <label key={layerId}>
              <input
                type="checkbox"
                checked={layers[layerId]}
                onChange={(event) => updateLayer(layerId, event.target.checked)}
              />
              {LAYER_LABELS[layerId]}
            </label>
          ))}
        </fieldset>

        <form className="command-form" onSubmit={submitCommand}>
          <label htmlFor="command-input">音声・テキスト操作</label>
          <div className="command-input-row">
            <input
              id="command-input"
              type="text"
              value={commandText}
              onChange={(event) => setCommandText(event.target.value)}
              placeholder="例: 海岸線を消して"
            />
            <button
              type="button"
              className="microphone-button"
              onClick={startRecognition}
              disabled={microphoneDisabled}
              aria-label="音声認識を開始"
              title={microphoneMessage(effectiveMicrophoneState)}
            >
              {effectiveMicrophoneState === "listening" ? "聞き取り中" : "マイク"}
            </button>
          </div>
          <p className="microphone-status">{microphoneMessage(effectiveMicrophoneState)}</p>
          <div className="command-actions">
            <button type="submit">送信</button>
          </div>
        </form>

        <p className="feedback" role="status">
          {feedback}
        </p>
        {!mapReady && <p className="loading">地図を読み込んでいます…</p>}
      </section>
    </main>
  );
}
