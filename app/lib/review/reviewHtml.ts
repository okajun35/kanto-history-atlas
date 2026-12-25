import { CLAIM_TYPE_LABELS } from "../scenarioFormat";
import { SCENE_MAP_SIDE_LABELS, SCENE_MAP_UNIT_STATE_LABELS } from "../sceneMapItems";
import { eventAndDescendantSlugs } from "../seed/eventHierarchy";
import type { ClaimSeed, SceneBeatMapItems, SceneBeatNarration, SceneBeatProfile, SceneBeatReading, SceneBeatViewshed, SeedData, SourceSeed, StepHighlightedSite } from "../seed/schema";
import { matchClaimsToBriefClaims, type BriefClaim, type ClaimBriefMatch, type KamakuraBrief } from "./kamakuraBrief";

const CERTAINTY_LABELS: Record<ClaimSeed["certainty"], string> = {
  confirmed: "confirmed",
  estimated: "estimated",
  disputed: "disputed",
};

const ASPECT_LABELS: Record<NonNullable<ClaimSeed["aspect"]>, string> = {
  location: "位置",
  date: "日付",
  content: "内容",
};

const ENTITY_TYPE_LABELS: Record<ClaimSeed["entity_type"], string> = {
  site: "史跡",
  event: "出来事",
  step: "章",
  road: "歴史街道",
};

function escapeHtml(value: unknown): string {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatList(values: readonly string[] | undefined): string {
  return values && values.length > 0 ? values.join(", ") : "（なし）";
}

function formatHighlightedSiteList(highlightedSites: readonly StepHighlightedSite[] | undefined): string {
  return formatList(highlightedSites?.map((highlight) => `${highlight.site_slug}: ${highlight.label.replaceAll("\n", " / ")}`));
}

function formatHighlightedSites(step: SeedData["steps"][number]): string {
  return formatHighlightedSiteList(step.highlighted_sites);
}

function formatSceneMapItems(mapItems: SceneBeatMapItems | undefined): string {
  if (!mapItems) return "なし";
  const sections: string[] = [];
  const movements = (mapItems.movements ?? []).map(
    (movement) => `${SCENE_MAP_SIDE_LABELS[movement.side]} ${movement.label}（${movement.coordinates.length}点）`,
  );
  if (movements.length > 0) sections.push(`進路: ${movements.join("、")}`);
  const units = (mapItems.units ?? []).map((unit) =>
    [SCENE_MAP_SIDE_LABELS[unit.side], unit.name, unit.strength, SCENE_MAP_UNIT_STATE_LABELS[unit.state]]
      .filter((part) => part !== undefined)
      .join(" "),
  );
  if (units.length > 0) sections.push(`部隊: ${units.join("、")}`);
  const battles = (mapItems.battles ?? []).map((battle) => `${battle.label ?? "（label なし）"} [${battle.coordinates.join(", ")}]`);
  if (battles.length > 0) sections.push(`戦闘: ${battles.join("、")}`);
  return sections.length > 0 ? sections.join(" / ") : "なし";
}

function formatSceneProfiles(profiles: readonly SceneBeatProfile[] | undefined): string {
  if (!profiles || profiles.length === 0) return "なし";
  return profiles
    .map((profile) => {
      const sections = [`${profile.title} [${profile.profile_slug}]`];
      const units = (profile.units ?? []).map((unit) =>
        [SCENE_MAP_SIDE_LABELS[unit.side], unit.name, unit.strength, SCENE_MAP_UNIT_STATE_LABELS[unit.state], `d_m ${unit.d_m}`]
          .filter((part) => part !== undefined)
          .join(" "),
      );
      if (units.length > 0) sections.push(`部隊: ${units.join("、")}`);
      const battles = (profile.battles ?? []).map((battle) => `${battle.label ?? "（label なし）"} d_m ${battle.d_m}`);
      if (battles.length > 0) sections.push(`戦闘: ${battles.join("、")}`);
      const ranges = (profile.ranges ?? []).map((range) => `${range.label} ${range.start_d_m}〜${range.end_d_m}`);
      if (ranges.length > 0) sections.push(`範囲: ${ranges.join("、")}`);
      return sections.join(" / ");
    })
    .join("；");
}

function formatSceneNarration(narration: SceneBeatNarration | undefined): string {
  if (!narration) return "音声: （なし）";
  return `音声: ${narration.audio_src}（${narration.duration_s}秒）`;
}

function formatSceneFocusAndSubtitle(beat: { focus?: "map" | "profile"; subtitle?: string }): string {
  return `focus: ${beat.focus ?? "（なし）"} / subtitle: ${beat.subtitle ?? "（なし）"}`;
}

function formatSceneViewshed(viewshed: SceneBeatViewshed): string {
  return `viewshed: ${viewshed.slug} / label: ${viewshed.label}`;
}

function formatSceneReading(
  reading: SceneBeatReading,
  sourcesBySlug: ReadonlyMap<string, SourceSeed>,
  briefClaimsById: ReadonlyMap<string, BriefClaim>,
): string {
  const sourceText = reading.source_slugs
    .map((sourceSlug) => {
      const source = sourcesBySlug.get(sourceSlug);
      return source ? `${source.title} [${source.slug}]` : sourceSlug;
    })
    .join("、");
  const claimItems = reading.claim_ids
    .map((claimId) => {
      const briefClaim = briefClaimsById.get(claimId);
      return `<li><code>${escapeHtml(claimId)}</code>${briefClaim ? `<span class="scene-reading-claim-assertion"> — ${escapeHtml(briefClaim.assertion)}</span>` : ""}</li>`;
    })
    .join("");
  const claimList = reading.claim_ids.length > 0 ? `<ul>${claimItems}</ul>` : `<p class="muted">（なし）</p>`;
  return `<div class="scene-reading-review"><p><strong>reading</strong>: ${escapeHtml(reading.text)}</p><p><strong>reading 出典</strong>: ${escapeHtml(sourceText)}</p><div class="scene-reading-claim-ids"><strong>claim_ids</strong>${claimList}</div></div>`;
}

function formatScene(
  step: SeedData["steps"][number],
  sourcesBySlug: ReadonlyMap<string, SourceSeed>,
  briefClaimsById: ReadonlyMap<string, BriefClaim>,
): string {
  if (!step.scene) return "（なし）";
  const items = step.scene.beats
    .map((beat, index) => {
      const details = [
        `出典: ${beat.source_slugs.join(", ")}`,
        `強調する史跡: ${formatHighlightedSiteList(beat.highlighted_sites)}`,
        `map_items: ${formatSceneMapItems(beat.map_items)}`,
        `断面: ${formatSceneProfiles(beat.profiles)}`,
        `予想の候補: ${formatList(beat.guess?.candidate_site_slugs)}`,
        `reveal: ${beat.reveal?.label ?? "（なし）"}`,
      ];
      const readingHtml = beat.reading ? formatSceneReading(beat.reading, sourcesBySlug, briefClaimsById) : "";
      const focusHtml = `<br><span class="muted">${escapeHtml(formatSceneFocusAndSubtitle(beat))}</span>`;
      const viewshedHtml = beat.viewshed ? `<br><span class="muted">${escapeHtml(formatSceneViewshed(beat.viewshed))}</span>` : "";
      const narrationHtml = `<br><span class="muted">${escapeHtml(formatSceneNarration(beat.narration))}</span>`;
      return `<li><strong>${index + 1}. ${escapeHtml(beat.label)}</strong>（${escapeHtml(CLAIM_TYPE_LABELS[beat.claim_type])}）<br>${escapeHtml(beat.caption)}<br><span class="muted">${escapeHtml(details.join(" / "))}</span>${focusHtml}${viewshedHtml}${narrationHtml}${readingHtml}</li>`;
    })
    .join("\n");
  return `<ol class="scene-beats">${items}</ol>`;
}

function formatNumber(value: number): string {
  return String(value);
}

function claimFlags(entry: ClaimBriefMatch): string[] {
  if (entry.briefClaim) return entry.briefClaim.flags;
  const flags: string[] = [];
  if (entry.claim.certainty === "estimated") flags.push("estimated");
  if (entry.claim.certainty === "disputed") flags.push("disputed");
  if (entry.claim.claim_type === "tradition") flags.push("tradition");
  return flags;
}

function renderBadges(flags: readonly string[]): string {
  if (flags.length === 0) return "";
  return `<div class="badges">${flags.map((flag) => `<span class="flag">${escapeHtml(flag)}</span>`).join("")}</div>`;
}

function renderClaimRows(
  entries: readonly ClaimBriefMatch[],
  sourcesBySlug: ReadonlyMap<string, SourceSeed>,
  checkboxPrefix: string,
): string {
  if (entries.length === 0) {
    return `<p class="muted">この章に対応づけられた claim はありません。</p>`;
  }
  const rows = entries
    .map((entry, index) => {
      const { claim, briefClaim } = entry;
      const source = sourcesBySlug.get(claim.source_slug);
      const flags = claimFlags(entry);
      const checkboxId = `${checkboxPrefix}-${index}`;
      const confirmation = briefClaim && briefClaim.confirmation ? `<div class="confirmation">確認方法: ${escapeHtml(briefClaim.confirmation)}</div>` : "";
      return `<tr class="${flags.length > 0 ? "needs-attention" : ""}">
  <td class="check"><label for="${escapeHtml(checkboxId)}"><input id="${escapeHtml(checkboxId)}" type="checkbox"> 確認</label></td>
  <td class="kc">${escapeHtml(briefClaim?.id ?? "—")}</td>
  <td>${escapeHtml(ENTITY_TYPE_LABELS[claim.entity_type])}<br><code>${escapeHtml(claim.entity_slug)}</code></td>
  <td>${escapeHtml(CLAIM_TYPE_LABELS[claim.claim_type])}<br><code>${escapeHtml(claim.claim_type)}</code></td>
  <td>${escapeHtml(CERTAINTY_LABELS[claim.certainty])}${renderBadges(flags)}</td>
  <td>${source ? `<a href="${escapeHtml(source.url)}">${escapeHtml(source.citation)}</a><br><code>${escapeHtml(source.slug)}</code>` : escapeHtml(claim.source_slug)}</td>
  <td>${escapeHtml(claim.locator)}</td>
  <td>${escapeHtml(claim.assertion)}${confirmation}</td>
  <td>${claim.aspect ? escapeHtml(ASPECT_LABELS[claim.aspect]) : "—"}${claim.profile_slug ? `<br><code>${escapeHtml(claim.profile_slug)}</code>` : ""}</td>
</tr>`;
    })
    .join("\n");
  return `<div class="table-wrap"><table>
<thead><tr><th>確認</th><th>番号</th><th>対象</th><th>分類</th><th>certainty / 目印</th><th>出典</th><th>locator</th><th>assertion</th><th>aspect / profile</th></tr></thead>
<tbody>${rows}</tbody>
</table></div>`;
}

function selectChapterEntries(
  chapterSlug: string,
  chapter: { claimIds: readonly string[]; siteSlugs: readonly string[] },
  entries: readonly ClaimBriefMatch[],
  eventSlugs: ReadonlySet<string>,
): ClaimBriefMatch[] {
  const selected: ClaimBriefMatch[] = [];
  const seen = new Set<ClaimSeed>();
  const add = (entry: ClaimBriefMatch) => {
    if (seen.has(entry.claim)) return;
    seen.add(entry.claim);
    selected.push(entry);
  };

  for (const claimId of chapter.claimIds) {
    const candidates = entries.filter((entry) => entry.briefClaim?.id === claimId);
    if (candidates.length === 0) continue;
    const stepCandidates = candidates.filter((entry) => entry.claim.entity_type === "step");
    if (stepCandidates.length > 0) {
      const exact = stepCandidates.find((entry) => entry.claim.entity_slug === chapterSlug);
      add(exact ?? stepCandidates[0]);
      continue;
    }
    for (const candidate of candidates) add(candidate);
  }

  const chapterSiteSlugs = new Set(chapter.siteSlugs);
  for (const entry of entries) {
    if (entry.claim.entity_type === "step" && entry.claim.entity_slug === chapterSlug) add(entry);
    else if (entry.claim.entity_type === "event" && eventSlugs.has(entry.claim.entity_slug)) add(entry);
    else if (entry.claim.entity_type === "site" && chapterSiteSlugs.has(entry.claim.entity_slug)) add(entry);
  }
  return selected;
}


function renderOrigin(origin: NonNullable<SeedData["roads"]>[number]["segments"][number]["origin"]): string {
  if (origin.kind === "dataset_extract") {
    return `dataset_extract<br><code>${escapeHtml(origin.dataset)}</code><br>feature: <code>${escapeHtml(origin.feature)}</code><br>vertex_range: <code>${escapeHtml(JSON.stringify(origin.vertex_range))}</code>`;
  }
  return `points_connected<br>${escapeHtml(origin.note)}`;
}

function renderRoadRows(seed: SeedData): string {
  return (seed.roads ?? [])
    .flatMap((road) =>
      road.segments.map(
        (segment) => `<tr><td><code>${escapeHtml(road.slug)}</code><br>${escapeHtml(road.name)}</td><td>${escapeHtml(road.road_type)}<br>${escapeHtml(road.period_label)}</td><td><code>${escapeHtml(segment.id)}</code><br>${segment.coordinates.length} 頂点</td><td>${renderOrigin(segment.origin)}</td><td><code>${escapeHtml(segment.certainty)}</code></td><td>${escapeHtml(road.description)}</td></tr>`,
      ),
    )
    .join("\n");
}

function renderDefinitionList(values: Array<[string, string]>): string {
  return `<dl class="config">${values
    .map(([term, value]) => `<div><dt>${escapeHtml(term)}</dt><dd>${value}</dd></div>`)
    .join("")}</dl>`;
}

export function renderScenarioReviewHtml(seed: SeedData, options: { brief?: KamakuraBrief } = {}): string {
  const sourcesBySlug = new Map(seed.sources.map((source) => [source.slug, source]));
  const briefClaimsById = new Map((options.brief?.claims ?? []).map((claim) => [claim.id, claim]));
  const matches = matchClaimsToBriefClaims(seed.claims, options.brief?.claims ?? []);
  const entries = options.brief ? matches.entries : seed.claims.map((claim) => ({ claim, briefClaim: null }));
  const publishStatus = seed.scenario.publish_status ?? "published";

  const chapterSections = seed.steps
    .map((step) => {
      const chapter = options.brief?.chapters.find((candidate) => candidate.slug === step.slug);
      const relatedEventSlugs = step.event_slug === null ? new Set<string>() : eventAndDescendantSlugs(seed.events, step.event_slug);
      const chapterEntries = chapter
        ? selectChapterEntries(step.slug ?? "", chapter, entries, relatedEventSlugs)
        : entries.filter((entry) =>
            (step.slug !== undefined && entry.claim.entity_type === "step" && entry.claim.entity_slug === step.slug) ||
            (entry.claim.entity_type === "event" && relatedEventSlugs.has(entry.claim.entity_slug)),
          );
      const relatedEvents = seed.events.filter((candidate) => relatedEventSlugs.has(candidate.slug));
      const narrative = (["terrain", "evidence", "interpretation"] as const)
        .map((key) => {
          const text = step.narrative?.[key];
          if (!text) return "";
          const label = key === "terrain" ? "地形から分かること" : key === "evidence" ? "史料から分かること" : "歴史的な解釈";
          return `<section class="narrative"><h4>${label}</h4><p>${escapeHtml(text)}</p></section>`;
        })
        .join("\n");
      return `<section class="chapter" id="chapter-${escapeHtml(step.slug ?? String(step.seq))}">
<h2>章 ${step.seq}: ${escapeHtml(step.title ?? step.slug ?? `seq ${step.seq}`)}</h2>
<p class="question">${escapeHtml(step.question ?? "")}</p>
${renderDefinitionList([
  ["slug", `<code>${escapeHtml(step.slug ?? "（なし）")}</code>`],
  ["display_year", escapeHtml(step.display_year)],
  ["event_slug", step.event_slug ? `<code>${escapeHtml(step.event_slug)}</code>` : "null"],
  ["camera", `<code>${escapeHtml(JSON.stringify(step.camera))}</code>`],
  ["layer_ids", escapeHtml(formatList(step.layer_ids))],
  ["terrain_mode", escapeHtml(step.terrain_mode ?? "（指定なし）")],
  ["profile_slugs", escapeHtml(formatList(step.profile_slugs))],
  ["profile_view", escapeHtml(step.profile_view ?? "（指定なし）")],
  ["road_slugs", escapeHtml(formatList(step.road_slugs))],
  ["highlighted_sites", escapeHtml(formatHighlightedSites(step))],
  ["シーン", formatScene(step, sourcesBySlug, briefClaimsById)],
  ...(chapter ? [["表示する史跡", escapeHtml(formatList(chapter.siteSlugs))] as [string, string]] : []),
])}
${narrative}
${relatedEvents.length > 0 ? `<section class="event"><h3>関連する出来事</h3>${relatedEvents
        .map(
          (event) => `<p><strong>${escapeHtml(event.title)}</strong>（${escapeHtml(event.start_date)}、${escapeHtml(event.japanese_date ?? "和暦なし")}${event.parent_event_slug ? `、上位: <code>${escapeHtml(event.parent_event_slug)}</code>` : ""}）</p><p>${escapeHtml(event.summary)}</p>`,
        )
        .join("")}</section>` : ""}
<h3>この章に付く claim</h3>
${renderClaimRows(chapterEntries, sourcesBySlug, `chapter-${step.seq}`)}
</section>`;
    })
    .join("\n");

  const warnings = options.brief
    ? [
        ...matches.unmatchedClaims.map((claim) => `シードの claim（${claim.entity_type}/${claim.entity_slug}/${claim.source_slug}）が assertion の一致でブリーフ番号に対応づけられませんでした。`),
        ...matches.unmatchedBriefClaims.map((claim) => `${claim.id} がシードに見つかりませんでした。`),
      ]
    : [];
  const warningHtml = warnings.length
    ? `<section class="warnings"><h2>対応づけの警告</h2><ul>${warnings.map((warning) => `<li>${escapeHtml(warning)}</li>`).join("")}</ul></section>`
    : "";

  const sourceRows = seed.sources
    .map(
      (source) => `<tr><td><code>${escapeHtml(source.slug)}</code></td><td>${escapeHtml(source.title)}</td><td>${escapeHtml(source.publisher)}</td><td>${escapeHtml(source.kind)}</td><td>${escapeHtml(source.license)}</td><td><a href="${escapeHtml(source.url)}">${escapeHtml(source.url)}</a></td><td>${escapeHtml(source.citation)}</td></tr>`,
    )
    .join("\n");
  const siteRows = seed.sites
    .map((site) => {
      const mapUrl = `https://maps.gsi.go.jp/#17/${formatNumber(site.lat)}/${formatNumber(site.lon)}/`;
      return `<tr><td><code>${escapeHtml(site.slug)}</code></td><td>${escapeHtml(site.name)}</td><td>${escapeHtml(site.site_type)}</td><td>${escapeHtml(site.lon)}, ${escapeHtml(site.lat)}<br><a href="${escapeHtml(mapUrl)}">地理院地図で見る</a></td><td><code>${escapeHtml(site.location_basis)}</code></td><td>${escapeHtml(site.description)}</td></tr>`;
    })
    .join("\n");
  const roadRows = renderRoadRows(seed);
  const roadsSection = (seed.roads ?? []).length > 0
    ? `<section class="panel">
<h2>歴史街道の一覧</h2>
<div class="table-wrap"><table><thead><tr><th>道</th><th>種別 / 時代</th><th>区間</th><th>出どころ</th><th>確実性</th><th>説明</th></tr></thead><tbody>${roadRows}</tbody></table></div>
</section>`
    : "";
  const eventRows = seed.events
    .map(
      (event) => `<tr><td><code>${escapeHtml(event.slug)}</code></td><td>${escapeHtml(event.title)}</td><td>${escapeHtml(event.start_date)}${event.end_date ? `〜${escapeHtml(event.end_date)}` : ""}（${escapeHtml(event.date_precision)}）</td><td>${escapeHtml(event.japanese_date ?? "")}</td><td>${event.site_slug ? `<code>${escapeHtml(event.site_slug)}</code>` : ""}</td><td>${event.parent_event_slug ? `<code>${escapeHtml(event.parent_event_slug)}</code>` : ""}</td><td>${escapeHtml(event.summary)}</td></tr>`,
    )
    .join("\n");

  return `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(seed.scenario.title)} | 公開前レビュー</title>
<style>
:root{color-scheme:light;--ink:#24332f;--muted:#64736c;--line:#d9e0d6;--paper:#f7f7f1;--white:#fff;--accent:#315f4d;--warn:#9b5b1e;--warn-bg:#fff3d8}
*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font-family:system-ui,-apple-system,"Hiragino Sans","Yu Gothic",Meiryo,sans-serif;line-height:1.65;font-size:14px}main{max-width:1500px;margin:auto;padding:28px}h1{font-size:30px;line-height:1.25;margin:0 0 8px}h2{font-size:22px;margin:0 0 12px;border-bottom:1px solid var(--line);padding-bottom:7px}h3{font-size:17px;margin:20px 0 8px}h4{font-size:14px;margin:16px 0 5px}p{margin:7px 0}a{color:#285f85}code{font-family:ui-monospace,Consolas,monospace;font-size:.9em;background:#edf1e9;padding:1px 4px;border-radius:3px}.summary,.question{font-size:16px}.chapter,.panel,.warnings{background:var(--white);border:1px solid var(--line);border-radius:10px;padding:18px;margin:22px 0}.draft{display:inline-block;background:#7a4b16;color:white;border-radius:4px;padding:3px 8px;font-weight:700}.config{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px 18px;margin:12px 0}.config div{display:grid;grid-template-columns:120px minmax(0,1fr);gap:8px;border-bottom:1px solid #edf0ea;padding:4px 0}.config dt{font-weight:700;color:var(--accent)}.config dd{margin:0;overflow-wrap:anywhere}.table-wrap{overflow:auto;border:1px solid var(--line);border-radius:8px;margin:10px 0 16px;background:white}table{border-collapse:collapse;width:100%;min-width:1050px;font-size:12px;line-height:1.55}th,td{vertical-align:top;text-align:left;border-bottom:1px solid #e5e9e2;padding:8px}th{background:#e8efe5;position:sticky;top:0}tr.needs-attention{background:var(--warn-bg)}td.check{white-space:nowrap}td.kc{font-weight:700;white-space:nowrap}.flag{display:inline-block;margin:2px 3px 0 0;padding:1px 5px;border:1px solid #b87527;border-radius:999px;color:#76410c;background:#fff7e8;font-size:11px;font-weight:700}.badges{margin-top:3px}.confirmation{margin-top:5px;color:var(--muted);font-size:11px}.scene-reading-review{margin:7px 0 8px;padding:7px 9px;border-left:3px solid var(--accent);border-radius:5px;background:#f2f6ef}.scene-reading-review p{margin:4px 0}.scene-reading-claim-ids ul{margin:4px 0 2px;padding-left:19px}.scene-reading-claim-assertion{color:var(--muted)}.muted{color:var(--muted)}.warnings{border-color:#c27a2b;background:#fff8e8}.narrative{border-left:3px solid var(--accent);padding-left:10px;margin:10px 0}.event{background:#f1f5ee;padding:10px;border-radius:7px}.meta{color:var(--muted);font-size:12px}@media(max-width:800px){main{padding:12px}.config{grid-template-columns:1fr}}
</style>
</head>
<body>
<main>
<header class="panel">
<p><span class="draft">${escapeHtml(publishStatus)}</span></p>
<h1>${escapeHtml(seed.scenario.title)}</h1>
<p class="summary">${escapeHtml(seed.scenario.summary)}</p>
<p class="meta">slug: <code>${escapeHtml(seed.scenario.slug)}</code> / region: <code>${escapeHtml(seed.scenario.region_slug)}</code> / years: ${escapeHtml(seed.scenario.start_year)}〜${escapeHtml(seed.scenario.end_year)}</p>
<p class="meta">件数: sources ${seed.sources.length}、sites ${seed.sites.length}、events ${seed.events.length}、steps ${seed.steps.length}、claims ${seed.claims.length}。チェック欄はレビュー用で、状態は保存されません。</p>
<p class="meta">目印: estimated / disputed / tradition / OCRのみ / 判読に不安 / 未確認（一次史料なし・一次史料未確認を含む）。</p>
</header>
${warningHtml}
${chapterSections}
<section class="panel">
<h2>claim の一覧（全体）</h2>
${renderClaimRows(entries, sourcesBySlug, "all-claims")}
</section>
${roadsSection}
<section class="panel">
<h2>出来事の一覧</h2>
<div class="table-wrap"><table><thead><tr><th>slug</th><th>title</th><th>start/end</th><th>和暦</th><th>site</th><th>parent_event_slug</th><th>summary</th></tr></thead><tbody>${eventRows}</tbody></table></div>
</section>
<section class="panel">
<h2>史跡の一覧</h2>
<div class="table-wrap"><table><thead><tr><th>slug</th><th>名前</th><th>site_type</th><th>座標 / 地図</th><th>location_basis</th><th>説明</th></tr></thead><tbody>${siteRows}</tbody></table></div>
</section>
<section class="panel">
<h2>出典の一覧</h2>
<div class="table-wrap"><table><thead><tr><th>slug</th><th>title</th><th>publisher</th><th>kind</th><th>license</th><th>URL</th><th>citation</th></tr></thead><tbody>${sourceRows}</tbody></table></div>
</section>
</main>
</body>
</html>
`;
}
