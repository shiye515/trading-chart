import type { DrawingAnchor } from './drawings/types.js'
import type { Bar, ViewportBounds, ViewportState } from './model.js'
import { viewportForTimeRange } from './model.js'

export interface ZoomSelectionResult {
  viewport: ViewportState
  priceRange: { min: number; max: number }
}

/** Fits the time and raw-price range between two zoom-selection anchors. */
export function zoomSelectionResult(
  bars: readonly Bar[],
  anchors: readonly DrawingAnchor[],
  bounds: ViewportBounds,
): ZoomSelectionResult | null {
  if (bars.length < 2 || anchors.length < 2) return null
  const first = anchors[0]!
  const second = anchors[1]!
  if (
    ![first.time, first.price, second.time, second.price].every(Number.isFinite)
  )
    return null

  const from = Math.min(first.time, second.time)
  const to = Math.max(first.time, second.time)
  const min = Math.min(first.price, second.price)
  const max = Math.max(first.price, second.price)
  if (!(to > from) || !(max > min)) return null

  const viewport = viewportForTimeRange(bars, from, to, {
    ...bounds,
    barCount: bars.length,
  })
  return viewport ? { viewport, priceRange: { min, max } } : null
}
