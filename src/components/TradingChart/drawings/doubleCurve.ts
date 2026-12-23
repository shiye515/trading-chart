import type { Bar, ViewportState } from '../model.js'
import type { ChartGeometry } from '../renderer.js'
import type { PriceScale } from '../scale.js'
import { curvePointsFor, type CurvePoint } from './curve.js'
import type { DrawingAnchor } from './types.js'

export interface DoubleCurvePaths {
  first: CurvePoint[]
  second: CurvePoint[]
}

/** Builds two quadratic paths with shared endpoints and separate controls. */
export function doubleCurvePathsFor(
  anchors: readonly DrawingAnchor[],
  bars: readonly Bar[],
  viewport: ViewportState,
  geometry: ChartGeometry,
  scale: PriceScale,
): DoubleCurvePaths | null {
  if (anchors.length < 4) return null
  const start = anchors[0]!
  const end = anchors[1]!
  const firstControl = anchors[2]!
  const secondControl = anchors[3]!
  const first = curvePointsFor(
    [start, end, firstControl],
    bars,
    viewport,
    geometry,
    scale,
  )
  const second = curvePointsFor(
    [start, end, secondControl],
    bars,
    viewport,
    geometry,
    scale,
  )
  return first && second ? { first, second } : null
}
