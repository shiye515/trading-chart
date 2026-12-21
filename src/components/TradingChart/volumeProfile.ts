import type { Bar } from './model.js'

export interface VolumeProfileRow {
  index: number
  low: number
  high: number
  totalVolume: number
  upVolume: number
  downVolume: number
}

export interface VisibleVolumeProfile {
  rows: readonly VolumeProfileRow[]
  totalVolume: number
  pocIndex: number
  valueAreaLowIndex: number
  valueAreaHighIndex: number
  valueAreaVolume: number
}

/** Select raw bars in a fixed inclusive UTC time range, independent of anchor order. */
export function barsInFixedVolumeProfileRange(
  bars: readonly Bar[],
  firstTime: number,
  secondTime: number,
): readonly Bar[] {
  if (!Number.isFinite(firstTime) || !Number.isFinite(secondTime)) return []
  const from = Math.min(firstTime, secondTime)
  const to = Math.max(firstTime, secondTime)
  return bars.filter((bar) => bar.time >= from && bar.time <= to)
}

const validBar = (bar: Bar): boolean =>
  [bar.open, bar.high, bar.low, bar.close, bar.volume].every(Number.isFinite) &&
  bar.high >= Math.max(bar.open, bar.close) &&
  bar.low <= Math.min(bar.open, bar.close) &&
  bar.volume >= 0

/** Estimate a visible-range profile from OHLCV by sharing each bar equally across intersected rows. */
export function calculateVisibleVolumeProfile(
  bars: readonly Bar[],
  rowCount: number,
  valueAreaPercent: number,
): VisibleVolumeProfile | null {
  if (
    !Number.isInteger(rowCount) ||
    rowCount < 1 ||
    !Number.isFinite(valueAreaPercent) ||
    valueAreaPercent <= 0 ||
    valueAreaPercent > 100
  )
    return null
  const validBars = bars.filter(validBar)
  if (!validBars.length) return null
  let minPrice = Math.min(...validBars.map((bar) => bar.low))
  let maxPrice = Math.max(...validBars.map((bar) => bar.high))
  if (minPrice === maxPrice) {
    const padding = Math.max(0.5, Math.abs(minPrice) * 1e-6)
    minPrice -= padding
    maxPrice += padding
  }
  const rowHeight = (maxPrice - minPrice) / rowCount
  if (!Number.isFinite(rowHeight) || rowHeight <= 0) return null
  const rows: VolumeProfileRow[] = Array.from(
    { length: rowCount },
    (_, index) => ({
      index,
      low: minPrice + index * rowHeight,
      high:
        index === rowCount - 1 ? maxPrice : minPrice + (index + 1) * rowHeight,
      totalVolume: 0,
      upVolume: 0,
      downVolume: 0,
    }),
  )
  for (const bar of validBars) {
    if (bar.volume <= 0) continue
    const first = Math.max(
      0,
      Math.min(rowCount - 1, Math.floor((bar.low - minPrice) / rowHeight)),
    )
    const last = Math.max(
      0,
      Math.min(rowCount - 1, Math.floor((bar.high - minPrice) / rowHeight)),
    )
    const share = bar.volume / (last - first + 1)
    for (let index = first; index <= last; index++) {
      const row = rows[index]!
      row.totalVolume += share
      if (bar.close >= bar.open) row.upVolume += share
      else row.downVolume += share
    }
  }
  const totalVolume = rows.reduce((sum, row) => sum + row.totalVolume, 0)
  if (!Number.isFinite(totalVolume) || totalVolume <= 0) return null
  let pocIndex = 0
  for (let index = 1; index < rows.length; index++)
    if (rows[index]!.totalVolume > rows[pocIndex]!.totalVolume) pocIndex = index
  let valueAreaLowIndex = pocIndex
  let valueAreaHighIndex = pocIndex
  let valueAreaVolume = rows[pocIndex]!.totalVolume
  const targetVolume = totalVolume * (valueAreaPercent / 100)
  while (valueAreaVolume < targetVolume) {
    const lowerVolume =
      valueAreaLowIndex > 0
        ? rows[valueAreaLowIndex - 1]!.totalVolume
        : Number.NEGATIVE_INFINITY
    const upperVolume =
      valueAreaHighIndex < rows.length - 1
        ? rows[valueAreaHighIndex + 1]!.totalVolume
        : Number.NEGATIVE_INFINITY
    if (lowerVolume >= upperVolume) {
      if (valueAreaLowIndex === 0) break
      valueAreaLowIndex--
      valueAreaVolume += rows[valueAreaLowIndex]!.totalVolume
    } else {
      if (valueAreaHighIndex === rows.length - 1) break
      valueAreaHighIndex++
      valueAreaVolume += rows[valueAreaHighIndex]!.totalVolume
    }
  }
  return {
    rows,
    totalVolume,
    pocIndex,
    valueAreaLowIndex,
    valueAreaHighIndex,
    valueAreaVolume,
  }
}
