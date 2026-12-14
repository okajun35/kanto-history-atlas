import { describe, expect, it } from "vitest";

import { parseGsiDemTextTile } from "../demTextTile";

function makeTextTile(values: (number | "e")[]): string {
  const rows: string[] = [];
  for (let row = 0; row < 256; row += 1) {
    rows.push(values.slice(row * 256, (row + 1) * 256).join(","));
  }
  return `${rows.join("\n")}\n`;
}

describe("parseGsiDemTextTile", () => {
  it("256×256 の数値・負値・欠損 e を読む", () => {
    const values = Array.from({ length: 256 * 256 }, (_, index) => (index === 0 ? 12.34 : index === 1 ? -2.5 : index === 255 ? "e" : 0));
    const tile = parseGsiDemTextTile(makeTextTile(values));
    expect(tile.width).toBe(256);
    expect(tile.height).toBe(256);
    expect(tile.values[0]).toBeCloseTo(12.34, 10);
    expect(tile.values[1]).toBeCloseTo(-2.5, 10);
    expect(tile.values[255]).toBeNull();
  });

  it("行数または列数が違う場合はエラーにする", () => {
    expect(() => parseGsiDemTextTile("1,2\n3,4\n")).toThrow(/256/);
    const badColumns = `${Array.from({ length: 256 }, () => "0,".repeat(255).replace(/,$/, "")).join("\n")}\n`;
    expect(() => parseGsiDemTextTile(badColumns)).toThrow(/256/);
  });

  it("数値でも e でもない画素をエラーにする", () => {
    const values = Array.from({ length: 256 * 256 }, () => 0);
    values[10] = Number.NaN;
    const text = makeTextTile(values as (number | "e")[]).replace(/^0,/, "x,");
    expect(() => parseGsiDemTextTile(text)).toThrow(/invalid|不正/i);
  });
});
