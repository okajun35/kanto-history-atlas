import type { ClaimSeed } from "../seed/schema";

export interface BriefClaim {
  id: string;
  entityType: ClaimSeed["entity_type"];
  entitySlug: string;
  sourceSlug: string;
  locator: string;
  assertion: string;
  certainty: ClaimSeed["certainty"];
  claimType: ClaimSeed["claim_type"];
  aspect: NonNullable<ClaimSeed["aspect"]>;
  profileSlug?: string;
  confirmation: string;
  flags: string[];
}

export interface BriefChapter {
  slug: string;
  claimIds: string[];
  siteSlugs: string[];
}

export interface KamakuraBrief {
  claims: BriefClaim[];
  chapters: BriefChapter[];
}

export interface ClaimBriefMatch {
  claim: ClaimSeed;
  briefClaim: BriefClaim | null;
}

export interface ClaimBriefMatchResult {
  entries: ClaimBriefMatch[];
  unmatchedClaims: ClaimSeed[];
  unmatchedBriefClaims: BriefClaim[];
}

function cleanCell(value: string): string {
  return value.trim().replaceAll("**", "").replaceAll("`", "").trim();
}

function baseEntitySlug(value: string): string {
  return value.replace(/（.*$/u, "").trim();
}

function flagsFor(claim: Omit<BriefClaim, "flags">): string[] {
  const flags: string[] = [];
  if (claim.certainty === "estimated") flags.push("estimated");
  if (claim.certainty === "disputed") flags.push("disputed");
  if (claim.claimType === "tradition") flags.push("tradition");
  const text = `${claim.locator}\n${claim.assertion}\n${claim.confirmation}`;
  if (/OCR(?:確認|のみ)/u.test(text)) flags.push("OCRのみ");
  if (/判読に不安/u.test(text)) flags.push("判読に不安");
  if (/未確認/u.test(text)) flags.push("未確認");
  return flags;
}

function expandClaimIds(spec: string): string[] {
  const ids: string[] = [];
  for (const token of spec.split("、").map((part) => part.trim())) {
    const range = /^KC-(\d+)〜KC-(\d+)$/u.exec(token);
    if (range) {
      for (let number = Number(range[1]); number <= Number(range[2]); number += 1) {
        ids.push(`KC-${number}`);
      }
    } else if (/^KC-\d+$/u.test(token)) {
      ids.push(token);
    }
  }
  return ids;
}

const SEVEN_KIRIDOSHI_SLUGS = [
  "kiridoshi-kobukurozaka",
  "kiridoshi-asaina",
  "kiridoshi-nagoe",
  "kiridoshi-kamegayatsu",
  "kiridoshi-kewaizaka",
  "kiridoshi-daibutsu",
  "kiridoshi-gokurakuji",
];

function expandSiteSlugs(spec: string): string[] {
  return spec
    .split("、")
    .map((part) => part.trim())
    .flatMap((part) => {
      if (part === "七口7点") return SEVEN_KIRIDOSHI_SLUGS;
      return part === "" || part === "なし" ? [] : [part];
    });
}

export function parseKamakuraBrief(markdown: string): KamakuraBrief {
  const lines = markdown.split(/\r?\n/u);
  const claims: BriefClaim[] = [];
  for (const line of lines) {
    if (!/^\|\s*KC-\d+/u.test(line)) continue;
    const cells = line.trim().replace(/^\|/u, "").replace(/\|$/u, "").split("|").map(cleanCell);
    if (cells.length !== 11) continue;
    const [id, entityType, entitySlug, sourceSlug, locator, assertion, certainty, claimType, aspect, profileSlug, confirmation] = cells;
    const claimWithoutFlags = {
      id,
      entityType: entityType as ClaimSeed["entity_type"],
      entitySlug: baseEntitySlug(entitySlug),
      sourceSlug,
      locator,
      assertion,
      certainty: certainty as ClaimSeed["certainty"],
      claimType: claimType as ClaimSeed["claim_type"],
      aspect: aspect as NonNullable<ClaimSeed["aspect"]>,
      ...(profileSlug === "–" || profileSlug === "-" || profileSlug === "" ? {} : { profileSlug }),
      confirmation,
    };
    claims.push({ ...claimWithoutFlags, flags: flagsFor(claimWithoutFlags) });
  }

  const chapters: BriefChapter[] = [];
  let inChapterSection = false;
  let currentSlug: string | null = null;
  let currentSiteSlugs: string[] = [];
  for (const line of lines) {
    if (line.startsWith("## 5.")) {
      inChapterSection = true;
    } else if (inChapterSection && line.startsWith("## ")) {
      inChapterSection = false;
    }
    if (!inChapterSection) continue;
    if (line.startsWith("### 5.7")) break;

    if (/^\| slug \|/u.test(line)) {
      currentSlug = cleanCell(line.split("|")[2] ?? "");
      currentSiteSlugs = [];
      continue;
    }
    if (currentSlug !== null && /^\| 表示する史跡 \|/u.test(line)) {
      currentSiteSlugs = expandSiteSlugs(cleanCell(line.split("|")[2] ?? ""));
      continue;
    }
    if (currentSlug !== null && /^\| claim \|/u.test(line)) {
      chapters.push({
        slug: currentSlug,
        claimIds: expandClaimIds(cleanCell(line.split("|")[2] ?? "")),
        siteSlugs: currentSiteSlugs,
      });
      currentSlug = null;
      currentSiteSlugs = [];
    }
  }

  return { claims, chapters };
}

export function matchClaimsToBriefClaims(
  claims: readonly ClaimSeed[],
  briefClaims: readonly BriefClaim[],
): ClaimBriefMatchResult {
  const briefByAssertion = new Map<string, BriefClaim>();
  for (const briefClaim of briefClaims) {
    if (!briefByAssertion.has(briefClaim.assertion)) briefByAssertion.set(briefClaim.assertion, briefClaim);
  }

  const entries = claims.map((claim) => ({
    claim,
    briefClaim: briefByAssertion.get(claim.assertion) ?? null,
  }));
  const matchedIds = new Set(entries.flatMap((entry) => (entry.briefClaim === null ? [] : [entry.briefClaim.id])));
  return {
    entries,
    unmatchedClaims: entries.filter((entry) => entry.briefClaim === null).map((entry) => entry.claim),
    unmatchedBriefClaims: briefClaims.filter((briefClaim) => !matchedIds.has(briefClaim.id)),
  };
}
