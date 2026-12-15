import type { ClaimSeed } from "../seed/schema";
import { baseEntitySlug, cleanCell, expandClaimIds, flagsFor, type BriefChapter, type BriefClaim, type KamakuraBrief } from "./kamakuraBrief";

const CLAIM_TYPE_MAP: Record<string, ClaimSeed["claim_type"]> = {
  historical_fact: "historical_fact",
  geographic_observation: "geographic_observation",
  historical_interpretation: "interpretation",
  tradition: "tradition",
};

const ASPECT_MAP: Record<string, NonNullable<ClaimSeed["aspect"]>> = {
  location: "location",
  date: "date",
  content: "content",
  elevation: "location",
  geometry: "location",
  profile: "location",
  designation: "content",
  source: "content",
  interpretation: "content",
};

const LOCATOR_OVERRIDES: Record<string, string> = {
  "HC-10": "巻25 承久3年5月19日条、804〜805頁（コマ406）",
  "HC-11": "巻25 承久3年5月19日条の末尾（廿日条の前）、804〜805頁（コマ406）",
  "HC-15": "z14 テキストタイル、双一次補間",
  "HC-29": "巻第十四 109「官軍引退箱根事」",
  "HC-34": "z14 テキストタイル、双一次補間",
};

const CONFIRMATION_OVERRIDES: Record<string, string> = {
  "HC-10": "https://dl.ndl.go.jp/pid/991111/1/406（画像確認）",
  "HC-11": "https://dl.ndl.go.jp/pid/991111/1/406（画像確認）",
  "HC-13": "https://dl.ndl.go.jp/pid/991111/1/406（巻25の該当条のみ。範囲外は未確認）",
  "HC-27": "https://dl.ndl.go.jp/pid/1879780/1/85（画像確認）",
  "HC-29": "https://ja.wikisource.org/wiki/太平記/巻第十四（ページ確認）",
  "HC-38": "`hb/segA2.py`（gpkg を読み取り専用で解析）",
  "HC-44": "https://msearch.gsi.go.jp/address-search/AddressSearch?q=足柄峠（取得）",
  "HC-49": "https://www.town.hakone.kanagawa.jp/www/contents/1100000001492/index.html（ページ確認）",
  "HC-52": "https://www.town.hakone.kanagawa.jp/www/contents/1100000001492/index.html（ページ確認）",
  "HC-57": "https://www.city.mishima.shizuoka.jp/page/2119.html（ページ確認）",
  "HC-66": "https://codh.rois.ac.jp/historical-gis/edo-road/（ページ確認）",
};

function normalizeClaimType(value: string): ClaimSeed["claim_type"] {
  const normalized = CLAIM_TYPE_MAP[value];
  if (!normalized) throw new Error(`箱根ブリーフの claim_type "${value}" は seed schema に対応しません`);
  return normalized;
}

function normalizeAspect(value: string): NonNullable<ClaimSeed["aspect"]> {
  const normalized = ASPECT_MAP[value];
  if (!normalized) throw new Error(`箱根ブリーフの aspect "${value}" は seed schema に対応しません`);
  return normalized;
}

function expandSiteSlugs(spec: string): string[] {
  return spec
    .split("、")
    .map((part) => part.trim())
    .filter((part) => part !== "" && part !== "なし");
}

export function parseHakoneBrief(markdown: string): KamakuraBrief {
  const lines = markdown.split(/\r?\n/u);
  const assertionsById = new Map<string, string>();
  for (const line of lines) {
    if (!/^\|\s*HC-\d+/u.test(line)) continue;
    const cells = line.trim().replace(/^\|/u, "").replace(/\|$/u, "").split("|").map(cleanCell);
    if (cells.length === 10) assertionsById.set(cells[0], cells[5]);
  }
  const claims: BriefClaim[] = [];
  for (const line of lines) {
    if (!/^\|\s*HC-\d+/u.test(line)) continue;
    const cells = line.trim().replace(/^\|/u, "").replace(/\|$/u, "").split("|").map(cleanCell);
    if (cells.length !== 10) continue;
    const [id, entityType, entitySlug, sourceSlug, rawLocator, rawAssertion, certainty, rawClaimType, rawAspect, rawConfirmation] = cells;
    const assertionReference = /^(HC-\d+) と同じ$/u.exec(rawAssertion);
    const assertion = assertionReference ? (assertionsById.get(assertionReference[1]) ?? rawAssertion) : rawAssertion;
    const claimType = normalizeClaimType(rawClaimType);
    const aspect = normalizeAspect(rawAspect);
    const claimWithoutFlags = {
      id,
      entityType: entityType as ClaimSeed["entity_type"],
      entitySlug: baseEntitySlug(entitySlug),
      sourceSlug,
      locator: LOCATOR_OVERRIDES[id] ?? rawLocator,
      assertion,
      certainty: certainty as ClaimSeed["certainty"],
      claimType,
      aspect,
      confirmation: CONFIRMATION_OVERRIDES[id] ?? rawConfirmation,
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
    if (line.startsWith("### 5.9")) break;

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
        claimIds: expandClaimIds(cleanCell(line.split("|")[2] ?? ""), "HC"),
        siteSlugs: currentSiteSlugs,
      });
      currentSlug = null;
      currentSiteSlugs = [];
    }
  }

  return { claims, chapters };
}
