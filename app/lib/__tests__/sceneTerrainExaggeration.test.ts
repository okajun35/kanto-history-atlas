import { describe, expect, it } from "vitest";

import {
  closeSceneTerrainExaggeration,
  markSceneTerrainExaggerationUserChanged,
  openSceneTerrainExaggeration,
} from "../sceneTerrainExaggeration";

describe("scene terrain exaggeration", () => {
  it("シーンを開くと高さ強調を 2.5 にし、閉じると開く前の値へ戻す", () => {
    const opened = openSceneTerrainExaggeration(1.5);
    expect(opened.exaggeration).toBe(2.5);
    expect(closeSceneTerrainExaggeration(opened.session, opened.exaggeration)).toBe(1.5);
  });

  it("開く前の値が 1 や 3 でもその値へ戻す", () => {
    expect(closeSceneTerrainExaggeration(openSceneTerrainExaggeration(1).session, 2.5)).toBe(1);
    expect(closeSceneTerrainExaggeration(openSceneTerrainExaggeration(3).session, 2.5)).toBe(3);
  });

  it("シーン中に利用者が変えた場合は、閉じても利用者の値を残す", () => {
    const opened = openSceneTerrainExaggeration(1.5);
    const changed = markSceneTerrainExaggerationUserChanged(opened.session);
    expect(closeSceneTerrainExaggeration(changed, 2)).toBe(2);
    expect(closeSceneTerrainExaggeration(changed, 3)).toBe(3);
  });
});
