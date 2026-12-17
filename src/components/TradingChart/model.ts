/**
 * Core data types and viewport algebra for the chart engine.
 *
 * The viewport is described by two values:
 * - `barSpacing`: horizontal pixels allocated to one bar, gap included.
 * - `rightOffset`: distance between the right edge of the plot area and the
 *   centre of the last bar, measured in bars.
 *
 * All transition helpers are pure: they take a state and return a new state,
 * never mutating their input.
 */

/** One OHLCV candle. `time` is the bar open time in milliseconds (UTC). */
export interface Bar {
  time: number
  open: number
  high: number
  low: number
  close: number
  volume: number
}

/** Visible window of the chart, in bar units. */
export interface ViewportState {
  barSpacing: number
  rightOffset: number
}

/** Limits that viewport transitions are clamped against. */
export interface ViewportBounds {
  /** History available for panning, when the series is known. */
  barCount?: number
  /** Width of the plot area in CSS pixels. */
  plotWidth: number
  minBarSpacing: number
  maxBarSpacing: number
  /** Fraction of the plot width kept empty right of the last bar after a fit. */
  rightMarginRatio: number
}

export const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max)

/** Clamps a viewport so the chart cannot pan past its data or over-zoom. */
export function clampViewport(
  state: ViewportState,
  bounds: ViewportBounds,
): ViewportState {
  const barSpacing = clamp(
    state.barSpacing,
    bounds.minBarSpacing,
    bounds.maxBarSpacing,
  )
  // Allow the latest bar to leave the screen while browsing history.
  const minRightOffset = Math.min(
    0,
    bounds.plotWidth / barSpacing - (bounds.barCount ?? 0) + 0.5,
  )
  const maxRightOffset = (bounds.plotWidth / barSpacing) * 0.5
  return {
    barSpacing,
    rightOffset: clamp(state.rightOffset, minRightOffset, maxRightOffset),
  }
}

/** Fits all bars into the plot with an empty right margin. */
export function fitViewport(
  barCount: number,
  bounds: ViewportBounds,
): ViewportState {
  const barSpacing = clamp(
    (bounds.plotWidth * (1 - bounds.rightMarginRatio)) / Math.max(1, barCount),
    bounds.minBarSpacing,
    bounds.maxBarSpacing,
  )
  const rightOffset = (bounds.plotWidth * bounds.rightMarginRatio) / barSpacing
  return clampViewport({ barSpacing, rightOffset }, bounds)
}

/** Fit the latest bars with the left edge halfway between candle centres. */
export function fitLastBars(
  count: number,
  bounds: ViewportBounds,
): ViewportState {
  const fit = fitViewport(Math.min(count, bounds.barCount ?? count), bounds)
  return clampViewport({ ...fit, rightOffset: fit.rightOffset + 0.5 }, bounds)
}

/** Pans the viewport by `dxPixels` (pointer delta; negative drags left). */
export function panViewport(
  state: ViewportState,
  dxPixels: number,
): ViewportState {
  return {
    barSpacing: state.barSpacing,
    rightOffset: state.rightOffset - dxPixels / state.barSpacing,
  }
}

/**
 * Zooms by `factor`, keeping the content under `anchorX` (plot-relative CSS
 * pixels) fixed on screen.
 */
export function zoomViewport(
  state: ViewportState,
  anchorX: number,
  factor: number,
  bounds: ViewportBounds,
): ViewportState {
  // Content coordinate (bars measured from the last bar) under the anchor.
  const anchorBars =
    (bounds.plotWidth - anchorX) / state.barSpacing - state.rightOffset
  const barSpacing = clamp(
    state.barSpacing * factor,
    bounds.minBarSpacing,
    bounds.maxBarSpacing,
  )
  const rightOffset = (bounds.plotWidth - anchorX) / barSpacing - anchorBars
  return clampViewport({ barSpacing, rightOffset }, bounds)
}

/** A window of time, in milliseconds. */
export interface TimeRange {
  from: number
  to: number
}

// Same formula as `indexAtX` in scale.ts, which imports this module.
const floatIndexAt = (
  x: number,
  lastIndex: number,
  viewport: ViewportState,
  plotWidth: number,
): number =>
  lastIndex + viewport.rightOffset - (plotWidth - x) / viewport.barSpacing

/**
 * Float index of `time` on the bar axis: the index of the bar that opens at
 * or before it, plus the fraction of the way to the next bar. Leaves the data
 * range when `time` lies before the first or after the last bar.
 */
function floatIndexOfTime(bars: readonly Bar[], time: number): number {
  const lastIndex = bars.length - 1
  if (lastIndex <= 0) return 0
  // Binary search for the last bar whose time is not after `time`.
  let low = 0
  let high = lastIndex
  while (low < high) {
    const mid = Math.ceil((low + high) / 2)
    if (bars[mid].time <= time) low = mid
    else high = mid - 1
  }
  const step =
    low < lastIndex
      ? bars[low + 1].time - bars[low].time
      : bars[low].time - bars[low - 1].time
  return low + (time - bars[low].time) / step
}

/** Time at a float bar index; beyond the data it continues the nearest step. */
function timeAtIndex(bars: readonly Bar[], index: number): number {
  const lastIndex = bars.length - 1
  if (lastIndex <= 0) return bars[0].time
  const i = clamp(Math.floor(index), 0, lastIndex - 1)
  return bars[i].time + (index - i) * (bars[i + 1].time - bars[i].time)
}

/** The time window the plot area covers, or `null` without data or width. */
export function visibleTimeRange(
  bars: readonly Bar[],
  viewport: ViewportState,
  plotWidth: number,
): TimeRange | null {
  if (bars.length === 0 || plotWidth <= 0) return null
  const lastIndex = bars.length - 1
  return {
    from: timeAtIndex(bars, floatIndexAt(0, lastIndex, viewport, plotWidth)),
    to: timeAtIndex(
      bars,
      floatIndexAt(plotWidth, lastIndex, viewport, plotWidth),
    ),
  }
}

/**
 * Viewport that shows the time window `[from, to]`, or `null` when the window
 * is empty or the bars do not reach back to `from` (within one bar).
 */
export function viewportForTimeRange(
  bars: readonly Bar[],
  from: number,
  to: number,
  bounds: ViewportBounds,
): ViewportState | null {
  if (bars.length < 2 || !(to > from) || bounds.plotWidth <= 0) return null
  if (bars[0].time > from + (bars[1].time - bars[0].time)) return null
  const firstIndex = floatIndexOfTime(bars, from)
  const endIndex = floatIndexOfTime(bars, to)
  const barSpacing = clamp(
    bounds.plotWidth / (endIndex - firstIndex),
    bounds.minBarSpacing,
    bounds.maxBarSpacing,
  )
  return clampViewport(
    { barSpacing, rightOffset: endIndex - (bars.length - 1) },
    { ...bounds, barCount: bars.length },
  )
}

/** Keep historical bars fixed when a feed appends one or more live bars.
 * Older pages prepend without changing any distance from the latest bar.
 */
export function viewportAfterUpdate(
  view: ViewportState,
  previous: readonly Bar[],
  next: readonly Bar[],
): ViewportState {
  const last = previous.at(-1)
  if (
    !last ||
    view.rightOffset >= 0 ||
    !next.length ||
    next[next.length - 1].time <= last.time
  )
    return view
  let appended = 0
  for (let i = next.length - 1; i >= 0 && next[i].time > last.time; i--)
    appended++
  return { ...view, rightOffset: view.rightOffset - appended }
}

/** Flags bars whose `data` is not strictly ascending in time and unique. */
export function findOrderViolation(bars: readonly Bar[]): number {
  for (let i = 1; i < bars.length; i += 1) {
    if (bars[i].time <= bars[i - 1].time) return i
  }
  return -1
}
