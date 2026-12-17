import type { Bar, ViewportState } from '../model.js'
import type { ChartGeometry } from '../renderer.js'
import type { PriceScale } from '../scale.js'
import { drawingAnchorToPoint } from './coordinates.js'
import {
  calculateFibonacciLevelPrice,
  createDefaultFibonacciLevels,
} from './fibonacci.js'
import {
  layoutTextAnnotation,
  textAnnotationContains,
} from './textAnnotation.js'
import { isIconMarkerType, type DrawingObject } from './types.js'

const ICON_MARKER_HIT_RADIUS = 12

export interface DrawingHit {
  objectId: string
  anchorIndex: number | null
}

/** Prefer endpoint handles, then the nearest object body, testing topmost first. */
export function hitTestDrawing(
  x: number,
  y: number,
  objects: readonly DrawingObject[],
  bars: readonly Bar[],
  viewport: ViewportState,
  geometry: ChartGeometry,
  scale: PriceScale,
  tolerance = 8,
  hideAll = false,
): DrawingHit | null {
  if (
    hideAll ||
    x < geometry.plotX ||
    x > geometry.plotX + geometry.plotWidth ||
    y < 0 ||
    y > geometry.plotHeight
  )
    return null
  const visible = objects.filter((object) => !object.hidden)
  for (let index = visible.length - 1; index >= 0; index--) {
    const object = visible[index]!
    const points = object.anchors.map((anchor) =>
      drawingAnchorToPoint(anchor, bars, viewport, geometry, scale),
    )
    for (let anchorIndex = 0; anchorIndex < points.length; anchorIndex++) {
      const point = points[anchorIndex]
      if (!point) continue
      const handle =
        object.type === 'horizontalLine'
          ? { x: geometry.plotX + geometry.plotWidth / 2, y: point.y }
          : point
      if (distance(x, y, handle.x, handle.y) <= tolerance)
        return { objectId: object.id, anchorIndex }
    }
  }
  let best: DrawingHit | null = null
  let bestDistance = tolerance
  for (let index = visible.length - 1; index >= 0; index--) {
    const object = visible[index]!
    const points = object.anchors
      .map((anchor) =>
        drawingAnchorToPoint(anchor, bars, viewport, geometry, scale),
      )
      .filter((p): p is Point => p !== null)
    if (!points.length) continue
    if (object.type === 'text') {
      if (
        textAnnotationContains(
          x,
          y,
          points[0]!,
          layoutTextAnnotation(object.text ?? ''),
        )
      )
        return { objectId: object.id, anchorIndex: null }
      continue
    }
    if (isIconMarkerType(object.type)) {
      if (distance(x, y, points[0]!.x, points[0]!.y) <= ICON_MARKER_HIT_RADIUS)
        return { objectId: object.id, anchorIndex: null }
      continue
    }
    if (object.type === 'priceRange') {
      const first = points[0]!
      const second = points[1]!
      if (
        x >= Math.min(first.x, second.x) - tolerance &&
        x <= Math.max(first.x, second.x) + tolerance &&
        y >= Math.min(first.y, second.y) - tolerance &&
        y <= Math.max(first.y, second.y) + tolerance
      )
        return { objectId: object.id, anchorIndex: null }
      continue
    }
    const paths =
      object.type === 'fibonacciRetracement'
        ? fibonacciPathsFor(object, bars, viewport, geometry, scale)
        : pathsFor(object.type, points, geometry)
    const candidate = Math.min(
      ...paths.map(([a, b]) => segmentDistance(x, y, a, b)),
    )
    if (candidate <= bestDistance) {
      best = { objectId: object.id, anchorIndex: null }
      bestDistance = candidate
    }
  }
  return best
}

type Point = { x: number; y: number }

function fibonacciPathsFor(
  object: DrawingObject,
  bars: readonly Bar[],
  viewport: ViewportState,
  geometry: ChartGeometry,
  scale: PriceScale,
): [Point, Point][] {
  const first = object.anchors[0]
  const second = object.anchors[1]
  if (!first || !second) return []
  const firstPoint = drawingAnchorToPoint(
    first,
    bars,
    viewport,
    geometry,
    scale,
  )
  const secondPoint = drawingAnchorToPoint(
    second,
    bars,
    viewport,
    geometry,
    scale,
  )
  if (!firstPoint || !secondPoint) return []
  const left = Math.min(firstPoint.x, secondPoint.x)
  const right = Math.max(firstPoint.x, secondPoint.x)
  const paths: [Point, Point][] = []
  for (const level of object.fibLevels ?? createDefaultFibonacciLevels()) {
    if (!level.visible) continue
    const price = calculateFibonacciLevelPrice(
      first.price,
      second.price,
      level.coefficient,
      scale.mode,
    )
    if (price === null) continue
    const point = drawingAnchorToPoint(
      { time: first.time, price },
      bars,
      viewport,
      geometry,
      scale,
    )
    if (!point) continue
    paths.push([
      { x: left, y: point.y },
      { x: right, y: point.y },
    ])
  }
  return paths
}

function distance(x: number, y: number, px: number, py: number): number {
  return Math.hypot(x - px, y - py)
}
function pathsFor(
  type: DrawingObject['type'],
  points: readonly Point[],
  geometry: ChartGeometry,
): [Point, Point][] {
  const a = points[0]!
  const b = points[1] ?? a
  if (type === 'horizontalLine')
    return [
      [
        { x: geometry.plotX, y: a.y },
        { x: geometry.plotX + geometry.plotWidth, y: a.y },
      ],
    ]
  if (type === 'ray') {
    const right = geometry.plotX + geometry.plotWidth
    const delta = b.x - a.x
    const endY =
      Math.abs(delta) < 1e-9 ? b.y : a.y + ((right - a.x) / delta) * (b.y - a.y)
    return [[a, { x: right, y: endY }]]
  }
  if (type === 'rectangle') {
    const l = Math.min(a.x, b.x),
      r = Math.max(a.x, b.x),
      t = Math.min(a.y, b.y),
      bottom = Math.max(a.y, b.y)
    const tl = { x: l, y: t },
      tr = { x: r, y: t },
      br = { x: r, y: bottom },
      bl = { x: l, y: bottom }
    return [
      [tl, tr],
      [tr, br],
      [br, bl],
      [bl, tl],
    ]
  }
  return [[a, b]]
}

function segmentDistance(x: number, y: number, a: Point, b: Point): number {
  const dx = b.x - a.x,
    dy = b.y - a.y
  if (dx === 0 && dy === 0) return distance(x, y, a.x, a.y)
  const t = Math.max(
    0,
    Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy)),
  )
  return distance(x, y, a.x + t * dx, a.y + t * dy)
}
