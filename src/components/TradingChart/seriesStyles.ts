import type { Bar } from './model.js'
import { priceRangeOf } from './scale.js'

export const CHART_STYLES = [
  { id: 'bars', label: 'Bars' },
  { id: 'candles', label: 'Candles' },
  { id: 'hollowCandles', label: 'Hollow candles' },
  { id: 'hlcBars', label: 'HLC bars' },
  { id: 'line', label: 'Line' },
  { id: 'lineWithMarkers', label: 'Line with markers' },
  { id: 'stepLine', label: 'Step line' },
  { id: 'area', label: 'Area' },
  { id: 'hlcArea', label: 'HLC area' },
  { id: 'baseline', label: 'Baseline' },
  { id: 'columns', label: 'Columns' },
  { id: 'highLow', label: 'High-low' },
  { id: 'heikinAshi', label: 'Heikin Ashi' },
] as const

export type ChartStyle = (typeof CHART_STYLES)[number]['id']

/** Calculate over the entire history so scrolling cannot change a candle. */
export function heikinAshi(bars: readonly Bar[]): Bar[] {
  const result: Bar[] = []
  for (const bar of bars) {
    const previous = result.at(-1) ?? bar
    const open = (previous.open + previous.close) / 2
    const close = (bar.open + bar.high + bar.low + bar.close) / 4
    result.push({
      ...bar,
      open,
      close,
      high: Math.max(bar.high, open, close),
      low: Math.min(bar.low, open, close),
    })
  }
  return result
}

const closeOnly = new Set<ChartStyle>([
  'line',
  'lineWithMarkers',
  'stepLine',
  'area',
  'baseline',
  'columns',
])

export function priceRangeForStyle(bars: readonly Bar[], style: ChartStyle) {
  if (!closeOnly.has(style)) return priceRangeOf(bars)
  if (!bars.length) return null
  let min = bars[0].close
  let max = min
  for (const bar of bars) {
    min = Math.min(min, bar.close)
    max = Math.max(max, bar.close)
  }
  return { min, max }
}
