import type { Bar } from './model.js'

export interface ComparisonSeries {
  symbol: string
  title: string
  color: string
  bars: readonly Bar[]
}

export interface ComparisonPoint {
  /** Fractional index in the primary bar sequence for horizontal placement. */
  index: number
  /** UTC bar-open time shared with the primary sequence. */
  time: number
  /** Price rebased into the primary price units for the active scale. */
  normalizedPrice: number
  /** Change from this comparison's first visible, aligned close. */
  changePercent: number
}

export interface NormalizedComparisonSeries {
  symbol: string
  title: string
  color: string
  points: readonly ComparisonPoint[]
}

/** Keep only comparison bars at or before the primary replay cursor time. */
export function comparisonSeriesThroughTime(
  series: readonly ComparisonSeries[],
  throughTime: number,
): readonly ComparisonSeries[] {
  return series.map((item) => ({
    ...item,
    bars: item.bars.filter((bar) => bar.time <= throughTime),
  }))
}

/** Align comparison bars to exact primary UTC buckets and rebase their closes. */
export function normalizeComparisonSeries(
  primaryBars: readonly Bar[],
  comparison: ComparisonSeries,
  firstVisible: number,
  lastVisible: number,
): NormalizedComparisonSeries {
  const result: NormalizedComparisonSeries = {
    symbol: comparison.symbol,
    title: comparison.title,
    color: comparison.color,
    points: [],
  }
  if (!primaryBars.length || !comparison.bars.length) return result

  const first = Math.max(0, Math.ceil(firstVisible))
  const last = Math.min(primaryBars.length - 1, Math.floor(lastVisible))
  if (first > last) return result

  const primaryBase = primaryBars[first]?.close
  if (!Number.isFinite(primaryBase) || primaryBase! <= 0) return result

  const indexes = new Map<number, number>()
  for (let index = first; index <= last; index += 1)
    indexes.set(primaryBars[index]!.time, index)

  const points: ComparisonPoint[] = []
  let comparisonBase: number | null = null
  let previousTime = -Infinity
  for (const bar of comparison.bars) {
    if (bar.time <= previousTime) continue
    previousTime = bar.time
    const index = indexes.get(bar.time)
    if (index === undefined || !Number.isFinite(bar.close) || bar.close <= 0)
      continue
    if (comparisonBase === null) comparisonBase = bar.close
    const ratio = bar.close / comparisonBase
    points.push({
      index,
      time: bar.time,
      normalizedPrice: primaryBase! * ratio,
      changePercent: (ratio - 1) * 100,
    })
  }

  return { ...result, points }
}
