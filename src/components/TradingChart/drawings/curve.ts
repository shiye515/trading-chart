import type { Bar, ViewportState } from '../model.js'
import type { ChartGeometry } from '../renderer.js'
import type { PriceScale } from '../scale.js'
import { drawingAnchorToPoint } from './coordinates.js'
import type { DrawingAnchor } from './types.js'

export const CURVE_SEGMENTS = 32

export interface CurvePoint {
  x: number
  y: number
}

/** Samples a quadratic Bézier from start through control to end. */
export function quadraticCurvePointsFor(
  start: CurvePoint,
  control: CurvePoint,
  end: CurvePoint,
  segments = CURVE_SEGMENTS,
): CurvePoint[] | null {
  if (
    !Number.isInteger(segments) ||
    segments < 2 ||
    ![start.x, start.y, control.x, control.y, end.x, end.y].every(
      Number.isFinite,
    )
  )
    return null
  return Array.from({ length: segments + 1 }, (_, index) => {
    const t = index / segments
    const inverse = 1 - t
    return {
      x:
        inverse * inverse * start.x +
        2 * inverse * t * control.x +
        t * t * end.x,
      y:
        inverse * inverse * start.y +
        2 * inverse * t * control.y +
        t * t * end.y,
    }
  })
}

/** Projects the three raw anchors and samples their quadratic Bézier. */
export function curvePointsFor(
  anchors: readonly DrawingAnchor[],
  bars: readonly Bar[],
  viewport: ViewportState,
  geometry: ChartGeometry,
  scale: PriceScale,
): CurvePoint[] | null {
  if (anchors.length < 3 || !bars.length || !(geometry.plotHeight > 0))
    return null
  const startAnchor = anchors[0]!
  const endAnchor = anchors[1]!
  const controlAnchor = anchors[2]!
  const source = [startAnchor, endAnchor, controlAnchor]
  if (
    source.some(
      (anchor) =>
        !Number.isFinite(anchor.time) ||
        !Number.isFinite(anchor.price) ||
        (scale.mode === 'log' && anchor.price <= 0),
    )
  )
    return null
  const start = drawingAnchorToPoint(
    startAnchor,
    bars,
    viewport,
    geometry,
    scale,
  )
  const end = drawingAnchorToPoint(endAnchor, bars, viewport, geometry, scale)
  const control = drawingAnchorToPoint(
    controlAnchor,
    bars,
    viewport,
    geometry,
    scale,
  )
  if (!start || !end || !control) return null
  return quadraticCurvePointsFor(start, control, end)
}
