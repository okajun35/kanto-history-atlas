export interface FocusedSceneProfilesLayoutInput {
  chartCount: number;
  viewportWidth: number;
  viewportHeight: number;
  captionHeight?: number;
  nonChartHeight?: number;
}

export interface FocusedSceneProfileFontSizesPx {
  tick: number;
  endpoint: number;
  range: number;
  battle: number;
  unitName: number;
  unitBody: number;
  unitState: number;
}

export interface FocusedSceneProfilesLayout {
  chartWidth: number;
  chartHeight: number;
  panelWidth: number;
  panelMaxHeight: number;
  scrollable: boolean;
  textScale: number;
  fontSizesPx: FocusedSceneProfileFontSizesPx;
}

const MAX_CHART_WIDTH = 640;
const THREE_CHART_WIDTH = 380;
const DEFAULT_CHART_HEIGHT = 240;
const MIN_CHART_HEIGHT = 160;
const PANEL_TOP = 16;
const CAPTION_BOTTOM = 24;
const PANEL_CAPTION_GAP = 16;
const VIEWPORT_HORIZONTAL_MARGIN = 32;
const PANEL_HORIZONTAL_PADDING = 20;
const PANEL_HORIZONTAL_GAP = 12;
const PANEL_BORDER_WIDTH = 2;
const THREE_PANEL_MAX_WIDTH = 1200;
const PANEL_NON_CHART_HEIGHT = 138;
const DEFAULT_CAPTION_HEIGHT = 240;

export function focusedSceneProfileFontSizesPx(textScale: number): FocusedSceneProfileFontSizesPx {
  return {
    tick: 12 * textScale,
    endpoint: 13 * textScale,
    range: 12 * textScale,
    battle: 12 * textScale,
    unitName: 13 * textScale,
    unitBody: 12 * textScale,
    unitState: 12 * textScale,
  };
}

export function layoutFocusedSceneProfiles({
  chartCount,
  viewportWidth,
  viewportHeight,
  captionHeight = DEFAULT_CAPTION_HEIGHT,
  nonChartHeight = PANEL_NON_CHART_HEIGHT,
}: FocusedSceneProfilesLayoutInput): FocusedSceneProfilesLayout {
  const count = Math.max(1, Math.floor(chartCount));
  const availablePanelWidth = Math.max(320, viewportWidth - VIEWPORT_HORIZONTAL_MARGIN);
  let chartWidth: number;
  let panelWidth: number;

  if (count === 1) {
    chartWidth = Math.min(MAX_CHART_WIDTH, Math.floor(availablePanelWidth - PANEL_HORIZONTAL_PADDING - PANEL_BORDER_WIDTH));
    panelWidth = chartWidth + PANEL_HORIZONTAL_PADDING + PANEL_BORDER_WIDTH;
  } else if (count === 2) {
    chartWidth = Math.min(
      MAX_CHART_WIDTH,
      Math.floor((availablePanelWidth - PANEL_HORIZONTAL_PADDING - PANEL_BORDER_WIDTH - PANEL_HORIZONTAL_GAP) / 2),
    );
    panelWidth = chartWidth * 2 + PANEL_HORIZONTAL_GAP + PANEL_HORIZONTAL_PADDING + PANEL_BORDER_WIDTH;
  } else {
    panelWidth = Math.min(THREE_PANEL_MAX_WIDTH, Math.floor(viewportWidth * 0.9));
    chartWidth = Math.min(
      THREE_CHART_WIDTH,
      Math.floor((panelWidth - PANEL_HORIZONTAL_PADDING - PANEL_BORDER_WIDTH - PANEL_HORIZONTAL_GAP * 2) / 3),
    );
  }

  const panelMaxHeight = Math.max(0, Math.floor(viewportHeight - Math.max(0, captionHeight) - CAPTION_BOTTOM - PANEL_CAPTION_GAP - PANEL_TOP));
  const effectiveNonChartHeight = Math.max(0, nonChartHeight);
  const availableChartHeight = Math.floor(panelMaxHeight - effectiveNonChartHeight);
  const chartHeight = Math.max(MIN_CHART_HEIGHT, Math.min(DEFAULT_CHART_HEIGHT, availableChartHeight));
  const scrollable = effectiveNonChartHeight + chartHeight > panelMaxHeight;
  const textScale = 1;

  return {
    chartWidth,
    chartHeight,
    panelWidth,
    panelMaxHeight,
    scrollable,
    textScale,
    fontSizesPx: focusedSceneProfileFontSizesPx(textScale),
  };
}
