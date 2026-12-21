import type { ChartGeometry } from '../renderer.js'

export interface ExtendedLinePoint {
  x: number
  y: number
}

/** Projects two points to the left/right plot edges along their screen-space line. */
export function extendedLineSegment(
  first: ExtendedLinePoint,
  second: ExtendedLinePoint,
  geometry: ChartGeometry,
): [ExtendedLinePoint, ExtendedLinePoint] | null {
  const dx = second.x - first.x
  const dy = second.y - first.y
  if (
    !Number.isFinite(dx) ||
    !Number.isFinite(dy) ||
    !(geometry.plotWidth > 0) ||
    !(geometry.plotHeight > 0)
  )
    return null

  if (Math.abs(dx) < 1e-6)
    return [
      { x: first.x, y: 0 },
      { x: first.x, y: geometry.plotHeight },
    ]

  const slope = dy / dx
  const left = geometry.plotX
  const right = geometry.plotX + geometry.plotWidth
  const leftY = first.y + (left - first.x) * slope
  const rightY = first.y + (right - first.x) * slope
  if (!Number.isFinite(leftY) || !Number.isFinite(rightY)) return null
  return [
    { x: left, y: leftY },
    { x: right, y: rightY },
  ]
}
