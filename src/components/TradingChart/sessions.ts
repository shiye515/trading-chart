import { canonicalTimeZone } from './timeZones.js'

export interface SessionSegment {
  startMinute: number
  endMinute: number
  /** ISO-style digits: 1=Sunday through 7=Saturday. */
  days: readonly number[]
}

export type SessionMode = 'regular' | 'extended'

export type SessionSchedule =
  { kind: 'all' } | { kind: 'segments'; segments: readonly SessionSegment[] }

const ALL_DAYS = [1, 2, 3, 4, 5, 6, 7]
const DAY_NUMBER: Record<string, number> = {
  Sun: 1,
  Mon: 2,
  Tue: 3,
  Wed: 4,
  Thu: 5,
  Fri: 6,
  Sat: 7,
}
const formatterCache = new Map<string, Intl.DateTimeFormat>()

function parseClock(value: string): number | null {
  if (!/^\d{4}$/.test(value)) return null
  const hour = Number(value.slice(0, 2))
  const minute = Number(value.slice(2))
  if (hour > 23 || minute > 59) return null
  return hour * 60 + minute
}

/** Parse 24x7 or semicolon-separated HHmm-HHmm[:days] session segments. */
export function parseSession(session: string): SessionSchedule | null {
  const text = session.trim()
  if (text.toLowerCase() === '24x7') return { kind: 'all' }
  if (!text) return null
  const segments: SessionSegment[] = []
  for (const token of text.split(';')) {
    const match = /^(\d{4})-(\d{4})(?::([1-7]+))?$/.exec(token.trim())
    if (!match) return null
    const startMinute = parseClock(match[1]!)
    const endMinute = parseClock(match[2]!)
    if (startMinute === null || endMinute === null || startMinute === endMinute)
      return null
    const days = match[3] ? [...new Set([...match[3]!].map(Number))] : ALL_DAYS
    segments.push({ startMinute, endMinute, days })
  }
  return segments.length ? { kind: 'segments', segments } : null
}

function formatterFor(timeZone: string): Intl.DateTimeFormat | null {
  const zone = canonicalTimeZone(timeZone)
  if (!zone) return null
  let formatter = formatterCache.get(zone)
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: zone,
      weekday: 'short',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
    formatterCache.set(zone, formatter)
  }
  return formatter
}

interface ExchangeDateParts {
  year: number
  month: number
  day: number
  weekday: number
  minute: number
}

function exchangeDateParts(
  time: number,
  timeZone: string,
): ExchangeDateParts | null {
  const formatter = formatterFor(timeZone)
  if (!formatter || !Number.isFinite(time)) return null
  const parts = new Map(
    formatter
      .formatToParts(new Date(time))
      .map((part) => [part.type, part.value]),
  )
  const weekday = DAY_NUMBER[parts.get('weekday') ?? '']
  const year = Number(parts.get('year'))
  const month = Number(parts.get('month'))
  const day = Number(parts.get('day'))
  const hour = Number(parts.get('hour'))
  const minute = Number(parts.get('minute'))
  if (
    weekday === undefined ||
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    !Number.isInteger(hour) ||
    !Number.isInteger(minute)
  )
    return null
  return { year, month, day, weekday, minute: hour * 60 + minute }
}

function utcTimeForExchangeMinute(
  year: number,
  month: number,
  day: number,
  minute: number,
  timeZone: string,
): number | null {
  const target = Date.UTC(
    year,
    month - 1,
    day,
    Math.floor(minute / 60),
    minute % 60,
  )
  let candidate = target
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const parts = exchangeDateParts(candidate, timeZone)
    if (!parts) return null
    const displayed = Date.UTC(
      parts.year,
      parts.month - 1,
      parts.day,
      Math.floor(parts.minute / 60),
      parts.minute % 60,
    )
    const delta = target - displayed
    if (delta === 0) return candidate
    candidate += delta
  }
  return null
}

/** Return the session opening that starts the chart bucket containing it. */
export function sessionOpenBucketStart(
  utcBarTime: number,
  exchangeTimeZone: string,
  schedule: SessionSchedule | null,
  bucketDurationMs: number,
): number | null {
  if (
    !schedule ||
    schedule.kind !== 'segments' ||
    !Number.isFinite(utcBarTime) ||
    !Number.isFinite(bucketDurationMs) ||
    bucketDurationMs <= 0
  )
    return null
  const current = exchangeDateParts(utcBarTime, exchangeTimeZone)
  if (!current) return null
  const currentDate = Date.UTC(current.year, current.month - 1, current.day)
  const bucketEnd = utcBarTime + bucketDurationMs
  let latestOpen: number | null = null
  let firstOpenInBucket: number | null = null

  for (let offset = -7; offset <= 7; offset += 1) {
    const date = new Date(currentDate + offset * 86_400_000)
    const weekday = date.getUTCDay() + 1
    const opens = schedule.segments
      .filter((segment) => segment.days.includes(weekday))
      .map((segment) => segment.startMinute)
    if (!opens.length) continue
    const open = utcTimeForExchangeMinute(
      date.getUTCFullYear(),
      date.getUTCMonth() + 1,
      date.getUTCDate(),
      Math.min(...opens),
      exchangeTimeZone,
    )
    if (open === null) continue
    if (open >= utcBarTime && open < bucketEnd) {
      if (firstOpenInBucket === null || open < firstOpenInBucket)
        firstOpenInBucket = open
    } else if (open < utcBarTime) {
      if (latestOpen === null || open > latestOpen) latestOpen = open
    }
  }

  return firstOpenInBucket ?? latestOpen
}

/** Test a UTC minute against the exchange-local weekly session schedule. */
export function isSessionMinute(
  utcMinute: number,
  exchangeTimeZone: string,
  schedule: SessionSchedule | null,
): boolean {
  if (!schedule || schedule.kind === 'all') return true
  const formatter = formatterFor(exchangeTimeZone)
  if (!formatter || !Number.isFinite(utcMinute)) return true
  const parts = new Map(
    formatter
      .formatToParts(new Date(utcMinute))
      .map((part) => [part.type, part.value]),
  )
  const day = DAY_NUMBER[parts.get('weekday') ?? '']
  if (day === undefined) return true
  const minute = Number(parts.get('hour')) * 60 + Number(parts.get('minute'))
  const previousDay = day === 1 ? 7 : day - 1
  return schedule.segments.some((segment) => {
    if (segment.endMinute > segment.startMinute)
      return (
        segment.days.includes(day) &&
        minute >= segment.startMinute &&
        minute < segment.endMinute
      )
    return (
      (segment.days.includes(day) && minute >= segment.startMinute) ||
      (segment.days.includes(previousDay) && minute < segment.endMinute)
    )
  })
}
