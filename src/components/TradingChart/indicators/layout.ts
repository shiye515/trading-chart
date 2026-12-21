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

export const PRICE_MIN_HEIGHT = 120
export const PANE_DEFAULT_HEIGHT = 120
export const PANE_MIN_HEIGHT = 48
export const PANE_MAX_HEIGHT = 140
export const PANE_GAP = 4

/** Allocate vertical plot pixels to the price plot and visible indicator panes. */
export function layoutIndicatorPanes(
  totalPlotHeight: number,
  requestedPaneCount: number,
  paneHeightRatios?: readonly number[],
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
  const available = total - PRICE_MIN_HEIGHT - PANE_GAP * visiblePaneCount
  const preferred =
    paneHeightRatios &&
    paneHeightRatios.length >= visiblePaneCount &&
    paneHeightRatios.every(
      (ratio) => Number.isFinite(ratio) && ratio > 0 && ratio < 1,
    )
      ? paneHeightRatios
          .slice(0, visiblePaneCount)
          .map((ratio) =>
            Math.max(
              PANE_MIN_HEIGHT,
              Math.min(PANE_MAX_HEIGHT, Math.round(total * ratio)),
            ),
          )
      : null
  let heights =
    preferred ??
    Array(visiblePaneCount).fill(
      Math.min(PANE_DEFAULT_HEIGHT, Math.floor(available / visiblePaneCount)),
    )
  if (heights.reduce((sum, height) => sum + height, 0) > available) {
    const extraBudget = Math.max(
      0,
      available - PANE_MIN_HEIGHT * visiblePaneCount,
    )
    const extras = heights.map((height) => height - PANE_MIN_HEIGHT)
    const extraTotal = extras.reduce((sum, height) => sum + height, 0)
    heights = extras.map(
      (height) =>
        PANE_MIN_HEIGHT +
        (extraTotal > 0 ? Math.floor((height * extraBudget) / extraTotal) : 0),
    )
  }
  const priceHeight =
    total -
    PANE_GAP * visiblePaneCount -
    heights.reduce((sum, height) => sum + height, 0)
  let top = priceHeight + PANE_GAP
  const panes = heights.map((height, index) => {
    const pane = { index, top, height }
    top += height + PANE_GAP
    return pane
  })
  return { priceHeight, panes, visiblePaneCount }
}

/** Transfer height across a separator; `separatorIndex` names the lower pane. */
export function resizeIndicatorPaneHeights(
  current: readonly number[],
  separatorIndex: number,
  deltaY: number,
  totalPlotHeight: number,
): number[] {
  const next = [...current]
  if (
    !Number.isFinite(deltaY) ||
    deltaY === 0 ||
    separatorIndex < 0 ||
    separatorIndex >= next.length
  )
    return next
  if (separatorIndex === 0) {
    const available =
      totalPlotHeight -
      PRICE_MIN_HEIGHT -
      PANE_GAP * next.length -
      next.slice(1).reduce((sum, height) => sum + height, 0)
    const max = Math.min(PANE_MAX_HEIGHT, available)
    next[0] = Math.max(PANE_MIN_HEIGHT, Math.min(max, current[0]! - deltaY))
    return next
  }
  const previous = current[separatorIndex - 1]!
  const lower = current[separatorIndex]!
  const pairHeight = previous + lower
  const minPrevious = Math.max(PANE_MIN_HEIGHT, pairHeight - PANE_MAX_HEIGHT)
  const maxPrevious = Math.min(PANE_MAX_HEIGHT, pairHeight - PANE_MIN_HEIGHT)
  next[separatorIndex - 1] = Math.max(
    minPrevious,
    Math.min(maxPrevious, previous + deltaY),
  )
  next[separatorIndex] = pairHeight - next[separatorIndex - 1]!
  return next
}
