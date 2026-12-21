import { describe, expect, it } from 'vitest'
import {
  doubleTopBottomGeometry,
  doubleTopBottomKind,
} from './doubleTopBottom.js'
import type { DrawingAnchor } from './types.js'

const points = [
  { x: 20, y: 50 },
  { x: 60, y: 100 },
  { x: 100, y: 55 },
]

describe('Double Top/Bottom geometry', () => {
  it('classifies a Double Top and extends its neckline to the plot edge', () => {
    const anchors: DrawingAnchor[] = [
      { time: 1, price: 110 },
      { time: 2, price: 100 },
      { time: 3, price: 108 },
    ]
    expect(doubleTopBottomKind(anchors)).toBe('doubleTop')
    expect(doubleTopBottomGeometry(anchors, points, 400)).toEqual({
      kind: 'doubleTop',
      outline: [
        [points[0], points[1]],
        [points[1], points[2]],
      ],
      neckline: [points[1], { x: 400, y: points[1]!.y }],
    })
  })

  it('classifies a Double Bottom', () => {
    expect(
      doubleTopBottomKind([
        { time: 1, price: 90 },
        { time: 2, price: 100 },
        { time: 3, price: 92 },
      ]),
    ).toBe('doubleBottom')
  })

  it('rejects non-chronological or opposite-side anchors', () => {
    expect(
      doubleTopBottomKind([
        { time: 2, price: 110 },
        { time: 1, price: 100 },
        { time: 3, price: 108 },
      ]),
    ).toBeNull()
    expect(
      doubleTopBottomKind([
        { time: 1, price: 110 },
        { time: 2, price: 100 },
        { time: 3, price: 90 },
      ]),
    ).toBeNull()
    expect(
      doubleTopBottomKind([
        { time: 1, price: 100 },
        { time: 2, price: 100 },
        { time: 3, price: 110 },
      ]),
    ).toBeNull()
  })

  it('keeps a partial preview open without a neckline', () => {
    expect(
      doubleTopBottomGeometry(
        [
          { time: 1, price: 110 },
          { time: 2, price: 100 },
        ],
        points.slice(0, 2),
        400,
      ),
    ).toEqual({
      kind: null,
      outline: [[points[0], points[1]]],
      neckline: null,
    })
  })
})
