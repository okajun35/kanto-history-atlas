export const SCENE_TERRAIN_EXAGGERATION = 2.5;

export interface SceneTerrainExaggerationSession {
  baselineExaggeration: number;
  userChanged: boolean;
}

export function openSceneTerrainExaggeration(currentExaggeration: number): {
  session: SceneTerrainExaggerationSession;
  exaggeration: number;
} {
  return {
    session: { baselineExaggeration: currentExaggeration, userChanged: false },
    exaggeration: SCENE_TERRAIN_EXAGGERATION,
  };
}

export function markSceneTerrainExaggerationUserChanged(
  session: SceneTerrainExaggerationSession,
): SceneTerrainExaggerationSession {
  return { ...session, userChanged: true };
}

export function closeSceneTerrainExaggeration(
  session: SceneTerrainExaggerationSession,
  currentExaggeration: number,
): number {
  return session.userChanged ? currentExaggeration : session.baselineExaggeration;
}
