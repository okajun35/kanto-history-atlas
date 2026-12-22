import { useState } from "react";

import type { PublicRadialSectionSummary } from "@/lib/history/publicRegistry";
import { isKiridoshiSiteType, siteSymbolText } from "@/lib/map/siteSymbols";
import type { ScenarioPlaybackState } from "@/lib/scenarioPlayer";
import { eventAndDescendantSlugs } from "@/lib/seed/eventHierarchy";
import { GRS80, vincentyInverse } from "@/lib/terrain/geodesy";
import {
  CERTAINTY_LABELS,
  CLAIM_TYPE_LABELS,
  formatEventStartDate,
  LOCATION_BASIS_LABELS,
} from "@/lib/scenarioFormat";
import { CLAIM_TYPES, type ClaimSeed, type RoadSeed, type SeedData } from "@/lib/seed/schema";

const CLAIM_ASPECT_LABELS: Record<NonNullable<ClaimSeed["aspect"]>, string> = {
  location: "位置",
  date: "日付",
  content: "内容",
};

const ROAD_TYPE_LABELS: Record<RoadSeed["road_type"], string> = {
  edo_highway: "江戸時代の主要街道",
  medieval_road: "中世の道",
  ancient_road: "古代の道",
  other: "その他の道",
};

function formatRoadPeriod(road: RoadSeed): string {
  const yearRange =
    road.valid_from_year !== null && road.valid_to_year !== null
      ? `${road.valid_from_year}〜${road.valid_to_year}年`
      : road.valid_from_year !== null
        ? `${road.valid_from_year}年以降`
        : road.valid_to_year !== null
          ? `${road.valid_to_year}年まで`
          : null;
  if (road.period_label.trim().length > 0 && yearRange) return `${road.period_label}（${yearRange}）`;
  return road.period_label.trim().length > 0 ? road.period_label : (yearRange ?? "時代はデータ上未指定");
}

function describeSegmentOrigin(segment: RoadSeed["segments"][number]): string {
  if (segment.origin.kind === "dataset_extract") {
    return `データセット ${segment.origin.dataset} の feature ${segment.origin.feature}、元の線の頂点 ${segment.origin.vertex_range[0]}〜${segment.origin.vertex_range[1]} を切り出した区間`;
  }
  return `点を結んだ区間: ${segment.origin.note}`;
}

interface ScenarioPanelProps {
  scenario: SeedData;
  playback: ScenarioPlaybackState;
  onClearSiteSelection(): void;
  onShowProfile(profileSlug: string): void;
  radialSections?: readonly PublicRadialSectionSummary[];
  onShowRadialSection?(radialSlug: string): void;
  selectedRoadSlug?: string | null;
  onClearRoadSelection?(): void;
  onStartScene?(): void;
}

export default function ScenarioPanel({
  scenario,
  playback,
  onClearSiteSelection,
  onShowProfile,
  radialSections = [],
  onShowRadialSection,
  selectedRoadSlug = null,
  onClearRoadSelection,
  onStartScene,
}: ScenarioPanelProps) {
  const step = playback.currentStep;
  const event = playback.currentEvent;
  const site = playback.selectedSite;
  const road = selectedRoadSlug === null ? null : ((scenario.roads ?? []).find((candidate) => candidate.slug === selectedRoadSlug) ?? null);
  const sourcesBySlug = new Map(scenario.sources.map((source) => [source.slug, source]));
  const relatedEventSlugs = event ? eventAndDescendantSlugs(scenario.events, event.slug) : new Set<string>();
  const childEvents = scenario.events.filter((candidate) => candidate.slug !== event?.slug && relatedEventSlugs.has(candidate.slug));
  const entities: Array<{ entityType: ClaimSeed["entity_type"]; entitySlug: string; label: string }> = [
    ...(step.slug ? [{ entityType: "step" as const, entitySlug: step.slug, label: "章" }] : []),
    ...(event ? [{ entityType: "event" as const, entitySlug: event.slug, label: "出来事" }] : []),
    ...childEvents.map((childEvent) => ({ entityType: "event" as const, entitySlug: childEvent.slug, label: "下位の出来事" })),
    ...(site ? [{ entityType: "site" as const, entitySlug: site.slug, label: "史跡" }] : []),
    ...(road ? [{ entityType: "road" as const, entitySlug: road.slug, label: "歴史街道" }] : []),
  ];
  const claimEntries = entities.flatMap((entity) =>
    scenario.claims
      .filter((claim) => claim.entity_type === entity.entityType && claim.entity_slug === entity.entitySlug)
      .map((claim) => ({ claim, entityLabel: entity.label })),
  );
  const claimsByType = CLAIM_TYPES.map((claimType) => ({
    claimType,
    entries: claimEntries.filter(({ claim }) => claim.claim_type === claimType),
  })).filter(({ entries }) => entries.length > 0);
  const narrativeSections = [
    ["terrain", "地形から分かること"],
    ["evidence", "史料から分かること"],
    ["interpretation", "歴史的な解釈"],
  ] as const;
  const hasChapterExplanation = Boolean(step.scene || step.question || step.narrative?.terrain || step.narrative?.evidence || step.narrative?.interpretation);
  const intro = scenario.scenario.intro;
  const scenarioSlug = scenario.scenario.slug;
  const [introOpen, setIntroOpenState] = useState(() => {
    if (typeof window === "undefined") return true;
    try {
      return window.sessionStorage.getItem(`history-in-terrain-intro:${scenarioSlug}`) !== "closed";
    } catch {
      return true;
    }
  });
  const setIntroOpen = (open: boolean) => {
    setIntroOpenState(open);
    try {
      window.sessionStorage.setItem(`history-in-terrain-intro:${scenarioSlug}`, open ? "open" : "closed");
    } catch {
      return;
    }
  };
  const kiridoshiReference =
    site && isKiridoshiSiteType(site.site_type) ? scenario.sites.find((candidate) => candidate.slug === "tsurugaoka-hachimangu") : undefined;
  const kiridoshiInverse =
    site && kiridoshiReference
      ? vincentyInverse([kiridoshiReference.lon, kiridoshiReference.lat], [site.lon, site.lat], GRS80)
      : null;
  const kiridoshiRadial = radialSections.find((radial) => radial.slug.includes("tsurugaoka")) ?? radialSections[0] ?? null;
  const highlightedSite = site ? step.highlighted_sites?.find((highlight) => highlight.site_slug === site.slug) : undefined;

  return (
    <aside className="explanation-panel" aria-label="シナリオの解説">
      {intro && (
        <section className="panel-section intro-card" aria-label="この地域で何を見るか">
          <div className="panel-heading-row">
            <div>
              <p className="panel-eyebrow">導入</p>
              <h2>この地域で何を見るか</h2>
            </div>
            <button type="button" className="small-button" onClick={() => setIntroOpen(!introOpen)}>
              {introOpen ? "閉じる" : "開く"}
            </button>
          </div>
          {introOpen && (
            <>
              <h3>{intro.question}</h3>
              <p className="event-summary">{intro.overview}</p>
              <h4>見どころ</h4>
              <ul>
                {intro.highlights.map((highlight) => (
                  <li key={highlight}>{highlight}</li>
                ))}
              </ul>
              {intro.how_to.length > 0 && (
                <>
                  <h4>使い方</h4>
                  <ol>
                    {intro.how_to.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ol>
                </>
              )}
            </>
          )}
        </section>
      )}

      {hasChapterExplanation && (
        <section id="chapter-explanation" className="panel-section" aria-label="章の問いと解説">
          <p className="panel-eyebrow">章</p>
          <h2>{step.question ?? step.title ?? "この章で考えること"}</h2>
          {step.scene && onStartScene && (
            <div className="chapter-scene-actions">
              <button type="button" className="small-button" onClick={onStartScene}>
                シーンで見る
              </button>
            </div>
          )}
          {narrativeSections.map(([key, label]) => {
            const text = step.narrative?.[key];
            if (!text) return null;
            return (
              <section key={key} className="narrative-section" aria-label={label}>
                <h3>{label}</h3>
                <p className="event-summary">{text}</p>
              </section>
            );
          })}
        </section>
      )}

      {event && (
        <section className="panel-section" aria-label="選択中の出来事">
          <p className="panel-eyebrow">出来事</p>
          <h2 id="current-event-title">{event.title}</h2>
          <p className="event-meta">
            <strong>{playback.displayYear}年</strong>
            <time dateTime={event.start_date}>{formatEventStartDate(event)}</time>
            {event.japanese_date && <span>（{event.japanese_date}）</span>}
          </p>
          <p className="event-summary">{event.summary}</p>
          {childEvents.length > 0 && (
            <section className="child-events" aria-label="下位の出来事">
              <h3>下位の出来事</h3>
              {childEvents.map((childEvent) => (
                <article key={childEvent.slug}>
                  <h4>{childEvent.title}</h4>
                  <p className="event-meta">
                    <time dateTime={childEvent.start_date}>{formatEventStartDate(childEvent)}</time>
                    {childEvent.japanese_date && <span>（{childEvent.japanese_date}）</span>}
                  </p>
                  <p className="event-summary">{childEvent.summary}</p>
                </article>
              ))}
            </section>
          )}
        </section>
      )}

      <section className="panel-section" aria-label="選択中の史跡">
        <div className="panel-heading-row">
          <h2>選択中の史跡</h2>
          {site && (
            <button type="button" className="small-button" onClick={onClearSiteSelection}>
              選択を解除
            </button>
          )}
        </div>
        {site ? (
          <>
            <h3>{site.name}</h3>
            <p className="site-basis">
              <span className={`basis-symbol basis-${site.location_basis}`} aria-hidden="true">
                {siteSymbolText(site.site_type, site.location_basis)}
              </span>
              位置の扱い: {LOCATION_BASIS_LABELS[site.location_basis]}
            </p>
            <p className="site-description">{site.description}</p>
            {highlightedSite && (
              <p className="chapter-site-highlight-label">
                {highlightedSite.label.split("\n").map((line, index) => (
                  <span key={`${index}-${line}`} className="chapter-site-highlight-label-line">{line}</span>
                ))}
              </p>
            )}
            {kiridoshiInverse && kiridoshiReference && (
              <div className="kiridoshi-radial-reference">
                <dl>
                  <div>
                    <dt>{kiridoshiReference.name}からの方位</dt>
                    <dd>{Math.round(kiridoshiInverse.initial_bearing_deg * 10) / 10}度</dd>
                  </div>
                  <div>
                    <dt>{kiridoshiReference.name}からの距離</dt>
                    <dd>{(kiridoshiInverse.distance_m / 1000).toFixed(2)} km</dd>
                  </div>
                </dl>
                {kiridoshiRadial && onShowRadialSection && (
                  <button type="button" className="small-button" onClick={() => onShowRadialSection(kiridoshiRadial.slug)}>
                    全方位断面を開く
                  </button>
                )}
              </div>
            )}
          </>
        ) : (
          <p className="muted-text">地図上の史跡を選ぶと、ここに説明を表示します。</p>
        )}
      </section>

      {road && (
        <section className="panel-section" aria-label="選択中の歴史街道">
          <div className="panel-heading-row">
            <h2>選択中の歴史街道</h2>
            {onClearRoadSelection && (
              <button type="button" className="small-button" onClick={onClearRoadSelection}>
                選択を解除
              </button>
            )}
          </div>
          <h3>{road.name}</h3>
          <p className="road-meta">
            {ROAD_TYPE_LABELS[road.road_type]} / {formatRoadPeriod(road)}
          </p>
          {road.description && <p className="site-description">{road.description}</p>}
          <h4 className="road-segments-heading">区間の確実性と出どころ</h4>
          <ul className="road-segment-list">
            {road.segments.map((segment) => (
              <li key={segment.id}>
                <span className={`certainty-badge certainty-${segment.certainty}`}>{CERTAINTY_LABELS[segment.certainty]}</span>
                <code>{segment.id}</code>
                <p>{describeSegmentOrigin(segment)}</p>
              </li>
            ))}
          </ul>
          <p className="muted-text">根拠のない部分は区間どうしを結ばずに表示しています。</p>
        </section>
      )}

      <section className="panel-section" aria-label="出典">
        <h2>出典</h2>
        {claimEntries.length === 0 ? (
          <p className="muted-text">表示中の情報に対応する出典はありません。</p>
        ) : (
          claimsByType.map(({ claimType, entries }) => (
            <section key={claimType} className="claim-type-group" aria-label={CLAIM_TYPE_LABELS[claimType]}>
              <h3>{CLAIM_TYPE_LABELS[claimType]}</h3>
              <ol className="source-list">
                {entries.map(({ claim, entityLabel }, index) => {
                  const source = sourcesBySlug.get(claim.source_slug);
                  return (
                    <li key={`${claim.entity_type}-${claim.entity_slug}-${claim.source_slug}-${index}`}>
                      <div className="source-heading">
                        <span className="claim-target">{entityLabel}</span>
                        {source ? (
                          <a href={source.url} target="_blank" rel="noopener noreferrer">
                            {source.citation}
                          </a>
                        ) : (
                          <span>{claim.source_slug}</span>
                        )}
                      </div>
                      <dl className="claim-details">
                        <div>
                          <dt>参照箇所</dt>
                          <dd>{claim.locator}</dd>
                        </div>
                        {claim.aspect && (
                          <div>
                            <dt>根拠の対象</dt>
                            <dd>{CLAIM_ASPECT_LABELS[claim.aspect]}</dd>
                          </div>
                        )}
                        <div>
                          <dt>裏付ける内容</dt>
                          <dd>{claim.assertion}</dd>
                        </div>
                        <div>
                          <dt>確実性</dt>
                          <dd>
                            <span className={`certainty-badge certainty-${claim.certainty}`}>
                              {CERTAINTY_LABELS[claim.certainty]}
                            </span>
                          </dd>
                        </div>
                        {claim.claim_type === "geographic_observation" && claim.profile_slug && (
                          <div>
                            <dt>地形分析参照</dt>
                            <dd>
                              <button
                                type="button"
                                className="small-button profile-reference-button"
                                onClick={() => onShowProfile(claim.profile_slug ?? "")}
                              >
                                断面を開く
                              </button>
                            </dd>
                          </div>
                        )}
                      </dl>
                    </li>
                  );
                })}
              </ol>
            </section>
          ))
        )}
      </section>
    </aside>
  );
}
