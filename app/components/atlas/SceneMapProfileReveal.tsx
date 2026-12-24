"use client";

import { useState } from "react";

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
}: SceneMapProfileRevealProps) {
  const [selection, setSelection] = useState<SceneMapProfileRevealSelection>({ beatKey, open: initialOpen });
  const open = sceneMapProfileRevealOpen(selection, beatKey);

  return (
    <>
      <button
        type="button"
        className="scene-map-profile-reveal-button"
        aria-expanded={open}
        onClick={() => setSelection({ beatKey, open: !open })}
      >
        断面を見る
      </button>
      {open ? (
        <SceneProfilesPanel beatKey={beatKey} definitions={definitions} profiles={profiles} loadState={loadState} errorMessage={errorMessage} />
      ) : null}
    </>
  );
}
