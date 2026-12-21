import type { Bar, ViewportState } from './model.js'

/** Find the closest source bar to a UTC timestamp; ties resolve to the earlier bar. */
export function nearestBarIndexAtTime(
  bars: readonly Pick<Bar, 'time'>[],
  time: number,
): number | null {
  if (bars.length === 0 || !Number.isFinite(time)) return null
  let low = 0
  let high = bars.length - 1
  while (low <= high) {
    const middle = (low + high) >>> 1
    const candidate = bars[middle]!.time
    if (candidate === time) return middle
    if (candidate < time) low = middle + 1
    else high = middle - 1
  }
  if (low >= bars.length) return bars.length - 1
  if (high < 0) return 0
  return time - bars[high]!.time <= bars[low]!.time - time ? high : low
}

/** Return the plot-relative center of the nearest visible bar, or null off-view. */
export function syncedCrosshairXAtTime(
  bars: readonly Pick<Bar, 'time'>[],
  viewport: ViewportState,
  plotWidth: number,
  time: number,
): number | null {
  if (!(plotWidth > 0) || !(viewport.barSpacing > 0)) return null
  const index = nearestBarIndexAtTime(bars, time)
  if (index === null) return null
  const lastIndex = bars.length - 1
  const x =
    plotWidth - (lastIndex + viewport.rightOffset - index) * viewport.barSpacing
  return x >= 0 && x <= plotWidth ? x : null
}
