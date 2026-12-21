import type { Bar, ViewportState } from './model.js'
import { CHART_LAYOUT as L } from './defaults.js'

export interface PriceRange {
  min: number
  max: number
}

export interface PriceScaleState {
  mode: 'regular' | 'percent' | 'indexed100' | 'log'
  side: 'left' | 'right'
  inverted: boolean
  manualRange: PriceRange | null
}

export function isPriceRangeCompatible(
  range: PriceRange,
  mode: PriceScaleState['mode'],
): boolean {
  return (
    Number.isFinite(range.min) &&
    Number.isFinite(range.max) &&
    range.min < range.max &&
    (mode !== 'log' || range.min > 0)
  )
}

export const DEFAULT_PRICE_SCALE: PriceScaleState = {
  mode: 'regular',
  side: 'right',
  inverted: false,
  manualRange: null,
}

/** The stored endpoints always remain in price units, even after rebasing. */
export function createPriceScale(
  visible: PriceRange | null,
  base: number,
  height: number,
  state = DEFAULT_PRICE_SCALE,
) {
  if (
    !visible ||
    !(height > 0) ||
    !Number.isFinite(visible.max - visible.min) ||
    visible.min > visible.max
  )
    return null
  const canLog = visible.min > 0
  const canRelative = base > 0 && Number.isFinite(base)
  const available =
    state.mode === 'log' ? canLog : state.mode === 'regular' || canRelative
  const mode = available ? state.mode : 'regular'
  const manual = available && state.manualRange
  let range =
    manual &&
    manual.min < manual.max &&
    Number.isFinite(manual.max - manual.min) &&
    (mode !== 'log' || manual.min > 0)
      ? manual
      : visible
  const { min, max } = range
  if (
    max - min <= Math.abs(max) * Number.EPSILON * 16 ||
    (mode === 'log' && Math.log10(min) === Math.log10(max))
  ) {
    const pad = Math.max(1, Math.abs(min) * 0.01)
    range =
      mode === 'log'
        ? { min: min / 1.01, max: max * 1.01 }
        : { min: min - pad, max: max + pad }
  }
  function project(price: number) {
    switch (mode) {
      case 'percent':
        return ((price - base) / base) * 100
      case 'indexed100':
        return (price / base) * 100
      case 'log':
        return Math.log10(price)
      default:
        return price
    }
  }
  function unproject(value: number) {
    switch (mode) {
      case 'percent':
        return base * (1 + value / 100)
      case 'indexed100':
        return base * (value / 100)
      case 'log':
        return 10 ** value
      default:
        return value
    }
  }
  const domain = { min: project(range.min), max: project(range.max) }
  if (!(domain.max > domain.min) || !Number.isFinite(domain.max - domain.min))
    return null
  const oriented = state.inverted
    ? { min: domain.max, max: domain.min }
    : domain
  const toY = (price: number) =>
    priceToY(
      project(price),
      oriented,
      height,
      L.topMarginRatio,
      L.bottomMarginRatio,
    )
  const fromY = (y: number) =>
    unproject(
      yToPrice(y, oriented, height, L.topMarginRatio, L.bottomMarginRatio),
    )
  const labelValue = (price: number) =>
    mode === 'log' ? price : project(price)
  return {
    canLog,
    canRelative,
    range,
    mode,
    domain,
    toY,
    fromY,
    labelValue,
    unproject,
  }
}

export type PriceScale = NonNullable<ReturnType<typeof createPriceScale>>

/** Relative modes are affine, so their span can be scaled in price units. */
export function dragPriceRange(
  range: PriceRange,
  mode: PriceScaleState['mode'],
  dy: number,
  plotHeight: number,
): PriceRange {
  if (!(plotHeight > 0) || !Number.isFinite(dy) || !dy) return range
  const log = mode === 'log'
  const min = log ? Math.log10(range.min) : range.min
  const max = log ? Math.log10(range.max) : range.max
  const middle = (min + max) / 2
  const factor = Math.exp(Math.max(-6, Math.min(6, dy / plotHeight)))
  const radius = ((max - min) / 2) * factor
  if (!(radius > Math.max(1, Math.abs(middle)) * Number.EPSILON * 16))
    return range
  const next = log
    ? { min: 10 ** (middle - radius), max: 10 ** (middle + radius) }
    : { min: middle - radius, max: middle + radius }
  return Number.isFinite(next.max - next.min) &&
    next.max > next.min &&
    (!log || next.min > 0)
    ? next
    : range
}

/** Visible price span of a set of bars (lowest low to highest high). */
export function priceRangeOf(
  bars: readonly Bar[],
): { min: number; max: number } | null {
  if (bars.length === 0) return null
  let min = Number.POSITIVE_INFINITY
  let max = Number.NEGATIVE_INFINITY
  for (const bar of bars) {
    if (bar.low < min) min = bar.low
    if (bar.high > max) max = bar.high
  }
  return { min, max }
}

/** Maps a price to a y coordinate inside a plot of `plotHeight` pixels. */
export function priceToY(
  price: number,
  range: { min: number; max: number },
  plotHeight: number,
  topMarginRatio: number,
  bottomMarginRatio: number,
): number {
  const top = plotHeight * topMarginRatio
  const usable = plotHeight * (1 - topMarginRatio - bottomMarginRatio)
  return top + ((range.max - price) / (range.max - range.min)) * usable
}

/** Inverse of {@link priceToY}. */
export function yToPrice(
  y: number,
  range: { min: number; max: number },
  plotHeight: number,
  topMarginRatio: number,
  bottomMarginRatio: number,
): number {
  const top = plotHeight * topMarginRatio
  const usable = plotHeight * (1 - topMarginRatio - bottomMarginRatio)
  return range.max - ((y - top) / usable) * (range.max - range.min)
}

/** Largest visible volume; `0` when there is no volume data. */
export function volumeMaxOf(bars: readonly Bar[]): number {
  let max = 0
  for (const bar of bars) {
    if (bar.volume > max) max = bar.volume
  }
  return max
}

/** Maps a volume to a y coordinate whose baseline sits at the plot bottom. */
export function volumeToY(
  volume: number,
  maxVolume: number,
  plotHeight: number,
  volumeHeightRatio: number,
): number {
  if (maxVolume <= 0) return plotHeight
  const height = plotHeight * volumeHeightRatio
  return plotHeight - (volume / maxVolume) * height
}

/** Centre x of the bar at `index` (0-based from the start of the data). */
export function barCentreX(
  index: number,
  lastIndex: number,
  viewport: ViewportState,
  plotWidth: number,
): number {
  return (
    plotWidth -
    (viewport.rightOffset + (lastIndex - index)) * viewport.barSpacing
  )
}

/** Float bar index at plot-relative x; round to the nearest bar for snapping. */
export function indexAtX(
  x: number,
  lastIndex: number,
  viewport: ViewportState,
  plotWidth: number,
): number {
  return (
    lastIndex + viewport.rightOffset - (plotWidth - x) / viewport.barSpacing
  )
}

/** Visible integer index range `[first, last]`, clamped to the data. */
export function visibleIndexRange(
  barCount: number,
  viewport: ViewportState,
  plotWidth: number,
): { first: number; last: number } {
  const lastIndex = barCount - 1
  const first = Math.max(
    0,
    Math.ceil(indexAtX(0, lastIndex, viewport, plotWidth)),
  )
  const last = Math.min(
    lastIndex,
    Math.floor(indexAtX(plotWidth, lastIndex, viewport, plotWidth)),
  )
  return { first, last }
}
