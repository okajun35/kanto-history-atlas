import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import regionsJson from "../../../data/regions.json";
import terrainProfilesJson from "../../../data/terrain/profiles.json";
import { validateRegionRegistry } from "../../history/regions";
import type { SeedDataInput } from "../../seed/schema";
import { validateSeedData } from "../../seed/validate";
import { KAMAKURA_BRIEF2_REVIEW_REQUIRED_IDS, matchClaimsToBriefClaims, parseKamakuraBrief, requireBriefClaims, type BriefClaim, type KamakuraBrief } from "../kamakuraBrief";
import { kamakuraHeightClaimFileNames, loadKamakuraHeightBriefs } from "../kamakuraHeightClaims";
import { renderScenarioReviewHtml } from "../reviewHtml";

function loadBrief(): string {
  return readFileSync(path.resolve(__dirname, "../../../../tmp/kamakura-input/kamakura-brief.md"), "utf8");
}

function loadBrief2(): string {
  return readFileSync(path.resolve(__dirname, "../../../../tmp/kamakura-input/kamakura-brief-2.md"), "utf8");
}

function loadK3SupplementalBrief(): string {
  return readFileSync(path.resolve(__dirname, "../../../../tmp/k3-supplemental-claims.md"), "utf8");
}

function loadK4SceneBrief(): string {
  return readFileSync(path.resolve(__dirname, "../../../../tmp/k4-scene-claims.md"), "utf8");
}

const HEIGHT_BRIEF_DIR = path.resolve(__dirname, "../../../../docs/research/kamakura-1333-height");

function loadHeightBrief(fileName: string): string {
  return readFileSync(path.join(HEIGHT_BRIEF_DIR, fileName), "utf8");
}

function loadHeightBriefs(): KamakuraBrief[] {
  return loadKamakuraHeightBriefs(HEIGHT_BRIEF_DIR);
}

function testBriefClaim(id: string, assertion: string): BriefClaim {
  return {
    id,
    entityType: "step",
    entitySlug: "fall-1333",
    sourceSlug: "test-source",
    locator: "検証用 locator",
    assertion,
    certainty: "confirmed",
    claimType: "interpretation",
    aspect: "content",
    confirmation: "検証用 confirmation",
    required: false,
    flags: [],
  };
}

type TerrainProfileDefinitionJson = {
  slug: string;
  region_slug: string;
  mode: "cross_section" | "route";
  geometry?: [number, number][];
};

const kamakuraProfiles = (terrainProfilesJson.profiles as unknown as readonly TerrainProfileDefinitionJson[])
  .filter((profile) => profile.region_slug === "kamakura")
  .map((profile) => ({
    slug: profile.slug,
    region_slug: profile.region_slug,
    generated: true,
    mode: profile.mode,
    geometry: profile.geometry,
  }));

function loadValidatedKamakura() {
  const regionValidation = validateRegionRegistry(regionsJson);
  if (!regionValidation.ok) throw new Error("regions.json must be valid for kamakura review tests");
  const input = JSON.parse(
    readFileSync(path.resolve(__dirname, "../../../data/seed/kamakura.json"), "utf8"),
  ) as SeedDataInput;
  const result = validateSeedData(input, regionValidation.data, {
    terrainProfiles: kamakuraProfiles,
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

  it("KC2 の10列表を追加調査として読み、required=false にできる", () => {
    const brief = parseKamakuraBrief(loadBrief2(), { required: false });

    expect(brief.claims).toHaveLength(100);
    expect(brief.claims.find((claim) => claim.id === "KC2-94")).toMatchObject({
      entityType: "event",
      certainty: "estimated",
      claimType: "tradition",
      aspect: "content",
      required: false,
    });
    expect(brief.claims.find((claim) => claim.id === "KC2-94")?.assertion).toContain("大館宗氏・江田行義が極楽寺の切通");
  });

  it("KC4 の11列表を読み、兵数と州崎古戦場の claim を保持する", () => {
    const brief = parseKamakuraBrief(loadK4SceneBrief());

    expect(brief.claims).toHaveLength(13);
    expect(brief.claims.find((claim) => claim.id === "KC4-01")).toMatchObject({
      entityType: "site",
      entitySlug: "suzaki-battlefield-monument",
      certainty: "confirmed",
      claimType: "geographic_observation",
      aspect: "location",
    });
    expect(brief.claims.find((claim) => claim.id === "KC4-10")).toMatchObject({
      entityType: "step",
      entitySlug: "fall-1333",
      certainty: "disputed",
      claimType: "tradition",
      aspect: "content",
    });
  });

  it("KH 行を required=false で読み、KC 行の読み方は変えない", () => {
    const measurements = parseKamakuraBrief(loadHeightBrief("claims-kiro-measurements.md"), { required: false });
    const primary = parseKamakuraBrief(loadHeightBrief("claims-primary.md"), { required: false });

    expect(measurements.claims).toHaveLength(6);
    expect(measurements.claims.find((claim) => claim.id === "KH4-01")).toMatchObject({
      entityType: "site",
      entitySlug: "butsuhoji-ato",
      certainty: "estimated",
      claimType: "geographic_observation",
      aspect: "location",
      required: false,
    });
    expect(primary.claims).toHaveLength(29);
    expect(primary.claims.find((claim) => claim.id === "KH1-05")).toMatchObject({
      entityType: "step",
      entitySlug: "fall-1333",
      claimType: "tradition",
      aspect: "content",
      required: false,
    });

    const k4 = parseKamakuraBrief(loadK4SceneBrief());
    expect(k4.claims).toHaveLength(13);
    expect(k4.claims.find((claim) => claim.id === "KC4-01")?.aspect).toBe("location");
  });

  it("高さの調査資料ディレクトリの claims-*.md をすべて読む", () => {
    const expectedFileNames = readdirSync(HEIGHT_BRIEF_DIR).filter((fileName) => /^claims-.*\.md$/u.test(fileName)).sort();

    expect(kamakuraHeightClaimFileNames(HEIGHT_BRIEF_DIR)).toEqual(expectedFileNames);
    const briefs = loadKamakuraHeightBriefs(HEIGHT_BRIEF_DIR);
    expect(briefs).toHaveLength(expectedFileNames.length);
    const claimIds = briefs.flatMap((brief) => brief.claims.map((claim) => claim.id));
    expect(claimIds).toEqual(expect.arrayContaining(["KH1-01", "KH4-06", "KH5-01", "KH5-02", "KH5-03"]));
    expect(briefs.flatMap((brief) => brief.claims).every((claim) => claim.required === false)).toBe(true);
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
  it("鎌倉シードのすべての claim を assertion から KC/KC2/KC3/KC4/KH 番号へ対応付け、未採用の KC2/KH は警告にしない", () => {
    const seed = loadValidatedKamakura();
    const baseBrief = parseKamakuraBrief(loadBrief());
    const brief2 = requireBriefClaims(parseKamakuraBrief(loadBrief2(), { required: false }), KAMAKURA_BRIEF2_REVIEW_REQUIRED_IDS);
    const k3Brief = parseKamakuraBrief(loadK3SupplementalBrief());
    const k4Brief = parseKamakuraBrief(loadK4SceneBrief());
    const heightBriefs = loadHeightBriefs();
    const briefClaims = [
      ...baseBrief.claims,
      ...brief2.claims,
      ...k3Brief.claims,
      ...k4Brief.claims,
      ...heightBriefs.flatMap((brief) => brief.claims),
    ];
    const result = matchClaimsToBriefClaims(seed.claims, briefClaims);

    expect(result.unmatchedClaims).toEqual([]);
    expect(result.unmatchedBriefClaims).toEqual([]);
    expect(result.entries.length).toBe(seed.claims.length);
    expect(result.entries.every((entry) => entry.briefClaim !== null)).toBe(true);
    expect(result.entries.some((entry) => entry.briefClaim?.id === "KC2-94")).toBe(true);
    expect(result.entries.some((entry) => entry.briefClaim?.id === "KC3-01")).toBe(true);
    expect(result.entries.some((entry) => entry.briefClaim?.id === "KC4-01")).toBe(true);
    expect(result.entries.some((entry) => entry.briefClaim?.id === "KC4-13")).toBe(true);
    expect(result.entries.some((entry) => entry.briefClaim?.id === "KH1-04")).toBe(true);
    expect(result.entries.some((entry) => entry.briefClaim?.id === "KH4-06")).toBe(true);
    expect(result.entries.some((entry) => entry.briefClaim?.id === "KH5-01")).toBe(true);
    expect(result.entries.some((entry) => entry.briefClaim?.id === "KH5-02")).toBe(true);
    expect(result.entries.some((entry) => entry.briefClaim?.id === "KH5-03")).toBe(true);
    for (const id of KAMAKURA_BRIEF2_REVIEW_REQUIRED_IDS) {
      const briefClaim = brief2.claims.find((claim) => claim.id === id);
      expect(briefClaim, id).toBeDefined();
      const matchingEntries = result.entries.filter((entry) => entry.briefClaim?.id === id);
      expect(matchingEntries.length, id).toBeGreaterThan(0);
      for (const entry of matchingEntries) {
        expect(entry.claim, id).toMatchObject({
          source_slug: briefClaim?.sourceSlug,
          certainty: briefClaim?.certainty,
          claim_type: briefClaim?.claimType,
          aspect: briefClaim?.aspect,
        });
        expect(entry.claim.profile_slug, id).toBe(briefClaim?.profileSlug);
      }
    }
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
    expect(html).toContain("highlighted_sites");
    expect(html).toContain("太平記：堀口貞満・大島守之");
    expect(html).toContain("parent_event_slug");
    expect(html).toContain("nitta-attack-1333");
    const baseBrief = parseKamakuraBrief(loadBrief());
    const combinedBrief = {
      claims: [
        ...baseBrief.claims,
        ...parseKamakuraBrief(loadBrief2(), { required: false }).claims,
        ...parseKamakuraBrief(loadK3SupplementalBrief()).claims,
        ...parseKamakuraBrief(loadK4SceneBrief()).claims,
        ...loadHeightBriefs().flatMap((brief) => brief.claims),
      ],
      chapters: baseBrief.chapters,
    };
    const combinedHtml = renderScenarioReviewHtml(seed, { brief: combinedBrief });
    const fallStart = combinedHtml.indexOf('id="chapter-fall-1333"');
    const limitsStart = combinedHtml.indexOf('id="chapter-limits-of-terrain"');
    const fallSection = combinedHtml.slice(fallStart, limitsStart);
    expect(fallSection).toContain("KC2-94");
    expect(fallSection).toContain("極楽寺切通の攻防（軍記・伝承）");
  });

  it("fall-1333 の章の定義にシーンのコマを出し、章のアンカーを変えない", () => {
    const seed = loadValidatedKamakura();
    const html = renderScenarioReviewHtml(seed);
    const fallStart = html.indexOf('id="chapter-fall-1333"');
    const limitsStart = html.indexOf('id="chapter-limits-of-terrain"');
    expect(fallStart).toBeGreaterThanOrEqual(0);
    expect(limitsStart).toBeGreaterThan(fallStart);
    const fallSection = html.slice(fallStart, limitsStart);

    expect(fallSection).toContain("シーン");
    expect(fallSection).toContain("1333年5月");
    expect(fallSection).toContain("歴史的解釈");
    expect(fallSection).toContain("伝承・不確実性");
    expect(fallSection).toContain("鎌倉は三方を丘陵");
    expect(fallSection).toContain("bunka-rekishinomichi-29");
    expect(fallSection).toContain("kiridoshi-asaina");
    expect(fallSection).toContain("大館宗氏・江田行義");
    expect(fallSection).toContain("『太平記』の三方");
    expect(fallSection).toContain("『梅松論』が挙げる口");
    expect(fallSection).toContain("進路: 攻め手 大館・江田（5点）");
    expect(fallSection).toContain("部隊: 攻め手 大館宗氏・江田行義 10万余騎 戦う");
    expect(fallSection).toContain("州崎 [139.5211242, 35.33506365]");
    expect(fallSection).toContain("粧坂（横断面） [kiridoshi-kewaizaka-cross-section]");
    expect(fallSection).toContain("部隊: 守り手 金沢越後左近太夫将監 3万余騎 守る d_m 195");
    expect(fallSection).toContain("戦闘: 粧坂 d_m 150");
    expect(fallSection).toContain("範囲: 標高15 m以下 約0.8 km 1830〜2630");
    expect(fallSection).toContain("focus: profile / subtitle: 粧坂と極楽寺の切通は、道の両側が高い。州崎には、その高みがない。");
    expect(fallSection).toContain("focus: map / subtitle: 霊山の上からは町と由比ヶ浜が見える。七里ヶ浜は稲村ヶ崎の陰で見えない（地形の試算）。");
    expect(fallSection).toContain("viewshed: kamakura-ryozen / label: 霊山の頂から見える範囲（地形の試算）");
    expect(fallSection).toMatch(/音声: \/audio\/scenes\/kamakura\/fall-1333\/beat-01\.mp3（\d+(?:\.\d+)?秒）/);
    expect(fallSection.match(/音声: \/audio\/scenes\/kamakura\/fall-1333\/beat-\d{2}\.mp3（\d+(?:\.\d+)?秒）/g)).toHaveLength(11);
  });

  it("シーンのコマに reading の本文・出典・claim_ids を出し、brief 行がある id は assertion と並べる", () => {
    const seed = loadValidatedKamakura();
    const step = seed.steps.find((candidate) => candidate.slug === "fall-1333");
    if (!step?.scene?.beats[0].reading) throw new Error("fall-1333 first beat reading missing");
    const reading = step.scene.beats[0].reading;
    step.scene.beats[0].reading = { ...reading, claim_ids: ["KH9-99"] };
    const brief: KamakuraBrief = { claims: [testBriefClaim("KH9-99", "検証用の claim assertion")], chapters: [] };
    const html = renderScenarioReviewHtml(seed, { brief });
    const firstSource = seed.sources.find((source) => source.slug === reading.source_slugs[0]);
    if (!firstSource) throw new Error("reading source missing");

    expect(html).toContain(reading.text);
    expect(html).toContain("reading 出典");
    expect(html).toContain(`${firstSource.title} [${firstSource.slug}]`);
    expect(html).toContain('<code>KH9-99</code><span class="scene-reading-claim-assertion"> — 検証用の claim assertion</span>');

    const withoutBriefRow = renderScenarioReviewHtml(seed);
    expect(withoutBriefRow).toContain("<li><code>KH9-99</code></li>");
  });

  it("ブリーフの無いシナリオでは KC 対応づけの警告を出さない", () => {
    const seed = loadValidatedKamakura();
    const html = renderScenarioReviewHtml(seed);

    expect(html).toContain("kamakura-natural-fortress");
    expect(html).not.toContain("対応づけの警告");
  });
});
