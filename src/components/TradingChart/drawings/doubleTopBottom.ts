import type { DrawingAnchor } from './types.js'

export type DoubleTopBottomKind = 'doubleTop' | 'doubleBottom'

export interface DoubleTopBottomPoint {
  x: number
  y: number
}

export interface DoubleTopBottomGeometry {
  kind: DoubleTopBottomKind | null
  outline: readonly (readonly [DoubleTopBottomPoint, DoubleTopBottomPoint])[]
  neckline: readonly [DoubleTopBottomPoint, DoubleTopBottomPoint] | null
}

export function doubleTopBottomKind(
  anchors: readonly DrawingAnchor[],
): DoubleTopBottomKind | null {
  if (anchors.length !== 3) return null
  const [first, neckline, second] = anchors
  if (
    !first ||
    !neckline ||
    !second ||
    !(first.time < neckline.time && neckline.time < second.time)
  )
    return null
  if (first.price > neckline.price && second.price > neckline.price)
    return 'doubleTop'
  if (first.price < neckline.price && second.price < neckline.price)
    return 'doubleBottom'
  return null
}

export function doubleTopBottomGeometry(
  anchors: readonly DrawingAnchor[],
  points: readonly DoubleTopBottomPoint[],
  right: number,
): DoubleTopBottomGeometry {
  const outline: [DoubleTopBottomPoint, DoubleTopBottomPoint][] = []
  for (let index = 1; index < Math.min(points.length, 3); index++)
    outline.push([points[index - 1]!, points[index]!])
  const kind = doubleTopBottomKind(anchors)
  const middle = points[1]
  return {
    kind,
    outline,
    neckline:
      kind && middle && points.length === 3
        ? [middle, { x: right, y: middle.y }]
        : null,
  }
}
