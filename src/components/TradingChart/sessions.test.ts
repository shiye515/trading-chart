import { describe, expect, it } from 'vitest'
import {
  isSessionMinute,
  parseSession,
  sessionOpenBucketStart,
} from './sessions.js'

const utc = (value: string) => Date.parse(value)

describe('session parsing', () => {
  it('recognizes 24x7 and fails open for invalid schedules', () => {
    expect(parseSession('24x7')).toEqual({ kind: 'all' })
    expect(
      isSessionMinute(utc('2026-01-03T03:00:00Z'), 'UTC', parseSession('24x7')),
    ).toBe(true)
    expect(parseSession('')).toBeNull()
    expect(parseSession('2460-1600:23456')).toBeNull()
    expect(isSessionMinute(utc('2026-01-05T02:00:00Z'), 'UTC', null)).toBe(true)
  })

  it('uses inclusive opens, exclusive closes, and Sunday-first day codes', () => {
    const weekdays = parseSession('0930-1600:23456')
    expect(
      isSessionMinute(
        utc('2026-01-05T14:30:00Z'),
        'America/New_York',
        weekdays,
      ),
    ).toBe(true)
    expect(
      isSessionMinute(
        utc('2026-01-05T21:00:00Z'),
        'America/New_York',
        weekdays,
      ),
    ).toBe(false)
    expect(
      isSessionMinute(
        utc('2026-01-04T15:00:00Z'),
        'America/New_York',
        weekdays,
      ),
    ).toBe(false)
  })

  it('supports multiple sessions and overnight periods', () => {
    const split = parseSession('0900-1200:23456;1300-1600:23456')
    expect(
      isSessionMinute(utc('2026-01-05T17:00:00Z'), 'America/New_York', split),
    ).toBe(false)
    expect(
      isSessionMinute(utc('2026-01-05T18:00:00Z'), 'America/New_York', split),
    ).toBe(true)
    const overnight = parseSession('2200-0200:7')
    expect(isSessionMinute(utc('2026-01-03T23:00:00Z'), 'UTC', overnight)).toBe(
      true,
    )
    expect(isSessionMinute(utc('2026-01-04T01:59:00Z'), 'UTC', overnight)).toBe(
      true,
    )
    expect(isSessionMinute(utc('2026-01-04T02:00:00Z'), 'UTC', overnight)).toBe(
      false,
    )
  })

  it('uses exchange-local wall time through DST changes', () => {
    const schedule = parseSession('0930-1600:23456')
    expect(
      isSessionMinute(
        utc('2026-03-09T13:30:00Z'),
        'America/New_York',
        schedule,
      ),
    ).toBe(true)
    expect(
      isSessionMinute(
        utc('2026-01-05T14:30:00Z'),
        'America/New_York',
        schedule,
      ),
    ).toBe(true)
    expect(
      isSessionMinute(
        utc('2026-03-08T14:30:00Z'),
        'America/New_York',
        schedule,
      ),
    ).toBe(false)
    expect(
      isSessionMinute(utc('2026-01-05T14:30:00Z'), 'No/Such_Zone', schedule),
    ).toBe(true)
  })

  it('anchors an aggregate bucket to its first regular-session opening', () => {
    const schedule = parseSession('0930-1600:23456')
    expect(
      sessionOpenBucketStart(
        utc('2026-01-05T14:00:00Z'),
        'America/New_York',
        schedule,
        60 * 60_000,
      ),
    ).toBe(utc('2026-01-05T14:30:00Z'))
    expect(
      sessionOpenBucketStart(
        utc('2026-01-05T15:00:00Z'),
        'America/New_York',
        schedule,
        60 * 60_000,
      ),
    ).toBe(utc('2026-01-05T14:30:00Z'))
  })

  it('tracks session openings across DST, overnight, and split schedules', () => {
    const weekdays = parseSession('0930-1600:23456')
    expect(
      sessionOpenBucketStart(
        utc('2026-03-09T13:00:00Z'),
        'America/New_York',
        weekdays,
        60 * 60_000,
      ),
    ).toBe(utc('2026-03-09T13:30:00Z'))

    const overnight = parseSession('2200-0200:1')
    expect(
      sessionOpenBucketStart(
        utc('2026-01-05T01:00:00Z'),
        'UTC',
        overnight,
        60_000,
      ),
    ).toBe(utc('2026-01-04T22:00:00Z'))

    const split = parseSession('0900-1200:23456;1300-1600:23456')
    expect(
      sessionOpenBucketStart(utc('2026-01-05T13:00:00Z'), 'UTC', split, 60_000),
    ).toBe(utc('2026-01-05T09:00:00Z'))
  })

  it('returns null for all-day, missing, invalid, and zero-duration schedules', () => {
    expect(
      sessionOpenBucketStart(
        utc('2026-01-05T09:00:00Z'),
        'UTC',
        parseSession('24x7'),
        60_000,
      ),
    ).toBeNull()
    expect(
      sessionOpenBucketStart(utc('2026-01-05T09:00:00Z'), 'UTC', null, 60_000),
    ).toBeNull()
    expect(
      sessionOpenBucketStart(
        utc('2026-01-05T09:00:00Z'),
        'No/Such_Zone',
        parseSession('0930-1600:23456'),
        60_000,
      ),
    ).toBeNull()
    expect(
      sessionOpenBucketStart(
        utc('2026-01-05T09:00:00Z'),
        'UTC',
        parseSession('0930-1600:23456'),
        0,
      ),
    ).toBeNull()
  })
})
