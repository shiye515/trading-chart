export interface PitchforkPoint {
  x: number
  y: number
}

export interface PitchforkBounds {
  plotX: number
  plotWidth: number
  plotHeight: number
}

export interface PitchforkGeometry {
  median: [PitchforkPoint, PitchforkPoint] | null
  upper: [PitchforkPoint, PitchforkPoint] | null
  lower: [PitchforkPoint, PitchforkPoint] | null
}

/** Clip a forward ray to the price-plot rectangle. */
function forwardRay(
  origin: PitchforkPoint,
  direction: PitchforkPoint,
  bounds: PitchforkBounds,
): [PitchforkPoint, PitchforkPoint] | null {
  const { x: dx, y: dy } = direction
  const left = bounds.plotX
  const right = left + bounds.plotWidth
  const top = 0
  const bottom = bounds.plotHeight
  if (
    ![origin.x, origin.y, dx, dy, left, right, bottom].every(Number.isFinite) ||
    Math.hypot(dx, dy) <= 1e-9 ||
    !(bounds.plotWidth > 0) ||
    !(bounds.plotHeight > 0)
  )
    return null

  let minimum = -Infinity
  let maximum = Infinity
  const clipAxis = (
    position: number,
    velocity: number,
    lower: number,
    upper: number,
  ) => {
    if (Math.abs(velocity) <= 1e-12)
      return position >= lower && position <= upper
    const first = (lower - position) / velocity
    const second = (upper - position) / velocity
    minimum = Math.max(minimum, Math.min(first, second))
    maximum = Math.min(maximum, Math.max(first, second))
    return maximum >= minimum
  }

  if (
    !clipAxis(origin.x, dx, left, right) ||
    !clipAxis(origin.y, dy, top, bottom)
  )
    return null
  const start = Math.max(0, minimum)
  const end = maximum
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start)
    return null
  return [
    { x: origin.x + dx * start, y: origin.y + dy * start },
    { x: origin.x + dx * end, y: origin.y + dy * end },
  ]
}

/** Build Andrews' median ray and its parallel upper/lower boundary rays. */
export function pitchforkGeometry(
  anchors: readonly PitchforkPoint[],
  bounds: PitchforkBounds,
): PitchforkGeometry | null {
  const origin = anchors[0]
  const upper = anchors[1]
  const lower = anchors[2]
  if (!origin || !upper || !lower) return null
  const midpoint = { x: (upper.x + lower.x) / 2, y: (upper.y + lower.y) / 2 }
  const direction = { x: midpoint.x - origin.x, y: midpoint.y - origin.y }
  if (!Number.isFinite(direction.x) || !Number.isFinite(direction.y))
    return null
  return {
    median: forwardRay(origin, direction, bounds),
    upper: forwardRay(upper, direction, bounds),
    lower: forwardRay(lower, direction, bounds),
  }
}
