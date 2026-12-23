import { describe, expect, it } from 'vitest'
import { ARROW_LINE_MINIMUM_LENGTH, arrowLineGeometryFor } from './arrowLine.js'

describe('Arrow line geometry', () => {
  it.each([
    [{ x: 0, y: 0 }, { x: 100, y: 0 }, 'right'],
    [{ x: 100, y: 0 }, { x: 0, y: 0 }, 'left'],
    [{ x: 0, y: 100 }, { x: 0, y: 0 }, 'up'],
    [{ x: 0, y: 0 }, { x: 0, y: 100 }, 'down'],
  ] as const)('points the head %s', (start, tip, _direction) => {
    const geometry = arrowLineGeometryFor(start, tip)!
    expect(geometry.start).toEqual(start)
    expect(geometry.tip).toEqual(tip)
    expect(geometry.head[0]).toEqual(tip)
    expect(geometry.shaft[0]).toEqual(start)
    expect(geometry.shaft[1]).not.toEqual(tip)
  })

  it('shortens the arrowhead proportionally for short valid lines', () => {
    const geometry = arrowLineGeometryFor(
      { x: 0, y: 0 },
      { x: ARROW_LINE_MINIMUM_LENGTH, y: 0 },
    )!
    expect(geometry.shaft[1].x).toBeGreaterThan(0)
    expect(geometry.shaft[1].x).toBeLessThan(ARROW_LINE_MINIMUM_LENGTH)
    expect(geometry.head[0].x).toBe(ARROW_LINE_MINIMUM_LENGTH)
  })

  it('rejects coincident, too-short and non-finite anchors', () => {
    expect(arrowLineGeometryFor({ x: 0, y: 0 }, { x: 0, y: 0 })).toBeNull()
    expect(
      arrowLineGeometryFor(
        { x: 0, y: 0 },
        { x: ARROW_LINE_MINIMUM_LENGTH - 0.1, y: 0 },
      ),
    ).toBeNull()
    expect(
      arrowLineGeometryFor({ x: Number.NaN, y: 0 }, { x: 10, y: 10 }),
    ).toBeNull()
  })
})
