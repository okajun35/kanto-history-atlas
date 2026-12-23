"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

import {
  buildSceneProfileA11yText,
  buildSceneProfileChartModel,
  formatSceneProfileDistance,
  type SceneProfileElevationProfile,
} from "../../lib/sceneProfiles";
import type { SceneBeatProfile } from "../../lib/seed/schema";
import SceneProfileChart from "./SceneProfileChart";

export const SCENE_PROFILE_ZOOM_CHART_WIDTH = 1000;
export const SCENE_PROFILE_ZOOM_CHART_HEIGHT = 400;
export const SCENE_PROFILE_ZOOM_FONT_SCALE = 1.45;

interface SceneProfileZoomDialogProps {
  definitions: readonly SceneBeatProfile[];
  profiles: readonly SceneProfileElevationProfile[];
  yDomain: readonly [number, number];
  activeIndex: number;
  onNavigate(direction: -1 | 1): void;
  onClose(): void;
}

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

export default function SceneProfileZoomDialog({
  definitions,
  profiles,
  yDomain,
  activeIndex,
  onNavigate,
  onClose,
}: SceneProfileZoomDialogProps) {
  const reactId = useId();
  const titleId = `${reactId}-scene-profile-zoom-title`;
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const [portalTarget] = useState<HTMLElement | null>(() => (typeof document === "undefined" ? null : document.body));

  const activeDefinition = definitions[activeIndex] ?? null;
  const activeProfile = useMemo(() => {
    if (!activeDefinition) return null;
    return profiles.find((profile) => profile.slug === activeDefinition.profile_slug) ?? null;
  }, [activeDefinition, profiles]);
  const model = useMemo(() => {
    if (!activeDefinition || !activeProfile) return null;
    return buildSceneProfileChartModel(
      activeDefinition,
      activeProfile,
      yDomain,
      SCENE_PROFILE_ZOOM_CHART_WIDTH,
      SCENE_PROFILE_ZOOM_CHART_HEIGHT,
      { fontScale: SCENE_PROFILE_ZOOM_FONT_SCALE },
    );
  }, [activeDefinition, activeProfile, yDomain]);
  const a11yText = useMemo(() => {
    if (!activeDefinition || !activeProfile) return null;
    return buildSceneProfileA11yText(activeDefinition, activeProfile);
  }, [activeDefinition, activeProfile]);


  useEffect(() => {
    closeButtonRef.current?.focus();
  }, [portalTarget]);

  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        onClose();
        return;
      }
      if (event.key !== "Tab") return;
      const dialog = dialogRef.current;
      if (!dialog) return;
      const focusableElements = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
        (element) => element.getAttribute("aria-hidden") !== "true",
      );
      if (focusableElements.length === 0) return;
      const first = focusableElements[0];
      const last = focusableElements[focusableElements.length - 1];
      const activeElement = document.activeElement;
      const focusIsInside = activeElement !== null && dialog.contains(activeElement);
      if (event.shiftKey && (!focusIsInside || activeElement === first)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (!focusIsInside || activeElement === last)) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [onClose]);

  if (!activeDefinition || !activeProfile || !model) return null;

  const content = (
    <div
      className="scene-profile-zoom-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="scene-profile-zoom-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        data-scene-profile-zoom-dialog="true"
      >
        <div className="scene-profile-zoom-header">
          <div className="scene-profile-zoom-heading">
            <h2>高さで見る（想定図）</h2>
            <h3 id={titleId}>{activeDefinition.title}</h3>
            <p>全長 {formatSceneProfileDistance(model.totalLengthM)}</p>
          </div>
          <button ref={closeButtonRef} type="button" className="scene-profile-zoom-close" onClick={onClose}>
            閉じる
          </button>
        </div>
        <div className="scene-profile-zoom-chart-scroll" role="region" aria-labelledby={titleId} tabIndex={0}>
          <SceneProfileChart model={model} showDistanceTicks />
        </div>
        <p className="scene-profile-zoom-scroll-hint">横にスクロールできます</p>
        {definitions.length > 1 ? (
          <div className="scene-profile-zoom-nav">
            <button type="button" disabled={activeIndex === 0} onClick={() => onNavigate(-1)}>
              ← 前の断面
            </button>
            <span className="scene-profile-zoom-position" aria-live="polite">
              {activeIndex + 1} / {definitions.length}
            </span>
            <button type="button" disabled={activeIndex === definitions.length - 1} onClick={() => onNavigate(1)}>
              次の断面 →
            </button>
          </div>
        ) : null}
        <p className="scene-profile-note">部隊の位置と高さは想定です。地形は現代の数値標高モデル（国土地理院）で、高さを強調して描いています。</p>
        {a11yText ? (
          <ul className="sr-only">
            <li>{a11yText}</li>
          </ul>
        ) : null}
      </div>
    </div>
  );

  return portalTarget ? createPortal(content, portalTarget) : content;
}
