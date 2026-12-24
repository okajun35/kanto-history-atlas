import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import SceneProfileZoomDialog from "../../components/atlas/SceneProfileZoomDialog";
import type { SceneBeatProfile } from "../seed/schema";

function beatProfile(index: number, totalLengthM: number): SceneBeatProfile {
  return {
    profile_slug: `test-profile-${index}`,
    title: `第${index + 1}の断面`,
    start_label: "西",
    end_label: "東",
    units: [
      {
        side: "attacker",
        name: `部隊${index + 1}`,
        strength: "1万余騎",
        state: "fighting",
        d_m: Math.min(100, totalLengthM),
      },
    ],
    battles: [{ d_m: Math.min(150, totalLengthM), label: `戦闘${index + 1}` }],
  };
}

function terrainProfile(index: number, totalLengthM: number) {
  return {
    slug: `test-profile-${index}`,
    samples: [
      { d_m: 0, elev_m: 10 },
      { d_m: totalLengthM / 2, elev_m: 25 },
      { d_m: totalLengthM, elev_m: 8 },
    ],
    statistics: { total_length_m: totalLengthM },
  };
}

const lengths = [300, 1112, 2145];
const definitions = lengths.map((length, index) => beatProfile(index, length));
const profiles = lengths.map((length, index) => terrainProfile(index, length));

function renderZoom(activeIndex = 0, definitionsForRender = definitions): string {
  return renderToStaticMarkup(
    createElement(SceneProfileZoomDialog, {
      definitions: definitionsForRender,
      profiles,
      yDomain: [0, 80],
      activeIndex,
      onNavigate: () => undefined,
      onClose: () => undefined,
    }),
  );
}

function buttonAttributes(html: string, label: string): string {
  return html.match(new RegExp(`<button([^>]*)>${label}<\\/button>`))?.[1] ?? "";
}

describe("SceneProfileZoomDialog", () => {
  it("dialog の role・aria-modal・グラフのタイトルによる aria-labelledby を出す", () => {
    const html = renderZoom(0);
    const labelledby = html.match(/aria-labelledby="([^"]+)"/)?.[1] ?? "";

    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain('data-scene-profile-zoom-dialog="true"');
    expect(labelledby).not.toBe("");
    expect(html).toContain(`id="${labelledby}"`);
    expect(html).toContain("高さで見る（想定図）");
    expect(html).toContain("第1の断面");
  });

  it("大きいSVG・距離目盛り・全長・注記・そのグラフだけの読み上げを出す", () => {
    const html = renderZoom(0);

    expect(html).toContain('viewBox="0 0 1000 400"');
    expect(html).toContain("scene-profile-chart--zoom");
    expect(html).toContain("全長 約300 m");
    expect(html).toContain("100 m");
    expect(html).toContain("200 m");
    expect(html).toContain("300 m");
    expect(html).toContain("部隊の位置と高さは想定です。地形は現代の数値標高モデル（国土地理院）で、高さを強調して描いています。切通の道は後の時代に掘り下げられた所があり、浜や崖も地震などで変わっています。当時の高さとは同じではありません。");
    expect(html).toContain("第1の断面: 攻め手 部隊1 1万余騎 戦う");
    expect(html).toContain("戦闘 戦闘1");
    expect(html).not.toContain("第2の断面: 攻め手");
    expect(html).toContain("横にスクロールできます");
    expect(html).toContain(">閉じる</button>");
  });

  it("断面が複数あるとき前後の断面ボタンと件数を出し、端では無効にする", () => {
    const first = renderZoom(0);
    expect(first).toContain("1 / 3");
    expect(buttonAttributes(first, "← 前の断面")).toContain("disabled");
    expect(buttonAttributes(first, "次の断面 →")).not.toContain("disabled");

    const middle = renderZoom(1);
    expect(middle).toContain("2 / 3");
    expect(buttonAttributes(middle, "← 前の断面")).not.toContain("disabled");
    expect(buttonAttributes(middle, "次の断面 →")).not.toContain("disabled");
    expect(middle).toContain("1.1 km");

    const last = renderZoom(2);
    expect(last).toContain("3 / 3");
    expect(buttonAttributes(last, "← 前の断面")).not.toContain("disabled");
    expect(buttonAttributes(last, "次の断面 →")).toContain("disabled");
    expect(last).toContain("2.1 km");
  });

  it("断面が1枚だけのとき前後の断面ボタンを出さない", () => {
    const html = renderZoom(0, [definitions[0]]);

    expect(html).not.toContain("前の断面");
    expect(html).not.toContain("次の断面");
    expect(html).not.toContain("1 / 1");
  });
});
