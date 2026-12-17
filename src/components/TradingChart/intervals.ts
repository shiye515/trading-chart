/**
 * Chart intervals and the range tabs of the bottom bar.
 *
 * An interval id doubles as the short label shown on buttons (`1h`, `1D`).
 * Month-based intervals step by calendar months; all others have a fixed
 * length.
 */
export const INTERVAL_GROUPS = [
  {
    heading: 'Minutes',
    items: [
      { id: '1m', label: '1 minute' },
      { id: '3m', label: '3 minutes' },
      { id: '5m', label: '5 minutes' },
      { id: '15m', label: '15 minutes' },
      { id: '30m', label: '30 minutes' },
      { id: '45m', label: '45 minutes' },
    ],
  },
  {
    heading: 'Hours',
    items: [
      { id: '1h', label: '1 hour' },
      { id: '2h', label: '2 hours' },
      { id: '3h', label: '3 hours' },
      { id: '4h', label: '4 hours' },
    ],
  },
  {
    heading: 'Days',
    items: [
      { id: '1D', label: '1 day' },
      { id: '1W', label: '1 week' },
      { id: '1M', label: '1 month' },
      { id: '3M', label: '3 months' },
      { id: '6M', label: '6 months' },
      { id: '12M', label: '12 months' },
    ],
  },
] as const

export type Interval = (typeof INTERVAL_GROUPS)[number]['items'][number]['id']

export type MonthInterval = '1M' | '3M' | '6M' | '12M'

export const DEFAULT_INTERVAL: Interval = '1h'

export const INTERVALS: readonly Interval[] = INTERVAL_GROUPS.flatMap((group) =>
  group.items.map((item) => item.id),
)

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
/** Average month length; used for estimates, never for bar times. */
const MONTH = 30.4375 * DAY

const FIXED_LENGTHS: Record<Exclude<Interval, MonthInterval>, number> = {
  '1m': MINUTE,
  '3m': 3 * MINUTE,
  '5m': 5 * MINUTE,
  '15m': 15 * MINUTE,
  '30m': 30 * MINUTE,
  '45m': 45 * MINUTE,
  '1h': HOUR,
  '2h': 2 * HOUR,
  '3h': 3 * HOUR,
  '4h': 4 * HOUR,
  '1D': DAY,
  '1W': 7 * DAY,
}

const MONTH_COUNTS: Record<MonthInterval, number> = {
  '1M': 1,
  '3M': 3,
  '6M': 6,
  '12M': 12,
}

export function isInterval(value: unknown): value is Interval {
  return INTERVALS.includes(value as Interval)
}

export function isMonthInterval(interval: Interval): interval is MonthInterval {
  return (
    interval === '1M' ||
    interval === '3M' ||
    interval === '6M' ||
    interval === '12M'
  )
}

/** Average length in milliseconds; the length of a real month varies. */
export function intervalDurationMs(interval: Interval): number {
  return isMonthInterval(interval)
    ? MONTH_COUNTS[interval] * MONTH
    : FIXED_LENGTHS[interval]
}

/** Full label of an interval, e.g. `1 hour` for `1h`. */
export function intervalLabel(interval: Interval): string {
  for (const group of INTERVAL_GROUPS) {
    const option = group.items.find((item) => item.id === interval)
    if (option) return option.label
  }
  return interval
}

const daysInMonth = (year: number, month: number): number =>
  new Date(Date.UTC(year, month + 1, 0)).getUTCDate()

/**
 * Moves `time` by `count` intervals; a negative count goes back. Month-based
 * intervals step by calendar months in UTC, and a day beyond the end of the
 * target month clamps to that month's last day.
 */
export function addIntervals(
  time: number,
  interval: Interval,
  count: number,
): number {
  if (!isMonthInterval(interval)) {
    return time + count * FIXED_LENGTHS[interval]
  }
  const date = new Date(time)
  // Date.UTC normalises a month overflow, so only the year and month of the
  // result matter here.
  const target = new Date(
    Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth() + count * MONTH_COUNTS[interval],
      1,
    ),
  )
  const day = Math.min(
    date.getUTCDate(),
    daysInMonth(target.getUTCFullYear(), target.getUTCMonth()),
  )
  return Date.UTC(
    target.getUTCFullYear(),
    target.getUTCMonth(),
    day,
    date.getUTCHours(),
    date.getUTCMinutes(),
    date.getUTCSeconds(),
    date.getUTCMilliseconds(),
  )
}

export type RangeTabId = '5y' | '1y' | '6m' | '3m' | '1m' | '5d' | '1d'

export interface RangeTab {
  id: RangeTabId
  /** Label on the tab. */
  label: string
  /** Interval the tab switches to. */
  interval: Interval
  /** First instant of the range that ends at `endTime`. */
  start: (endTime: number) => number
  /** Tooltip text, e.g. `1 day in 1 minute intervals`. */
  tooltip: string
}

/** The range tabs of the bottom bar, in display order. */
export const RANGE_TABS: readonly RangeTab[] = [
  {
    id: '5y',
    label: '5y',
    interval: '1W',
    start: (endTime) => addIntervals(endTime, '1M', -60),
    tooltip: '5 years in 1 week intervals',
  },
  {
    id: '1y',
    label: '1y',
    interval: '1W',
    start: (endTime) => addIntervals(endTime, '1M', -12),
    tooltip: '1 year in 1 week intervals',
  },
  {
    id: '6m',
    label: '6m',
    interval: '2h',
    start: (endTime) => addIntervals(endTime, '1M', -6),
    tooltip: '6 months in 2 hours intervals',
  },
  {
    id: '3m',
    label: '3m',
    interval: '1h',
    start: (endTime) => addIntervals(endTime, '1M', -3),
    tooltip: '3 months in 1 hour intervals',
  },
  {
    id: '1m',
    label: '1m',
    interval: '30m',
    start: (endTime) => addIntervals(endTime, '1M', -1),
    tooltip: '1 month in 30 minutes intervals',
  },
  {
    id: '5d',
    label: '5d',
    interval: '5m',
    start: (endTime) => endTime - 5 * DAY,
    tooltip: '5 days in 5 minutes intervals',
  },
  {
    id: '1d',
    label: '1d',
    interval: '1m',
    start: (endTime) => endTime - DAY,
    tooltip: '1 day in 1 minute intervals',
  },
]
