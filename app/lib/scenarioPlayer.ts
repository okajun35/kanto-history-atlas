import type { EventSeed, SeedData, SiteSeed, StepSeed } from "./seed/schema";

export const DEFAULT_PLAYBACK_INTERVAL_MS = 6000;

export interface ScenarioPlaybackState {
  scenario: SeedData;
  steps: readonly StepSeed[];
  currentStep: StepSeed;
  currentEvent: EventSeed | null;
  currentStepIndex: number;
  stepDisplayRevision: number;
  stepCount: number;
  displayYear: number;
  selectedSiteSlug: string | null;
  selectedSite: SiteSeed | null;
  playing: boolean;
  canNext: boolean;
  canPrev: boolean;
}

export interface ScenarioPlayerOptions {
  intervalMs?: number;
  onChange?: (state: ScenarioPlaybackState) => void;
}

export class ScenarioPlayer {
  private readonly scenario: SeedData;
  private readonly steps: StepSeed[];
  private readonly eventsBySlug: Map<string, EventSeed>;
  private readonly sitesBySlug: Map<string, SiteSeed>;
  private readonly intervalMs: number;
  private readonly onChange?: (state: ScenarioPlaybackState) => void;
  private currentIndex = 0;
  private stepDisplayRevisionValue = 0;
  private selectedSiteSlugValue: string | null;
  private playingValue = false;
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(scenario: SeedData, options: ScenarioPlayerOptions = {}) {
    this.scenario = scenario;
    this.steps = [...scenario.steps].sort((left, right) => left.seq - right.seq);
    if (this.steps.length === 0) {
      throw new Error("ScenarioPlayer には 1 件以上の steps が必要です");
    }

    this.eventsBySlug = new Map(scenario.events.map((event) => [event.slug, event]));
    this.sitesBySlug = new Map(scenario.sites.map((site) => [site.slug, site]));
    for (const step of this.steps) {
      if (step.event_slug !== null && !this.eventsBySlug.has(step.event_slug)) {
        throw new Error(`step ${step.seq} が参照する出来事 "${step.event_slug}" がありません`);
      }
    }

    this.intervalMs = options.intervalMs ?? DEFAULT_PLAYBACK_INTERVAL_MS;
    if (!Number.isFinite(this.intervalMs) || this.intervalMs <= 0) {
      throw new Error("再生間隔は 0 より大きい数値にしてください");
    }
    this.onChange = options.onChange;
    this.selectedSiteSlugValue = this.siteSlugForCurrentStep();
  }

  getState(): ScenarioPlaybackState {
    const currentStep = this.steps[this.currentIndex];
    const currentEvent = this.eventForStep(currentStep);
    const selectedSite = this.selectedSiteSlugValue === null ? null : (this.sitesBySlug.get(this.selectedSiteSlugValue) ?? null);

    return {
      scenario: this.scenario,
      steps: this.steps,
      currentStep,
      currentEvent,
      currentStepIndex: this.currentIndex,
      stepDisplayRevision: this.stepDisplayRevisionValue,
      stepCount: this.steps.length,
      displayYear: currentStep.display_year,
      selectedSiteSlug: this.selectedSiteSlugValue,
      selectedSite,
      playing: this.playingValue,
      canNext: this.currentIndex < this.steps.length - 1,
      canPrev: this.currentIndex > 0,
    };
  }

  next(): boolean {
    if (this.currentIndex >= this.steps.length - 1) return false;
    this.moveToIndex(this.currentIndex + 1);
    return true;
  }

  prev(): boolean {
    if (this.currentIndex <= 0) return false;
    this.moveToIndex(this.currentIndex - 1);
    return true;
  }

  goToSeq(seq: number): boolean {
    if (!Number.isInteger(seq)) return false;
    const index = this.steps.findIndex((step) => step.seq === seq);
    if (index < 0) return false;
    this.moveToIndex(index);
    return true;
  }

  play(): void {
    if (this.playingValue || this.currentIndex >= this.steps.length - 1) return;
    this.playingValue = true;
    this.scheduleNextStep();
    this.emitChange();
  }

  pause(): void {
    if (!this.playingValue) return;
    this.playingValue = false;
    this.clearTimer();
    this.emitChange();
  }

  selectChapter(chapterSlug: string): boolean {
    const index = this.steps.findIndex((step) => step.slug === chapterSlug);
    if (index < 0) return false;
    this.moveToIndex(index);
    return true;
  }

  selectSite(siteSlug: string): boolean {
    if (!this.sitesBySlug.has(siteSlug)) return false;
    if (this.playingValue) {
      this.playingValue = false;
      this.clearTimer();
    }
    this.selectedSiteSlugValue = siteSlug;
    this.emitChange();
    return true;
  }

  clearSiteSelection(): void {
    if (this.selectedSiteSlugValue === null) return;
    this.selectedSiteSlugValue = null;
    this.emitChange();
  }

  dispose(): void {
    this.clearTimer();
    this.playingValue = false;
  }

  private moveToIndex(index: number): void {
    this.currentIndex = index;
    this.stepDisplayRevisionValue += 1;
    this.selectedSiteSlugValue = this.siteSlugForCurrentStep();

    if (this.playingValue) {
      if (this.currentIndex >= this.steps.length - 1) {
        this.playingValue = false;
        this.clearTimer();
      } else {
        this.scheduleNextStep();
      }
    }
    this.emitChange();
  }

  private advanceFromTimer(): void {
    this.timer = null;
    if (!this.playingValue) return;

    this.currentIndex += 1;
    this.stepDisplayRevisionValue += 1;
    this.selectedSiteSlugValue = this.siteSlugForCurrentStep();
    if (this.currentIndex >= this.steps.length - 1) {
      this.playingValue = false;
    } else {
      this.scheduleNextStep();
    }
    this.emitChange();
  }

  private scheduleNextStep(): void {
    this.clearTimer();
    this.timer = setTimeout(() => this.advanceFromTimer(), this.intervalMs);
  }

  private clearTimer(): void {
    if (this.timer === null) return;
    clearTimeout(this.timer);
    this.timer = null;
  }

  private eventForStep(step: StepSeed): EventSeed | null {
    if (step.event_slug === null) return null;
    const event = this.eventsBySlug.get(step.event_slug);
    if (!event) throw new Error(`step ${step.seq} が参照する出来事 "${step.event_slug}" がありません`);
    return event;
  }

  private siteSlugForCurrentStep(): string | null {
    const siteSlug = this.eventForStep(this.steps[this.currentIndex])?.site_slug ?? null;
    return siteSlug !== null && this.sitesBySlug.has(siteSlug) ? siteSlug : null;
  }

  private emitChange(): void {
    this.onChange?.(this.getState());
  }
}
