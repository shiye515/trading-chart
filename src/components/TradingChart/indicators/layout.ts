export interface IndicatorPaneRect {
  index: number
  top: number
  height: number
}

export interface IndicatorPaneLayout {
  priceHeight: number
  panes: readonly IndicatorPaneRect[]
  visiblePaneCount: number
}

const PRICE_MIN_HEIGHT = 120
const PANE_MIN_HEIGHT = 48
const PANE_MAX_HEIGHT = 140
const PANE_GAP = 4

/** Allocate vertical plot pixels to the price plot and visible indicator panes. */
export function layoutIndicatorPanes(
  totalPlotHeight: number,
  requestedPaneCount: number,
): IndicatorPaneLayout {
  const total = Math.max(0, Math.floor(totalPlotHeight))
  const requested = Math.max(0, Math.floor(requestedPaneCount))
  const visiblePaneCount = Math.min(
    requested,
    Math.max(
      0,
      Math.floor(
        (total - PRICE_MIN_HEIGHT + PANE_GAP) / (PANE_MIN_HEIGHT + PANE_GAP),
      ),
    ),
  )
  if (visiblePaneCount === 0)
    return { priceHeight: total, panes: [], visiblePaneCount }
  const paneHeight = Math.min(
    PANE_MAX_HEIGHT,
    Math.floor(
      (total - PRICE_MIN_HEIGHT - PANE_GAP * visiblePaneCount) /
        visiblePaneCount,
    ),
  )
  const priceHeight = total - visiblePaneCount * (paneHeight + PANE_GAP)
  const panes = Array.from({ length: visiblePaneCount }, (_, index) => ({
    index,
    top: priceHeight + PANE_GAP + index * (paneHeight + PANE_GAP),
    height: paneHeight,
  }))
  return { priceHeight, panes, visiblePaneCount }
}
