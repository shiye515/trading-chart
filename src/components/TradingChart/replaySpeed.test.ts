import { expect, it } from 'vitest'
import {
  DEFAULT_REPLAY_SPEED,
  REPLAY_SPEEDS,
  replayDelayMs,
} from './replaySpeed.js'

it('defines the supported replay speeds and defaults to 1×', () => {
  expect(REPLAY_SPEEDS).toEqual([0.25, 0.5, 1, 2, 4, 8])
  expect(DEFAULT_REPLAY_SPEED).toBe(1)
})

it.each([
  [0.25, 4000],
  [0.5, 2000],
  [1, 1000],
  [2, 500],
  [4, 250],
  [8, 125],
] as const)('uses %s× for one bar every %s ms', (speed, interval) => {
  expect(replayDelayMs(speed)).toBe(interval)
})

it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY])(
  'falls back to 1× for an invalid runtime speed %s',
  (speed) => {
    expect(replayDelayMs(speed)).toBe(1000)
  },
)
