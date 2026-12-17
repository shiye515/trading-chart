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
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
    formatterCache.set(zone, formatter)
  }
  return formatter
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
