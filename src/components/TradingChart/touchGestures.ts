export interface TouchPoint {
  x: number
  y: number
}

export interface TouchSample extends TouchPoint {
  time: number
}

export interface PinchMetrics {
  distance: number
  centerX: number
  centerY: number
}

export interface PinchUpdate {
  panDeltaX: number
  anchorX: number
  scaleFactor: number
}

export const LONG_PRESS_DELAY_MS = 500
export const LONG_PRESS_MOVE_TOLERANCE = 8
export const DOUBLE_TAP_DELAY_MS = 350
export const DOUBLE_TAP_DISTANCE_TOLERANCE = 24

/** Measure the pinch span and midpoint in CSS pixels. */
export function measurePinch(
  first: TouchPoint,
  second: TouchPoint,
): PinchMetrics | null {
  const values = [first.x, first.y, second.x, second.y]
  if (!values.every(Number.isFinite)) return null
  const deltaX = second.x - first.x
  const deltaY = second.y - first.y
  const distance = Math.hypot(deltaX, deltaY)
  if (distance <= 0) return null
  return {
    distance,
    centerX: (first.x + second.x) / 2,
    centerY: (first.y + second.y) / 2,
  }
}

/** Describe the incremental pan and zoom between consecutive pinch samples. */
export function getPinchUpdate(
  previous: PinchMetrics,
  current: PinchMetrics,
): PinchUpdate | null {
  if (
    !Number.isFinite(previous.distance) ||
    !Number.isFinite(current.distance) ||
    previous.distance <= 0 ||
    current.distance <= 0 ||
    !Number.isFinite(previous.centerX) ||
    !Number.isFinite(current.centerX)
  )
    return null
  return {
    panDeltaX: current.centerX - previous.centerX,
    anchorX: current.centerX,
    scaleFactor: current.distance / previous.distance,
  }
}

/** Whether a touch stayed near its origin long enough to count as a long press. */
export function isLongPress(
  start: TouchPoint,
  current: TouchPoint,
  elapsedMs: number,
): boolean {
  return (
    elapsedMs >= LONG_PRESS_DELAY_MS &&
    Math.hypot(current.x - start.x, current.y - start.y) <=
      LONG_PRESS_MOVE_TOLERANCE
  )
}

/** Whether two touch samples qualify as a double tap. */
export function isDoubleTap(first: TouchSample, second: TouchSample): boolean {
  const elapsed = second.time - first.time
  return (
    elapsed >= 0 &&
    elapsed <= DOUBLE_TAP_DELAY_MS &&
    Math.hypot(second.x - first.x, second.y - first.y) <=
      DOUBLE_TAP_DISTANCE_TOLERANCE
  )
}
