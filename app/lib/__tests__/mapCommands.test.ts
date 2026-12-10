import { describe, expect, it, vi } from "vitest";

import { parseTextToCommands } from "../commandParser";
import { MapController, validateMapCommand } from "../mapCommands";

describe("parseTextToCommands", () => {
  it("海岸線の表示を set_layers コマンドに変換する", () => {
    expect(parseTextToCommands("海岸線を表示して")).toMatchObject({
      matched: true,
      commands: [
        {
          name: "set_layers",
          args: { layer_ids: ["edo-coast"], enabled: true },
        },
      ],
    });
  });

  it("海岸線を消す指示を enabled false に変換する", () => {
    const result = parseTextToCommands("海岸線を消して");
    expect(result.matched).toBe(true);
    expect(result.commands).toEqual([
      {
        name: "set_layers",
        args: { layer_ids: ["edo-coast"], enabled: false },
      },
    ]);
  });

  it("複数レイヤーを 1 つの set_layers コマンドにまとめる", () => {
    const result = parseTextToCommands("街道と海岸線を非表示にして");
    expect(result.commands).toEqual([
      {
        name: "set_layers",
        args: { layer_ids: ["edo-coast", "edo-roads"], enabled: false },
      },
    ]);
  });

  it("陰影と地形の語を hillshade レイヤーに対応づける", () => {
    expect(parseTextToCommands("陰影を出して").commands[0]).toEqual({
      name: "set_layers",
      args: { layer_ids: ["hillshade"], enabled: true },
    });
    expect(parseTextToCommands("地形を消して").commands[0]).toEqual({
      name: "set_layers",
      args: { layer_ids: ["hillshade"], enabled: false },
    });
  });

  it("東京湾と関東の指示をカメラプリセットに変換する", () => {
    expect(parseTextToCommands("東京湾を見せて").commands).toEqual([
      { name: "fly_to_preset", args: { preset: "tokyo-bay" } },
    ]);
    expect(parseTextToCommands("関東全体を表示して").commands).toEqual([
      { name: "fly_to_preset", args: { preset: "kanto" } },
    ]);
  });

  it("レイヤー操作とカメラ操作が混在する文字列を両方のコマンドに変換する", () => {
    const result = parseTextToCommands("海岸線を表示して東京湾へ移動");
    expect(result.commands).toEqual([
      {
        name: "set_layers",
        args: { layer_ids: ["edo-coast"], enabled: true },
      },
      { name: "fly_to_preset", args: { preset: "tokyo-bay" } },
    ]);
  });

  it("対応しない文字列では何も実行せず例を返す", () => {
    const result = parseTextToCommands("鎌倉時代の解説をして");
    expect(result.matched).toBe(false);
    expect(result.commands).toEqual([]);
    expect(result.message).toContain("海岸線を表示して");
    expect(result.message).toContain("東京湾を見せて");
  });
});

describe("validateMapCommand", () => {
  it("正しい set_layers コマンドを受理する", () => {
    const result = validateMapCommand({
      name: "set_layers",
      args: { layer_ids: ["hillshade", "edo-coast", "edo-roads"], enabled: true },
    });
    expect(result).toMatchObject({ ok: true });
  });

  it("正しい fly_to_preset コマンドを受理する", () => {
    expect(
      validateMapCommand({ name: "fly_to_preset", args: { preset: "kanto" } }),
    ).toMatchObject({ ok: true });
  });

  it("許可リストにないコマンド名を拒否する", () => {
    const result = validateMapCommand({ name: "execute_sql", args: {} });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toContain("許可されていないコマンド");
  });

  it("不正なレイヤー ID を拒否する", () => {
    const result = validateMapCommand({
      name: "set_layers",
      args: { layer_ids: ["edo-coast", "secret-layer"], enabled: true },
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toContain("secret-layer");
  });

  it("空または重複した layer_ids を拒否する", () => {
    expect(
      validateMapCommand({ name: "set_layers", args: { layer_ids: [], enabled: true } }).ok,
    ).toBe(false);
    expect(
      validateMapCommand({
        name: "set_layers",
        args: { layer_ids: ["edo-coast", "edo-coast"], enabled: true },
      }).ok,
    ).toBe(false);
  });

  it("enabled が boolean でない入力を拒否する", () => {
    expect(
      validateMapCommand({
        name: "set_layers",
        args: { layer_ids: ["edo-coast"], enabled: "true" },
      }).ok,
    ).toBe(false);
  });

  it("不正なカメラプリセットを拒否する", () => {
    const result = validateMapCommand({
      name: "fly_to_preset",
      args: { preset: "edo-castle" },
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toContain("edo-castle");
  });

  it("余分なプロパティやオブジェクトでない入力を拒否する", () => {
    expect(
      validateMapCommand({
        name: "fly_to_preset",
        args: { preset: "kanto", zoom: 12 },
      }).ok,
    ).toBe(false);
    expect(validateMapCommand(null).ok).toBe(false);
    expect(validateMapCommand([]).ok).toBe(false);
  });
});

describe("MapController", () => {
  it("検証済みコマンドだけをアクションへ渡す", () => {
    const actions = {
      setLayers: vi.fn(),
      flyToPreset: vi.fn(),
    };
    const controller = new MapController(actions);

    expect(
      controller.execute({
        name: "set_layers",
        args: { layer_ids: ["edo-roads"], enabled: false },
      }),
    ).toMatchObject({ status: "executed" });
    expect(actions.setLayers).toHaveBeenCalledWith(["edo-roads"], false);

    expect(controller.execute({ name: "fly_to_preset", args: { preset: "tokyo-bay" } })).toMatchObject({
      status: "executed",
    });
    expect(actions.flyToPreset).toHaveBeenCalledWith("tokyo-bay");
  });

  it("不正なコマンドは実行せず理由を返す", () => {
    const actions = {
      setLayers: vi.fn(),
      flyToPreset: vi.fn(),
    };
    const controller = new MapController(actions);
    const result = controller.execute({ name: "drop_table", args: {} });

    expect(result.status).toBe("rejected");
    expect(actions.setLayers).not.toHaveBeenCalled();
    expect(actions.flyToPreset).not.toHaveBeenCalled();
    if (result.status === "rejected") expect(result.reason).toContain("許可されていないコマンド");
  });
});
