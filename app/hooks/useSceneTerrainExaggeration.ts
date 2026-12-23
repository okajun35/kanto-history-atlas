"use client";

import { useCallback, useState } from "react";

import {
  closeSceneTerrainExaggeration,
  markSceneTerrainExaggerationUserChanged,
  openSceneTerrainExaggeration,
  type SceneTerrainExaggerationSession,
} from "@/lib/sceneTerrainExaggeration";

interface SceneTerrainExaggerationState {
  value: number;
  sceneActive: boolean;
  session: SceneTerrainExaggerationSession | null;
}

function initialState(): SceneTerrainExaggerationState {
  return { value: 1.5, sceneActive: false, session: null };
}

export function useSceneTerrainExaggeration(sceneActive: boolean): [number, (value: number) => void] {
  const [state, setState] = useState<SceneTerrainExaggerationState>(initialState);

  if (sceneActive !== state.sceneActive) {
    setState((current) => {
      if (sceneActive) {
        const opened = openSceneTerrainExaggeration(current.value);
        return { value: opened.exaggeration, sceneActive: true, session: opened.session };
      }
      return {
        value: current.session ? closeSceneTerrainExaggeration(current.session, current.value) : current.value,
        sceneActive: false,
        session: null,
      };
    });
  }

  const setExaggeration = useCallback((value: number) => {
    setState((current) => ({
      ...current,
      value,
      session: current.session ? markSceneTerrainExaggerationUserChanged(current.session) : null,
    }));
  }, []);

  return [state.value, setExaggeration];
}
