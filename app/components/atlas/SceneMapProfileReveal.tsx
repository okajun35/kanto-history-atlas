"use client";

import { useEffect, useState } from "react";

import type { SceneBeatProfile } from "@/lib/seed/schema";
import type { SceneProfileElevationProfile } from "@/lib/sceneProfiles";
import SceneProfilesPanel, { type SceneProfilesLoadState } from "./SceneProfilesPanel";

interface SceneMapProfileRevealSelection {
  beatKey: string;
  open: boolean;
}

interface SceneMapProfileRevealProps {
  beatKey: string;
  definitions: readonly SceneBeatProfile[];
  profiles: readonly SceneProfileElevationProfile[];
  loadState: SceneProfilesLoadState;
  errorMessage: string | null;
  initialOpen?: boolean;
  onOpenChange?(open: boolean): void;
}

export function sceneMapProfileRevealOpen(selection: SceneMapProfileRevealSelection, beatKey: string): boolean {
  return selection.beatKey === beatKey && selection.open;
}

export default function SceneMapProfileReveal({
  beatKey,
  definitions,
  profiles,
  loadState,
  errorMessage,
  initialOpen = false,
  onOpenChange,
}: SceneMapProfileRevealProps) {
  const [selection, setSelection] = useState<SceneMapProfileRevealSelection>({ beatKey, open: initialOpen });
  const open = sceneMapProfileRevealOpen(selection, beatKey);

  useEffect(() => {
    return () => onOpenChange?.(false);
  }, [beatKey, onOpenChange]);

  return (
    <>
      <button
        type="button"
        className="scene-map-profile-reveal-button"
        aria-expanded={open}
        onClick={() => {
          const nextOpen = !open;
          setSelection({ beatKey, open: nextOpen });
          onOpenChange?.(nextOpen);
        }}
      >
        断面を見る
      </button>
      {open ? (
        <SceneProfilesPanel beatKey={beatKey} definitions={definitions} profiles={profiles} loadState={loadState} errorMessage={errorMessage} />
      ) : null}
    </>
  );
}
