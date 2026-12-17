import {
  intervalDurationMs,
  isMonthInterval,
  type Interval,
} from './intervals.js'
import type { Bar } from './model.js'

const DAY = 86400000

/** The datafeed boundary accepts only complete, aligned minute snapshots. */
export function isValidMinute(bar: Bar): boolean {
  return (
    !!bar &&
    Number.isSafeInteger(bar.time) &&
    Math.abs(bar.time) <= 8.64e15 &&
    bar.time % 60000 === 0 &&
    [bar.open, bar.high, bar.low, bar.close, bar.volume].every(
      Number.isFinite,
    ) &&
    bar.volume >= 0 &&
    bar.high >= Math.max(bar.open, bar.close) &&
    bar.low <= Math.min(bar.open, bar.close)
  )
}

export function bucketStart(time: number, interval: Interval): number {
  if (isMonthInterval(interval)) {
    const size = parseInt(interval, 10)
    const date = new Date(time)
    date.setUTCMonth(Math.floor(date.getUTCMonth() / size) * size, 1)
    return date.setUTCHours(0, 0, 0, 0)
  }
  const duration = intervalDurationMs(interval)
  // Unix time starts on a Thursday. Offset by three days to align to Monday.
  const offset = interval === '1W' ? 3 * DAY : 0
  return Math.floor((time + offset) / duration) * duration - offset
}

/** Fold ordered minutes after resolving snapshot replacements and page overlaps. */
export function aggregateMinutes(
  bars: readonly Bar[],
  interval: Interval,
): Bar[] {
  const result: Bar[] = []
  let current: Bar | undefined
  for (const bar of bars) {
    const time = bucketStart(bar.time, interval)
    if (!current || time !== current.time) {
      current = { ...bar, time }
      result.push(current)
    } else {
      current.high = Math.max(current.high, bar.high)
      current.low = Math.min(current.low, bar.low)
      current.close = bar.close
      current.volume += bar.volume
    }
  }
  return result
}
