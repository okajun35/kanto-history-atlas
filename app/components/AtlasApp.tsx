"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Map as MapLibreMap, NavigationControl, setWorkerUrl } from "maplibre-gl";
import type { GeoJSONSource, MapLayerMouseEvent } from "maplibre-gl";
import type { FilterSpecification, StyleSpecification } from "@maplibre/maplibre-gl-style-spec";

import ScenarioPanel from "@/components/ScenarioPanel";
import Timeline from "@/components/Timeline";
import { parseTextToCommands } from "@/lib/commandParser";
import { LAYER_IDS, MapController, type CameraPreset, type LayerId } from "@/lib/mapCommands";
import { buildSitesFeatureCollection } from "@/lib/scenarioGeojson";
import { LOCATION_BASIS_LABELS, LOCATION_BASIS_SYMBOLS } from "@/lib/scenarioFormat";
import { ScenarioPlayer, type ScenarioPlaybackState } from "@/lib/scenarioPlayer";
import { validateSeedData } from "@/lib/seed/validate";
import type { SeedData, SiteSeed } from "@/lib/seed/schema";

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
  sites: ["sites-hit", "sites-selected", "sites-shape", "sites-label"],
};

const LAYER_LABELS: Record<LayerId, string> = {
  hillshade: "陰影起伏",
  "edo-coast": "江戸末期の海岸線",
  "edo-roads": "江戸の主要街道",
  sites: "史跡",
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
  sites: true,
};

const LOCATION_BASIS_ORDER: SiteSeed["location_basis"][] = [
  "original_site",
  "ruins",
  "monument",
  "reconstructed",
  "estimated",
];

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
type ScenarioLoadState = "loading" | "ready" | "error";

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

function subscribeReducedMotion(callback: () => void): () => void {
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

function reducedMotionSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function reducedMotionServerSnapshot(): boolean {
  return false;
}

function flyMapTo(
  map: MapLibreMap,
  center: [number, number],
  zoom: number,
  reducedMotion: boolean,
  duration = 1400,
): void {
  map.flyTo({
    center,
    zoom,
    duration: reducedMotion ? 0 : duration,
    essential: true,
  });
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
      sites: {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: [],
        },
        promoteId: "slug",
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
      {
        id: "sites-hit",
        type: "circle",
        source: "sites",
        paint: {
          "circle-radius": 17,
          "circle-color": "#000000",
          "circle-opacity": 0.01,
        },
      },
      {
        id: "sites-selected",
        type: "circle",
        source: "sites",
        filter: ["==", ["get", "slug"], ""],
        paint: {
          "circle-radius": 17,
          "circle-color": "rgba(255, 254, 250, 0.2)",
          "circle-stroke-color": "#c47f22",
          "circle-stroke-width": 3,
          "circle-stroke-opacity": 0.95,
        },
      },
      {
        id: "sites-shape",
        type: "symbol",
        source: "sites",
        layout: {
          "text-field": [
            "match",
            ["get", "location_basis"],
            "original_site",
            "●",
            "ruins",
            "◆",
            "monument",
            "▲",
            "reconstructed",
            "■",
            "estimated",
            "◎",
            "●",
          ],
          "text-font": ["NotoSansCJKjp-Regular"],
          "text-size": 18,
          "text-allow-overlap": true,
          "text-ignore-placement": true,
        },
        paint: {
          "text-color": [
            "match",
            ["get", "location_basis"],
            "original_site",
            "#1d5c50",
            "ruins",
            "#6f4a21",
            "monument",
            "#803f70",
            "reconstructed",
            "#315f8d",
            "estimated",
            "#67615a",
            "#1d5c50",
          ],
          "text-halo-color": "#fffefa",
          "text-halo-width": 1.8,
        },
      },
      {
        id: "sites-label",
        type: "symbol",
        source: "sites",
        minzoom: 9,
        layout: {
          "text-field": ["get", "name"],
          "text-font": ["NotoSansCJKjp-Regular"],
          "text-size": 11,
          "text-offset": [0, 1.25],
          "text-anchor": "top",
          "text-max-width": 9,
        },
        paint: {
          "text-color": "#24332f",
          "text-halo-color": "#fffefa",
          "text-halo-width": 1.5,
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
  const playerRef = useRef<ScenarioPlayer | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [layers, setLayers] = useState<Record<LayerId, boolean>>(INITIAL_LAYERS);
  const [scenario, setScenario] = useState<SeedData | null>(null);
  const [scenarioLoadState, setScenarioLoadState] = useState<ScenarioLoadState>("loading");
  const [playback, setPlayback] = useState<ScenarioPlaybackState | null>(null);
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
    const markMapReady = () => setMapReady(true);
    map.on("style.load", markMapReady);
    map.on("load", markMapReady);

    return () => {
      setMapReady(false);
      mapRef.current = null;
      map.remove();
    };
  }, []);

  useEffect(() => {
    const abortController = new AbortController();
    let cancelled = false;
    let player: ScenarioPlayer | null = null;

    async function loadScenario() {
      try {
        const response = await fetch("/data/scenarios/s06-black-ships.json", {
          signal: abortController.signal,
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const json: unknown = await response.json();
        const validation = validateSeedData(json);
        if (!validation.ok) {
          console.error("シナリオ JSON の検証に失敗しました", validation.errors);
          throw new Error("scenario validation failed");
        }
        if (cancelled) return;

        player = new ScenarioPlayer(validation.data, {
          onChange: (state) => {
            if (!cancelled) setPlayback(state);
          },
        });
        playerRef.current = player;
        setScenario(validation.data);
        setPlayback(player.getState());
        setScenarioLoadState("ready");
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        if (!cancelled) {
          console.error("シナリオを読み込めませんでした", error);
          setScenarioLoadState("error");
        }
      }
    }

    void loadScenario();

    return () => {
      cancelled = true;
      abortController.abort();
      playerRef.current = null;
      player?.dispose();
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

  useEffect(() => {
    if (!mapReady || !mapRef.current || !scenario) return;
    const source = mapRef.current.getSource("sites") as GeoJSONSource | undefined;
    source?.setData(buildSitesFeatureCollection(scenario.sites));
  }, [mapReady, scenario]);

  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map) return;

    const handleSiteClick = (event: MapLayerMouseEvent) => {
      const slug = event.features?.[0]?.properties?.slug;
      if (typeof slug === "string") playerRef.current?.selectSite(slug);
    };
    const showPointer = () => {
      map.getCanvas().style.cursor = "pointer";
    };
    const hidePointer = () => {
      map.getCanvas().style.cursor = "";
    };

    map.on("click", "sites-hit", handleSiteClick);
    map.on("mouseenter", "sites-hit", showPointer);
    map.on("mouseleave", "sites-hit", hidePointer);
    return () => {
      map.off("click", "sites-hit", handleSiteClick);
      map.off("mouseenter", "sites-hit", showPointer);
      map.off("mouseleave", "sites-hit", hidePointer);
    };
  }, [mapReady]);

  const speechSupported = useSyncExternalStore(noopSubscribe, speechSupportSnapshot, speechSupportServerSnapshot);
  const reducedMotion = useSyncExternalStore(subscribeReducedMotion, reducedMotionSnapshot, reducedMotionServerSnapshot);

  useEffect(() => {
    return () => recognitionRef.current?.abort();
  }, []);

  const selectedSiteSlug = playback?.selectedSiteSlug ?? null;
  useEffect(() => {
    if (!mapReady || !mapRef.current) return;
    const filter = ["==", ["get", "slug"], selectedSiteSlug ?? ""] as unknown as FilterSpecification;
    mapRef.current.setFilter("sites-selected", filter);
  }, [mapReady, selectedSiteSlug]);

  const currentStep = playback?.currentStep;
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map || !currentStep) return;
    flyMapTo(map, currentStep.camera.center, currentStep.camera.zoom, reducedMotion);
  }, [mapReady, currentStep, reducedMotion]);

  const commandValidationContext = useMemo(
    () =>
      scenario
        ? {
            stepSeqs: scenario.steps.map((step) => step.seq),
            siteSlugs: scenario.sites.map((site) => site.slug),
          }
        : {},
    [scenario],
  );

  function updateLayer(layerId: LayerId, enabled: boolean) {
    setLayers((current) => ({ ...current, [layerId]: enabled }));
  }

  function handlePlay() {
    const player = playerRef.current;
    if (!player || !playback) return;
    if (!playback.canNext && playback.stepCount > 1) {
      player.goToSeq(playback.steps[0].seq);
    }
    player.play();
  }

  function handlePlaybackAction(action: "play" | "pause" | "next" | "prev") {
    const player = playerRef.current;
    if (!player) return;
    if (action === "play") handlePlay();
    if (action === "pause") player.pause();
    if (action === "next") player.next();
    if (action === "prev") player.prev();
  }

  function focusSite(siteSlug: string) {
    const player = playerRef.current;
    const site = scenario?.sites.find((candidate) => candidate.slug === siteSlug);
    if (!player || !site || !player.selectSite(siteSlug)) return;
    if (mapRef.current) {
      flyMapTo(mapRef.current, [site.lon, site.lat], 14, reducedMotion, 1100);
    }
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
    const parsed = parseTextToCommands(commandText, { scenario: scenario ?? undefined });
    if (!parsed.matched) {
      setFeedback(parsed.message ?? "コマンドに変換できませんでした。");
      return;
    }

    const controller = new MapController(
      {
        setLayers(layerIds, enabled) {
          setLayers((current) => {
            const next = { ...current };
            for (const layerId of layerIds) next[layerId] = enabled;
            return next;
          });
        },
        flyToPreset(preset) {
          const position = CAMERA_POSITIONS[preset];
          if (mapRef.current) {
            flyMapTo(mapRef.current, position.center, position.zoom, reducedMotion);
          }
        },
        controlPlayback(action) {
          handlePlaybackAction(action);
        },
        selectStep(seq) {
          playerRef.current?.goToSeq(seq);
        },
        focusSite(siteSlug) {
          focusSite(siteSlug);
        },
      },
      commandValidationContext,
    );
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
          <p className="eyebrow">Phase 1-B S06</p>
          <h1 id="atlas-title">Kanto History Atlas</h1>
          <p className="notice">海岸線と街道は江戸時代末期のデータ、背景は現代の地図です。</p>
        </div>

        {scenario ? (
          <div className="scenario-heading">
            <p className="scenario-kicker">シナリオ</p>
            <h2>{scenario.scenario.title}</h2>
            <p>{scenario.scenario.summary}</p>
          </div>
        ) : (
          <p className="loading">
            {scenarioLoadState === "error" ? "シナリオを読み込めませんでした。" : "シナリオを読み込んでいます…"}
          </p>
        )}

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

        <div className="site-legend" aria-label="史跡の記号の凡例">
          <h2>史跡の記号</h2>
          <ul>
            {LOCATION_BASIS_ORDER.map((basis) => (
              <li key={basis}>
                <span className={`basis-symbol basis-${basis}`} aria-hidden="true">
                  {LOCATION_BASIS_SYMBOLS[basis]}
                </span>
                <span>{LOCATION_BASIS_LABELS[basis]}</span>
              </li>
            ))}
          </ul>
        </div>

        <form className="command-form" onSubmit={submitCommand}>
          <label htmlFor="command-input">音声・テキスト操作</label>
          <div className="command-input-row">
            <input
              id="command-input"
              type="text"
              value={commandText}
              onChange={(event) => setCommandText(event.target.value)}
              placeholder="例: 久里浜を見せて"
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

      {scenario && playback && (
        <ScenarioPanel
          scenario={scenario}
          playback={playback}
          onClearSiteSelection={() => playerRef.current?.clearSiteSelection()}
        />
      )}
      {playback && (
        <Timeline
          playback={playback}
          onPlay={handlePlay}
          onPause={() => playerRef.current?.pause()}
          onNext={() => playerRef.current?.next()}
          onPrev={() => playerRef.current?.prev()}
          onSelectStep={(seq) => playerRef.current?.goToSeq(seq)}
        />
      )}
    </main>
  );
}
