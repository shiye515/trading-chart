export interface PolylinePoint {
  x: number
  y: number
}

export type PolylineSegment = [PolylinePoint, PolylinePoint]

/** Returns each valid adjacent edge without closing the path. */
export function polylineSegmentsFor(
  points: readonly PolylinePoint[],
): PolylineSegment[] {
  const segments: PolylineSegment[] = []
  for (let index = 1; index < points.length; index++) {
    const start = points[index - 1]!
    const end = points[index]!
    if (
      !Number.isFinite(start.x) ||
      !Number.isFinite(start.y) ||
      !Number.isFinite(end.x) ||
      !Number.isFinite(end.y) ||
      (start.x === end.x && start.y === end.y)
    )
      continue
    segments.push([start, end])
  }
  return segments
}
