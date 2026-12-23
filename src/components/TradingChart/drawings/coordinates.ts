import type { Bar, ViewportState } from '../model.js'
import type { ChartGeometry } from '../renderer.js'
import {
  barCentreX,
  indexAtX,
  visibleIndexRange,
  type PriceScale,
} from '../scale.js'
import type { DrawingAnchor, DrawingMagnetMode } from './types.js'

/** Distance is measured on the active scale in CSS pixels. */
export function snapPriceToOHLC(
  bar: Bar,
  pointerY: number,
  scale: PriceScale,
  thresholdPx = 8,
): number | null {
  let nearest: number | null = null
  let distance = Infinity
  for (const price of [bar.open, bar.high, bar.low, bar.close]) {
    const delta = Math.abs(scale.toY(price) - pointerY)
    if (delta <= thresholdPx && delta < distance) {
      distance = delta
      nearest = price
    }
  }
  return nearest
}

function timeAtIndex(bars: readonly Bar[], index: number): number | null {
  if (!Number.isFinite(index) || index < 0) return null
  if (bars.length === 1) return index === 0 ? bars[0].time : null
  // Continue the last interval through the blank area on the right.
  const i = Math.min(Math.floor(index), bars.length - 2)
  const step = bars[i + 1].time - bars[i].time
  return step > 0 ? bars[i].time + (index - i) * step : null
}

export function drawingIndexAtTime(
  bars: readonly Bar[],
  time: number,
): number | null {
  if (!bars.length || time < bars[0].time) return null
  if (time === bars[0].time) return 0
  if (bars.length === 1) return null
  let left = 0
  let right = bars.length - 1
  while (right - left > 1) {
    const mid = Math.floor((left + right) / 2)
    if (bars[mid].time <= time) left = mid
    else right = mid
  }
  const step = bars[right].time - bars[left].time
  return step > 0 ? left + (time - bars[left].time) / step : null
}

export function pointerToDrawingAnchor(
  x: number,
  y: number,
  bars: readonly Bar[],
  viewport: ViewportState,
  geometry: ChartGeometry,
  scale: PriceScale,
  magnetMode: DrawingMagnetMode,
): DrawingAnchor | null {
  const { plotX, plotWidth, plotHeight } = geometry
  if (
    !bars.length ||
    !(viewport.barSpacing > 0) ||
    x < plotX ||
    x > plotX + plotWidth ||
    y < 0 ||
    y > plotHeight
  )
    return null
  // Fractional spacing can put the first bar a few ulps below index zero.
  const rawIndex = indexAtX(x - plotX, bars.length - 1, viewport, plotWidth)
  const index = Math.abs(rawIndex) < 1e-9 ? 0 : rawIndex
  const time = timeAtIndex(bars, index)
  if (time === null || !Number.isFinite(time)) return null
  let snapped: number | null = null
  if (magnetMode !== 'off') {
    const { first, last } = visibleIndexRange(bars.length, viewport, plotWidth)
    if (first <= last) {
      const nearest = Math.max(first, Math.min(last, Math.round(index)))
      snapped = snapPriceToOHLC(
        bars[nearest],
        y,
        scale,
        magnetMode === 'strong' ? Number.POSITIVE_INFINITY : 8,
      )
    }
  }
  const price = snapped ?? scale.fromY(y)
  if (!Number.isFinite(price) || (scale.mode === 'log' && price <= 0))
    return null
  return { time, price }
}

/** Keep off-screen points so the renderer can clip crossing segments. */
export function drawingAnchorToPoint(
  anchor: DrawingAnchor,
  bars: readonly Bar[],
  viewport: ViewportState,
  geometry: ChartGeometry,
  scale: PriceScale,
): { x: number; y: number } | null {
  const index = drawingIndexAtTime(bars, anchor.time)
  if (index === null || !(viewport.barSpacing > 0)) return null
  const x =
    geometry.plotX +
    barCentreX(index, bars.length - 1, viewport, geometry.plotWidth)
  const y = scale.toY(anchor.price)
  return Number.isFinite(x) && Number.isFinite(y) ? { x, y } : null
}
