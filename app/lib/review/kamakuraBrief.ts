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
  required?: boolean;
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

export function cleanCell(value: string): string {
  return value.trim().replaceAll("**", "").replaceAll("`", "").trim();
}

export function baseEntitySlug(value: string): string {
  return value.replace(/（.*$/u, "").trim();
}

export function flagsFor(claim: Omit<BriefClaim, "flags">): string[] {
  const flags: string[] = [];
  if (claim.certainty === "estimated") flags.push("estimated");
  if (claim.certainty === "disputed") flags.push("disputed");
  if (claim.claimType === "tradition") flags.push("tradition");
  const text = `${claim.locator}\n${claim.assertion}\n${claim.confirmation}`;
  if (/OCR(?:確認|のみ)/u.test(text)) flags.push("OCRのみ");
  if (/判読に不安/u.test(text)) flags.push("判読に不安");
  if (/(?:未確認|確認はできていない|確認できていない)/u.test(text)) flags.push("未確認");
  return flags;
}

export function expandClaimIds(spec: string, prefix = "KC"): string[] {
  const ids: string[] = [];
  const rangePattern = new RegExp(`^${prefix}-(\\d+)〜${prefix}-(\\d+)$`, "u");
  const idPattern = new RegExp(`^${prefix}-\\d+$`, "u");
  for (const token of spec.split("、").map((part) => part.trim())) {
    const range = rangePattern.exec(token);
    if (range) {
      for (let number = Number(range[1]); number <= Number(range[2]); number += 1) {
        ids.push(`${prefix}-${String(number).padStart(range[1].length, "0")}`);
      }
    } else if (idPattern.test(token)) {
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


export const KAMAKURA_BRIEF2_REVIEW_REQUIRED_IDS = [
  "KC2-82",
  "KC2-88",
  "KC2-89",
  "KC2-90",
  "KC2-94",
  "KC2-95",
  "KC2-96",
  "KC2-97",
  "KC2-98",
  "KC2-99",
  "KC2-100",
  "KC2-102",
  "KC2-105",
] as const;

export function requireBriefClaims(brief: KamakuraBrief, requiredIds: readonly string[]): KamakuraBrief {
  const requiredIdSet = new Set(requiredIds);
  return {
    ...brief,
    claims: brief.claims.map((claim) => (requiredIdSet.has(claim.id) ? { ...claim, required: true } : claim)),
  };
}

export function parseKamakuraBrief(markdown: string, options: { required?: boolean } = {}): KamakuraBrief {
  const required = options.required ?? true;
  const lines = markdown.split(/\r?\n/u);
  const claims: BriefClaim[] = [];
  for (const line of lines) {
    if (!/^\|\s*K[CH]\d*-\d+/u.test(line)) continue;
    const cells = line.trim().replace(/^\|/u, "").replace(/\|$/u, "").split("|").map(cleanCell);
    if (cells.length !== 11 && cells.length !== 10) continue;
    const [id, entityType, entitySlug, sourceSlug, locator, assertion, certainty, claimType, aspect, profileOrConfirmation, maybeConfirmation] = cells;
    const hasProfileColumn = cells.length === 11;
    const profileSlug = hasProfileColumn ? profileOrConfirmation : "";
    const confirmation = hasProfileColumn ? maybeConfirmation : profileOrConfirmation;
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
      required,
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
  const briefsByAssertion = new Map<string, BriefClaim[]>();
  for (const briefClaim of briefClaims) {
    const candidates = briefsByAssertion.get(briefClaim.assertion) ?? [];
    candidates.push(briefClaim);
    briefsByAssertion.set(briefClaim.assertion, candidates);
  }

  const usedBriefClaims = new Set<BriefClaim>();
  const entries = claims.map((claim) => {
    const candidates = briefsByAssertion.get(claim.assertion) ?? [];
    const briefClaim = candidates.find((candidate) => !usedBriefClaims.has(candidate)) ?? candidates[0] ?? null;
    if (briefClaim) usedBriefClaims.add(briefClaim);
    return { claim, briefClaim };
  });
  const matchedBriefClaims = new Set(entries.flatMap((entry) => (entry.briefClaim === null ? [] : [entry.briefClaim])));
  return {
    entries,
    unmatchedClaims: entries.filter((entry) => entry.briefClaim === null).map((entry) => entry.claim),
    unmatchedBriefClaims: briefClaims.filter((briefClaim) => briefClaim.required !== false && !matchedBriefClaims.has(briefClaim)),
  };
}
