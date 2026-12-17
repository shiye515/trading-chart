export const EXCHANGE_TIME_ZONE = 'Exchange'
export const UTC_TIME_ZONE = 'UTC'

const FALLBACK_TIME_ZONES = [
  'America/New_York',
  'America/Chicago',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Berlin',
  'Asia/Tokyo',
  'Asia/Shanghai',
  'Asia/Hong_Kong',
  'Australia/Sydney',
]
const DAY = 86_400_000
const HOUR = 3_600_000
const PARTS_FORMATTERS = new Map<string, Intl.DateTimeFormat>()
const MONTH_FORMATTERS = new Map<string, Intl.DateTimeFormat>()

type IntlWithSupportedValues = typeof Intl & {
  supportedValuesOf?: (key: 'timeZone') => string[]
}

export interface ZonedTimeParts {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  weekday: number
  monthName: string
}

/** Return a canonical IANA identifier, or null when the runtime rejects it. */
export function canonicalTimeZone(timeZone: string): string | null {
  if (!timeZone.trim()) return null
  try {
    return new Intl.DateTimeFormat('en-US', { timeZone }).resolvedOptions()
      .timeZone
  } catch {
    return null
  }
}

export function isValidTimeZone(timeZone: string): boolean {
  return canonicalTimeZone(timeZone) !== null
}

/** Resolve the Exchange sentinel against symbol metadata with a UTC fallback. */
export function resolveTimeZone(
  selection: string,
  exchangeTimeZone?: string | null,
): string {
  const candidate =
    selection === EXCHANGE_TIME_ZONE ? exchangeTimeZone : selection
  return candidate
    ? (canonicalTimeZone(candidate) ?? UTC_TIME_ZONE)
    : UTC_TIME_ZONE
}

function runtimeTimeZones(): string[] {
  try {
    const supported = (Intl as IntlWithSupportedValues).supportedValuesOf
    return typeof supported === 'function' ? supported('timeZone') : []
  } catch {
    return []
  }
}

/** List searchable IANA values without trusting an invalid exchange zone. */
export function timeZoneOptions(
  query = '',
  exchangeTimeZone?: string | null,
  available: readonly string[] = runtimeTimeZones(),
): string[] {
  const zones = available.length ? available : FALLBACK_TIME_ZONES
  const exchange = exchangeTimeZone ? canonicalTimeZone(exchangeTimeZone) : null
  const values = [
    EXCHANGE_TIME_ZONE,
    UTC_TIME_ZONE,
    ...(exchange ? [exchange] : []),
    ...zones
      .map((zone) => canonicalTimeZone(zone))
      .filter((zone): zone is string => zone !== null),
  ]
  const unique = [...new Set(values)]
  const needle = query.trim().replaceAll('_', ' ').toLowerCase()
  return needle
    ? unique.filter((zone) =>
        zone.replaceAll('_', ' ').toLowerCase().includes(needle),
      )
    : unique
}

const partsFormatter = (timeZone: string) => {
  let formatter = PARTS_FORMATTERS.get(timeZone)
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
    PARTS_FORMATTERS.set(timeZone, formatter)
  }
  return formatter
}

const monthFormatter = (timeZone: string) => {
  let formatter = MONTH_FORMATTERS.get(timeZone)
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      month: 'short',
    })
    MONTH_FORMATTERS.set(timeZone, formatter)
  }
  return formatter
}

const partsFor = (time: number, timeZone: string): Map<string, string> =>
  new Map(
    partsFormatter(timeZone)
      .formatToParts(new Date(time))
      .map((part) => [part.type, part.value]),
  )

export function zonedTimeParts(time: number, timeZone: string): ZonedTimeParts {
  const zone = canonicalTimeZone(timeZone) ?? UTC_TIME_ZONE
  const parts = partsFor(time, zone)
  const monthName = monthFormatter(zone).format(new Date(time))
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const weekday = weekdays.indexOf(parts.get('weekday') ?? '')
  return {
    year: Number(parts.get('year')),
    month: Number(parts.get('month')),
    day: Number(parts.get('day')),
    hour: Number(parts.get('hour')),
    minute: Number(parts.get('minute')),
    weekday: weekday < 0 ? 0 : weekday,
    monthName,
  }
}

export function shortTimeZoneName(time: number, timeZone: string): string {
  const zone = canonicalTimeZone(timeZone) ?? UTC_TIME_ZONE
  const name = new Intl.DateTimeFormat('en-US', {
    timeZone: zone,
    timeZoneName: 'shortOffset',
  })
    .formatToParts(new Date(time))
    .find((part) => part.type === 'timeZoneName')?.value
  return name ?? zone
}

/** The nearby bars that share this wall-clock minute have distinct offsets. */
export function hasRepeatedLocalTime(
  bars: readonly { time: number }[],
  index: number,
  timeZone: string,
): boolean {
  const current = bars[index]
  if (!current) return false
  const time = current.time
  const wanted = zonedTimeParts(time, timeZone)
  const lowerBound = time - 3 * HOUR
  const upperBound = time + 3 * HOUR
  let first = 0
  let high = bars.length
  while (first < high) {
    const middle = Math.floor((first + high) / 2)
    if (bars[middle]!.time < lowerBound) first = middle + 1
    else high = middle
  }
  let last = first
  while (last < bars.length && bars[last]!.time <= upperBound) last += 1
  last -= 1
  for (let candidate = first; candidate <= last; candidate += 1) {
    if (candidate === index) continue
    const other = zonedTimeParts(bars[candidate]!.time, timeZone)
    if (
      other.year === wanted.year &&
      other.month === wanted.month &&
      other.day === wanted.day &&
      other.hour === wanted.hour &&
      other.minute === wanted.minute
    )
      return true
  }
  return false
}

/** Format the chart's time tag while leaving its timestamp in UTC milliseconds. */
export function formatTimeLabel(
  time: number,
  timeZone: string,
  spanMs: number,
  includeOffset = false,
): string {
  const parts = zonedTimeParts(time, timeZone)
  const clock = `${String(parts.hour).padStart(2, '0')}:${String(parts.minute).padStart(2, '0')}`
  const year = String(parts.year).slice(-2)
  const date =
    spanMs < DAY
      ? clock
      : `${String(parts.day).padStart(2, '0')} ${parts.monthName} '${year} ${clock}`
  return includeOffset ? `${date} ${shortTimeZoneName(time, timeZone)}` : date
}
