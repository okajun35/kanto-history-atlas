import type { ScenarioPlaybackState } from "@/lib/scenarioPlayer";
import {
  CERTAINTY_LABELS,
  formatEventStartDate,
  LOCATION_BASIS_LABELS,
  LOCATION_BASIS_SYMBOLS,
} from "@/lib/scenarioFormat";
import type { ClaimSeed, SeedData } from "@/lib/seed/schema";

const CLAIM_ASPECT_LABELS: Record<NonNullable<ClaimSeed["aspect"]>, string> = {
  location: "位置",
  date: "日付",
  content: "内容",
};

interface ScenarioPanelProps {
  scenario: SeedData;
  playback: ScenarioPlaybackState;
  onClearSiteSelection(): void;
}

export default function ScenarioPanel({ scenario, playback, onClearSiteSelection }: ScenarioPanelProps) {
  const event = playback.currentEvent;
  const site = playback.selectedSite;
  const sourcesBySlug = new Map(scenario.sources.map((source) => [source.slug, source]));
  const entities = [
    { entityType: "event" as const, entitySlug: event.slug, label: "出来事" },
    ...(site ? [{ entityType: "site" as const, entitySlug: site.slug, label: "史跡" }] : []),
  ];
  const claimEntries = entities.flatMap((entity) =>
    scenario.claims
      .filter((claim) => claim.entity_type === entity.entityType && claim.entity_slug === entity.entitySlug)
      .map((claim) => ({ claim, entityLabel: entity.label })),
  );

  return (
    <aside className="explanation-panel" aria-labelledby="current-event-title">
      <section className="panel-section" aria-label="選択中の出来事">
        <p className="panel-eyebrow">出来事</p>
        <h2 id="current-event-title">{event.title}</h2>
        <p className="event-meta">
          <strong>{playback.displayYear}年</strong>
          <time dateTime={event.start_date}>{formatEventStartDate(event)}</time>
          {event.japanese_date && <span>（{event.japanese_date}）</span>}
        </p>
        <p className="event-summary">{event.summary}</p>
      </section>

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
                {LOCATION_BASIS_SYMBOLS[site.location_basis]}
              </span>
              位置の扱い: {LOCATION_BASIS_LABELS[site.location_basis]}
            </p>
            <p className="site-description">{site.description}</p>
          </>
        ) : (
          <p className="muted-text">地図上の史跡を選ぶと、ここに説明を表示します。</p>
        )}
      </section>

      <section className="panel-section" aria-label="出典">
        <h2>出典</h2>
        {claimEntries.length === 0 ? (
          <p className="muted-text">表示中の情報に対応する出典はありません。</p>
        ) : (
          <ol className="source-list">
            {claimEntries.map(({ claim, entityLabel }, index) => {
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
                  </dl>
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </aside>
  );
}
