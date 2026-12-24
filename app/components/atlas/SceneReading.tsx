"use client";

import { useRef } from "react";

import type { SceneBeatReading, SourceSeed } from "@/lib/seed/schema";

interface SceneReadingProps {
  reading: SceneBeatReading;
  sources: readonly SourceSeed[];
  open: boolean;
  onToggle(): void;
  contentId: string;
}

export function sceneReadingScrollBehavior(prefersReducedMotion: boolean): ScrollBehavior {
  return prefersReducedMotion ? "auto" : "smooth";
}

export default function SceneReading({ reading, sources, open, onToggle, contentId }: SceneReadingProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const sourcesBySlug = new Map(sources.map((source) => [source.slug, source]));
  const sourceTitles = reading.source_slugs.map((sourceSlug) => sourcesBySlug.get(sourceSlug)?.title ?? sourceSlug).join("、");

  const scrollIntoCaptionView = () => {
    const prefersReducedMotion =
      typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    rootRef.current?.scrollIntoView({
      block: "nearest",
      inline: "nearest",
      behavior: sceneReadingScrollBehavior(prefersReducedMotion),
    });
  };

  const handleToggle = () => {
    onToggle();
    if (!open) window.setTimeout(scrollIntoCaptionView, 0);
  };

  return (
    <div ref={rootRef} className="scene-reading">
      <button
        type="button"
        className="scene-reading-toggle"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={handleToggle}
      >
        <span>高さの読み（解釈）</span>
        <span className="scene-reading-toggle-icon" aria-hidden="true" />
      </button>
      <div id={contentId} className="scene-reading-body" hidden={!open} data-scene-reading-body="true">
        <p className="scene-caption-claim-type scene-reading-badge">解釈</p>
        <p className="scene-reading-text">{reading.text}</p>
        <p className="scene-caption-sources scene-reading-sources">出典: {sourceTitles}</p>
      </div>
    </div>
  );
}
