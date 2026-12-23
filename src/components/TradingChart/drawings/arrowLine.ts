export const ARROW_LINE_MINIMUM_LENGTH = 2
const ARROW_HEAD_MAX_LENGTH = 10
const ARROW_HEAD_MAX_HALF_WIDTH = 5

export interface ArrowLinePoint {
  x: number
  y: number
}

export interface ArrowLineGeometry {
  start: ArrowLinePoint
  tip: ArrowLinePoint
  shaft: [ArrowLinePoint, ArrowLinePoint]
  head: [ArrowLinePoint, ArrowLinePoint, ArrowLinePoint]
}

export function arrowLineGeometryFor(
  start: ArrowLinePoint,
  tip: ArrowLinePoint,
): ArrowLineGeometry | null {
  if (
    !Number.isFinite(start.x) ||
    !Number.isFinite(start.y) ||
    !Number.isFinite(tip.x) ||
    !Number.isFinite(tip.y)
  )
    return null
  const dx = tip.x - start.x
  const dy = tip.y - start.y
  const length = Math.hypot(dx, dy)
  if (!Number.isFinite(length) || length < ARROW_LINE_MINIMUM_LENGTH)
    return null
  const unitX = dx / length
  const unitY = dy / length
  const normalX = -unitY
  const normalY = unitX
  const headLength = Math.min(ARROW_HEAD_MAX_LENGTH, length * 0.6)
  const halfWidth = Math.min(ARROW_HEAD_MAX_HALF_WIDTH, headLength * 0.5)
  const base = {
    x: tip.x - unitX * headLength,
    y: tip.y - unitY * headLength,
  }
  const left = {
    x: base.x + normalX * halfWidth,
    y: base.y + normalY * halfWidth,
  }
  const right = {
    x: base.x - normalX * halfWidth,
    y: base.y - normalY * halfWidth,
  }
  if (!Number.isFinite(base.x + base.y + left.x + left.y + right.x + right.y))
    return null
  return {
    start,
    tip,
    shaft: [start, base],
    head: [tip, left, right],
  }
}
