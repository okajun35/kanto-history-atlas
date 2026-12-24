import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import SceneProfilesPanel from "../../components/atlas/SceneProfilesPanel";
import type { SceneBeatProfile } from "../seed/schema";

const beatProfile: SceneBeatProfile = {
  profile_slug: "test-profile",
  title: "検証の断面",
  start_label: "西",
  end_label: "東",
  units: [
    {
      side: "attacker",
      name: "検証の部隊",
      strength: "1万余騎",
      state: "fighting",
      d_m: 100,
    },
  ],
  battles: [{ d_m: 150, label: "検証の戦闘" }],
  ranges: [{ start_d_m: 50, end_d_m: 180, label: "検証の低地" }],
};

const terrainProfile = {
  slug: "test-profile",
  samples: [
    { d_m: 0, elev_m: 10 },
    { d_m: 100, elev_m: 20 },
    { d_m: 150, elev_m: 24 },
    { d_m: 300, elev_m: 8 },
  ],
  statistics: { total_length_m: 300 },
};

function renderPanel(definitions = [beatProfile], loadState: "loading" | "ready" | "error" = "ready"): string {
  return renderToStaticMarkup(
    createElement(SceneProfilesPanel, {
      definitions,
      profiles: loadState === "ready" ? [terrainProfile] : [],
      loadState,
      errorMessage: loadState === "error" ? "network error" : null,
    }),
  );
}

describe("SceneProfilesPanel", () => {
  it("profiles のあるコマで断面パネル・部隊・戦闘・範囲・注記を描く", () => {
    const html = renderPanel();

    expect(html).toContain("高さで見る（想定図）");
    expect(html).toContain("検証の断面");
    expect(html).toContain("全長 約300 m");
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain("西");
    expect(html).toContain("東");
    expect(html).toContain("検証の部隊");
    expect(html).toContain("1万余騎");
    expect(html).toContain("約20 m");
    expect(html).toContain("検証の戦闘");
    expect(html).toContain("検証の低地");
    expect(html).toContain("部隊の位置と高さは想定です。地形は現代の数値標高モデル（国土地理院）で、高さを強調して描いています。切通の道は後の時代に掘り下げられた所があり、浜や崖も地震などで変わっています。当時の高さとは同じではありません。");
    expect(html).toContain("攻め手 検証の部隊 1万余騎 戦う 約20 m");
    expect(html).toContain("sr-only");
  });


  it("各グラフにアクセシブルな名前の拡大ボタンとクリックできるSVGを出す", () => {
    const html = renderPanel();

    expect(html).toContain('aria-label="検証の断面を拡大"');
    expect(html).toContain('data-scene-profile-zoom-key="test-profile"');
    expect(html).toContain(">拡大</button>");
    expect(html).toContain("scene-profile-chart--clickable");
    expect(html).not.toContain('role="button"');
  });

  it("profiles の無いコマでは何も描かない", () => {
    expect(renderPanel([])).toBe("");
  });

  it("失敗したらシーン全体を止めずに断面だけのエラーを出す", () => {
    const html = renderPanel([beatProfile], "error");
    expect(html).toContain("断面を読み込めませんでした");
    expect(html).toContain("検証の断面");
  });

  it("読み込み中は枠だけを出す", () => {
    const html = renderPanel([beatProfile], "loading");
    expect(html).toContain("scene-profile-chart-loading");
    expect(html).not.toContain("network error");
  });

  it("一部だけ読み込み済みなら、その断面は灰色の枠にせず未読込の断面だけ枠を出す", () => {
    const secondDefinition: SceneBeatProfile = { ...beatProfile, profile_slug: "second-profile", title: "二つ目の断面" };
    const html = renderToStaticMarkup(
      createElement(SceneProfilesPanel, {
        definitions: [beatProfile, secondDefinition],
        profiles: [terrainProfile],
        loadState: "loading",
        errorMessage: null,
      }),
    );

    expect(html).toContain("scene-profile-chart");
    expect(html).toContain("検証の部隊");
    expect((html.match(/scene-profile-chart-loading/g) ?? [])).toHaveLength(1);
    expect(html).toContain("二つ目の断面");
  });
});
