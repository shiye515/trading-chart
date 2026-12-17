import { describe, expect, it } from 'vitest'
import {
  DOUBLE_TAP_DELAY_MS,
  DOUBLE_TAP_DISTANCE_TOLERANCE,
  LONG_PRESS_DELAY_MS,
  LONG_PRESS_MOVE_TOLERANCE,
  getPinchUpdate,
  isDoubleTap,
  isLongPress,
  measurePinch,
} from './touchGestures.js'

describe('touch gesture math', () => {
  it('measures a two-point pinch in CSS coordinates', () => {
    expect(measurePinch({ x: 100, y: 80 }, { x: 140, y: 110 })).toEqual({
      distance: 50,
      centerX: 120,
      centerY: 95,
    })
    expect(measurePinch({ x: 1, y: 2 }, { x: 1, y: 2 })).toBeNull()
    expect(measurePinch({ x: Number.NaN, y: 2 }, { x: 1, y: 2 })).toBeNull()
  })

  it('returns the midpoint anchor and incremental pinch scale', () => {
    const previous = { distance: 40, centerX: 100, centerY: 20 }
    const current = { distance: 60, centerX: 120, centerY: 24 }
    expect(getPinchUpdate(previous, current)).toEqual({
      panDeltaX: 20,
      anchorX: 120,
      scaleFactor: 1.5,
    })
    expect(getPinchUpdate({ ...previous, distance: 0 }, current)).toBeNull()
  })

  it('recognizes long presses only within the time and movement bounds', () => {
    const origin = { x: 100, y: 80 }
    expect(isLongPress(origin, { x: 100, y: 80 }, LONG_PRESS_DELAY_MS)).toBe(
      true,
    )
    expect(
      isLongPress(
        origin,
        { x: 100 + LONG_PRESS_MOVE_TOLERANCE, y: 80 },
        LONG_PRESS_DELAY_MS + 10,
      ),
    ).toBe(true)
    expect(isLongPress(origin, { x: 109, y: 80 }, LONG_PRESS_DELAY_MS)).toBe(
      false,
    )
    expect(
      isLongPress(origin, { x: 100, y: 80 }, LONG_PRESS_DELAY_MS - 1),
    ).toBe(false)
  })

  it('recognizes double taps within both thresholds only', () => {
    const first = { x: 100, y: 80, time: 1_000 }
    expect(
      isDoubleTap(first, {
        x: 100 + DOUBLE_TAP_DISTANCE_TOLERANCE,
        y: 80,
        time: 1_000 + DOUBLE_TAP_DELAY_MS,
      }),
    ).toBe(true)
    expect(
      isDoubleTap(first, {
        x: 100 + DOUBLE_TAP_DISTANCE_TOLERANCE + 1,
        y: 80,
        time: 1_100,
      }),
    ).toBe(false)
    expect(
      isDoubleTap(first, {
        x: 100,
        y: 80,
        time: 1_000 + DOUBLE_TAP_DELAY_MS + 1,
      }),
    ).toBe(false)
    expect(isDoubleTap(first, { x: 100, y: 80, time: 999 })).toBe(false)
  })
})
