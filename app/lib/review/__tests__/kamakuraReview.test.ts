import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import regionsJson from "../../../data/regions.json";
import { validateRegionRegistry } from "../../history/regions";
import type { SeedDataInput } from "../../seed/schema";
import { validateSeedData } from "../../seed/validate";
import { matchClaimsToBriefClaims, parseKamakuraBrief } from "../kamakuraBrief";
import { renderScenarioReviewHtml } from "../reviewHtml";

function loadBrief(): string {
  return readFileSync(path.resolve(__dirname, "../../../../tmp/kamakura-input/kamakura-brief.md"), "utf8");
}

function loadValidatedKamakura() {
  const regionValidation = validateRegionRegistry(regionsJson);
  if (!regionValidation.ok) throw new Error("regions.json must be valid for kamakura review tests");
  const input = JSON.parse(
    readFileSync(path.resolve(__dirname, "../../../data/seed/kamakura.json"), "utf8"),
  ) as SeedDataInput;
  const result = validateSeedData(input, regionValidation.data, {
    terrainProfiles: [
      { slug: "kamakura-ew", region_slug: "kamakura", generated: true },
      { slug: "kamakura-ns", region_slug: "kamakura", generated: true },
    ],
    radialSections: [
      { slug: "kamakura-radial-tsurugaoka", region_slug: "kamakura" },
      { slug: "kamakura-radial-okura", region_slug: "kamakura" },
    ],
  });
  if (!result.ok) throw new Error(`kamakura seed must validate: ${JSON.stringify(result.errors)}`);
  return result.data;
}

describe("parseKamakuraBrief", () => {
  it("claim 表と章ごとの KC 番号を読み取る", () => {
    const brief = parseKamakuraBrief(loadBrief());

    expect(brief.claims).toHaveLength(94);
    expect(brief.claims.find((claim) => claim.id === "KC-40")).toMatchObject({
      entityType: "step",
      entitySlug: "kamakura-1180",
      certainty: "confirmed",
      claimType: "historical_fact",
      aspect: "content",
    });
    expect(brief.chapters.find((chapter) => chapter.slug === "kamakura-before-yoritomo")?.claimIds).toEqual(
      expect.arrayContaining(["KC-30", "KC-39", "KC-48", "KC-62", "KC-64"]),
    );
    expect(brief.chapters.find((chapter) => chapter.slug === "limits-of-terrain")?.claimIds).toEqual(
      expect.arrayContaining(["KC-26", "KC-60", "KC-62", "KC-84", "KC-110", "KC-112"]),
    );
  });

  it("OCR のみ・判読に不安・伝承・estimated/disputed を目印として判定できる", () => {
    const brief = parseKamakuraBrief(loadBrief());
    const byId = new Map(brief.claims.map((claim) => [claim.id, claim]));

    expect(byId.get("KC-73")?.flags).toContain("OCRのみ");
    expect(byId.get("KC-49")?.flags).toContain("判読に不安");
    expect(byId.get("KC-83")?.flags).toContain("未確認");
    expect(byId.get("KC-90")?.flags).toContain("tradition");
    expect(byId.get("KC-90")?.flags).toContain("estimated");
    expect(byId.get("KC-93")?.flags).toContain("disputed");
  });
});

describe("matchClaimsToBriefClaims", () => {
  it("鎌倉シードのすべての claim を assertion から KC 番号へ対応付ける", () => {
    const seed = loadValidatedKamakura();
    const brief = parseKamakuraBrief(loadBrief());
    const result = matchClaimsToBriefClaims(seed.claims, brief.claims);

    expect(result.unmatchedClaims).toEqual([]);
    expect(result.unmatchedBriefClaims).toEqual([]);
    expect(result.entries.length).toBe(seed.claims.length);
    expect(result.entries.every((entry) => entry.briefClaim !== null)).toBe(true);
  });
});

describe("renderScenarioReviewHtml", () => {
  it("章の設定・KC 番号・目印・チェック欄・出典と史跡の一覧を含む単独 HTML を生成する", () => {
    const seed = loadValidatedKamakura();
    const brief = parseKamakuraBrief(loadBrief());
    const html = renderScenarioReviewHtml(seed, { brief });

    expect(html).toContain("<!doctype html>");
    expect(html).toContain("kamakura-natural-fortress");
    expect(html).toContain("頼朝が来る前、鎌倉はどんな場所だったのか。");
    expect(html).toContain("KC-40");
    expect(html).toContain("OCRのみ");
    expect(html).toContain("判読に不安");
    expect(html).toContain("tradition");
    expect(html).toContain("type=\"checkbox\"");
    expect(html).toContain("https://maps.gsi.go.jp/#17/35.323846/139.555045/");
    expect(html).toContain("CC BY 4.0");
    for (const briefClaim of brief.claims) {
      expect(html).toContain(briefClaim.id);
    }
    expect(html).toContain("kiridoshi-kobukurozaka, kiridoshi-asaina, kiridoshi-nagoe");
  });

  it("ブリーフの無いシナリオでは KC 対応づけの警告を出さない", () => {
    const seed = loadValidatedKamakura();
    const html = renderScenarioReviewHtml(seed);

    expect(html).toContain("kamakura-natural-fortress");
    expect(html).not.toContain("対応づけの警告");
  });
});
