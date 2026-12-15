import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import regionsJson from "../../../data/regions.json";
import { validateRegionRegistry } from "../../history/regions";
import type { SeedDataInput } from "../../seed/schema";
import { validateSeedData } from "../../seed/validate";
import { matchClaimsToBriefClaims } from "../kamakuraBrief";
import { parseHakoneBrief } from "../hakoneBrief";
import { renderScenarioReviewHtml } from "../reviewHtml";

function loadBrief(): string {
  return readFileSync(path.resolve(__dirname, "../../../../tmp/hakone-input/hakone-brief.md"), "utf8");
}

function loadValidatedHakone() {
  const regionValidation = validateRegionRegistry(regionsJson);
  if (!regionValidation.ok) throw new Error("regions.json must be valid for hakone review tests");
  const input = JSON.parse(
    readFileSync(path.resolve(__dirname, "../../../data/seed/hakone.json"), "utf8"),
  ) as SeedDataInput;
  const result = validateSeedData(input, regionValidation.data, {
    terrainProfiles: [
      { slug: "hakone-ew", region_slug: "hakone", generated: true, mode: "cross_section" },
      { slug: "hakone-tokaido-higashizaka-profile", region_slug: "hakone", generated: true, mode: "route" },
      { slug: "hakone-tokaido-nishizaka-profile", region_slug: "hakone", generated: true, mode: "route" },
    ],
  });
  if (!result.ok) throw new Error(`hakone seed must validate: ${JSON.stringify(result.errors)}`);
  return result.data;
}

describe("parseHakoneBrief", () => {
  it("claim 表と章ごとの HC 番号を読み取る", () => {
    const brief = parseHakoneBrief(loadBrief());

    expect(brief.claims).toHaveLength(78);
    expect(brief.claims.find((claim) => claim.id === "HC-01")).toMatchObject({
      entityType: "event",
      entitySlug: "ashigara-road-closed-802",
      certainty: "confirmed",
      claimType: "historical_fact",
      aspect: "content",
    });
    expect(brief.claims.find((claim) => claim.id === "HC-03")?.claimType).toBe("interpretation");
    expect(brief.claims.find((claim) => claim.id === "HC-37")?.aspect).toBe("location");
    expect(brief.chapters).toHaveLength(8);
    expect(brief.chapters.find((chapter) => chapter.slug === "ashigara-road")?.claimIds).toEqual(
      expect.arrayContaining(["HC-01", "HC-02", "HC-03", "HC-04", "HC-05", "HC-06", "HC-07", "HC-08"]),
    );
    expect(brief.chapters.find((chapter) => chapter.slug === "tokaido-hakone-sekisho")?.claimIds).toEqual(
      expect.arrayContaining(["HC-35", "HC-44", "HC-55", "HC-62", "HC-68"]),
    );
  });

  it("OCR のみ・未確認・伝承・estimated/disputed を目印として判定できる", () => {
    const brief = parseHakoneBrief(loadBrief());
    const byId = new Map(brief.claims.map((claim) => [claim.id, claim]));

    expect(byId.get("HC-05")?.flags).toContain("OCRのみ");
    expect(byId.get("HC-72")?.flags).toContain("未確認");
    expect(byId.get("HC-73")?.flags).toContain("未確認");
    expect(byId.get("HC-28")?.flags).toContain("tradition");
    expect(byId.get("HC-28")?.flags).toContain("estimated");
    expect(byId.get("HC-31")?.flags).toContain("disputed");
  });
});

describe("箱根シードと HC 番号の対応", () => {
  it("すべての seed claim とブリーフ claim を assertion から対応付ける", () => {
    const seed = loadValidatedHakone();
    const brief = parseHakoneBrief(loadBrief());
    const result = matchClaimsToBriefClaims(seed.claims, brief.claims);

    expect(result.unmatchedClaims).toEqual([]);
    expect(result.unmatchedBriefClaims).toEqual([]);
    expect(result.entries.length).toBe(seed.claims.length);
    expect(result.entries.every((entry) => entry.briefClaim !== null)).toBe(true);
    const ashigaraCoordinateAssertion = "峠の代表点の座標は 139.012097942, 35.319742683";
    expect(
      result.entries.filter((entry) => entry.claim.assertion === ashigaraCoordinateAssertion).map((entry) => entry.briefClaim?.id),
    ).toEqual(["HC-07", "HC-44"]);
  });

  it("重複 assertion で seed 側が 1 件だけなら残りのブリーフ claim を未対応にする", () => {
    const seed = loadValidatedHakone();
    const brief = parseHakoneBrief(loadBrief());
    const duplicateAssertion = "峠の代表点の座標は 139.012097942, 35.319742683";
    let duplicateCount = 0;
    const reducedClaims = seed.claims.filter((claim) => {
      if (claim.assertion !== duplicateAssertion) return true;
      duplicateCount += 1;
      return duplicateCount === 1;
    });

    const result = matchClaimsToBriefClaims(reducedClaims, brief.claims);
    expect(result.unmatchedClaims).toEqual([]);
    expect(result.unmatchedBriefClaims.map((claim) => claim.id)).toEqual(["HC-44"]);
  });


  it("すべての claim の項目がブリーフ表の正規化後の値と一致する", () => {
    const seed = loadValidatedHakone();
    const brief = parseHakoneBrief(loadBrief());
    const conceptualRoadSlugs = new Set(["yusaka-michi-points", "hakone-michi-west-points"]);
    const profileByBriefId = new Map([
      ["HC-64", "hakone-tokaido-higashizaka-profile"],
      ["HC-65", "hakone-tokaido-nishizaka-profile"],
    ]);

    expect(seed.claims).toHaveLength(brief.claims.length);
    seed.claims.forEach((claim, index) => {
      const briefClaim = brief.claims[index];
      const usesStepFallback = conceptualRoadSlugs.has(briefClaim.entitySlug);
      expect(claim, briefClaim.id).toMatchObject({
        entity_type: usesStepFallback ? "step" : briefClaim.entityType,
        entity_slug: usesStepFallback ? "tokaido-hakone-sekisho" : briefClaim.entitySlug,
        claim_type: briefClaim.claimType,
        source_slug: briefClaim.sourceSlug,
        locator: briefClaim.locator,
        assertion: briefClaim.assertion,
        certainty: briefClaim.certainty,
        aspect: briefClaim.aspect,
      });
      expect(claim.profile_slug, briefClaim.id).toBe(profileByBriefId.get(briefClaim.id));
    });
  });
});

describe("箱根のレビュー HTML", () => {
  it("章・街道・HC 番号・目印・チェック欄・出典と史跡の一覧を含む", () => {
    const seed = loadValidatedHakone();
    const brief = parseHakoneBrief(loadBrief());
    const html = renderScenarioReviewHtml(seed, { brief });

    expect(html).toContain("<!doctype html>");
    expect(html).toContain("hakone-gateway-to-east");
    expect(html).toContain("江戸幕府は、なぜ箱根の山と湖のほとりに関所を置いたのか。");
    expect(html).toContain("profile_view");
    expect(html).toContain("compare");
    expect(html).toContain("hakone-tokaido-higashizaka");
    expect(html).toContain("rois-edo-road-v4");
    expect(html).toContain("vertex_range");
    expect(html).toContain("[1741,1831]");
    expect(html).toContain("estimated");
    expect(html).toContain("OCRのみ");
    expect(html).toContain("未確認");
    expect(html).toContain("tradition");
    expect(html).toContain("type=\"checkbox\"");
    expect(html).toContain("https://maps.gsi.go.jp/#17/35.192643472/139.026512694/");
    expect(html).toContain("CC BY 4.0");
    for (const briefClaim of brief.claims) {
      expect(html).toContain(briefClaim.id);
    }
  });
});
