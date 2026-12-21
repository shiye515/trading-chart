import { drawingIndexAtTime } from './coordinates.js'
import type { Bar } from '../model.js'
import type { DrawingAnchor } from './types.js'

export const FIBONACCI_TIME_ZONE_RATIOS = [
  0, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89,
] as const

export interface FibonacciTimeZoneIndex {
  ratio: (typeof FIBONACCI_TIME_ZONE_RATIOS)[number]
  index: number
}

/** Place vertical zones in source-bar slots rather than elapsed milliseconds. */
export function fibonacciTimeZoneIndices(
  anchors: readonly DrawingAnchor[],
  bars: readonly Bar[],
): FibonacciTimeZoneIndex[] {
  const start = anchors[0]
  if (!start) return []
  const startIndex = drawingIndexAtTime(bars, start.time)
  if (startIndex === null || !Number.isFinite(startIndex)) return []
  const end = anchors[1]
  if (!end) return [{ ratio: 0, index: startIndex }]
  const endIndex = drawingIndexAtTime(bars, end.time)
  if (endIndex === null || !Number.isFinite(endIndex)) return []
  const distance = endIndex - startIndex
  if (!Number.isFinite(distance)) return []
  if (Math.abs(distance) < 1e-9) return [{ ratio: 0, index: startIndex }]
  return FIBONACCI_TIME_ZONE_RATIOS.map((ratio) => ({
    ratio,
    index: startIndex + ratio * distance,
  })).filter(({ index }) => Number.isFinite(index))
}
