import type { Bar } from './model.js'
import { addIntervals, intervalDurationMs, type Interval } from './intervals.js'

/** Fixed end time (2026-12-11 20:00 UTC) so generated data is deterministic. */
export const SYNTHETIC_END_TIME = Date.UTC(2026, 11, 11, 20)

/** Most bars a series has; short intervals hit this before the history limit. */
const MAX_BARS = 6000
const HISTORY_MS = 20 * 365.25 * 86_400_000
const HOUR = 3_600_000
const BASE_PRICE = 300

/** Number of bars of a series: 6000, or twenty years when that is fewer. */
export function syntheticBarCount(interval: Interval): number {
  const full = Math.floor(HISTORY_MS / intervalDurationMs(interval))
  return Math.max(2, Math.min(MAX_BARS, full))
}

/** Deterministic PRNG (mulberry32): small, fast, stable across platforms. */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** FNV-1a hash, so every interval gets its own random sequence. */
function seedOf(interval: Interval): number {
  let hash = 0x811c9dc5
  for (let i = 0; i < interval.length; i += 1) {
    hash ^= interval.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return hash >>> 0
}

/**
 * Builds the built-in demo series for an interval: a seeded random walk
 * around a base price with slow sinusoidal waves, so the chart has visible
 * trends without any data feed. The walk is continuous around the clock.
 */
export function createSyntheticBars(interval: Interval): Bar[] {
  const count = syntheticBarCount(interval)
  const random = mulberry32(seedOf(interval))
  // A longer bar accumulates more movement: noise and wicks grow with the
  // square root of its length, volume with the length itself.
  const volumeScale = intervalDurationMs(interval) / HOUR
  const scale = Math.sqrt(volumeScale)
  const wavePeriod = Math.max(12, count / 27)
  const bars: Bar[] = []
  let price = BASE_PRICE
  for (let i = 0; i < count; i += 1) {
    const open = price
    // Mean reversion keeps the walk around the base price; the sine wave adds
    // slow visible trends.
    // Limit the restoring force independently of the random volatility.
    const pull =
      ((BASE_PRICE - open) / BASE_PRICE) * Math.min(0.5, 0.02 * scale)
    const wave = Math.sin(i / wavePeriod) * 0.0009 * scale
    const close = open * (1 + pull + wave + (random() - 0.5) * 0.006 * scale)
    const high = Math.max(open, close) * (1 + random() * 0.003 * scale)
    const low = Math.min(open, close) * (1 - random() * 0.003 * scale)
    bars.push({
      time: addIntervals(SYNTHETIC_END_TIME, interval, i - (count - 1)),
      open,
      high,
      low,
      close,
      volume: Math.round(50_000 * (0.4 + random()) * volumeScale),
    })
    price = close
  }
  return bars
}
