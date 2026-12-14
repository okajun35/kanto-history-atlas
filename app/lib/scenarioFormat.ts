import type { ClaimSeed, EventSeed, SiteSeed, StepSeed } from "./seed/schema";

export const LOCATION_BASIS_LABELS: Record<SiteSeed["location_basis"], string> = {
  original_site: "現存・当時の場所",
  ruins: "跡地",
  monument: "記念碑",
  reconstructed: "復元",
  estimated: "推定位置",
};

export const LOCATION_BASIS_SYMBOLS: Record<SiteSeed["location_basis"], string> = {
  original_site: "●",
  ruins: "◆",
  monument: "▲",
  reconstructed: "■",
  estimated: "◎",
};

export const CERTAINTY_LABELS: Record<ClaimSeed["certainty"], string> = {
  confirmed: "確認済み",
  estimated: "推定",
  disputed: "諸説あり",
};

export function formatEventStartDate(event: Pick<EventSeed, "start_date" | "date_precision">): string {
  const [year, month, day] = event.start_date.split("-");
  if (event.date_precision === "year") return `${Number(year)}年`;
  if (event.date_precision === "month") return `${Number(year)}年${Number(month)}月`;
  return `${Number(year)}年${Number(month)}月${Number(day)}日`;
}

export function timelineStepTitle(step: StepSeed, event: EventSeed | undefined): string {
  return step.title ?? event?.title ?? step.event_slug ?? step.slug ?? `章 ${step.seq}`;
}

export function shortTimelineTitle(title: string, maxLength = 13): string {
  return title.length > maxLength ? `${title.slice(0, maxLength)}…` : title;
}
