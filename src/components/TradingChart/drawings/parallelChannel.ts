export interface ChannelPoint {
  x: number
  y: number
}

export interface ParallelChannelGeometry {
  /** Baseline from anchor 0 to anchor 1. */
  baseline: [ChannelPoint, ChannelPoint]
  /** Parallel boundary at the signed perpendicular offset from anchor 2. */
  outer: [ChannelPoint, ChannelPoint]
  /** Midpoint between the baseline and offset boundary. */
  center: [ChannelPoint, ChannelPoint]
  /** Polygon corners ordered around the channel band. */
  band: [ChannelPoint, ChannelPoint, ChannelPoint, ChannelPoint]
}

/** Projects a three-anchor channel into screen-space parallel boundaries. */
export function parallelChannelGeometry(
  anchors: readonly ChannelPoint[],
): ParallelChannelGeometry | null {
  const first = anchors[0]
  const second = anchors[1]
  const widthPoint = anchors[2]
  if (!first || !second || !widthPoint) return null
  const dx = second.x - first.x
  const dy = second.y - first.y
  const length = Math.hypot(dx, dy)
  if (!(length > 1e-6) || !Number.isFinite(length)) return null

  const normal = { x: -dy / length, y: dx / length }
  const offset =
    (widthPoint.x - first.x) * normal.x + (widthPoint.y - first.y) * normal.y
  if (!Number.isFinite(offset)) return null
  const offsetVector = { x: normal.x * offset, y: normal.y * offset }
  const outerFirst = {
    x: first.x + offsetVector.x,
    y: first.y + offsetVector.y,
  }
  const outerSecond = {
    x: second.x + offsetVector.x,
    y: second.y + offsetVector.y,
  }
  const centerOffset = { x: offsetVector.x / 2, y: offsetVector.y / 2 }
  const centerFirst = {
    x: first.x + centerOffset.x,
    y: first.y + centerOffset.y,
  }
  const centerSecond = {
    x: second.x + centerOffset.x,
    y: second.y + centerOffset.y,
  }
  const points = [outerFirst, outerSecond, centerFirst, centerSecond]
  if (!points.every((point) => Number.isFinite(point.x + point.y))) return null

  return {
    baseline: [first, second],
    outer: [outerFirst, outerSecond],
    center: [centerFirst, centerSecond],
    band: [first, second, outerSecond, outerFirst],
  }
}

export function parallelChannelContains(
  x: number,
  y: number,
  polygon: readonly ChannelPoint[],
): boolean {
  let inside = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const current = polygon[i]!
    const previous = polygon[j]!
    const crosses =
      current.y > y !== previous.y > y &&
      x <
        ((previous.x - current.x) * (y - current.y)) /
          (previous.y - current.y) +
          current.x
    if (crosses) inside = !inside
  }
  return inside
}
