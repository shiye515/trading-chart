import { describe, expect, it } from 'vitest'
import {
  canonicalTimeZone,
  formatTimeLabel,
  hasRepeatedLocalTime,
  isValidTimeZone,
  resolveTimeZone,
  timeZoneOptions,
  zonedTimeParts,
} from './timeZones.js'

describe('time zone utilities', () => {
  it('validates IANA zones and resolves Exchange with a UTC fallback', () => {
    expect(isValidTimeZone('America/New_York')).toBe(true)
    expect(isValidTimeZone('No/Such_Zone')).toBe(false)
    expect(resolveTimeZone('Exchange', 'America/New_York')).toBe(
      canonicalTimeZone('America/New_York'),
    )
    expect(resolveTimeZone('Exchange', 'No/Such_Zone')).toBe('UTC')
    expect(resolveTimeZone('UTC', 'America/New_York')).toBe('UTC')
  })

  it('uses local wall-clock fields across winter and summer offsets', () => {
    const winter = zonedTimeParts(
      Date.parse('2026-01-05T14:30:00Z'),
      'America/New_York',
    )
    const summer = zonedTimeParts(
      Date.parse('2026-07-06T13:30:00Z'),
      'America/New_York',
    )
    expect([winter.weekday, winter.hour, winter.minute]).toEqual([1, 9, 30])
    expect([summer.weekday, summer.hour, summer.minute]).toEqual([1, 9, 30])
    expect(
      formatTimeLabel(
        Date.parse('2026-01-05T14:30:00Z'),
        'America/New_York',
        1,
      ),
    ).toBe('09:30')
  })

  it('distinguishes repeated local times by their offsets', () => {
    const first = Date.parse('2026-11-01T05:30:00Z')
    const second = Date.parse('2026-11-01T06:30:00Z')
    expect(zonedTimeParts(first, 'America/New_York').hour).toBe(1)
    expect(zonedTimeParts(second, 'America/New_York').hour).toBe(1)
    expect(formatTimeLabel(first, 'America/New_York', 1, true)).toContain(
      'GMT-4',
    )
    expect(formatTimeLabel(second, 'America/New_York', 1, true)).toContain(
      'GMT-5',
    )
    expect(
      hasRepeatedLocalTime(
        [{ time: first }, { time: second }],
        0,
        'America/New_York',
      ),
    ).toBe(true)
    const minuteBars = Array.from({ length: 91 }, (_, index) => ({
      time: Date.parse('2026-11-01T05:00:00Z') + index * 60_000,
    }))
    expect(hasRepeatedLocalTime(minuteBars, 30, 'America/New_York')).toBe(true)
  })

  it('searches runtime zones and falls back to a curated list', () => {
    expect(timeZoneOptions('Asia/Tokyo', 'America/New_York')).toContain(
      'Asia/Tokyo',
    )
    expect(timeZoneOptions('Exchange', 'No/Such_Zone')).toEqual(['Exchange'])
    expect(timeZoneOptions('Los Angeles', null, [])).toContain(
      'America/Los_Angeles',
    )
  })
})
